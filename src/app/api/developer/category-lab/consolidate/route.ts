import {NextResponse,type NextRequest} from 'next/server';
import {createHash} from 'node:crypto';
import {db} from '@/lib/db';
import {SESSION_COOKIE,validDeveloperSession} from '@/lib/feedback-server';
import {jsonError,noStore} from '@/lib/http';
import {readLiveLibrary} from '@/lib/library-server';
import {prepareConsolidation} from '@/lib/category-consolidation';
import type {SavedPlan} from '@/lib/category-planning';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!validDeveloperSession(request.cookies.get(SESSION_COOKIE)?.value??'')||request.headers.get('sec-fetch-site')==='cross-site')return jsonError('Not authorized.',401);
 if(process.env.VERCEL_ENV==='production')return jsonError('Consolidation is restricted to testing.',403);
 const b=await request.json().catch(()=>null);if(!b||typeof b.targetId!=='string'||!['preview','apply'].includes(b.action))return jsonError('Invalid consolidation request.');
 try{const [live,plansResult,availability,drafts]=await Promise.all([readLiveLibrary(),db().rpc('ks_content_planning_export'),db().from('know_show_category_availability').select('category_id').eq('enabled',false),db().from('know_show_question_drafts').select('question_id')]);if(plansResult.error||availability.error||drafts.error)throw plansResult.error??availability.error??drafts.error;
 const plans=plansResult.data.categories as SavedPlan[],target=plans.find(p=>p.plan.id===b.targetId),sources=plans.filter(p=>p.plan.mergeTarget===b.targetId&&p.plan.disposition==='merge-source');if(!target||target.plan.mergeTarget||!sources.length)return jsonError('No current consolidation proposal for this target.');
 const selected=[target,...sources].map(x=>({id:x.plan.id,revision:x.revision}));const disabled=(availability.data??[]).map(r=>String(r.category_id)).sort();let proposal;try{proposal=prepareConsolidation(live.data,disabled,target.plan.id,sources.map(s=>s.plan.id),live.exported.watermark);}catch(e){return jsonError(e instanceof Error?e.message:'Invalid consolidation.');}
 const blockers=[...proposal.errors];if([target,...sources].some(p=>p.plan.status!=='approved'))blockers.push('Save the target and each source with development status Approved before applying.');const draftIds=new Set((drafts.data??[]).map(d=>d.question_id));const pending=proposal.moves.filter(m=>draftIds.has(m.id));if(pending.length)blockers.push(`${pending.length} affected questions have saved drafts. Resolve them first.`);
 const token=createHash('sha256').update(JSON.stringify({watermark:live.exported.watermark,disabled,selected,ids:proposal.moves.map(m=>m.id)})).digest('hex');
 const summary={token,regular:proposal.regular,final:proposal.final,duplicates:proposal.duplicates,blockers,coverage:proposal.coverage,liveTarget:live.data.categories.find(c=>c.id===target.plan.id)?.name,sourceNames:sources.map(s=>s.plan.name)};
 if(b.action==='preview')return NextResponse.json(summary,{headers:noStore});if(blockers.length)return jsonError(blockers.join(' '),409);if(b.token!==token||b.confirm!==true)return jsonError('Review a fresh consolidation preview and confirm.',409);
 const {error}=await db().rpc('ks_apply_category_consolidation',{p_watermark:live.exported.watermark,p_disabled:disabled,p_target:target.plan.id,p_plans:selected,p_moves:proposal.moves});if(error){if(error.code==='40001')return jsonError('Library, draft or plan changed. Refresh and preview again.',409);throw error;}
 return NextResponse.json({ok:true,...summary},{headers:noStore});
 }catch(e){console.error('Consolidation:',e);return jsonError('Consolidation could not be completed. Verify the testing migration.',503);}
}
