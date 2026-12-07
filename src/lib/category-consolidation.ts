import {applyRevisions,assertCoverage,validateRecord,type LibraryData,type LibraryRecord,type Revision,type Kind} from './library-model';
import {normalize} from './answer-matching';
export type Move={id:string;kind:Kind;previous:LibraryRecord;payload:LibraryRecord};
export function prepareConsolidation(data:LibraryData,disabled:string[],targetId:string,sourceIds:string[],watermark:number){
 const sources=new Set(sourceIds);if(!sources.size||sources.size!==sourceIds.length||sources.has(targetId))throw Error('Select distinct sources and a different target.');
 const target=data.categories.find(c=>c.id===targetId);if(!target||disabled.includes(targetId))throw Error('Target must be an enabled existing game category.');
 for(const id of sources){const source=data.categories.find(c=>c.id===id);if(!source)throw Error(`Source ${id} is not an existing game category.`);if(JSON.stringify([...(source.activeMonths??[])].sort())!==JSON.stringify([...(target.activeMonths??[])].sort()))throw Error('Different live seasonal windows require separate review.');}
 const moves:Move[]=[],errors:string[]=[];
 function add(kind:Kind,q:LibraryRecord){try{const payload=validateRecord(data,kind,{...q,categoryId:targetId,enabled:q.enabled!==false,...(kind==='final'?{finalEligible:(q as any).finalEligible!==false,difficulty:(q as any).difficulty??'medium-hard'}:{})},q);moves.push({id:q.id,kind,previous:q,payload});}catch(e){errors.push(`${q.id}: ${e instanceof Error?e.message:'Invalid question'}`);}}
 for(const c of data.categories)if(sources.has(c.id))for(const qs of Object.values(c.questionsByLevel))for(const q of qs)add('regular',q);
 for(const q of data.finals)if(q.categoryId&&sources.has(q.categoryId))add('final',q);
 const newDisabled=[...new Set([...disabled,...sourceIds])].sort();
 const regular=moves.filter(m=>m.kind==='regular').length,final=moves.length-regular;
 let resultCoverage:null|ReturnType<typeof assertCoverage>=null;
 if(!moves.length)errors.push('No questions to move.');
 if(!errors.length){try{const revisions:Revision[]=moves.map((m,i)=>({revision:watermark+i+1,question_id:m.id,kind:m.kind,payload:m.payload}));resultCoverage=assertCoverage(applyRevisions(data,revisions),newDisabled);}catch(e){errors.push(e instanceof Error?e.message:'Invalid coverage');}}
 const samePrompt=new Map<string,string[]>();for(const q of [...Object.values(target.questionsByLevel).flat(),...data.finals.filter(q=>q.categoryId===targetId),...moves.map(m=>m.payload)]){const key=normalize(q.prompt);samePrompt.set(key,[...(samePrompt.get(key)??[]),q.id]);}
 const duplicates=[...samePrompt.values()].filter(ids=>ids.length>1);
 return {moves,regular,final,newDisabled,errors,duplicates,coverage:resultCoverage};
}
