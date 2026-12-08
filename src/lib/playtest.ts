import type {Interaction} from './structured-response';
import type {FinalPuzzle} from './final-puzzle';
import {isCorrectForQuestion} from './answer-matching';
import type {QuestionImage} from './questions';
export type PlaytestEntry={interaction?:Interaction;puzzle?:FinalPuzzle;key:string;id:string;kind:'regular'|'final';categoryId:string;categoryName:string;level:number|null;prompt:string;answer:string;aliases:string[];distractors:string[];hintText:string[];enabled:boolean;finalEligible?:boolean;topicPreview?:string;image?:QuestionImage;libraryRevision:number};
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
/** Recall is a fixed percentage of base; speed and Double Take are separate. */
export const RECALL_BONUS_RATE=0.10;
export function recallScoring(base:number,elapsedMs:number,durationMs:number,choices:boolean,doubleTake:boolean){
 const recallBonus=choices?0:Math.round(base*RECALL_BONUS_RATE);
 const fraction=durationMs>0?Math.max(0,elapsedMs)/durationMs:1;
 const rate=fraction<1/3?0.10:fraction<2/3?0.05:0;
 const speedBonus=Math.round(base*rate*(choices?0.5:1));
 const awardedBase=base*(doubleTake?2:1);
 return {awardedBase,recallBonus,speedBonus,points:awardedBase+recallBonus+speedBonus};
}
export function playtestResult(q:PlaytestEntry,answer:string,config:{base:number;elapsedMs:number;durationMs:number;choices:boolean;doubleTake:boolean;wager:number;recall?:boolean}){
 const correct=!!answer.trim()&&isCorrectForQuestion(answer,q);return {correct,points:q.kind==='final'?(correct?config.wager:-config.wager):correct?(config.recall?recallScoring(config.base,config.elapsedMs,config.durationMs,config.choices,config.doubleTake).points:individualCorrectPoints(config.base,config.elapsedMs,config.durationMs,config.choices,config.doubleTake)):0};
}

export const PLAYTEST_LEVELS=[1,2,3] as const;
export type PlaytestSlot={categoryId:string;level:number;question:PlaytestEntry};
export const playtestSlotKey=(categoryId:string,level:number)=>`${categoryId}:${level}`;
/** Build a small board from the current published snapshot, not from stale editor records. */
export function buildPlaytestBoard(entries:PlaytestEntry[],categoryIds:string[],overrides:Record<string,string>,random:()=>number=Math.random):PlaytestSlot[]{
 if(categoryIds.length<1||categoryIds.length>4||new Set(categoryIds).size!==categoryIds.length)throw Error('Select one to four distinct categories.');
 const eligible=entries.filter(q=>q.kind==='regular'&&eligibleForPlaytest(q));
 return categoryIds.flatMap(categoryId=>PLAYTEST_LEVELS.map(level=>{
  const pool=eligible.filter(q=>q.categoryId===categoryId&&q.level===level),key=playtestSlotKey(categoryId,level),override=overrides[key];
  if(!pool.length)throw Error(`No enabled level ${level} question in ${categoryId}.`);
  const question=override?pool.find(q=>q.key===override):shuffleForPlaytest(pool,random)[0];
  if(!question)throw Error('A selected board question is no longer eligible for its slot. Refresh your selections.');
  return {categoryId,level,question};
 }));
}
export function recentlyRevisedQuestions(entries:PlaytestEntry[],kind:'regular'|'final',limit=24){
 return entries.filter(q=>q.kind===kind&&eligibleForPlaytest(q)&&q.libraryRevision>0).sort((a,b)=>b.libraryRevision-a.libraryRevision).slice(0,limit);
}
