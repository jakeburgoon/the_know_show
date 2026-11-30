export const TIMING_PRESETS={standard:{answerSeconds:20,finalSeconds:45},extended:{answerSeconds:30,finalSeconds:60}} as const;
export type TimingPreset=keyof typeof TIMING_PRESETS;
export type TimingPair={answerSeconds:number;finalSeconds:number};
export function timingPreset(settings:TimingPair):TimingPreset{return settings.answerSeconds===30&&settings.finalSeconds===60?'extended':'standard';}
export function validTimingPair(settings:TimingPair):boolean{return Object.values(TIMING_PRESETS).some(p=>p.answerSeconds===settings.answerSeconds&&p.finalSeconds===settings.finalSeconds);}
