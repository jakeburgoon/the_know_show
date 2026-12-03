'use client';
import {useEffect,useRef,useState} from 'react';
import type {GameView} from '@/lib/game';
import {clockMix,CLOCK_BELL_ID,type MusicAction,type OutputKind} from '@/lib/room-soundtrack';
import {LiveAudioTransport} from '@/lib/live-audio';
import {RESULT_TIMING} from '@/lib/timing';
import {trackById} from '@/lib/native-soundtrack';
export function useRoomAudio({view,code,hostToken,displayOnly,serverOffset,refresh}:{view:GameView|null;code:string;hostToken:string;displayOnly:boolean;serverOffset:number;refresh:()=>Promise<unknown>}){
 const transport=useRef<LiveAudioTransport|null>(null),identity=useRef<{id:string;secret:string}|null>(null),current=useRef({view,code,hostToken,displayOnly,serverOffset,refresh});current.current={view,code,hostToken,displayOnly,serverOffset,refresh};
 const [error,setError]=useState(''),[activating,setActivating]=useState(false),[unlocked,setUnlocked]=useState(false),[local,setLocal]=useState({position:0,playing:false,cue:false});
 const previousCue=useRef(false);const lastReport=useRef(0),lastEnded=useRef(0),lastUi=useRef(0),inFlight=useRef(false),generation=useRef(0);
 const owner=view?.soundtrack.owner;const own=!!identity.current&&!!owner&&owner.id===identity.current.id&&owner.until>Date.now()+serverOffset;
 const mode=view?.settings.displayMode??'tv';const output:OutputKind=displayOnly?'tv':'host';const eligible=displayOnly?mode==='tv':!!hostToken&&mode==='phones';
 async function send(action:MusicAction,token=displayOnly?'':hostToken){const r=await fetch(`/api/rooms/${code}/action`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(action),signal:AbortSignal.timeout?.(8000)});const d=await r.json();if(!r.ok)throw new Error(d.error||'Could not update audio.');return d;}
 function prepare(){const e=transport.current??=new LiveAudioTransport();e.retry();return e.unlock().then(ok=>{const a=current.current.view?.soundtrack;if(ok&&a&&!identity.current)e.select(a.trackId,a.serial,a.position);return ok;});}
 useEffect(()=>{const e=transport.current,a=view?.soundtrack;if(e?.context?.state==='running'&&a&&!identity.current&&eligible&&!displayOnly)e.select(a.trackId,a.serial,a.position);},[view?.soundtrack.trackId,view?.soundtrack.serial,eligible,displayOnly]);
 async function activate(pairCode?:string){if(!eligible||activating)return;setActivating(true);setError('');const gen=generation.current;const e=transport.current??=new LiveAudioTransport();e.retry();try{const ok=await Promise.race([e.unlock(),new Promise<boolean>(resolve=>setTimeout(()=>resolve(false),1800))]);if(generation.current!==gen)return;setUnlocked(ok);identity.current??={id:crypto.randomUUID(),secret:crypto.randomUUID()};const ids=identity.current;
  if(!own){await send({type:'music-claim',...ids,output,pairCode});if(generation.current!==gen)return;lastReport.current=0;await refresh();}
  if(!ok)setError(e.error||'Display connected. Tap Retry audio to enable sound.');
 }catch(e){if(generation.current===gen)setError(e instanceof Error?e.message:'Audio could not be enabled.');}finally{if(generation.current===gen)setActivating(false);}}
 useEffect(()=>{const gen=++generation.current;return()=>{generation.current=gen+1;transport.current?.dispose();transport.current=null;identity.current=null;lastReport.current=0;lastEnded.current=0;inFlight.current=false;};},[code]);
 useEffect(()=>{const timer=window.setInterval(()=>{
   const v=current.current.view,e=transport.current,ids=identity.current;if(!v||!e||!ids)return;
   const t=Date.now()+current.current.serverOffset,a=v.soundtrack,owner=a.owner;
   const correctMode=current.current.displayOnly?(v.settings.displayMode??'tv')==='tv':!!current.current.hostToken&&(v.settings.displayMode??'tv')==='phones';
   if(!owner||owner.id!==ids.id||owner.until<=t||!correctMode||v.phase==='closed'){e.guardLease(0);e.stopAll();setLocal(prev=>prev.playing||prev.cue?{...prev,playing:false,cue:false}:prev);return;}
   e.guardLease(owner.until-t);const running=e.context?.state==='running';setUnlocked(running);let cue=false,blockGenre=false;
   e.select(a.trackId,a.serial,a.position);
   if(!running){e.stopAll();setError('Audio was suspended by this browser. Tap Retry audio to resume.');}
   if(running){e.setVolume(a.volume);
   const enabled=!a.paused&&!v.paused&&a.trackId!=='off';const suspense=['intro','question','final-question'].includes(v.phase);
   const results=v.phase==='results'?v.results:v.phase==='final-results'?v.final:undefined;const standings=!!results&&!results.disputeIds?.length&&(results.endsAt??Infinity)-Math.max(t,v.feedbackPauseUntil??0)<=(v.phase==='results'?RESULT_TIMING.regular.standings:RESULT_TIMING.final.standings);
   const clock=v.soundCue?.trackId===CLOCK_BELL_ID;
   const scheduled=!!v.soundCue&&suspense&&!clock;
   const cueTrack=v.soundCue&&trackById(v.soundCue.trackId);const tail=!!v.soundCue&&!!cueTrack&&t<v.soundCue.deadline+Math.max(0,cueTrack.duration-(cueTrack.bellAt??cueTrack.duration))*1000;
   // A question with a cue fades genre immediately; other questions merely duck it.
   const playCue=enabled&&(clock?(suspense||tail):!standings&&(scheduled||tail));
   const openingStart=v.openingMusicStartedAt??(v.presentation?.kind==='opening'?v.presentation.startedAt:undefined);
   const openingDuration=(trackById('opening-theme')?.duration??29.232)*1000;
   const openingRemaining=openingStart===undefined?0:openingDuration-(t-openingStart);
   const opening=openingStart!==undefined&&openingRemaining>0&&['draft','board'].includes(v.phase);
   const openingOverlap=opening&&v.presentation?.kind!=='opening'&&openingRemaining<=2500;
   const scripted=opening&&openingStart!==undefined?{id:'opening-theme',start:openingStart}:v.phase==='finished'&&v.finishedAt?{id:'curtain-call-theme',start:v.finishedAt}:undefined;
   blockGenre=!!v.presentation?.kind.startsWith('final')||(['final-vote','final-wager'].includes(v.phase)||(['final-question','final-results'].includes(v.phase)&&!clock&&v.settings.countdownMusic!=='off'))||scheduled||(!clock&&!standings&&!!results&&(tail||previousCue.current));
   if(scheduled)previousCue.current=true;else if(!results)previousCue.current=false;
   const duration=cueTrack?.countdownSeconds??20;const elapsed=v.soundCue?1-Math.max(0,Math.min(1,(v.soundCue.deadline-t)/(duration*1000))):0;
   const mix=clock&&v.soundCue?clockMix(v.soundCue,t):undefined;
   const cueLevel=mix?.cue??(.55+.45*elapsed);
   if(scripted){blockGenre=!openingOverlap;cue=e.syncPresentation(scripted.id,`${scripted.id}:${scripted.start}`,scripted.start,t,enabled);}else cue=e.syncCue(playCue?v.soundCue:undefined,t,playCue,cueLevel);
   if(!enabled||blockGenre)e.stopGenre(enabled?(scripted?.id==='opening-theme'?.35:1.25):.12);
   const duck=(suspense&&!scheduled)||!!results&&!standings&&!blockGenre||v.phase==='final-vote'||v.phase==='final-wager'; e.syncGenre(enabled&&!blockGenre,mix?.genre??(duck?.75:1),mix?.genre!==undefined?.15:openingOverlap?2.5:standings?2:duck?.35:2);
   if(standings)previousCue.current=false;
   if(e.error)setError(e.error);
   }
   const playing=running&&!!e.genre?.source;if(Date.now()-lastUi.current>=350){lastUi.current=Date.now();setLocal({position:e.position,playing,cue});}
   if(inFlight.current)return;
   const ended=running&&e.endedSerial===a.serial&&!a.paused&&a.trackId!=='off'&&!blockGenre;
   const sendNow=Date.now(),report=sendNow-lastReport.current>=3500;
   if(!report&&(!ended||sendNow-lastEnded.current<1400))return;
   const action:MusicAction=ended?{type:'music-ended',...ids,serial:a.serial}:{type:'music-report',...ids,serial:a.serial,position:Math.max(0,Math.min(trackById(a.trackId)?.duration??0,e.position)),playing};
   if(ended)lastEnded.current=sendNow;else lastReport.current=sendNow;
   inFlight.current=true;const gen=generation.current;const token=current.current.displayOnly?'':current.current.hostToken;
   void fetch(`/api/rooms/${current.current.code}/action`,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify(action),signal:AbortSignal.timeout?.(8000)}).then(async r=>{if(!r.ok)throw new Error('Audio connection interrupted.');if(generation.current===gen){if(!e.error&&e.context?.state==='running')setError('');if(ended)void current.current.refresh();}}).catch(()=>{if(generation.current===gen)setError('Audio connection interrupted; retrying while the output is connected.');}).finally(()=>{if(generation.current===gen)inFlight.current=false;});
 },100);return()=>window.clearInterval(timer);},[]);
 return {own,eligible,activate,prepare,activating,error,unlocked,local,output,hasIdentity:!!identity.current};
}
export type RoomAudioController=ReturnType<typeof useRoomAudio>;
