'use client';
import {useEffect,useRef,useState} from 'react';
import type {GameView} from '@/lib/game';
import type {MusicAction,OutputKind} from '@/lib/room-soundtrack';
import {LiveAudioTransport} from '@/lib/live-audio';
import {trackById} from '@/lib/native-soundtrack';
export function useRoomAudio({view,code,hostToken,displayOnly,serverOffset,refresh}:{view:GameView|null;code:string;hostToken:string;displayOnly:boolean;serverOffset:number;refresh:()=>Promise<unknown>}){
 const transport=useRef<LiveAudioTransport|null>(null),identity=useRef<{id:string;secret:string}|null>(null),current=useRef({view,code,hostToken,displayOnly,serverOffset,refresh});current.current={view,code,hostToken,displayOnly,serverOffset,refresh};
 const [error,setError]=useState(''),[activating,setActivating]=useState(false),[unlocked,setUnlocked]=useState(false),[local,setLocal]=useState({position:0,playing:false,cue:false});
 const lastReport=useRef(0),lastEnded=useRef(0),lastUi=useRef(0),inFlight=useRef(false),generation=useRef(0);
 const owner=view?.soundtrack.owner;const own=!!identity.current&&!!owner&&owner.id===identity.current.id&&owner.until>Date.now()+serverOffset;
 const mode=view?.settings.displayMode??'tv';const output:OutputKind=displayOnly?'tv':'host';const eligible=displayOnly?mode==='tv':!!hostToken&&mode==='phones';
 async function send(action:MusicAction,token=displayOnly?'':hostToken){const r=await fetch(`/api/rooms/${code}/action`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(action)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not update audio.');return d;}
 async function activate(pairCode?:string){if(!eligible||activating)return;setActivating(true);setError('');const gen=generation.current;const e=transport.current??=new LiveAudioTransport();e.retry();try{const ok=await e.unlock();if(!ok)throw new Error(e.error);if(generation.current!==gen)return;setUnlocked(true);identity.current??={id:crypto.randomUUID(),secret:crypto.randomUUID()};const ids=identity.current;
  if(!own){await send({type:'music-claim',...ids,output,pairCode});if(generation.current!==gen)return;lastReport.current=0;await refresh();}
 }catch(e){if(generation.current===gen)setError(e instanceof Error?e.message:'Audio could not be enabled.');}finally{if(generation.current===gen)setActivating(false);}}
 useEffect(()=>{const gen=++generation.current;return()=>{generation.current=gen+1;transport.current?.dispose();transport.current=null;identity.current=null;lastReport.current=0;lastEnded.current=0;inFlight.current=false;};},[code]);
 useEffect(()=>{const timer=window.setInterval(()=>{
   const v=current.current.view,e=transport.current,ids=identity.current;if(!v||!e||!ids)return;
   const t=Date.now()+current.current.serverOffset,a=v.soundtrack,owner=a.owner;
   const correctMode=current.current.displayOnly?(v.settings.displayMode??'tv')==='tv':!!current.current.hostToken&&(v.settings.displayMode??'tv')==='phones';
   if(!owner||owner.id!==ids.id||owner.until<=t||!correctMode||v.phase==='closed'){e.stopAll();setLocal(prev=>prev.playing||prev.cue?{...prev,playing:false,cue:false}:prev);return;}
   if(e.context?.state!=='running'){e.stopAll();setError('Audio was suspended by this browser. Tap Enable audio to resume.');return;}
   e.setVolume(a.volume);e.select(a.trackId,a.serial,a.position);
   const enabled=!a.paused&&!v.paused&&a.trackId!=='off';const suspense=['intro','question','final-question'].includes(v.phase);
   const cueTrack=v.soundCue&&trackById(v.soundCue.trackId);const tail=!!v.soundCue&&!!cueTrack&&t<v.soundCue.deadline+Math.max(0,cueTrack.duration-(cueTrack.bellAt??cueTrack.duration))*1000;
   // Stop background during the category/reading/answer phases and while the natural tail rings.
   const playCue=enabled&&(suspense||tail);if(suspense||tail||!enabled)e.stopGenre();
   const cue=e.syncCue(playCue?v.soundCue:undefined,t,playCue);e.syncGenre(enabled&&!suspense&&!tail);
   if(e.error)setError(e.error);
   const playing=!!e.genre?.source;if(Date.now()-lastUi.current>=350){lastUi.current=Date.now();setLocal({position:e.position,playing,cue});}
   if(inFlight.current)return;
   const ended=e.endedSerial===a.serial&&!a.paused&&a.trackId!=='off'&&!suspense&&!tail;
   const sendNow=Date.now(),report=sendNow-lastReport.current>=3500;
   if(!report&&(!ended||sendNow-lastEnded.current<1400))return;
   const action:MusicAction=ended?{type:'music-ended',...ids,serial:a.serial}:{type:'music-report',...ids,serial:a.serial,position:e.position,playing};
   if(ended)lastEnded.current=sendNow;else lastReport.current=sendNow;
   inFlight.current=true;const gen=generation.current;const token=current.current.displayOnly?'':current.current.hostToken;
   void fetch(`/api/rooms/${current.current.code}/action`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(action)}).then(async r=>{if(!r.ok)throw new Error('Audio connection interrupted.');if(generation.current===gen){if(!e.error)setError('');if(ended)void current.current.refresh();}}).catch(()=>{if(generation.current===gen)setError('Audio connection interrupted; retrying while the output is connected.');}).finally(()=>{if(generation.current===gen)inFlight.current=false;});
 },100);return()=>window.clearInterval(timer);},[]);
 return {own,eligible,activate,activating,error,unlocked,local,output};
}
export type RoomAudioController=ReturnType<typeof useRoomAudio>;
