import {createHash} from 'node:crypto';
import {db} from './db';
import {CATEGORIES,RELEASE_FINALS,LEGACY_FINALS,currentCatalog} from './questions';
import {applyRevisions,type LibraryData,type RevisionExport} from './library-model';
import {buildCatalog,withCatalog,type Catalog} from './library-context';
import {previewLibrary,libraryBaselineForEnvironment} from './library-model';
import sync from './library-sync.json';
import {eligibilityIndex,filterEligibleLibrary,questionEligibility} from './editorial-eligibility';
import type {Assignment} from './blueprint';
import type {LibraryRecord} from './library-model';
const baseline=libraryBaselineForEnvironment({categories:CATEGORIES,finals:RELEASE_FINALS},sync.appliedThrough,process.env.VERCEL_ENV==='preview');
export async function readLibraryExport():Promise<RevisionExport>{
 const {data,error}=await db().rpc('ks_library_export');if(error)throw error;
 return decodeExport(data);
}
function decodeExport(data:unknown):RevisionExport{
 const result=data as RevisionExport;if(!result||result.schemaVersion!==1||!Number.isSafeInteger(result.watermark)||!Array.isArray(result.revisions)||result.watermark<baseline.appliedThrough)throw Error('Library export is invalid or older than the checked-in bank.');return result;
}
export async function readLiveLibrary(){const exported=await readLibraryExport();return {exported,data:previewLibrary(applyRevisions(baseline.data,exported.revisions.filter(r=>r.revision>baseline.appliedThrough)))};}
const legacyIds=new Set([...CATEGORIES.flatMap(c=>Object.values(c.questionsByLevel).flat().map(q=>q.id)),...RELEASE_FINALS.map(q=>q.id)]);
export async function readEligibility(){const {data,error}=await db().rpc('ks_blueprint_state');if(error)throw error;const index=eligibilityIndex((data.snapshot.assignments??[]) as Assignment[]);const strict=process.env.KNOW_SHOW_REQUIRE_VERIFIED==='1';return {strict,forQuestion:(q:LibraryRecord,kind:'regular'|'final')=>questionEligibility(q,kind,index,legacyIds,strict),filter:(library:LibraryData)=>filterEligibleLibrary(library,index,legacyIds,strict)};}
export async function readPlayableLibrary(){const {data,error}=await db().rpc('ks_game_eligibility_snapshot');if(error)throw error;const exported=decodeExport(data.exported);const live=previewLibrary(applyRevisions(baseline.data,exported.revisions.filter(r=>r.revision>baseline.appliedThrough)));return {exported,data:filterEligibleLibrary(live,eligibilityIndex(data.assignments as Assignment[]),legacyIds,process.env.KNOW_SHOW_REQUIRE_VERIFIED==='1')};}
const cache=new Map<string,Catalog>();
function remember(id:string,catalog:Catalog){cache.set(id,catalog);while(cache.size>12)cache.delete(cache.keys().next().value!);return catalog;}
export async function pinLiveLibrary(data:LibraryData){
 const id=createHash('sha256').update(JSON.stringify(data)).digest('hex');
 if(!cache.has(id)){
  // Do not mutate an existing snapshot. Duplicate insert is harmless.
  const {error}=await db().from('know_show_library_snapshots').insert({id,payload:data});if(error&&error.code!=='23505')throw error;
  remember(id,buildCatalog(data,LEGACY_FINALS));
 }
 return {id,catalog:cache.get(id)!};
}
export async function roomCatalog(id?:string):Promise<Catalog>{
 if(!id)return currentCatalog();
 if(!/^[0-9a-f]{64}$/.test(id))throw Error('Invalid catalog ID.');
 const saved=cache.get(id);if(saved)return saved;
 const {data,error}=await db().from('know_show_library_snapshots').select('payload').eq('id',id).single();if(error)throw error;
 const payload=data?.payload as LibraryData;if(!payload||!Array.isArray(payload.categories)||!Array.isArray(payload.finals))throw Error('Pinned question library is unavailable.');
 return remember(id,buildCatalog(payload,LEGACY_FINALS));
}
export async function withRoomCatalog<T>(id:string|undefined,fn:()=>T):Promise<Awaited<T>>{return await withCatalog(await roomCatalog(id),fn);}

// A host in the Green Room sees the current playable library without creating a snapshot.
// Short per-instance cache avoids fetching the complete revision export on every poll.
let lobbyCache:{until:number;catalog:Catalog}|undefined;
export async function liveLobbyCatalog(fresh=false):Promise<Catalog>{
 if(!fresh&&lobbyCache&&Date.now()<lobbyCache.until)return lobbyCache.catalog;
 const {data}=await readPlayableLibrary();const catalog=buildCatalog(data,LEGACY_FINALS);
 lobbyCache={until:Date.now()+5000,catalog};return catalog;
}
