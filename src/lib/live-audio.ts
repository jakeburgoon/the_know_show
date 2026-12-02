// Browser-only audio transport. No server/game timing is changed by playback.
import {trackById,SHOW_CUES,type NativeTrack} from './native-soundtrack';
import {cuePosition,type CountdownCue} from './room-soundtrack';
class Channel {
 source:AudioBufferSourceNode|null=null;gain:GainNode|null=null;key='';offset=0;start=0;duration=0;
 constructor(private context:AudioContext,private master:GainNode){}
 get position(){return Math.min(this.duration,this.offset+(this.source?Math.max(0,this.context.currentTime-this.start):0));}
 level=1;
 setLevel(value:number,fade=.15){if(!this.gain||Math.abs(value-this.level)<.005)return;const t=this.context.currentTime;this.level=value;this.gain.gain.cancelScheduledValues(t);this.gain.gain.setValueAtTime(this.gain.gain.value,t);this.gain.gain.linearRampToValueAtTime(value,t+fade);}
 stop(fade=0){const old=this.source,gain=this.gain;this.offset=Math.min(this.duration,this.position+(old?fade:0));this.source=null;this.gain=null;this.key='';if(!old)return;old.onended=null;try{if(gain&&fade){gain.gain.cancelScheduledValues(this.context.currentTime);gain.gain.setValueAtTime(gain.gain.value,this.context.currentTime);gain.gain.linearRampToValueAtTime(0,this.context.currentTime+fade);}old.stop(this.context.currentTime+fade+.005);}catch{/* Already stopped. */}}
 play(buffer:AudioBuffer,key:string,offset:number,delay=0,onEnd?:()=>void,level=1,fade=0){this.stop();const c=this.context;const source=c.createBufferSource(),gain=c.createGain();this.key=key;this.offset=Math.max(0,offset);this.start=c.currentTime+delay;this.duration=buffer.duration;this.source=source;this.gain=gain;source.buffer=buffer;source.connect(gain);gain.connect(this.master);this.level=level;gain.gain.setValueAtTime(fade?0:level,this.start);if(fade)gain.gain.linearRampToValueAtTime(level,this.start+fade);source.onended=()=>{if(this.source!==source)return;this.offset=buffer.duration;this.source=null;this.gain=null;this.key='';onEnd?.();};source.start(this.start,this.offset);}
}
export class LiveAudioTransport {
 context:AudioContext|null=null;master:GainNode|null=null;private leaseGate:GainNode|null=null;genre:Channel|null=null;cue:Channel|null=null;
 private buffers=new Map<string,AudioBuffer>();private loading=new Set<string>();private failed=new Set<string>();private controllers=new Set<AbortController>();private disposed=false;
 serial:number|null=null;trackId='';position=0;endedSerial:number|null=null;error='';
 async unlock(){if(this.disposed)return false;try{if(!this.context){const Audio=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!Audio)throw new Error('Web Audio unavailable');this.context=new Audio();this.master=this.context.createGain();this.leaseGate=this.context.createGain();this.master.connect(this.leaseGate);this.leaseGate.connect(this.context.destination);this.genre=new Channel(this.context,this.master);this.cue=new Channel(this.context,this.master);}await this.context.resume();if(this.context.state!=='running')throw new Error('Audio is suspended');this.error='';for(const t of SHOW_CUES)this.load(t);return true;}catch{this.error='Audio is blocked or unavailable. Tap Play Music to retry.';return false;}}
 private load(t:NativeTrack){if(!this.context||this.disposed||this.buffers.has(t.id)||this.loading.has(t.id)||this.failed.has(t.id))return;this.loading.add(t.id);const c=this.context,abort=new AbortController();this.controllers.add(abort);void fetch(t.src,{signal:abort.signal}).then(r=>{if(!r.ok)throw new Error('Audio file unavailable');return r.arrayBuffer();}).then(b=>c.decodeAudioData(b)).then(b=>{if(!this.disposed&&(t.kind!=='genre'||this.trackId===t.id))this.buffers.set(t.id,b);}).catch(()=>{if(!this.disposed){this.failed.add(t.id);this.error=`Could not load ${t.title}. Check the soundtrack assets or tap Retry audio.`;}}).finally(()=>{this.loading.delete(t.id);this.controllers.delete(abort);});}
 retry(){this.failed.clear();this.error='';}
 // The audio clock also enforces the server lease when JS timers are throttled.
 // This is independent of the user volume and cue/bell calibration.
 guardLease(milliseconds:number){const c=this.context,g=this.leaseGate?.gain;if(!c||!g)return;const t=c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(milliseconds>150?1:0,t);if(milliseconds>150)g.setValueAtTime(0,t+Math.max(0,milliseconds-150)/1000);}
 setVolume(value:number){if(this.context&&this.master)this.master.gain.setTargetAtTime(value,this.context.currentTime,.05);}
 stopGenre(fade=.15){if(this.genre?.source){this.genre.stop(fade);this.position=this.genre.position;}}
 stopAll(fade=0){this.stopGenre(fade);this.cue?.stop(fade);}
 select(id:string,serial:number,position:number){if(this.serial===serial&&this.trackId===id)return;this.stopGenre();if(this.trackId!==id&&trackById(this.trackId)?.kind==='genre')this.buffers.delete(this.trackId);this.serial=serial;this.trackId=id;this.position=position;this.endedSerial=null;const t=trackById(id);if(t)this.load(t);}
 syncGenre(shouldPlay:boolean,level=1,fade=0,stopFade=.15){const t=trackById(this.trackId),c=this.genre;if(!t||!c||this.context?.state!=='running'||!shouldPlay){this.stopGenre(stopFade);return;}this.load(t);const b=this.buffers.get(t.id);if(!b||this.endedSerial===this.serial)return;if(c.source){c.setLevel(level,fade||.25);this.position=c.position;return;}if(this.position>=b.duration-.04){this.endedSerial=this.serial;return;}const serial=this.serial;c.play(b,String(serial),this.position,0,()=>{this.position=b.duration;if(this.serial===serial)this.endedSerial=serial;},level,fade);}
 // Use the audio context clock to schedule the cue start (or seek a late load).
 // A rescheduled server deadline after pause invalidates the old source.
 syncCue(plan:CountdownCue|undefined,now:number,enabled:boolean,level=1,fade=.25){const c=this.cue,ctx=this.context;if(!c||!ctx)return false;if(!plan||!enabled||ctx.state!=='running'){c.stop(.12);return false;}const t=trackById(plan.trackId),offset=cuePosition(plan,now);if(!t||offset===null){c.stop();return false;}this.load(t);const b=this.buffers.get(t.id);if(!b||offset>=b.duration){c.stop();return false;}
 const startAt=Math.max(plan.notBefore,plan.deadline-(t.bellAt??0)*1000);const delay=Math.max(0,(startAt-now)/1000);if(delay>.6){c.stop();return false;}const startOffset=Math.max(0,offset+delay);const key=`${plan.id}:${plan.trackId}:${plan.deadline}`;
 if(c.source&&c.key===key&&(delay>0||Math.abs(c.position-offset)<.32)){c.setLevel(level,.25);return true;}
 if(startOffset>=b.duration)return false;c.play(b,key,startOffset,delay,undefined,level,fade);return true;
 }
 syncPresentation(trackId:string,key:string,startAt:number,now:number,enabled:boolean){const c=this.cue,t=trackById(trackId);if(!enabled||!c||!t||this.context?.state!=='running'){c?.stop(.2);return false;}this.load(t);const b=this.buffers.get(t.id),offset=Math.max(0,(now-startAt)/1000);if(!b||offset>=b.duration){c.stop(.2);return false;}const level=Math.min(1,Math.max(0,(b.duration-offset)/3));if(c.source&&c.key===key){c.setLevel(level,.2);return true;}c.play(b,key,offset,0,undefined,level,.2);return true;}
 dispose(){this.disposed=true;this.stopAll();for(const c of this.controllers)c.abort();void this.context?.close().catch(()=>{});this.buffers.clear();}
}
