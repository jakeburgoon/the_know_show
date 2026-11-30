import {isCorrectForQuestion} from './answer-matching';
import type {QuestionImage} from './questions';
export type PlaytestEntry={key:string;id:string;kind:'regular'|'final';categoryId:string;categoryName:string;level:number|null;prompt:string;answer:string;aliases:string[];distractors:string[];hintText:string[];enabled:boolean;finalEligible?:boolean;topicPreview?:string;image?:QuestionImage;libraryRevision:number};
export function eligibleForPlaytest(q:PlaytestEntry){return q.enabled&&(q.kind==='regular'||q.finalEligible!==false);}
export function shuffleForPlaytest<T>(items:readonly T[],random:()=>number=Math.random):T[]{const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
export function playtestSelection(entries:PlaytestEntry[],{keys,category,kind,level,count}:{keys:string[];category:string;kind:'regular'|'final';level:string;count:number},random:()=>number=Math.random){
 const eligible=entries.filter(eligibleForPlaytest);
 if(keys.length){const unique=[...new Set(keys)];const selected=unique.map(key=>eligible.find(q=>q.key===key));if(selected.some(q=>!q))throw Error('A selected question is no longer enabled or eligible. Refresh the library.');return selected as PlaytestEntry[];}
 return shuffleForPlaytest(eligible.filter(q=>q.kind===kind&&(category==='all'||q.categoryId===category)&&(kind==='final'||level==='all'||q.level===Number(level))),random).slice(0,count);
}
export const playtestBase=(level:number|null,round:1|2)=>(([100,300,500][(level??1)-1])??100)*round;
// Same speed formula used by individual live-game scoring.
export function individualCorrectPoints(base:number,elapsedMs:number,durationMs:number,choices:boolean,doubleTake:boolean){const bonus=durationMs?Math.round(base*(choices ? 0.10 : 0.25)*Math.max(0,1-Math.max(0,elapsedMs)/durationMs)/5)*5:0;return base*(doubleTake?2:1)+bonus;}
export function playtestResult(q:PlaytestEntry,answer:string,config:{base:number;elapsedMs:number;durationMs:number;choices:boolean;doubleTake:boolean;wager:number}){
 const correct=!!answer.trim()&&isCorrectForQuestion(answer,q);return {correct,points:q.kind==='final'?(correct?config.wager:-config.wager):correct?individualCorrectPoints(config.base,config.elapsedMs,config.durationMs,config.choices,config.doubleTake):0};
}
