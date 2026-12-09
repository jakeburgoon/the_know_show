import type {LibraryData,LibraryRecord} from './library-model';
import type {Assignment} from './blueprint';
export type Eligibility={playable:boolean;verified:boolean;legacyException:boolean;reasons:string[]};
export function eligibilityIndex(assignments:Assignment[]){return new Map(assignments.filter(a=>a.scope==='question').map(a=>[`${a.subject_id}:${a.variable_id}`,a.value]));}
/** Legacy exception is explicit and restricted to unchanged checked-in records. It is not verification. */
export function questionEligibility(q:LibraryRecord,kind:'regular'|'final',index:ReturnType<typeof eligibilityIndex>,legacyIds:ReadonlySet<string>,strict:boolean):Eligibility{
 const status=index.get(`${q.id}:verification-status`),medium=index.get(`${q.id}:presentation-medium`),format=index.get(`${q.id}:item-format`);
 const verified=status==='verified'&&typeof q.sourceUrl==='string'&&/^https?:\/\//i.test(q.sourceUrl);
 const legacyException=!strict&&!status&&legacyIds.has(q.id)&&!(q.libraryRevision??0);
 const reasons:string[]=[];
 if(q.enabled===false)reasons.push('Disabled');
 if(kind==='final'&&'finalEligible' in q&&q.finalEligible===false)reasons.push('Excluded from Final Word');
 if(!verified&&!legacyException)reasons.push(status==='verified'?'Verified status requires a source URL':status==='needs-review'?'Factual review required':'Not verified');
 if(Array.isArray(medium)&&medium.includes('image')&&!q.image||kind==='final'&&'puzzle' in q&&q.puzzle?.requiresImage&&!q.image)reasons.push('Missing image');
 if(Array.isArray(medium)&&medium.some(m=>['map','audio','video'].includes(m)))reasons.push('Unsupported media');
 if(kind==='final'&&'puzzle' in q&&q.puzzle?.reviewStatus==='Needs image review')reasons.push('Image review required');
 if(kind==='regular'&&typeof format==='string'&&['either-or','sequencing','matching','estimation','multiple-answers','place-the-pin'].includes(format)&&!('interaction' in q&&q.interaction))reasons.push('Unsupported or missing response mechanic');
 if(kind==='regular'&& !('interaction' in q&&q.interaction)&&(!q.distractors||q.distractors.length!==3))reasons.push('Missing answer choices');
 return {playable:!reasons.length,verified,legacyException,reasons};
}
export function filterEligibleLibrary(data:LibraryData,index:ReturnType<typeof eligibilityIndex>,legacyIds:ReadonlySet<string>,strict:boolean):LibraryData{
 return {categories:data.categories.map(c=>({...c,questionsByLevel:Object.fromEntries(Object.entries(c.questionsByLevel).map(([l,qs])=>[l,qs.map(q=>({...q,enabled:questionEligibility(q,'regular',index,legacyIds,strict).playable}))]))})),finals:data.finals.map(q=>({...q,enabled:questionEligibility(q,'final',index,legacyIds,strict).playable}))};
}
