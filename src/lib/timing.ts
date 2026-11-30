export const TIMING_PRESETS={standard:{answerSeconds:20,finalSeconds:45},extended:{answerSeconds:30,finalSeconds:60}} as const;
export type TimingPreset=keyof typeof TIMING_PRESETS;
export type TimingPair={answerSeconds:number;finalSeconds:number};
export function timingPreset(settings:TimingPair):TimingPreset{return settings.answerSeconds===30&&settings.finalSeconds===60?'extended':'standard';}
export function validTimingPair(settings:TimingPair):boolean{return Object.values(TIMING_PRESETS).some(p=>p.answerSeconds===settings.answerSeconds&&p.finalSeconds===settings.finalSeconds);}

// Shared server deadlines and client reveal phases (milliseconds).
export const RESULT_TIMING={regular:{answer:4000,standings:2000,afterReview:4000},final:{answer:7000,standings:3000,afterReview:7000}} as const;
export function resultDuration(final=false):number{const t=final?RESULT_TIMING.final:RESULT_TIMING.regular;return t.answer+t.standings;}

// The preview is outside the answer clock and speed-bonus window.
export const CATEGORY_PREVIEW_MS=2500;
export const QUESTION_PREVIEW_MS=3000;
