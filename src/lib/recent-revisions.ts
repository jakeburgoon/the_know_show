/** Read-only helpers for the Question Lab's published revision view. */
export type RevisionSummary = {revision:number; question_id:string; kind:'regular'|'final'; created_at?:string; reason?:string};
export type LatestRevision = {revision:number; publishedAt?:string; reason?:string};
export function latestPublishedRevisions(rows:readonly RevisionSummary[]):Map<string,LatestRevision>{
 const latest=new Map<string,LatestRevision>();
 for(const row of rows){
  const key=`${row.kind==='final'?'f':'q'}:${row.question_id}`;
  if((latest.get(key)?.revision??0)>=row.revision)continue;
  latest.set(key,{revision:row.revision,publishedAt:row.created_at,reason:row.reason});
 }
 return latest;
}
type RevisedEntry={key:string;libraryRevision:number;latestRevision?:LatestRevision};
export function recentlyPublishedEntries<T extends RevisedEntry>(entries:readonly T[]):T[]{
 const revision=(e:T)=>Math.max(e.libraryRevision,e.latestRevision?.revision??0);
 return entries.filter(e=>revision(e)>0).sort((a,b)=>revision(b)-revision(a)||a.key.localeCompare(b.key));
}
