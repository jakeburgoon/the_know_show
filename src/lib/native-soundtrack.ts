import manifest from './native-soundtrack.json';
export type TrackKind='genre'|'opening'|'closing'|'regular'|'final'|'clock';
export type NativeTrack={id:string;title:string;kind:TrackKind;src:string;duration:number;sourceFile:string;art?:string;sourceArt?:string;countdownSeconds?:number;bellAt?:number};
export const NATIVE_TRACKS:readonly NativeTrack[]=manifest.tracks as NativeTrack[];
export const GENRE_TRACKS=NATIVE_TRACKS.filter(t=>t.kind==='genre');
export const SHOW_CUES=NATIVE_TRACKS.filter(t=>t.kind!=='genre');
export const UNRELEASED_ART=manifest.unreleasedArt;
export function trackById(id:string){return NATIVE_TRACKS.find(t=>t.id===id);}
export function countdownTrack(kind:'regular'|'final',seconds:number){return SHOW_CUES.find(t=>t.kind===kind&&t.countdownSeconds===seconds);}
export function nextGenre(id:string){const index=GENRE_TRACKS.findIndex(t=>t.id===id);return GENRE_TRACKS[(index+1)%GENRE_TRACKS.length];}
export function clockSeconds(deadlineMs:number,nowMs:number){return Math.max(0,Math.ceil((deadlineMs-nowMs)/1000));}
