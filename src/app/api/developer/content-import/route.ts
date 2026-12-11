import {NextResponse,type NextRequest} from 'next/server';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {db} from '@/lib/db';
import {SESSION_COOKIE,validDeveloperSession} from '@/lib/feedback-server';
import {jsonError,noStore} from '@/lib/http';
import {readLiveLibrary} from '@/lib/library-server';
import {prepareContentImport,type ImportSnapshot} from '@/lib/content-import';
import {storedImageName} from '@/lib/trivia-image';
import {readStoredImage} from '@/lib/trivia-image-server';
import {findRecord} from '@/lib/library-model';
export const runtime='nodejs';export const dynamic='force-dynamic';
const authorized=(r:NextRequest)=>validDeveloperSession(r.cookies.get(SESSION_COOKIE)?.value??'');
async function snapshot():Promise<ImportSnapshot>{const {data,error}=await db().rpc('ks_content_import_state');if(error)throw error;return data as ImportSnapshot;}
export async function GET(r:NextRequest){if(!authorized(r))return jsonError('Sign in to view imports.',401);try{const s=await snapshot();return NextResponse.json({staged:s.staged,draftCount:s.drafts.length,verification:Object.fromEntries(s.assignments.filter(a=>a.scope==='question'&&a.variable_id==='verification-status'&&s.staged.some(d=>d.id===a.subject_id)).map(a=>[a.subject_id,a.value]))},{headers:noStore});}catch(e){console.error('Content import state',e);return jsonError('Could not load import queue. Verify Bundle 5 migration.',503);}}
export async function POST(r:NextRequest){if(!authorized(r)||r.headers.get('sec-fetch-site')==='cross-site')return jsonError('Not authorized.',401);if(process.env.VERCEL_ENV==='production')return jsonError('Content imports are restricted to testing.',403);
 const raw=await r.text();if(raw.length>2_000_000)return jsonError('Package exceeds 2 MB; split it into batches.');let body;try{body=JSON.parse(raw);}catch{return jsonError('Invalid JSON.');}if(!body||!['preview','apply'].includes(body.action))return jsonError('Choose preview or apply.');
 try{const [s,live]=await Promise.all([snapshot(),readLiveLibrary()]);if(s.watermark!==live.exported.watermark)return jsonError('Library changed; retry.',409);let prepared;try{prepared=prepareContentImport(body.package,s,live.data);
  for(const d of prepared.drafts){const image=d.payload.image;if(!image)continue;const name=storedImageName(image.src);if(name){const actual=await readStoredImage(name);if(actual.width!==image.width||actual.height!==image.height)throw Error('Image dimensions do not match stored asset: '+d.id);}else if(image.src!==findRecord(live.data,d.id)?.record.image?.src&&(!/^\/trivia-images\/[a-zA-Z0-9_.-]+\.(png|jpe?g|webp)$/i.test(image.src)||!existsSync(join(process.cwd(),'public',image.src))))throw Error('Image asset not found: '+d.id);}
 }catch(e){return jsonError(e instanceof Error?e.message:'Invalid package.');}
 const token=createHash('sha256').update(s.token).update(JSON.stringify(body.package)).digest('hex');
 if(body.action==='preview')return NextResponse.json({token,preview:prepared.preview},{headers:noStore});
 if(body.token!==token)return jsonError('Preview expired. Review the current package again.',409);
 const {preview,...writes}=prepared;const {data:receipts,error}=await db().rpc('ks_content_import_apply_receipt',{p_expected:s.token,p_watermark:s.watermark,p_prepared:writes});if(error){if(['40001','23505'].includes(error.code))return jsonError('Library or saved drafts changed. Preview again.',409);throw error;}return NextResponse.json({ok:true,preview,receipts},{headers:noStore});
 }catch(e){console.error('Content import',e);return jsonError('Import failed. No partial import is committed by the import transaction. Verify migration and refresh.',503);}}
