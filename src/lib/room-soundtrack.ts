import {GENRE_TRACKS,trackById,countdownTrack} from './native-soundtrack';
export type GenreId='cool-jazz'|'indie-dream-pop'|'retro-80s'|'americana'|'cinematic'|'disco-funk'|'christmas'|'90s-grunge-rock'|'old-school-hip-hop'|'8-bit';
const legacy:Record<string,GenreId>={jazz:'cool-jazz',indie:'indie-dream-pop',retro:'retro-80s',bluegrass:'americana',game:'8-bit',cinematic:'cinematic'};
export const isGenre=(id:unknown):id is GenreId=>typeof id==='string'&&GENRE_TRACKS.some(t=>t.id===id);
export const genreId=(id:string):GenreId|'off'=>id==='off'?'off':isGenre(id)?id:legacy[id]??'cool-jazz';
export const validMusic=(id:unknown)=>typeof id==='string'&&(id==='off'||isGenre(id)||Object.hasOwn(legacy,id));
export type SongRequest={id:string;trackId:GenreId;playerId:string;name:string};
export type OutputKind='host'|'tv';
export type AudioOwner={id:string;secret:string;kind:OutputKind;until:number};
export type RoomAudio={trackId:GenreId|'off';serial:number;queue:SongRequest[];played:GenreId[];paused:boolean;volume:number;position:number;reportedAt:number;playing:boolean;owner?:AudioOwner;blockedUntil?:number;pair?:{code:string;until:number}};
export type MusicAction=
 |{type:'music-pair'}|{type:'music-claim';id:string;secret:string;output:OutputKind;pairCode?:string}
 |{type:'music-report';id:string;secret:string;serial:number;position:number;playing:boolean}
 |{type:'music-ended';id:string;secret:string;serial:number}
 |{type:'music-request';trackId:GenreId}|{type:'music-remove';requestId:string}|{type:'music-clear'}
 |{type:'music-select';trackId:GenreId|'off'}|{type:'music-skip'}|{type:'music-pause';paused:boolean}|{type:'music-volume';volume:number}|{type:'music-release'};
export const AUDIO_LEASE_MS=15000;
export const initialAudio=(style:string):RoomAudio=>({trackId:genreId(style),serial:0,queue:[],played:genreId(style)==='off'?[]:[genreId(style) as GenreId],paused:false,volume:.75,position:0,reportedAt:0,playing:false});
export function publicAudio(a:RoomAudio,now:number,host=false){const owner=a.owner&&a.owner.until>now?a.owner:undefined;return {trackId:a.trackId,serial:a.serial,queue:a.queue,paused:a.paused,volume:a.volume,position:a.position,reportedAt:a.reportedAt,playing:!!owner&&a.playing,owner:owner?{id:owner.id,kind:owner.kind,until:owner.until}:undefined,blockedUntil:a.blockedUntil&&a.blockedUntil>now?a.blockedUntil:undefined,pairCode:host&&a.pair&&a.pair.until>now?a.pair.code:undefined};}
export type PublicAudio=ReturnType<typeof publicAudio>;
export function setAudioTrack(a:RoomAudio,id:GenreId|'off',now:number){a.trackId=id;a.serial++;a.position=0;a.reportedAt=now;a.playing=false;if(id!=='off')a.played=[...a.played.filter(x=>x!==id),id];}
export function advanceAudio(a:RoomAudio,now:number){const req=a.queue.shift();if(req){setAudioTrack(a,req.trackId,now);return;}if(a.trackId==='off')return;const ids=GENRE_TRACKS.map(t=>t.id as GenreId);const current=ids.indexOf(a.trackId);const order=ids.slice(current+1).concat(ids.slice(0,current+1));let next=order.find(id=>id!==a.trackId&&!a.played.includes(id));if(!next){a.played=[a.trackId];next=order.find(id=>id!==a.trackId)??a.trackId;}setAudioTrack(a,next,now);}
export type CountdownCue={id:string;trackId:string;deadline:number;notBefore:number};
// Backward alignment: at deadline, playhead reaches the calibrated strike, not EOF.
export function cuePosition(cue:CountdownCue,now:number){const t=trackById(cue.trackId);return t?.bellAt===undefined?null:t.bellAt-(cue.deadline-now)/1000;}
export function makeCue(id:string,kind:'regular'|'final',seconds:number,deadline:number,notBefore:number):CountdownCue|undefined{const t=countdownTrack(kind,seconds);return t?{id,trackId:t.id,deadline,notBefore}:undefined;}
