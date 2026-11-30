'use client';
import {Check,Timer} from 'lucide-react';
import {TIMING_PRESETS,type TimingPreset} from '@/lib/timing';
export default function TimerPresets({value,onChange,disabled=false}:{value:TimingPreset;onChange:(preset:TimingPreset)=>void;disabled?:boolean}){
 return <fieldset className="ks161-timers"><legend>Question timers</legend><p>Choose the pace of your show.</p>{(['standard','extended'] as const).map(id=>{const p=TIMING_PRESETS[id];return <button key={id} type="button" aria-pressed={value===id} className={'ks161-timer'+(value===id?' selected':'')} disabled={disabled} onClick={()=>onChange(id)}><span className="ks161-timer-title"><Timer size={20}/><strong>{id==='standard'?'Standard Time':'Extended Time'}</strong>{value===id&&<Check size={19}/>}</span><span className="ks161-timer-values"><span><b>{p.answerSeconds}s</b> Regular questions</span><span><b>{p.finalSeconds}s</b> Final Word (final question)</span></span></button>;})}</fieldset>;
}
