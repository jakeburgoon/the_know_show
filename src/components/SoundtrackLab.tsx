'use client';
import {useEffect,useRef,useState} from 'react';
import {GENRE_TRACKS,SHOW_CUES,UNRELEASED_ART,clockSeconds,nextGenre,type NativeTrack} from '@/lib/native-soundtrack';
import '@/app/music-test/soundtrack-test.css';

// Isolated native-audio laboratory. No room actions, production settings or timers.
// Single mounted element prevents overlapping audio, even when controls are hidden.
export default function SoundtrackLab({embedded=false}:{embedded?:boolean}){
 const audio=useRef<HTMLAudioElement>(null);
 const active=useRef<NativeTrack|null>(null);
 const suspended=useRef<{track:NativeTrack;position:number;playing:boolean}|null>(null);
 const request=useRef(0);
 const deadline=useRef<number|null>(null);
 const [track,setTrack]=useState<NativeTrack>(GENRE_TRACKS[0]);
 const [playing,setPlaying]=useState(false),[message,setMessage]=useState('Choose a soundtrack to begin.'),[remaining,setRemaining]=useState<number|null>(null),[position,setPosition]=useState(0),[autoNext,setAutoNext]=useState(true),[hidden,setHidden]=useState(false),[volume,setVolume]=useState(0.8);
 useEffect(()=>{const element=audio.current;const timer=window.setInterval(()=>{if(deadline.current!==null)setRemaining(clockSeconds(deadline.current,performance.now()));},100);return()=>{window.clearInterval(timer);request.current++;deadline.current=null;element?.pause();};},[]);
 async function start(t:NativeTrack,offset=0,shouldPlay=true){
  const el=audio.current;if(!el)return;
  const token=++request.current;deadline.current=null;el.pause();active.current=t;setTrack(t);setPosition(offset);setRemaining(t.countdownSeconds??null);setPlaying(false);setMessage(shouldPlay?'Loading audio…':'Ready to resume');
  el.src=t.src;el.currentTime=offset;el.volume=volume;
  if(!shouldPlay)return;
  try{await el.play();if(token!==request.current)return;setPlaying(true);setMessage('Playing');if(t.countdownSeconds!==undefined)deadline.current=performance.now()+t.countdownSeconds*1000;}
  catch{if(token===request.current){setPlaying(false);setMessage('Playback blocked or unavailable. Tap Play to try again.');}}
 }
 function selectGenre(t:NativeTrack){suspended.current=null;void start(t);}
 function selectCue(t:NativeTrack){const el=audio.current;if(!el)return;if(active.current?.kind==='genre')suspended.current={track:active.current,position:el.currentTime,playing:!el.paused};void start(t);}
 function finishCue(){const previous=suspended.current;suspended.current=null;deadline.current=null;setRemaining(null);if(previous){void start(previous.track,previous.position,previous.playing);}else{stop();}}
 function stop(){request.current++;deadline.current=null;suspended.current=null;const el=audio.current;if(el){el.pause();el.currentTime=0;}active.current=null;setPosition(0);setPlaying(false);setRemaining(null);setMessage('Stopped');}
 async function toggle(){const el=audio.current;if(!el)return;if(!active.current){void start(track);return;}if(!el.paused){request.current++;el.pause();setPlaying(false);setMessage('Paused');return;}if(el.ended){void start(track);return;}const token=++request.current;try{await el.play();if(token!==request.current)return;setPlaying(true);setMessage('Playing');if(track.countdownSeconds!==undefined&&deadline.current===null)deadline.current=performance.now()+track.countdownSeconds*1000;}catch{if(token===request.current)setMessage('Playback blocked or unavailable. Tap Play to retry.');}}
 function ended(){if(active.current?.kind==='genre'){if(autoNext)void start(nextGenre(active.current.id));else{setPlaying(false);setMessage('Track ended');}}else finishCue();}
 return <div className={"ks-native-test"+(embedded?" ks-native-embedded":"")}><div className="ks-native-wrap">
  {!embedded&&<a href="/">← The Know Show</a>}<div className="ks-native-heading">{!embedded&&<img src="/know-show-logo.png" alt="The Know Show"/>}<p className="ks-native-kicker">v1.17.0 · Native audio development preview</p><h1>Soundtrack Lab</h1><p>Test the original soundtrack, transitions and countdown cues. This page is independent of live shows.</p></div>
  <audio ref={audio} preload="none" onEnded={ended} onTimeUpdate={()=>setPosition(audio.current?.currentTime??0)} onPause={()=>setPlaying(false)} onPlaying={()=>setPlaying(true)} onError={()=>{setPlaying(false);setMessage('Audio could not be loaded. Check the asset upload.');}}/>
  <div className="ks-native-workspace"><section className="ks-native-panel"><div className="ks-native-now">{track.art&&<img src={track.art} alt={`${track.title} cover`}/>}<div><p className="ks-native-kicker">{playing?'Now playing':'Selected track'}</p><h2>{track.title}</h2><p role="status">{message} · {Math.floor(position)} / {Math.round(track.duration)} sec</p>{remaining!==null&&<div className="ks-native-timer" aria-label="Preview countdown">{remaining===0?'Time’s up':remaining}<small>{remaining===0?' Audio may continue into its ending.':' seconds remaining'}</small></div>}</div></div>
   <div className="ks-native-progress" role="progressbar" aria-label="Audio progress" aria-valuenow={Math.min(100,Math.round(position/track.duration*100))}><span style={{width:`${Math.min(100,position/track.duration*100)}%`}}/></div>
   <div className="ks-native-actions">{track.countdownSeconds===undefined||(!playing&&deadline.current===null)?<button onClick={()=>void toggle()}>{playing?'Pause':'Play'}</button>:null}{track.kind==='genre'?<button onClick={()=>selectGenre(nextGenre(track.id))}>Next song</button>:<button onClick={finishCue}>End cue / resume music</button>}<button onClick={stop}>Stop audio</button><button onClick={()=>setHidden(v=>!v)}>{hidden?'Show library':'Hide library'}</button></div>
   <label className="ks-native-control">Volume <input type="range" min="0" max="1" step="0.05" value={volume} onChange={e=>{const value=Number(e.target.value);setVolume(value);if(audio.current)audio.current.volume=value;}}/></label>
   <label className="ks-native-control"><input type="checkbox" checked={autoNext} onChange={e=>setAutoNext(e.target.checked)}/> Automatically play next genre track</label>
  </section>
  {!hidden&&<div className="ks-native-library"><section><h2>Genre soundtracks</h2><div className="ks-native-grid">{GENRE_TRACKS.map(t=><button className="ks-native-track" key={t.id} aria-pressed={track.id===t.id} onClick={()=>selectGenre(t)}><img src={t.art} alt="" loading="lazy"/><strong>{t.title}</strong><small>{Math.floor(Math.round(t.duration)/60)}:{String(Math.round(t.duration)%60).padStart(2,'0')}</small></button>)}</div></section>
  <section><h2>Signature themes and countdown cues</h2><p>Start a cue while a genre track is playing. The genre track should resume at its previous position when the cue ends, or when you select End cue. The preview timer is independent of the audio duration.</p><div className="ks-native-cues">{SHOW_CUES.map(t=><button key={t.id} onClick={()=>selectCue(t)} aria-pressed={t.id===track.id}><strong>{t.title}</strong><small>{t.duration.toFixed(2)} sec audio{t.countdownSeconds?` · ${t.countdownSeconds} sec timer`:''}</small></button>)}</div></section>
  <section><h2>Artwork awaiting tracks</h2><div className="ks-native-grid">{UNRELEASED_ART.map(a=><div className="ks-native-track ks-native-pending" key={a.title}><img src={a.art} alt="" loading="lazy"/><strong>{a.title}</strong><small>Not playable yet</small></div>)}</div></section></div>}
  </div><p className="ks-native-note">Lab only. Playback starts on this device after a tap; shared requests, host permissions, server-clock synchronization and TV ownership are not connected yet. Some mobile devices use hardware volume controls.</p>
 </div></div>;
}
