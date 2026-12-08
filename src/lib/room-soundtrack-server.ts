import {interactionDuration} from './structured-response';
import {getQuestion} from './questions';
import {randomInt,randomUUID} from 'node:crypto';
import type {Actor,GameState} from './game';
import {GameError} from './game';
import {AUDIO_LEASE_MS,initialAudio,isGenre,advanceAudio,setAudioTrack,makeCue,makeClockCue,countdownEnabled,type MusicAction,type CountdownCue} from './room-soundtrack';
import {trackById} from './native-soundtrack';
function check(v:unknown,m:string):asserts v{if(!v)throw new GameError(m);}
export function mutateMusic(s:GameState,action:MusicAction,actor:Actor,now:number){
 check(s.phase!=='closed','The show has ended.');const a=s.audio??=initialAudio(s.settings.music);const host=actor.kind==='host';
 const onlyHost=()=>check(host,'Only the host can manage show audio.');
 const owns=(id:string,secret:string)=>a.owner?.id===id&&a.owner.secret===secret&&a.owner.until>now;
 switch(action.type){
 case 'music-pair':onlyHost();check((s.settings.displayMode??'tv')==='tv','Select shared TV first.');a.pair={code:String(randomInt(10000000,100000000)),until:now+5*60*1000};break;
 case 'music-claim':{
  check(typeof action.id==='string'&&/^[a-f0-9-]{36}$/i.test(action.id)&&typeof action.secret==='string'&&/^[a-f0-9-]{36}$/i.test(action.secret),'Invalid output device.');
  check(action.output==='host'||action.output==='tv','Invalid output.');check(action.output===((s.settings.displayMode??'tv')==='tv'?'tv':'host'),'Use the selected audio device.');
  const sameDevice=a.owner?.id===action.id&&a.owner?.secret===action.secret&&a.owner?.kind===action.output;
  const validPair=action.output==='tv'&&!!a.pair&&a.pair.until>now&&a.pair.code===action.pairCode;
  // A paired device may renew even after a network outage, unless the host has issued a new pairing code.
  check(host||validPair||(sameDevice&&(!a.pair||a.pair.until<=now||owns(action.id,action.secret))),'Ask the host for a valid TV audio code.');
  // Do not silently start a second device; the old owner stops on its next poll or lease expiry.
  check((a.blockedUntil??0)<=now,'Previous audio device is disconnecting. Try again shortly.');
  check(!a.owner||a.owner.until<=now||owns(action.id,action.secret),'Release the previous audio device first, or wait for its connection to expire.');
  a.owner={id:action.id,secret:action.secret,kind:action.output,until:now+AUDIO_LEASE_MS};delete a.pair;a.playing=false;a.reportedAt=now;break;
 }
 case 'music-report':{
  check(owns(action.id,action.secret),'Audio output connection expired.');a.owner!.until=now+AUDIO_LEASE_MS;
  if(action.serial===a.serial){const duration=trackById(a.trackId)?.duration??0;check(Number.isFinite(action.position)&&action.position>=0&&action.position<=duration+1&&typeof action.playing==='boolean','Invalid playback status.');a.position=Math.min(duration,action.position);a.playing=action.playing&&!a.paused&&a.trackId!=='off';a.reportedAt=now;}break;
 }
 case 'music-ended':check(owns(action.id,action.secret),'Audio output connection expired.');if(action.serial===a.serial&&!a.paused)advanceAudio(a,now);break;
 case 'music-request':{
  check(!host,'Use the soundtrack library to select a song.');check(s.settings.playerMusic!==false,'Song requests are disabled.');check(!s.settings.allowedGenres||s.settings.allowedGenres.includes(action.trackId),'That song is not in this show’s soundtrack.');check(isGenre(action.trackId),'Choose a genre soundtrack.');check(a.trackId!=='off','Music is off.');
  const p=s.players.find(p=>actor.kind==='player'&&p.id===actor.id);check(host||p,'Join the show to request music.');const id=p?.id??'host';
  check(!a.queue.some(q=>q.playerId===id),'You already have a song in the queue.');check(a.queue.length<17,'The song queue is full.');check(action.trackId!==a.trackId,'That song is already playing.');
  a.queue.push({id:randomUUID(),trackId:action.trackId,playerId:id,name:p?.name??'Host'});break;
 }
 case 'music-remove':onlyHost();a.queue=a.queue.filter(q=>q.id!==action.requestId);break;
 case 'music-clear':onlyHost();a.queue=[];break;
 case 'music-select':onlyHost();check(action.trackId==='off'||isGenre(action.trackId),'Invalid soundtrack.');check(action.trackId==='off'||!s.settings.allowedGenres||s.settings.allowedGenres.includes(action.trackId),'That song is not in this show’s soundtrack.');setAudioTrack(a,action.trackId,now);s.settings.music=action.trackId;break;
 case 'music-skip':onlyHost();advanceAudio(a,now);break;
 case 'music-pause':onlyHost();check(typeof action.paused==='boolean','Invalid pause state.');a.paused=action.paused;a.playing=false;break;
 case 'music-volume':onlyHost();check(Number.isFinite(action.volume)&&action.volume>=0&&action.volume<=1,'Invalid volume.');a.volume=action.volume;break;
 case 'music-release':onlyHost();a.blockedUntil=a.owner?.until??a.blockedUntil;delete a.owner;delete a.pair;a.playing=false;break;
 default:throw new GameError('Unknown music action.');
 }
}
export function regularAudioDeadline(s:GameState){const a=s.active;if(!a)return undefined;const team=s.players.find(p=>p.id===(a.stealTurn?a.stealId:a.turnId));const extra=s.settings.mode==='individual'?Math.max(0,...s.players.map(p=>p.bonusTimeSeconds)):team?.bonusTimeSeconds??0;
 return a.deadlineAt!==undefined?a.deadlineAt+(s.settings.mode==='individual'?extra*1000:0):a.introUntilAt+(interactionDuration(getQuestion(a.questionId)?.interaction,s.settings.answerSeconds)+extra)*1000;}
export function activeAudioCue(s:GameState):CountdownCue|undefined{const a=s.active;const scope=s.feedbackShowId??s.id;
 if((s.phase==='intro'||s.phase==='question')&&a){const deadline=regularAudioDeadline(s);if(deadline===undefined)return;const id=`${scope}:${s.round}:${a.key}:${a.stealTurn?'steal':'first'}`;const notBefore=a.stealTurn?(a.startedAt??deadline):(a.previewStartsAt??a.introUntilAt);return (countdownEnabled(s.settings.countdownMusic,'regular',Number(a.key.split(':')[1])===2)?makeCue(id,'regular',interactionDuration(getQuestion(a.questionId)?.interaction,s.settings.answerSeconds),deadline,notBefore):undefined)??makeClockCue(id,deadline,a.startedAt??a.introUntilAt);}
 if(s.phase==='final-question'&&s.final?.deadlineAt!==undefined){const deadline=s.final.deadlineAt,start=s.final.startedAt??deadline;return (countdownEnabled(s.settings.countdownMusic,'final')?makeCue(`${scope}:final`,'final',s.settings.finalSeconds,deadline,start):undefined)??makeClockCue(`${scope}:final`,deadline,start);}
 if(s.phase==='results')return s.resolution?.audioTail;
 if(s.phase==='final-results')return s.final?.audioTail;
}
