import {publicInteraction,gradeInteraction,interactionDuration} from './structured-response';
import {chooseAvatar,isAvatarId,type AvatarId} from './avatars';
import {FINAL_LETTER_PRICE,finalLetterLimit,finalLetterSequence,maskPuzzle} from './final-puzzle';
import {initialAudio,publicAudio,validMusic,isGenre,genreId,setAudioTrack,shuffledGenres,type CountdownMode,type GenreId,type RoomAudio,type MusicAction,type CountdownCue} from './room-soundtrack';
import {mutateMusic,activeAudioCue,regularAudioDeadline} from './room-soundtrack-server';
import { randomInt, randomUUID, createHash } from 'node:crypto';
import { CATEGORIES, CATEGORY_FINALS, currentCatalog, getFinalQuestion, availableCategories, getQuestion, type Category, type FinalQuestion, type Question } from './questions';
import {auditSelection,seenCount,type SelectionAudit} from './exposure';
import {normalize,isCorrect,isCorrectForQuestion} from './answer-matching';
import {individualCorrectPoints,recallScoring,RECALL_BONUS_RATE} from './playtest';
import {AGE_SUPPORT,isAgeBand,isAdultAgeBand,type AgeBand} from './age-support';
export {isCorrect,isCorrectForQuestion} from './answer-matching';
import {TIMING_PRESETS,timingPreset,validTimingPair,RESULT_TIMING,resultDuration,CATEGORY_PREVIEW_MS,QUESTION_PREVIEW_MS} from './timing';

export const MAX_SEATS=16;
export const MAX_TEAMS=8;
export const MAX_FEATURED_CATEGORIES=4;
export const seatLimit=(mode:Mode)=>mode==='teams'?MAX_TEAMS:MAX_SEATS;
export const DRAFT_POOL_SIZE=8;
export const FINAL_HINT_PRICE=500;
export const REFINEMENT6_FINAL_HINT_PRICE=1000;
const finalHintPrice=(s:GameState)=>(s.settings.presentations||(s.final&&getFinalQuestion(s.final.id)?.puzzle))?REFINEMENT6_FINAL_HINT_PRICE:FINAL_HINT_PRICE;
export const MAX_FINAL_HINTS=2;
export type RegularHintKind='options'|'fifty-fifty';
export type RegularHintPurchases={options?:true;fiftyFifty?:true};
export const regularHintPrice=(points:number)=>points/4;
export const ROUND_NAMES=['Round 1','Round 2'] as const;
export const ROUND_VALUES=[[100,300,500],[200,600,1000]] as const;
export type Phase='lobby'|'draft'|'board'|'intro'|'question'|'results'|'final-vote'|'final-wager'|'final-question'|'final-results'|'finished'|'closed';
export type Mode='individual'|'teams';
export type MusicStyle=GenreId|'jazz'|'indie'|'retro'|'game'|'bluegrass'|'cinematic'|'off'|'surprise';
export type DisplayMode='tv'|'phones';
export type ChoiceAccess='off'|'all'|'medium-hard'|'hard';
export type AnswerStyle='written'|'choices'|'mixed'|'individual'|'recall';
export function isChoiceAccess(v:unknown):v is ChoiceAccess{return typeof v==='string'&&['off','all','medium-hard','hard'].includes(v);}
export function defaultChoiceAccess(s:Settings):ChoiceAccess{return s.answerStyle==='choices'?'all':s.answerStyle==='mixed'?(s.mixedAccess??'hard'):'off';}
export type Settings={unifiedChoices?:boolean;mode:Mode;answerSeconds:number;finalSeconds:number;normalHints:number;music:MusicStyle;arrangement:0|1;effects:boolean;displayMode?:DisplayMode;answerStyle?:AnswerStyle;mixedAccess?:'hard'|'medium-hard';answerFormatConfigured?:boolean;playerMusic?:boolean;countdownMusic?:CountdownMode;presentations?:boolean;showInstructions?:boolean;allowedGenres?:GenreId[]};
export type Player={id:string;name:string;avatarId?:AvatarId;age?:number;ageBand?:AgeBand;score:number;hintsRemaining:number;bonusHints:number;bonusTimeSeconds:number;choiceAccess?:ChoiceAccess;requestedChoiceAccess?:ChoiceAccess;pendingChoiceAccess?:ChoiceAccess;joinedAt:number;doubleTakesRemaining:number};
export type Submission={answer:string;at:number;correct:boolean;points:number;doubleTake:boolean;hintUsed:boolean;answerFormat?:'written'|'choices';assistance?:'written'|'provided-options'|'purchased-options'|'fifty-fifty';optionsPurchased?:boolean;fiftyFiftyPurchased?:boolean;responseMs?:number;initialCorrect?:boolean;overturned?:boolean;optionIndex?:number;recallBonus?:number;speedBonus?:number;baseAward?:number};
export type ActiveQuestion={unifiedChoices?:boolean;hintPurchases?:Record<string,RegularHintPurchases>;choiceSnapshot?:Record<string,ChoiceAccess>;drafts?:Record<string,{answer:string;doubleTake:boolean}>;key:string;questionId:string;introUntilAt:number;previewStartsAt?:number;startedAt?:number;deadlineAt?:number;answers:Record<string,Submission>;hintUsers:string[];turnId?:string;stealId?:string;stealTurn?:boolean};
export type Resolution={previousRanks?:Record<string,number>;audioTail?:CountdownCue;hintPurchases?:Record<string,RegularHintPurchases>;reviewedIds?:string[];resumePhase?:'board'|'draft'|'final-wager';feedbackPauseUntil?:number;round?:0|1;key:string;questionId:string;answer:string;category:string;points:number;answers:Record<string,Submission>;finishedAt:number;endsAt:number;disputeIds:string[];skipped?:boolean;noShow?:boolean;hintUsers?:string[];eligibleSeats?:number;revealedAt?:number};
export type FinalState={letterSequence?:number[];revealedAt?:number;purchasedLetters?:Record<string,number[]>;extraLetterUsed?:Record<string,boolean>;audioTail?:CountdownCue;reviewedIds?:string[];feedbackPauseUntil?:number;drafts?:Record<string,string>;purchasedHints?:Record<string,number>;purchasedHintsUsed?:Record<string,number>;revealedHints?:Record<string,number>;id:string;wagers:Record<string,number>;answers:Record<string,Submission>;startedAt?:number;deadlineAt?:number;endsAt?:number;disputeIds:string[];noShow?:boolean};
export type CategoryVote={round:0|1;id:string;ballots:Record<string,string[]>;totals?:Record<string,number>};
export type Presentation={kind:'opening'|'round2'|'play'|'final'|'final-play';startedAt:number;endsAt:number};
export type FinalVote={options:string[];ballots:Record<string,string>;eligible:string[]};
export type GameState={openingMusicStartedAt?:number;presentation?:Presentation;finalVote?:FinalVote;finishedAt?:number;audio?:RoomAudio;schemaVersion:3;catalogId?:string;id:string;feedbackShowId?:string;createdAt:number;phase:Phase;settings:Settings;players:Player[];round:0|1;selected:[string[],string[]];draftPool:string[];draftIndex:number;categoryVote?:CategoryVote;usedKeys:string[];questionMap:Record<string,string>;chooserIndex:number;active?:ActiveQuestion;resolution?:Resolution;final?:FinalState;pausedAt?:number;announcement?:string;eventLog:string[];recentQuestionIds:string[];recentCategoryIds?:string[];recentCategoryOffers?:string[];hostHistoryId?:string;musicChangedAt?:number;disabledCategoryIds?:string[];hostFeaturedCategories?:string[];selectionAudit?:Record<string,SelectionAudit>;guestHistoryKeys?:Record<string,string>;questionSeenCounts?:Record<string,number>;historyScopeCount?:number;seedHistory?:{recentQuestionIds:string[];recentCategoryIds:string[];recentCategoryOffers:string[]};categoryAudit?:Record<string,{id:string;unseenByLevel:number[];seasonalGuaranteed:boolean;weight:number}[]>};
export type Actor={kind:'host'|'player'|'spectator';id?:string};
export type Action=
 |MusicAction
 |{type:'set-avatar';avatarId:AvatarId}|{type:'skip-presentation'}|{type:'final-vote';optionId:string}|{type:'close-final-vote'}
 |{type:'settings';settings:Partial<Settings>}
 |{type:'choose-music';music:MusicStyle;arrangement:0|1}
 |{type:'player-bonuses';playerId:string;bonusHints?:number;bonusTimeSeconds?:number;choiceAccess?:ChoiceAccess}
 |{type:'request-answer-format';choiceAccess:ChoiceAccess}|{type:'resolve-answer-format';playerId:string;approve:boolean}
 |{type:'player-age-band';playerId:string;ageBand:AgeBand|null}
 |{type:'set-featured-categories';categoryIds:string[]}
 |{type:'start-draft'}|{type:'draft-category';categoryId:string}
 |{type:'category-ballot';voteId:string;categoryIds:string[]}|{type:'close-category-vote';voteId:string}
 |{type:'open-question';key:string}|{type:'submit-answer';answer:string;doubleTake?:boolean;key?:string}
 |{type:'save-draft';answer:string;scope:'question'|'final';doubleTake?:boolean;draftContext?:string}
 |{type:'hint';kind:RegularHintKind;key:string}|{type:'pass'}
 |{type:'dispute';questionId?:string}|{type:'feedback-pause';questionId:string}|{type:'resolve-dispute';playerId:string;correct:boolean;questionId?:string}|{type:'dismiss-dispute';playerId:string;questionId?:string}|{type:'skip-question'}
 |{type:'pause'}|{type:'adjust-score';playerId:string;delta:number}
 |{type:'start-final'}|{type:'buy-final-hint'}|{type:'buy-final-letter'}|{type:'set-final-hints';count:number}|{type:'final-hint'}|{type:'wager';amount:number}|{type:'final-answer';answer:string}|{type:'finish'}|{type:'new-game'}|{type:'close-show'};
export class GameError extends Error {constructor(message:string){super(message);this.name='GameError';}}
function assert(x:unknown,message:string):asserts x {if(!x)throw new GameError(message);}
const log=(s:GameState,m:string)=>{s.announcement=m;s.eventLog=[m,...s.eventLog].slice(0,30);};
const shuffle=<T,>(a:readonly T[])=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=randomInt(i+1);[b[i],b[j]]=[b[j],b[i]];}return b;};
function player(s:GameState,a:Actor):Player {assert(a.kind==='player'&&a.id,'Join the show to play.');const p=s.players.find(x=>x.id===a.id);assert(p,'Player is not in this room.');return p;}
const host=(a:Actor)=>assert(a.kind==='host','Only the host may do that.');
const currentPlayer=(s:GameState)=>s.players[s.chooserIndex % s.players.length];
const roundPoints=(s:GameState,key:string)=>ROUND_VALUES[s.round][Number(key.split(':')[1])]||0;
export function choicesEnabled(access:ChoiceAccess|undefined,level:number):boolean {
 return access==='all'||(access==='medium-hard'&&level>=1)||(access==='hard'&&level>=2);
}
function structuredView(q:Question,p:Player){return publicInteraction(q.interaction!,options=>options.sort((a,b)=>createHash('sha256').update(`${q.id}:${p.id}:${a}`).digest('hex').localeCompare(createHash('sha256').update(`${q.id}:${p.id}:${b}`).digest('hex'))),q.id);}
function activeChoices(a:ActiveQuestion,p:Player){if(getQuestion(a.questionId)?.interaction)return false;return !!a.unifiedChoices||!!a.hintPurchases?.[p.id]?.options||choicesEnabled(a.choiceSnapshot?.[p.id]??p.choiceAccess,Number(a.key.split(':')[1]));}
function answerOptions(answer:string,distractors:string[]|undefined,questionId:string,playerId:string):string[]{
 // All choices are server-authorized and ordered deterministically per player,
 // so polling or switching tabs cannot reshuffle an active question.
 const options=[answer,...(distractors??[])];
 assert(options.length===4&&new Set(options.map(x=>normalize(x))).size===4,'This question needs four distinct answer choices.');
 return options.sort((a,b)=>createHash('sha256').update(`${questionId}:${playerId}:${a}`).digest('hex').localeCompare(createHash('sha256').update(`${questionId}:${playerId}:${b}`).digest('hex')));
}
function visibleOptions(a:ActiveQuestion,p:Player,q:NonNullable<ReturnType<typeof getQuestion>>){
 const options=answerOptions(q.answer,q.distractors,q.id,p.id);
 if(!a.hintPurchases?.[p.id]?.fiftyFifty)return options;
 const keep=(q.distractors??[])[createHash('sha256').update(`fifty-fifty:${q.id}:${p.id}`).digest().readUInt32BE(0)%3];
 return options.filter(x=>x===q.answer||x===keep);
}
export function defaultSettings():Settings{return {mode:'individual',answerSeconds:20,finalSeconds:45,normalHints:3,music:'jazz',arrangement:0,effects:false,displayMode:'phones',answerStyle:'choices',playerMusic:true,countdownMusic:'hard'};}
// Most-recent-last histories; reselecting a category moves it to the back of the queue.
function rememberRecent(history:readonly string[], values:readonly string[], limit:number):string[]{
 const known=new Set(values);return [...history.filter(id=>!known.has(id)),...values].slice(-limit);
}
export const QUESTION_HISTORY_LIMIT=CATEGORIES.reduce((total,c)=>total+Object.values(c.questionsByLevel).reduce((n,level)=>n+level.length,0),0)+CATEGORY_FINALS.length;
export const historyLimit=()=>Math.max(QUESTION_HISTORY_LIMIT,currentCatalog().questionLookup.size+currentCatalog().data.finals.length);
export function makeGame(recentQuestionIds:string[]=[],recentCategoryIds:string[]=[],recentCategoryOffers:string[]=[],hostHistoryId?:string):GameState{
 const valid=new Set(currentCatalog().categories.map(c=>c.id));
 return {schemaVersion:3,id:randomUUID(),feedbackShowId:randomUUID(),createdAt:Date.now(),phase:'lobby',settings:defaultSettings(),players:[],round:0,selected:[[],[]],draftPool:[],draftIndex:0,usedKeys:[],questionMap:{},chooserIndex:0,eventLog:[],
  recentQuestionIds:recentQuestionIds.filter(x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{1,160}$/.test(x)).slice(-historyLimit()),
  recentCategoryIds:recentCategoryIds.filter(id=>typeof id==='string'&&valid.has(id)).slice(-CATEGORIES.length),
  recentCategoryOffers:recentCategoryOffers.filter(id=>typeof id==='string'&&valid.has(id)).slice(-CATEGORIES.length),
  hostHistoryId:hostHistoryId&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(hostHistoryId)?hostHistoryId:undefined};
}
export function joinGame(original:GameState,name:string,age?:number,now=Date.now(),preference?:unknown,avatarId?:unknown) {
 assert(original.phase==='lobby','The show has already started.');assert(original.players.length<seatLimit(original.settings.mode),'The room is full.');
 const n=String(name||'').trim().replace(/\s+/g,' ').slice(0,28);assert(n.length>=2,'Enter a name of at least two characters.');
 assert(!original.players.some(p=>p.name.toLowerCase()===n.toLowerCase()),'That name is already in use.');
 const s=structuredClone(original);const p:Player={id:randomUUID(),name:n,avatarId:chooseAvatar(s.players.map(p=>p.avatarId),avatarId),score:0,hintsRemaining:s.settings.normalHints,bonusHints:0,bonusTimeSeconds:0,choiceAccess:s.settings.answerStyle==='individual'&&isChoiceAccess(preference)?preference:defaultChoiceAccess(s.settings),requestedChoiceAccess:s.settings.answerStyle==='individual'&&isChoiceAccess(preference)?preference:undefined,joinedAt:now,doubleTakesRemaining:1};s.players.push(p);log(s,`${n} joined the show.`);return {state:s,player:p};
}
/** A previously played or offered category remains possible: these weights
 * merely make more familiar/recently seen categories less likely to be offered.
 * We also protect the available question variety at each difficulty level. */
function categoryDraftWeight(s:GameState,c:Category):number {
 const played=s.recentCategoryIds??[],offered=s.recentCategoryOffers??[];
 const playedAt=played.indexOf(c.id),offeredAt=offered.indexOf(c.id);
 let weight=1;
 if(playedAt!==-1){
  const stepsSince=played.length-1-playedAt;
  // Newly played: 25% weight; gradually recovers to 75% after ten other plays.
  weight*=0.25+0.50*Math.min(1,stepsSince/10);
 }
 if(offeredAt!==-1){
  const stepsSince=offered.length-1-offeredAt;
  // Merely appearing as a choice also cools a category down, but less strongly.
  weight*=0.70+0.28*Math.min(1,stepsSince/10);
 }
 const seen=new Set(s.recentQuestionIds);
 const questionLevels=[1,2,3].map(level=>c.questionsByLevel[String(level)]??[]);
 const remaining=questionLevels.reduce((count,questions)=>count+questions.filter(q=>!seen.has(q.id)).length,0);
 const total=questionLevels.reduce((count,questions)=>count+questions.length,0);
 // Categories with exhausted questions can return eventually, but have low odds.
 weight*=0.20+0.80*Math.pow(total?remaining/total:0,1.2);
 return Math.max(0.01,weight);
}
/** Sample without replacement, using cryptographic random draws for each offer. */
function weightedSample<T>(items:readonly T[],count:number,weight:(item:T)=>number):T[]{
 const available=[...items],result:T[]=[];
 while(available.length&&result.length<count){
  const weights=available.map(item=>Math.max(0.0001,weight(item)));
  const sum=weights.reduce((a,b)=>a+b,0);
  let target=(randomInt(1_000_000_000)/1_000_000_000)*sum;
  let index=weights.length-1;
  for(let i=0;i<weights.length;i++){target-=weights[i];if(target<0){index=i;break;}}
  result.push(available.splice(index,1)[0]);
 }
 return result;
}
function featureEligible(s:GameState,now:number){
 return availableCategories(new Date(now)).filter(c=>!s.disabledCategoryIds?.includes(c.id)&&[1,2,3].every(n=>(c.questionsByLevel[String(n)]??[]).length>=4));
}
function featuredForRound(s:GameState,round:0|1=s.round){return (s.hostFeaturedCategories??[]).filter((_,i)=>i%2===round);}
function pickPool(s:GameState,now:number){
 const alreadySelected=new Set([...s.selected[0],...s.selected[1]]);
 // Reserve later host picks so they cannot be offered/selected in Round 1.
 const reserved=new Set(s.round===0?featuredForRound(s,1):[]);
 const currentFeatures=new Set(featuredForRound(s));
 // Host picks were validated at show start. Honor them if a show crosses a seasonal date boundary.
 const eligibleIds=new Set(featureEligible(s,now).map(c=>c.id));
 const allowed=currentCatalog().categories.filter(c=>(eligibleIds.has(c.id)||currentFeatures.has(c.id)&&!s.disabledCategoryIds?.includes(c.id))&&!alreadySelected.has(c.id)&&!reserved.has(c.id));
 const total=Math.min(allowed.length,DRAFT_POOL_SIZE);
 const featured=allowed.filter(c=>currentFeatures.has(c.id));
 const seasonal=allowed.filter(c=>c.activeMonths?.length&&!currentFeatures.has(c.id));
 const weight=(c:Category)=>categoryDraftWeight(s,c);
 // Reserve one weighted seasonal offer if available. All other eligible
 // categories, including the remaining seasonal ones, compete for the rest.
 // Sampling without replacement prevents duplicate offers; no seasonal cap.
 const seen=new Set(s.recentQuestionIds);
 const fullFresh=(c:Category)=>[1,2,3].every(level=>c.questionsByLevel[String(level)].some(q=>!seen.has(q.id)));
 const freshSeasonal=seasonal.filter(fullFresh);
 const seasonalPick=featured.some(c=>c.activeMonths?.length)?[]:seasonal.length?weightedSample(freshSeasonal.length?freshSeasonal:seasonal,1,weight):[];
 const guaranteed=[...featured,...seasonalPick];
 const remaining=allowed.filter(c=>!guaranteed.some(g=>g.id===c.id));
 const fresh=remaining.filter(fullFresh),fallback=remaining.filter(c=>!fullFresh(c));
 const first=weightedSample(fresh,total-guaranteed.length,weight);
 const otherPicks=[...first];
 const freshLevels=(c:Category)=>[1,2,3].filter(level=>c.questionsByLevel[String(level)].some(q=>!seen.has(q.id))).length;
 for(const n of [2,1,0])otherPicks.push(...weightedSample(fallback.filter(c=>freshLevels(c)===n),total-guaranteed.length-otherPicks.length,weight));
 const offered=[...guaranteed,...otherPicks];
 (s.categoryAudit??={})[String(s.round+1)]=offered.map(c=>({id:c.id,unseenByLevel:[1,2,3].map(n=>c.questionsByLevel[String(n)].filter(q=>!seen.has(q.id)).length),seasonalGuaranteed:c.id===seasonalPick[0]?.id||Boolean(c.activeMonths?.length&&currentFeatures.has(c.id)),weight:weight(c)}));
 return offered.map(c=>c.id);
}
function goDraft(s:GameState,now:number){
 s.players.forEach(p=>p.doubleTakesRemaining=1);s.phase='draft';s.draftIndex=0;s.draftPool=pickPool(s,now);
 s.recentCategoryOffers=rememberRecent(s.recentCategoryOffers??[],s.draftPool,CATEGORIES.length);
 s.categoryVote=s.settings.mode==='individual'&&s.players.length>8?{round:s.round,id:randomUUID(),ballots:{}}:undefined;
 s.active=undefined;log(s,s.categoryVote?`Vote for up to four categories for ${ROUND_NAMES[s.round]}.`:`Select four categories for ${ROUND_NAMES[s.round]}.`);
}
function nextQuestionChoices(s:GameState){
 const taken=new Set<string>(Object.values(s.questionMap));
 const previous=new Set(s.recentQuestionIds);
 const recentAnswers=new Set(s.recentQuestionIds.slice(-120).map(id=>getQuestion(id)?.answer.toLowerCase().trim()).filter(Boolean));
 for(const id of s.selected[s.round])for(let level=0;level<3;level++){
   const key=`${id}:${level}`,c=currentCatalog().categoryLookup.get(id)!;
   const eligible=shuffle(c.questionsByLevel[String(level+1)]);
   // Prefer unseen questions; if exhausted, choose the oldest previously played question.
   const fresh=eligible.filter(q=>!previous.has(q.id)&&!taken.has(q.id));
   // Prefer an unseen question whose answer has not just appeared under another category.
   const chosen=fresh.find(q=>!recentAnswers.has(q.answer.toLowerCase().trim()))??fresh[0]
     ??eligible.filter(q=>!taken.has(q.id)).sort((a,b)=>seenCount(s,a.id)-seenCount(s,b.id)||s.recentQuestionIds.indexOf(a.id)-s.recentQuestionIds.indexOf(b.id))[0];
   assert(chosen,`No available question for ${c.name} level ${level+1}.`);
   s.questionMap[key]=chosen.id;taken.add(chosen.id);(s.selectionAudit??={})[chosen.id]=auditSelection(s,chosen.id,eligible);
 }
}
/** A no-show is only earned by a complete set of *incorrect attempts*.
 * Blank answers, timeouts, and host-skipped questions are not a no-show.
 * This also works for two-team questions where both teams actually answered.
 */
function everyoneMissed(s:GameState,answers:Record<string,Submission>):boolean {
 return s.players.length>=2&&s.players.every(p=>{
  const submission=answers[p.id];
  return Boolean(submission&&!submission.correct&&submission.points<=0&&submission.answer.trim()&&submission.answer!=='(no answer)');
 });
}
function closeQuestion(s:GameState,now:number,skipped=false){
 const a=s.active!;const q=getQuestion(a.questionId)!;
 const noShow=!skipped&&everyoneMissed(s,a.answers);
 const deadline=regularAudioDeadline(s);const audioTail=!skipped&&deadline!==undefined&&now>=deadline?activeAudioCue(s):undefined;
 const resolution:Resolution={previousRanks:Object.fromEntries(s.players.map(p=>[p.id,1+s.players.filter(o=>o.score>p.score).length])),audioTail,key:a.key,questionId:a.questionId,answer:q.answer,category:currentCatalog().categoryLookup.get(q.categoryId)!.name,
   points:roundPoints(s,a.key),round:s.round,answers:a.answers,finishedAt:now,endsAt:now+resultDuration()+(s.settings.presentations?1000:0),disputeIds:[],skipped,noShow,revealedAt:a.startedAt??now,hintUsers:[...a.hintUsers],hintPurchases:a.hintPurchases,eligibleSeats:s.settings.mode==='teams'?Math.max(1,new Set([a.turnId,a.stealId].filter(Boolean)).size):s.players.length};
 for(const [id,submission] of Object.entries(a.answers)){const p=s.players.find(x=>x.id===id);if(p)p.score+=submission.points;}
 s.usedKeys.push(a.key);s.recentQuestionIds=[...s.recentQuestionIds.filter(id=>id!==q.id),q.id].slice(-historyLimit());s.resolution=resolution;s.active=undefined;s.phase='results';s.chooserIndex++;
 log(s,skipped?'Question skipped.':`The answer is ${q.answer}.`);
}
function correctPoints(s:GameState,a:ActiveQuestion,p:Player,at:number,doubleTake=false){
 const base=roundPoints(s,a.key);
 if(s.settings.unifiedChoices){const award=(s.settings.mode==='teams'&&a.stealTurn?Math.floor(base/2):base)*(doubleTake?2:1);if(a.hintPurchases?.[p.id]?.fiftyFifty)return Math.round(award/2);return s.settings.mode==='teams'?award:recallScoring(base,Math.max(0,at-(a.startedAt??at)),s.settings.answerSeconds*1000,true,doubleTake).points;}
 if(s.settings.mode==='teams'){const award=a.stealTurn?Math.floor(base/2):base;return award+(s.settings.answerStyle==='recall'&&!activeChoices(a,p)?Math.round(award*RECALL_BONUS_RATE):0);}
 const duration=s.settings.answerSeconds*1000;
 const elapsed=Math.max(0,at-(a.startedAt??at));
 const hasChoices=activeChoices(a,p);
 if(s.settings.answerStyle==='recall')return recallScoring(base,elapsed,duration,hasChoices,doubleTake).points;
 return individualCorrectPoints(base,elapsed,duration,hasChoices,doubleTake);
}
function storeSubmission(s:GameState,p:Player,answer:string,now:number,useDoubleTake=false){
 const a=s.active!,q=getQuestion(a.questionId)!;
 assert(answer.length>0&&answer.length<=200,'Enter an answer (up to 200 characters).');
 assert(!a.answers[p.id],'You already submitted an answer.');
 if(q.interaction){
   let result:ReturnType<typeof gradeInteraction>;try{result=gradeInteraction(q.interaction,structuredView(q,p),answer);}catch{throw new GameError('Submit a valid complete response.');}
   if(useDoubleTake){assert(s.settings.mode==='individual'&&p.doubleTakesRemaining>0,'No Double Takes remaining.');p.doubleTakesRemaining--;}
   const base=roundPoints(s,a.key),award=(s.settings.mode==='teams'&&a.stealTurn?Math.floor(base/2):base)*(useDoubleTake?2:1);
   a.answers[p.id]={answer:result.display,at:now,correct:result.correct,points:Math.round(award*result.fraction),baseAward:award,doubleTake:useDoubleTake,hintUsed:false,answerFormat:'choices',assistance:'provided-options',responseMs:Math.max(0,now-(a.startedAt??now)),initialCorrect:result.correct};
   if(s.settings.mode==='teams'){if(result.fraction>0||a.stealTurn||s.players.length<2)closeQuestion(s,now);else nextSteal(s,now);}else if(s.players.every(pl=>a.answers[pl.id]))closeQuestion(s,now);
   return;
 }
 const usesChoices=activeChoices(a,p);
 if(usesChoices)assert(visibleOptions(a,p,q).some(choice=>choice===answer),'Choose one of the displayed answers.');
 const purchases=a.hintPurchases?.[p.id];
 const correct=isCorrectForQuestion(answer,q);
 if(useDoubleTake){assert(s.settings.mode==='individual'&&p.doubleTakesRemaining>0,'No Double Takes remaining.');p.doubleTakesRemaining--;}
 const points=correct?correctPoints(s,a,p,now,useDoubleTake):0;
 const base=roundPoints(s,a.key),teamBase=a.stealTurn?Math.floor(base/2):base;
 const bonuses=s.settings.unifiedChoices&&correct?{recallBonus:0,speedBonus:s.settings.mode==='teams'||purchases?.fiftyFifty?0:recallScoring(base,now-(a.startedAt??now),s.settings.answerSeconds*1000,true,useDoubleTake).speedBonus}:s.settings.answerStyle==='recall'&&correct?(s.settings.mode==='teams'?{recallBonus:usesChoices?0:Math.round(teamBase*RECALL_BONUS_RATE),speedBonus:0}:recallScoring(base,now-(a.startedAt??now),s.settings.answerSeconds*1000,usesChoices,useDoubleTake)):undefined;
 a.answers[p.id]={answer,at:now,correct,points,baseAward:s.settings.unifiedChoices?Math.round((s.settings.mode==='teams'?teamBase:base)*(useDoubleTake?2:1)*(purchases?.fiftyFifty?0.5:1)):s.settings.answerStyle==='recall'?(s.settings.mode==='teams'?teamBase:base*(useDoubleTake?2:1)):undefined,recallBonus:bonuses?.recallBonus,speedBonus:bonuses?.speedBonus,doubleTake:useDoubleTake,hintUsed:a.hintUsers.includes(p.id),answerFormat:usesChoices?'choices':'written',assistance:purchases?.fiftyFifty?'fifty-fifty':purchases?.options?'purchased-options':usesChoices?'provided-options':'written',optionsPurchased:!!purchases?.options,fiftyFiftyPurchased:!!purchases?.fiftyFifty,responseMs:Math.max(0,now-(a.startedAt??now)),initialCorrect:correct,optionIndex:usesChoices?[q.answer,...(q.distractors??[])].indexOf(answer):undefined};
 if(s.settings.mode==='teams') {
   if(correct||a.stealTurn||s.players.length<2)closeQuestion(s,now);
   else nextSteal(s,now);
 }else if(s.players.every(pl=>a.answers[pl.id]))closeQuestion(s,now);
}
function nextSteal(s:GameState,now:number){const a=s.active!;a.stealTurn=true;a.stealId=s.players[(s.chooserIndex+1)%s.players.length].id;a.startedAt=now;a.deadlineAt=now+Math.max(10,interactionDuration(getQuestion(a.questionId)?.interaction,s.settings.answerSeconds)+(s.players.find(p=>p.id===a.stealId)?.bonusTimeSeconds||0))*1000;log(s,`${s.players.find(p=>p.id===a.stealId)!.name} has one chance to steal.`);}
/**
 * Draw from the distinct Final Word bank. A Final Word category must NOT
 * appear anywhere on the board in this show. Prefer unused finales, and when
 * those are exhausted rotate back to the least recently used eligible ones.
 * Seasonal categories are eligible only when in season.
 */
export function finalCandidates(s:GameState,now:number){
 const activeIds=new Set(availableCategories(new Date(now)).filter(c=>!s.disabledCategoryIds?.includes(c.id)).map(c=>c.id));
 const currentBoard=new Set([...s.selected[0],...s.selected[1]]);
 return currentCatalog().eligibleFinals.filter(q=>q.categoryId&&activeIds.has(q.categoryId)&&!currentBoard.has(q.categoryId));
}
// A category with more than one equally eligible final does not gain extra lottery tickets.
function chooseFinalCategoryBalanced(questions:FinalQuestion[]){
 const category=shuffle([...new Set(questions.map(q=>q.categoryId))])[0];
 return shuffle(questions.filter(q=>q.categoryId===category))[0];
}
export function chooseFinalQuestion(s:GameState,now:number){
 const eligible=finalCandidates(s,now);
 assert(eligible.length>0,'No eligible Final Word categories remain outside the current board.');
 const unseen=eligible.filter(q=>!s.recentQuestionIds.includes(q.id));
 if(unseen.length)return chooseFinalCategoryBalanced(unseen);
 const historyOrder=new Map(s.recentQuestionIds.map((id,i)=>[id,i]));
 const age=(id:string)=>historyOrder.get(id)??-1;
 const fewest=Math.min(...eligible.map(q=>seenCount(s,q.id)));
 const leastSeen=eligible.filter(q=>seenCount(s,q.id)===fewest);
 const oldest=Math.min(...leastSeen.map(q=>age(q.id)));
 // Multiple equally old questions can remain. Break the tie at random.
 return chooseFinalCategoryBalanced(leastSeen.filter(q=>age(q.id)===oldest));
}

function beginPresentation(s:GameState,kind:Presentation['kind'],now:number,duration:number){if(s.settings.presentations)s.presentation={kind,startedAt:now,endsAt:now+duration};}
function newFinalState(id:string):FinalState{const puzzle=getFinalQuestion(id)?.puzzle;return {id,wagers:{},answers:{},disputeIds:[],letterSequence:puzzle?finalLetterSequence(puzzle,()=>randomInt(0,1000000)/1000000):undefined};}
function beginFinal(s:GameState,now:number){
 const candidates=finalCandidates(s,now);
 if(!s.settings.presentations){const final=chooseFinalQuestion(s,now);(s.selectionAudit??={})[final.id]=auditSelection(s,final.id,candidates);s.final=newFinalState(final.id);s.phase='final-wager';log(s,'The Final Word: Place your wagers.');return;}
 const groups=shuffle([...new Set(candidates.map(q=>q.categoryId))]);
 const options=groups.slice(0,4).map(id=>{const qs=candidates.filter(q=>q.categoryId===id);return (shuffle(qs.filter(q=>!s.recentQuestionIds.includes(q.id)))[0]??shuffle(qs)[0]).id;});
 assert(options.length>0,'No eligible Final Word questions.');
 const lowest=Math.min(...s.players.map(p=>p.score));
 const eligible=s.players.length===2?s.players.filter(p=>p.score===lowest).map(p=>p.id):s.players.map(p=>p.id);
 s.finalVote={options,eligible,ballots:{}};s.phase='final-vote';beginPresentation(s,'final',now,s.settings.showInstructions===false?12000:19000);log(s,'Choose the Final Word category.');
}
export function finalVoteWeight(players:readonly Player[],id:string){const p=players.find(p=>p.id===id);return p?1+players.filter(other=>other.score>p.score).length:0;}
function closeFinalVote(s:GameState,now:number){const vote=s.finalVote!;const totals=Object.fromEntries(vote.options.map(id=>[id,0]));for(const [id,option] of Object.entries(vote.ballots)){if(vote.eligible.includes(id)&&Object.hasOwn(totals,option))totals[option]+=finalVoteWeight(s.players,id);}
 const id=shuffle(vote.options).sort((a,b)=>totals[b]-totals[a])[0];(s.selectionAudit??={})[id]=auditSelection(s,id,finalCandidates(s,now));s.final=newFinalState(id);delete s.finalVote;s.phase='final-wager';beginPresentation(s,'final-play',now,4000);log(s,'The Final Word: Place your wagers.');}
// Reveal every paid hint at the same instant the Final Word question opens.
function openFinalQuestion(s:GameState,now:number){
 const f=s.final!;s.resolution=undefined;
 for(const p of s.players){
   const bought=f.purchasedHints?.[p.id]??0;
   (f.purchasedHintsUsed??={})[p.id]=bought;
   (f.revealedHints??={})[p.id]=bought;
 }
 s.recentQuestionIds=rememberRecent(s.recentQuestionIds,[f.id],historyLimit());
 f.revealedAt=now;f.startedAt=now+QUESTION_PREVIEW_MS;f.deadlineAt=f.startedAt+s.settings.finalSeconds*1000;s.phase='final-question';log(s,'The Final Word begins!');
}
function finishFinal(s:GameState,now:number){
 const f=s.final!;if(f.deadlineAt!==undefined&&now>=f.deadlineAt)f.audioTail=activeAudioCue(s);for(const p of s.players){const r=f.answers[p.id];if(r)p.score+=r.points;else {const loss=f.wagers[p.id]||0;p.score-=loss;f.answers[p.id]={answer:'(no answer)',at:now,correct:false,points:-loss,doubleTake:false,hintUsed:Boolean(f.revealedHints?.[p.id]||f.purchasedLetters?.[p.id]?.length)};}}
 s.recentQuestionIds=[...s.recentQuestionIds.filter(id=>id!==f.id),f.id].slice(-historyLimit());s.phase='final-results';f.noShow=everyoneMissed(s,f.answers);f.endsAt=now+resultDuration(true);log(s,'Final answers are in.');
}
function shiftTimers(s:GameState,delta:number){if(s.openingMusicStartedAt!==undefined)s.openingMusicStartedAt+=delta;if(s.presentation){s.presentation.startedAt+=delta;s.presentation.endsAt+=delta;}if(s.active){s.active.introUntilAt+=delta;if(s.active.previewStartsAt!==undefined)s.active.previewStartsAt+=delta;if(s.active.startedAt)s.active.startedAt+=delta;if(s.active.deadlineAt)s.active.deadlineAt+=delta;}if(s.resolution)s.resolution.endsAt+=delta;if(s.final){if(s.final.startedAt)s.final.startedAt+=delta;if(s.final.deadlineAt)s.final.deadlineAt+=delta;if(s.final.endsAt)s.final.endsAt+=delta;}}
export function tick(original:GameState,now=Date.now()):GameState {
 if(original.schemaVersion!==3)throw new GameError('This room uses older game rules. Please create a new v1.0 room.');
 if(original.pausedAt)return original;
 const s:GameState=structuredClone(original);
 if(s.presentation&&now>=s.presentation.endsAt)delete s.presentation;
 if(s.phase==='intro'&&s.active&&now>=s.active.introUntilAt){s.phase='question';s.recentQuestionIds=rememberRecent(s.recentQuestionIds,[s.active.questionId],historyLimit());s.active.startedAt=s.active.introUntilAt;s.active.choiceSnapshot=Object.fromEntries(s.players.map(p=>[p.id,p.choiceAccess??'off']));const p=s.players.find(p=>p.id===s.active?.turnId);s.active.deadlineAt=s.active.introUntilAt+(interactionDuration(getQuestion(s.active.questionId)?.interaction,s.settings.answerSeconds)+(s.settings.mode==='teams'?(p?.bonusTimeSeconds||0):0))*1000;}
 if(s.phase==='question'&&s.active){const a=s.active;
   if(s.settings.mode==='individual'){
     // The server, not the player's network latency, decides what was in the box at zero.
     // Auto-submissions receive no speed bonus and respect each player's extra time.
     for(const p of s.players){
       if(s.phase!=='question')break;
       const due=(a.deadlineAt??now)+p.bonusTimeSeconds*1000;
       const draft=a.drafts?.[p.id];
       if(!a.answers[p.id]&&now>=due&&draft?.answer.trim()&&!activeChoices(a,p))
         storeSubmission(s,p,draft.answer.trim(),due,draft.doubleTake);
     }
     if(s.phase==='question'){
       const all=s.players.every(p=>a.answers[p.id]);const maxBonus=Math.max(0,...s.players.map(p=>p.bonusTimeSeconds));
       if(all||now>=(a.deadlineAt??now)+maxBonus*1000)closeQuestion(s,now);
     }
   }else if(now>=(a.deadlineAt??now)){
     const p=s.players.find(p=>p.id===(a.stealTurn?a.stealId:a.turnId));
     const draft=p&&a.drafts?.[p.id];
     if(p&&draft?.answer.trim()&&!a.answers[p.id]&&!activeChoices(a,p))
       storeSubmission(s,p,draft.answer.trim(),a.deadlineAt??now);
     else if(a.stealTurn||s.players.length<2)closeQuestion(s,now);
     else nextSteal(s,now);
   }
 }
 if(s.phase==='results'&&s.resolution&&!s.resolution.disputeIds.length&&now>=s.resolution.endsAt&&now>=(s.resolution.feedbackPauseUntil??0)){
   if(s.resolution.resumePhase){s.phase=s.resolution.resumePhase;delete s.resolution.resumePhase;}
   else if(s.usedKeys.filter(k=>s.selected[s.round].includes(k.split(':')[0])).length===12){
     if(s.round===0){s.round=1;goDraft(s,now);beginPresentation(s,'round2',now,11000);}else{beginFinal(s,now);}
   }else{s.phase='board';}
 }
 if(s.phase==='final-question'&&s.final){
   if(now>=(s.final.deadlineAt??now)){
     const q=getFinalQuestion(s.final!.id)!;
     for(const p of s.players){
       const draft=s.final.drafts?.[p.id]?.trim();
       if(!s.final.answers[p.id]&&draft){
         const correct=isCorrectForQuestion(draft,q),wager=s.final.wagers[p.id]??0;
         s.final.answers[p.id]={answer:draft,at:s.final.deadlineAt??now,correct,points:correct?wager:-wager,doubleTake:false,hintUsed:Boolean(s.final.revealedHints?.[p.id]||s.final.purchasedLetters?.[p.id]?.length),answerFormat:'written',responseMs:Math.max(0,(s.final.deadlineAt??now)-(s.final.startedAt??now)),initialCorrect:correct};
       }
     }
   }
   if(s.players.every(p=>s.final!.answers[p.id])||now>=(s.final.deadlineAt??now))finishFinal(s,now);
 }
 if(s.phase==='final-results'&&s.final&&!s.final.disputeIds.length&&now>=(s.final.endsAt??now)&&now>=(s.final.feedbackPauseUntil??0)){s.phase='finished';s.finishedAt=now;log(s,'That’s a wrap!');}
 return s;
}
function finishDraft(s:GameState,now=Date.now()){
 nextQuestionChoices(s);s.phase='board';if(s.round===0&&s.settings.showInstructions!==false)beginPresentation(s,'play',now,9000);s.chooserIndex=s.round===0?0:s.players.length>8?12:4;log(s,`${ROUND_NAMES[s.round]} begins!`);
}
function closeCategoryVote(s:GameState,now=Date.now()){
 const vote=s.categoryVote!;
 const totals=Object.fromEntries(s.draftPool.map(id=>[id,0]));
 for(const ballot of Object.values(vote.ballots))for(const id of ballot)totals[id]++;
 // Shuffle before stable sorting so tied totals are settled without favoring host picks or offer order.
 const winners=shuffle(s.draftPool).sort((a,b)=>totals[b]-totals[a]).slice(0,4);
 vote.totals=totals;s.selected[s.round]=winners;s.draftIndex=4;
 s.recentCategoryIds=rememberRecent(s.recentCategoryIds??[],winners,CATEGORIES.length);
 finishDraft(s,now);
}
export function mutate(original:GameState,action:Action,actor:Actor,now=Date.now()):GameState {
 assert(action&&typeof action.type==='string','Invalid action.');let s:GameState=structuredClone(tick(original,now));
 if(s.presentation&&['draft-category','category-ballot','close-category-vote','open-question','final-vote','close-final-vote','buy-final-hint','buy-final-letter','set-final-hints','wager','start-final'].includes(action.type))throw new GameError('Wait for the introduction to finish.');
 if(action.type.startsWith('music-')){mutateMusic(s,action as MusicAction,actor,now);return s;}
 switch(action.type){
 case 'skip-presentation':{host(actor);delete s.presentation;break;}
 case 'final-vote':{const p=player(s,actor),v=s.finalVote;assert(s.phase==='final-vote'&&v&&!s.pausedAt,'Voting is closed.');assert(v.eligible.includes(p.id)&&!Object.hasOwn(v.ballots,p.id),'You cannot vote again.');assert(v.options.includes(action.optionId),'Choose an offered category.');v.ballots[p.id]=action.optionId;if(v.eligible.every(id=>Object.hasOwn(v.ballots,id)))closeFinalVote(s,now);break;}
 case 'close-final-vote':{host(actor);assert(s.phase==='final-vote'&&s.finalVote&&!s.pausedAt,'Voting is closed.');closeFinalVote(s,now);break;}
 case 'set-avatar':{const p=player(s,actor);assert(s.phase==='lobby','Avatars can be changed in the Green Room.');assert(isAvatarId(action.avatarId),'Choose an available avatar.');p.avatarId=action.avatarId;break;}
 case 'choose-music':{
   // A joined player may choose the shared room soundtrack when permitted by the host.
   // Music always plays from a single host/TV embed, not from every player phone.
   if(actor.kind!=='host'){
     player(s,actor);
     assert(!s.settings.unifiedChoices&&s.settings.answerStyle!=='recall','Request a song rather than interrupting the soundtrack.');
     assert(s.settings.playerMusic!==false,'The host has reserved music selections.');
     assert(!s.musicChangedAt||now-s.musicChangedAt>=5000,'Music was just changed. Please try again in a few seconds.');
   }
   assert(validMusic(action.music),'Invalid music track.');
   assert(action.arrangement===0||action.arrangement===1,'Invalid arrangement.');
   if(s.settings.music!==action.music||s.settings.arrangement!==action.arrangement){
     s.settings.music=action.music;s.settings.arrangement=action.arrangement;s.musicChangedAt=now;if(s.audio)setAudioTrack(s.audio,genreId(action.music),now);
   }
   break;
 }
 case 'settings':{
   host(actor);const opts=action.settings;
   assert(s.phase==='lobby'||Object.keys(opts).every(k=>['music','arrangement','effects','displayMode','playerMusic','countdownMusic'].includes(k)), 'Only display and sound settings can change during the show.');
   if(opts.mode!==undefined){assert(['individual','teams'].includes(opts.mode),'Invalid mode.');assert(s.players.length<=seatLimit(opts.mode),'Teams support up to eight joined seats. Start a new room to change modes.');s.settings.mode=opts.mode;if(opts.mode==='teams')for(const p of s.players)delete p.ageBand;}
   for(const k of ['answerSeconds','finalSeconds'] as const){const v=opts[k];if(v!==undefined){assert(Number.isInteger(v)&&v>=0&&v<=120,`Invalid ${k}.`);s.settings[k]=v;}}
   if(opts.mixedAccess!==undefined){assert(['hard','medium-hard'].includes(opts.mixedAccess),'Invalid mixture.');s.settings.mixedAccess=opts.mixedAccess;}
   if(opts.answerStyle!==undefined&&!s.settings.unifiedChoices){assert(['written','choices','mixed','individual','recall'].includes(opts.answerStyle),'Invalid answer style.');const changed=!s.settings.answerFormatConfigured||s.settings.answerStyle!==opts.answerStyle||opts.mixedAccess!==undefined&&opts.mixedAccess!==original.settings.mixedAccess;s.settings.answerStyle=opts.answerStyle;s.settings.answerFormatConfigured=true;if(changed)for(const p of s.players){p.choiceAccess=opts.answerStyle==='individual'&&p.requestedChoiceAccess!==undefined?p.requestedChoiceAccess:defaultChoiceAccess(s.settings);delete p.pendingChoiceAccess;}}
   if(s.settings.answerStyle==='recall'&&(opts.answerSeconds!==undefined||opts.finalSeconds!==undefined))assert(validTimingPair(s.settings),'Choose Standard Time (20/45) or Extended Time (30/60).');
   if(opts.displayMode!==undefined){assert(['tv','phones'].includes(opts.displayMode),'Invalid display mode.');if(s.audio&&opts.displayMode!==s.settings.displayMode){s.audio.blockedUntil=s.audio.owner?.until??s.audio.blockedUntil;delete s.audio.owner;delete s.audio.pair;s.audio.playing=false;}s.settings.displayMode=opts.displayMode;}
   if(opts.music!==undefined){assert(opts.music==='surprise'||validMusic(opts.music),'Invalid music.');const selected=opts.music==='surprise'?shuffledGenres()[0]:genreId(opts.music);s.settings.music=opts.music==='surprise'?selected:opts.music;if(!s.audio)s.audio=initialAudio(selected);else if(s.audio.trackId!==selected)setAudioTrack(s.audio,selected,now);}
   if(opts.countdownMusic!==undefined){assert(['all','hard','final','off'].includes(opts.countdownMusic),'Invalid countdown music setting.');s.settings.countdownMusic=opts.countdownMusic;}
   if(opts.arrangement!==undefined){assert(opts.arrangement===0||opts.arrangement===1,'Invalid arrangement.');s.settings.arrangement=opts.arrangement;}
   if(opts.effects!==undefined){assert(typeof opts.effects==='boolean','Invalid effects choice.');s.settings.effects=opts.effects;}
   if(opts.allowedGenres!==undefined){assert(Array.isArray(opts.allowedGenres)&&opts.allowedGenres.every(isGenre)&&new Set(opts.allowedGenres).size===opts.allowedGenres.length,'Invalid soundtrack selection.');s.settings.allowedGenres=[...opts.allowedGenres];const a=s.audio??=initialAudio(s.settings.music);a.allowedGenres=[...opts.allowedGenres];a.queue=a.queue.filter(q=>opts.allowedGenres!.includes(q.trackId));if(a.trackId!=='off'&&!opts.allowedGenres.includes(a.trackId))setAudioTrack(a,opts.allowedGenres[0]??'off',now);}
   if(opts.presentations!==undefined){assert(typeof opts.presentations==='boolean','Invalid presentation setting.');s.settings.presentations=opts.presentations;}
   if(opts.showInstructions!==undefined){assert(typeof opts.showInstructions==='boolean','Invalid instruction setting.');s.settings.showInstructions=opts.showInstructions;}
   if(opts.playerMusic!==undefined){assert(typeof opts.playerMusic==='boolean','Invalid music permission.');s.settings.playerMusic=opts.playerMusic;}
   
   break;
 }
 case 'player-bonuses':{
   host(actor);assert(!['finished','closed'].includes(s.phase),'The show has ended.');assert(s.phase==='lobby'||!!s.pausedAt||(action.bonusHints===undefined&&action.bonusTimeSeconds===undefined),'Pause the game before changing extra time.');const p=s.players.find(p=>p.id===action.playerId);assert(p,'Player not found.');
   assert(action.bonusHints===undefined,'Regular hints are purchased with points.');
   if(action.bonusTimeSeconds!==undefined){assert(Number.isInteger(action.bonusTimeSeconds)&&action.bonusTimeSeconds>=0&&action.bonusTimeSeconds<=30,'Invalid time bonus.');p.bonusTimeSeconds=action.bonusTimeSeconds;}
   if(action.choiceAccess!==undefined){assert(!s.settings.unifiedChoices&&s.settings.answerStyle!=='recall',s.settings.unifiedChoices?'Everyone uses the same response format.':'Answer choices are available for free to everyone.');assert(['off','all','medium-hard','hard'].includes(action.choiceAccess),'Invalid choice availability.');if(s.active&&s.phase==='question'&&!s.active.choiceSnapshot)s.active.choiceSnapshot=Object.fromEntries(s.players.map(x=>[x.id,x.choiceAccess??'off']));p.choiceAccess=action.choiceAccess;delete p.pendingChoiceAccess;}break;
 }
 case 'request-answer-format':{
   const p=player(s,actor);assert(!s.settings.unifiedChoices&&s.settings.answerStyle!=='recall',s.settings.unifiedChoices?'Everyone uses the same response format.':'Answer choices are available for free to everyone.');assert(!['finished','closed'].includes(s.phase),'The show has ended.');assert(isChoiceAccess(action.choiceAccess),'Invalid answer format.');p.pendingChoiceAccess=action.choiceAccess===(p.choiceAccess??'off')?undefined:action.choiceAccess;break;
 }
 case 'resolve-answer-format':{
   host(actor);assert(!s.settings.unifiedChoices&&s.settings.answerStyle!=='recall',s.settings.unifiedChoices?'Everyone uses the same response format.':'Answer choices are available for free to everyone.');assert(!['finished','closed'].includes(s.phase),'The show has ended.');assert(typeof action.approve==='boolean','Invalid decision.');const p=s.players.find(p=>p.id===action.playerId);assert(p&&p.pendingChoiceAccess!==undefined,'No pending request.');if(action.approve){if(s.active&&s.phase==='question'&&!s.active.choiceSnapshot)s.active.choiceSnapshot=Object.fromEntries(s.players.map(x=>[x.id,x.choiceAccess??'off']));p.choiceAccess=p.pendingChoiceAccess;p.requestedChoiceAccess=p.pendingChoiceAccess;}delete p.pendingChoiceAccess;break;
 }
 case 'player-age-band':{
   host(actor);assert(s.phase==='lobby'&&s.settings.mode==='individual','Age recommendations are available in the individual Green Room.');
   const p=s.players.find(p=>p.id===action.playerId);assert(p,'Player not found.');
   assert(action.ageBand===null||isAgeBand(action.ageBand),'Invalid age range.');
   if(action.ageBand===null){delete p.ageBand;}else{if(!s.settings.answerFormatConfigured&&p.requestedChoiceAccess===undefined)p.choiceAccess=AGE_SUPPORT[action.ageBand];if(isAdultAgeBand(action.ageBand))p.ageBand=action.ageBand;else delete p.ageBand;}break;
 }
 case 'set-featured-categories':{
   host(actor);assert(s.phase==='lobby','Feature categories before starting the show.');
   const ids=action.categoryIds;assert(Array.isArray(ids)&&ids.length<=MAX_FEATURED_CATEGORIES&&ids.every(id=>typeof id==='string')&&new Set(ids).size===ids.length,'Choose up to four distinct categories.');
   const eligible=new Set(featureEligible(s,now).map(c=>c.id));
   assert(ids.every(id=>eligible.has(id)),'One of those categories is currently unavailable. Remove it or choose another category.');
   s.hostFeaturedCategories=[...ids];break;
 }
 case 'start-draft':{
   host(actor);assert(s.phase==='lobby'&&s.players.length>=2,'At least two players or teams are required.');assert((s.hostFeaturedCategories??[]).every(id=>featureEligible(s,now).some(c=>c.id===id)),'A host-featured category is no longer available. Remove it in the Green Room before starting.');assert(currentCatalog().categories.filter(c=>!c.activeMonths&&!s.disabledCategoryIds?.includes(c.id)&&[1,2,3].every(n=>(c.questionsByLevel[String(n)]??[]).length>=4)).length>=12,'At least 12 year-round categories must be enabled. Ask the developer to update category availability.');assert(new Set(currentCatalog().eligibleFinals.filter(q=>q.categoryId&&!currentCatalog().categoryLookup.get(q.categoryId)?.activeMonths&&!s.disabledCategoryIds?.includes(q.categoryId)).map(q=>q.categoryId)).size>=9,'At least 9 year-round Final Word eligible categories must be enabled. Ask the developer to update category availability.');for(const p of s.players)if(!isAdultAgeBand(p.ageBand))delete p.ageBand;if(s.settings.answerStyle==='recall'){if(!validTimingPair(s.settings))Object.assign(s.settings,TIMING_PRESETS[timingPreset(s.settings)]);for(const p of s.players){p.choiceAccess='off';delete p.pendingChoiceAccess;delete p.requestedChoiceAccess;}}goDraft(s,now);if(s.settings.presentations)s.openingMusicStartedAt=now;beginPresentation(s,'opening',now,18000);break;
 }
 case 'draft-category':{
   assert(s.phase==='draft','The category draft is closed.');assert(!s.categoryVote,'This round uses group voting.');const id=action.categoryId;
   assert(s.draftPool.includes(id),'Choose a category from the available draft.');assert(!s.selected[s.round].includes(id),'Already selected.');
   const chooser=s.players[(s.draftIndex+s.round*4)%s.players.length];assert(actor.kind==='host'||actor.id===chooser.id,`It is ${chooser.name}’s turn.`);
   s.selected[s.round].push(id);s.recentCategoryIds=rememberRecent(s.recentCategoryIds??[],[id],CATEGORIES.length);s.draftIndex++;log(s,`${chooser.name} selected ${currentCatalog().categoryLookup.get(id)!.name}.`);
   if(s.selected[s.round].length===4)finishDraft(s,now);break;
 }
 case 'category-ballot':{
   const p=player(s,actor),vote=s.categoryVote;
   assert(s.phase==='draft'&&vote&&vote.id===action.voteId&&!vote.totals,'This category vote is closed.');
   assert(!s.pausedAt,'Game is paused.');
   assert(!Object.hasOwn(vote.ballots,p.id),'Your ballot is already submitted.');
   const ids=action.categoryIds;
   assert(Array.isArray(ids)&&ids.length>=1&&ids.length<=4&&new Set(ids).size===ids.length&&ids.every(id=>typeof id==='string'&&s.draftPool.includes(id)),'Vote for one to four different offered categories.');
   vote.ballots[p.id]=[...ids];
   if(s.players.every(p=>Object.hasOwn(vote.ballots,p.id)))closeCategoryVote(s,now);
   break;
 }
 case 'close-category-vote':{
   host(actor);const vote=s.categoryVote;
   assert(s.phase==='draft'&&vote&&vote.id===action.voteId&&!vote.totals,'This category vote is closed.');assert(!s.pausedAt,'Game is paused.');closeCategoryVote(s,now);break;
 }
 case 'open-question':{
   assert(s.phase==='board','The board is not ready.');assert(actor.kind==='host'||actor.id===currentPlayer(s).id,'Another player is choosing.');
   const key=action.key;const [id,tier]=key.split(':');assert(s.selected[s.round].includes(id)&&/^[0-2]$/.test(tier)&&s.questionMap[key],'Not a question on this board.');assert(!s.usedKeys.includes(key),'That question was already played.');
   s.resolution=undefined;s.active={unifiedChoices:s.settings.unifiedChoices,key,questionId:s.questionMap[key],introUntilAt:now+CATEGORY_PREVIEW_MS+(s.settings.answerStyle==='recall'?QUESTION_PREVIEW_MS:0),previewStartsAt:s.settings.answerStyle==='recall'?now+CATEGORY_PREVIEW_MS:undefined,answers:{},hintUsers:[],turnId:currentPlayer(s).id};s.phase='intro';log(s,`${currentCatalog().categoryLookup.get(id)!.name} for ${roundPoints(s,key)}!`);break;
 }
 case 'hint':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');assert(s.phase==='question'&&!!s.active,'No question is open.');const a=s.active;
   assert(s.settings.mode==='individual'||(a.stealTurn?a.stealId===p.id:a.turnId===p.id),'It is not your team’s turn.');
   assert(!a.answers[p.id],'You have already answered.');
   assert(action.key===a.key,'That question is no longer open.');
   const due=(a.deadlineAt??0)+(s.settings.mode==='individual'?p.bonusTimeSeconds*1000:0);
   assert(!due||now<due,'Your answer time has expired.');
   assert(!getQuestion(a.questionId)?.interaction,'Hints are unavailable for this response format.');
   const purchases=(a.hintPurchases??={})[p.id]??{};
   if(action.kind==='options')assert(!s.settings.unifiedChoices&&!activeChoices(a,p),'Answer options are already available.');
   else if(action.kind==='fifty-fifty'){assert(activeChoices(a,p),'Reveal answer options first.');assert(!purchases.fiftyFifty,'Already purchased 50/50.');}
   else throw new GameError('Unknown hint.');
   const q=getQuestion(a.questionId)!;answerOptions(q.answer,q.distractors,q.id,p.id);
   const price=s.settings.unifiedChoices||action.kind==='options'&&s.settings.answerStyle==='recall'?0:regularHintPrice(roundPoints(s,a.key));assert(price===0||p.score>=price,`You need at least ${price} points to purchase this hint.`);
   p.score-=price;
   if(action.kind==='options'){purchases.options=true;if(a.drafts)delete a.drafts[p.id];}
   else purchases.fiftyFifty=true;
   a.hintPurchases[p.id]=purchases;if(!a.hintUsers.includes(p.id))a.hintUsers.push(p.id);break;
 }
 case 'save-draft':{
   const p=player(s,actor);
   assert(!s.pausedAt,'Game is paused.');
   const answer=String(action.answer??'').slice(0,200);
   assert(answer.length<=200,'Draft is too long.');
   if(action.scope==='question'){
     assert(s.phase==='question'&&!!s.active,'No question is open.');
     const a=s.active;
     if(action.draftContext!==undefined)assert(action.draftContext===`${s.feedbackShowId??s.id}:${s.round}:${a.key}:${a.stealTurn?'steal':'first'}`,'This draft belongs to a previous question.');
     assert(s.settings.mode==='individual'||(a.stealTurn?a.stealId:a.turnId)===p.id,'Not your turn.');
     assert(!getQuestion(a.questionId)?.interaction&&!activeChoices(a,p),'This player uses choices or a structured response.');
     assert(!a.answers[p.id],'Already answered.');
     const due=(a.deadlineAt??0)+(s.settings.mode==='individual'?p.bonusTimeSeconds*1000:0);
     assert(!due||now<=due,'Answer time has expired.');
     (a.drafts??={})[p.id]={answer,doubleTake:!!action.doubleTake&&s.settings.mode==='individual'&&p.doubleTakesRemaining>0};
   }else if(action.scope==='final'){
     assert(s.phase==='final-question'&&!!s.final,'Final Word is not open.');
     if(action.draftContext!==undefined)assert(action.draftContext===`${s.feedbackShowId??s.id}:final`,'This draft belongs to a previous show.');
     assert(now>=(s.final.startedAt??0),'Read the question before answering.');
     assert(!s.final.answers[p.id],'Already answered.');
     assert(now<=(s.final.deadlineAt??0),'Final time has expired.');
     (s.final.drafts??={})[p.id]=answer;
   }else throw new GameError('Unknown draft type.');
   break;
 }
 case 'submit-answer':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');assert(s.phase==='question'&&!!s.active,'Question is not accepting answers.');const a=s.active;
   if(s.settings.mode==='teams')assert((a.stealTurn?a.stealId:a.turnId)===p.id,'It is not your team’s turn.');
   if(getQuestion(a.questionId)?.interaction)assert(action.key===a.key,'That question is no longer open.');
   const effectiveDeadline=(a.deadlineAt??0)+(s.settings.mode==='individual'?p.bonusTimeSeconds*1000:0);
   assert(!effectiveDeadline||now<=effectiveDeadline,'Your answer time has expired.');
   storeSubmission(s,p,String(action.answer||'').trim(),now,Boolean(action.doubleTake));break;
 }
 case 'pass':{
   const p=player(s,actor);assert(s.phase==='question'&&!!s.active&&s.settings.mode==='teams','Passing is only available for teams.');
   assert((s.active.stealTurn?s.active.stealId:s.active.turnId)===p.id,'Not your team’s turn.');
   if(s.active.stealTurn)closeQuestion(s,now);else nextSteal(s,now);break;
 }
 case 'feedback-pause':{
   assert(actor.kind==='host'||actor.kind==='player','Join the show to give feedback.');if(actor.kind==='player')player(s,actor);
   const result=s.phase==='results'&&s.resolution?.questionId===action.questionId?s.resolution:s.phase==='final-results'&&s.final?.id===action.questionId?s.final:undefined;
   // At most one five-second pause per question, shared by all feedback authors.
   if(result&&!result.feedbackPauseUntil&&!s.pausedAt&&!result.disputeIds.length){result.feedbackPauseUntil=now+5000;result.endsAt=(result.endsAt??now)+5000;}break;
 }
 case 'dispute':{
   const p=player(s,actor);
   if(s.phase==='board'&&s.resolution&&s.resolution.round===s.round){s.resolution.resumePhase='board';s.phase='results';}
   assert(['results','final-results'].includes(s.phase),'A result can only be disputed before the next question begins.');
   const result=s.phase==='results'?s.resolution:s.final;assert(!action.questionId||action.questionId===(s.phase==='results'?s.resolution?.questionId:s.final?.id),'That review window has closed.');assert(!result?.reviewedIds?.includes(p.id),'The host has already reviewed this answer.');
   const ids=s.phase==='results'?s.resolution?.disputeIds:s.final?.disputeIds;assert(ids,'No results.');assert(!ids.includes(p.id),'You already requested review.');
   const submitted=s.phase==='results'?s.resolution?.answers[p.id]:s.final?.answers[p.id];
   assert(submitted&&!submitted.correct&&submitted.answer.trim()&&submitted.answer!=='(no answer)','Only submitted answers marked incorrect can be reviewed.');
   assert(submitted.answerFormat==='written','Only written answers can be reviewed.');
   if(s.phase==='results'){s.resolution!.disputeIds.push(p.id);}else{s.final!.disputeIds.push(p.id);}log(s,`${p.name} requested a ruling review.`);break;
 }
 case 'resolve-dispute':{
   host(actor);assert(s.phase==='results'||s.phase==='final-results','No results to review.');assert(!action.questionId||action.questionId===(s.phase==='results'?s.resolution?.questionId:s.final?.id),'That review window has closed.');const p=s.players.find(p=>p.id===action.playerId);assert(p,'Player not found.');
   const r=s.phase==='results'?s.resolution?.answers[p.id]:s.final?.answers[p.id];
   assert(r,'No submitted answer for this player.');
   assert(s.phase!=='results'||!getQuestion(s.resolution!.questionId)?.interaction,'Structured responses are graded automatically.');
   if(r.correct!==action.correct){r.initialCorrect??=r.correct;r.overturned=true;p.score-=r.points;r.correct=action.correct;
     if(s.phase==='results'){const a=s.resolution!;const base=a.points;r.points=action.correct?(s.settings.mode==='individual'?base*(r.doubleTake?2:1):base):0;
       // A successful written-answer review earns recall, but no speculative speed bonus.
       if(s.settings.answerStyle==='recall'){r.recallBonus=action.correct&&r.answerFormat==='written'?Math.round((s.settings.mode==='teams'?(r.baseAward??base):base)*RECALL_BONUS_RATE):0;r.speedBonus=0;r.points=action.correct?(r.baseAward??base*(r.doubleTake?2:1))+r.recallBonus:0;}
     }else{r.points=action.correct?(s.final?.wagers[p.id]??0):-(s.final?.wagers[p.id]??0);}
     p.score+=r.points;
   }
   if(s.phase==='results'){if(s.resolution!.disputeIds.includes(p.id))(s.resolution!.reviewedIds??=[]).push(p.id);s.resolution!.disputeIds=s.resolution!.disputeIds.filter(id=>id!==p.id);s.resolution!.noShow=!s.resolution!.skipped&&everyoneMissed(s,s.resolution!.answers);s.resolution!.endsAt=Math.max(now,s.resolution!.feedbackPauseUntil??0)+RESULT_TIMING.regular.afterReview;}
   else{if(s.final!.disputeIds.includes(p.id))(s.final!.reviewedIds??=[]).push(p.id);s.final!.disputeIds=s.final!.disputeIds.filter(id=>id!==p.id);s.final!.noShow=everyoneMissed(s,s.final!.answers);s.final!.endsAt=Math.max(now,s.final!.feedbackPauseUntil??0)+RESULT_TIMING.final.afterReview;}
   log(s,`Host reviewed ${p.name}’s answer.`);break;
 }
 case 'dismiss-dispute':{
   host(actor);assert(s.phase==='results'||s.phase==='final-results','No result dispute to dismiss.');assert(!action.questionId||action.questionId===(s.phase==='results'?s.resolution?.questionId:s.final?.id),'That review window has closed.');
   if(s.phase==='results'&&s.resolution){if(s.resolution.disputeIds.includes(action.playerId))(s.resolution.reviewedIds??=[]).push(action.playerId);s.resolution.disputeIds=s.resolution.disputeIds.filter(id=>id!==action.playerId);s.resolution.endsAt=Math.max(now,s.resolution.feedbackPauseUntil??0)+RESULT_TIMING.regular.afterReview;}
   if(s.phase==='final-results'&&s.final){if(s.final.disputeIds.includes(action.playerId))(s.final.reviewedIds??=[]).push(action.playerId);s.final.disputeIds=s.final.disputeIds.filter(id=>id!==action.playerId);s.final.endsAt=Math.max(now,s.final.feedbackPauseUntil??0)+RESULT_TIMING.final.afterReview;}
   log(s,'Host closed a dispute.');break;
 }
 case 'skip-question':{
   host(actor);assert(s.phase==='question'||s.phase==='intro','No active question.');
   // Revert any points already awarded, so skipping doesn't advantage quick submissions.
   for(const [id,a] of Object.entries(s.active!.answers)){const p=s.players.find(x=>x.id===id);if(p&&a.doubleTake)p.doubleTakesRemaining++;}
   s.active!.answers={};closeQuestion(s,now,true);break;
 }
 case 'pause':{
   host(actor);if(s.pausedAt){shiftTimers(s,now-s.pausedAt);s.pausedAt=undefined;log(s,'Game resumed.');}
   else{s.pausedAt=now;log(s,'Game paused.');}break;
 }
 case 'adjust-score':{
   host(actor);assert(Number.isInteger(action.delta)&&Math.abs(action.delta)<=5000,'Enter a whole-number adjustment of at most 5000 points.');
   const p=s.players.find(p=>p.id===action.playerId);assert(p,'Player not found.');p.score+=action.delta;log(s,`${p.name}'s score adjusted by ${action.delta}.`);break;
 }
 case 'buy-final-hint':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');assert(s.phase==='final-wager'&&!!s.final,'Final clue purchases are closed.');
   assert(s.final.wagers[p.id]===undefined,'Purchase clues before locking your wager.');
   const bought=s.final.purchasedHints?.[p.id]??0;
   // Final Word is a separate clue economy: regular-round clues never carry over.
   assert(bought<(getFinalQuestion(s.final.id)?.puzzle?1:MAX_FINAL_HINTS),getFinalQuestion(s.final.id)?.puzzle?'You already purchased the contextual clue.':'You already purchased both Final Word clues.');
   assert(p.score>=finalHintPrice(s),`You need at least ${finalHintPrice(s)} points to buy a clue.`);
   p.score-=finalHintPrice(s);(s.final.purchasedHints??={})[p.id]=bought+1;
   // Assistance is reserved until the question is revealed.
   break;
 }
 case 'buy-final-letter':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');const f=s.final,q=f&&getFinalQuestion(f.id);assert(f&&q?.puzzle,'Letter assistance is not available.');
   assert(s.phase==='final-wager'||s.phase==='final-question','Letter purchases are closed.');
   const prior=f.purchasedLetters?.[p.id]??[];
   if(s.phase==='final-wager'){
    assert(f.wagers[p.id]===undefined,'Your wager is already locked.');assert(prior.length<finalLetterLimit(q.puzzle),'You already purchased the maximum letters before wagering.');assert(p.score>=FINAL_LETTER_PRICE,'Not enough points.');
   }else{
    assert(now>=(f.startedAt??0),'Read the question before purchasing another letter.');
    assert(!f.answers[p.id]&&now<(f.deadlineAt??0),'Your answer window is closed.');assert(!f.extraLetterUsed?.[p.id],'You already purchased your additional letter.');assert(p.score-(f.wagers[p.id]??0)>=FINAL_LETTER_PRICE,'You need 250 unwagered points.');
   }
   const sequence=f.letterSequence??=finalLetterSequence(q.puzzle,()=>randomInt(0,1000000)/1000000);const letter=sequence[prior.length];assert(letter!==undefined,'No letters remain.');
   p.score-=FINAL_LETTER_PRICE;(f.purchasedLetters??={})[p.id]=[...prior,letter];if(s.phase==='final-question')(f.extraLetterUsed??={})[p.id]=true;break;
 }
 case 'set-final-hints':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');assert(s.phase==='final-wager'&&!!s.final,'Final clue purchases are closed.');
   assert(s.final.wagers[p.id]===undefined,'Select clues before locking your wager.');
   assert(!getFinalQuestion(s.final.id)?.puzzle,'Use the contextual clue purchase for this question.');
   assert(Number.isInteger(action.count)&&action.count>=0&&action.count<=MAX_FINAL_HINTS,'Select zero, one or two clues.');
   const bought=s.final.purchasedHints?.[p.id]??0;
   const cost=(action.count-bought)*finalHintPrice(s);
   assert(cost<=0||p.score>=cost,'Not enough points to purchase these clues.');
   p.score-=cost;(s.final.purchasedHints??={})[p.id]=action.count;
   break;
 }
 case 'final-hint':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');assert(s.phase==='final-question'&&!!s.final,'Final Word clues are not available yet.');
   assert(!s.final.answers[p.id],'Your final answer is already locked.');
   assert(now>=(s.final.startedAt??0),'Read the question before using another clue.');
   assert(now<=(s.final.deadlineAt??0),'Final Word time has expired.');
   assert(!getFinalQuestion(s.final.id)?.puzzle,'Contextual clues are purchased before wagering.');
   const shown=s.final.revealedHints?.[p.id]??0;
   assert(shown<MAX_FINAL_HINTS,'Both clues are already revealed.');
   const used=s.final.purchasedHintsUsed?.[p.id]??0;
   assert(used<(s.final.purchasedHints?.[p.id]??0),'No purchased Final Word clues remaining.');
   (s.final.purchasedHintsUsed??={})[p.id]=used+1;
   (s.final.revealedHints??={})[p.id]=shown+1;
   break;
 }
 case 'start-final':{
   host(actor);assert(s.phase==='final-wager'&&!!s.final,'Final wagers are not open.');
   s.players.forEach(p=>{if(s.final!.wagers[p.id]===undefined)s.final!.wagers[p.id]=0;});openFinalQuestion(s,now);break;
 }
 case 'wager':{
   const p=player(s,actor);assert(s.phase==='final-wager'&&!!s.final,'Final wagering has closed.');assert(s.final.wagers[p.id]===undefined,'Your wager is already locked.');
   assert(Number.isInteger(action.amount)&&action.amount>=0&&action.amount<=Math.max(0,p.score),'Wager must be between zero and your score.');s.final.wagers[p.id]=action.amount;
   if(s.players.every(pl=>s.final!.wagers[pl.id]!==undefined)){openFinalQuestion(s,now);}
   break;
 }
 case 'final-answer':{
   const p=player(s,actor);assert(!s.pausedAt,'Game is paused.');assert(s.phase==='final-question'&&!!s.final,'Final answers are closed.');assert(now>=(s.final.startedAt??0),'Read the question before answering.');assert(now<=(s.final.deadlineAt??0),'The final timer has ended.');assert(!s.final.answers[p.id],'You already answered.');
   const q=getFinalQuestion(s.final!.id)!;const ans=String(action.answer||'').trim();assert(ans.length>0&&ans.length<=200,'Enter an answer.');
   // Final Word is always independently typed, regardless of any regular-round accommodation.
   const correct=isCorrectForQuestion(ans,q);const points=(s.final.wagers[p.id]??0)*(correct?1:-1);
   s.final.answers[p.id]={answer:ans,at:now,correct,points,doubleTake:false,hintUsed:Boolean(s.final.revealedHints?.[p.id]||s.final.purchasedLetters?.[p.id]?.length),answerFormat:'written',responseMs:Math.max(0,now-(s.final.startedAt??now)),initialCorrect:correct};
   if(s.players.every(p=>s.final!.answers[p.id]))finishFinal(s,now);break;
 }
 case 'finish':{host(actor);assert(s.phase==='final-results'&&!s.final?.disputeIds.length&&now>=(s.final?.feedbackPauseUntil??0),'Resolve all disputes and let the feedback break finish before finishing.');s.phase='finished';s.finishedAt=now;break;}
 case 'new-game':{
   host(actor);assert(s.phase==='finished','Finish this show first.');// A rematch carries every played question and selected/offered category.
   // Include the selected categories for older rooms created before category histories existed.
   const categories=rememberRecent(s.recentCategoryIds??[],[...s.selected[0],...s.selected[1]],CATEGORIES.length);
   const n=makeGame(s.recentQuestionIds,categories,s.recentCategoryOffers??[],s.hostHistoryId);n.id=s.id;n.createdAt=s.createdAt;n.settings={...s.settings};n.audio=s.audio?{...s.audio,queue:[]}:undefined;n.guestHistoryKeys=s.guestHistoryKeys;n.players=s.players.map(p=>({...p,pendingChoiceAccess:undefined,score:0,hintsRemaining:n.settings.normalHints+p.bonusHints,doubleTakesRemaining:1}));log(n,'Rematch! Same players and settings. Get ready for a new show.');return n;
 }
 case 'close-show':{
   host(actor);assert(s.phase==='finished','Finish this show first.');s.phase='closed';for(const p of s.players)delete p.ageBand;log(s,'The host started a new show. Returning everyone to the home page.');break;
 }
 default:throw new GameError('Unknown action type.');
 }
 return s;
}
export function makeView(original:GameState,actor:Actor,revision:number,now=Date.now(),committedOnly=false){
 const s=committedOnly?original:tick(original,now),me=actor.kind==='player'?s.players.find(p=>p.id===actor.id):undefined;
 const q=s.active?getQuestion(s.active.questionId):undefined;
 const categoryPreview=s.phase==='intro'&&s.active?.previewStartsAt!==undefined&&(s.pausedAt??now)<s.active.previewStartsAt;
 const showQuestionPreview=s.phase==='intro'&&s.settings.answerStyle==='recall'&&!categoryPreview;
 const intro=s.active&&q?{key:s.active.key,category:currentCatalog().categoryLookup.get(q.categoryId)?.name,points:roundPoints(s,s.active.key),until:categoryPreview?s.active.previewStartsAt!:s.active.introUntilAt,prompt:showQuestionPreview?q.prompt:undefined,image:showQuestionPreview?q.image:undefined}:undefined;
 const current=s.phase==='question'&&s.active&&q?{
   // An active view always has a question key; do not spread the optional intro view.
   key:s.active.key,category:currentCatalog().categoryLookup.get(q.categoryId)?.name,points:roundPoints(s,s.active.key),until:s.active.introUntilAt,
   prompt:q.prompt,image:q.image,startedAt:s.active.startedAt,deadlineAt:s.active.deadlineAt,stealTurn:!!s.active.stealTurn,
   answeringId:s.active.stealTurn?s.active.stealId:s.active.turnId,
   submissionCount:Object.keys(s.active.answers).length,
   mySubmission:me?s.active.answers[me.id]?.answer:undefined,
   myDraft:me?s.active.drafts?.[me.id]?.answer:undefined,
   myDraftDoubleTake:me?s.active.drafts?.[me.id]?.doubleTake:undefined,
   myDeadlineAt:me?(s.active.deadlineAt??0)+(q.interaction&&s.settings.mode==='teams'?0:me.bonusTimeSeconds*1000):undefined,
   myHintPrice:s.settings.unifiedChoices||me&&s.settings.answerStyle==='recall'&&!activeChoices(s.active,me)?0:regularHintPrice(roundPoints(s,s.active.key)),
   myHintPurchases:me?s.active.hintPurchases?.[me.id]:undefined,
   interaction:me&&q.interaction&&(s.settings.mode==='individual'||(s.active.stealTurn?s.active.stealId:s.active.turnId)===me.id)?structuredView(q,me):undefined,
   responseSeconds:interactionDuration(q.interaction,s.settings.answerSeconds),
   myChoices:(me&&activeChoices(s.active,me)&&(s.settings.mode==='individual'||(s.active.stealTurn?s.active.stealId:s.active.turnId)===me.id))?visibleOptions(s.active,me,q):undefined,
   // Only the purchasing player receives the original four choices after 50/50.
   // myChoices remains the two server-authorized selectable answers.
   myChoiceLayout:(me&&s.active.hintPurchases?.[me.id]?.fiftyFifty&&(s.settings.mode==='individual'||(s.active.stealTurn?s.active.stealId:s.active.turnId)===me.id))?answerOptions(q.answer,q.distractors,q.id,me.id):undefined,
   // Never send the answer before reveal—even to the host, who may also be playing.
   hostAnswer:undefined,
 }:undefined;
 const res=s.phase==='results'&&s.resolution?{...s.resolution,structured:!!getQuestion(s.resolution.questionId)?.interaction,prompt:getQuestion(s.resolution.questionId)?.prompt,image:getQuestion(s.resolution.questionId)?.image,answers:Object.fromEntries(Object.entries(s.resolution.answers).filter(([id])=>actor.kind==='host'||id===me?.id).map(([id,a])=>[id,{...a}]))}:undefined;
 const finalQ=s.final?getFinalQuestion(s.final.id):undefined;
 const f=s.final&&finalQ?{
   category:finalQ.category,topicPreview:finalQ.topicPreview,prompt:['final-question','final-results','finished'].includes(s.phase)?finalQ.prompt:undefined,
   image:['final-question','final-results','finished'].includes(s.phase)?finalQ.image:undefined,
   answer:['final-results','finished'].includes(s.phase)?finalQ.answer:undefined,
   startedAt:s.final.startedAt,deadlineAt:s.final.deadlineAt,endsAt:s.final.endsAt,noShow:s.final.noShow,wagerCount:Object.keys(s.final.wagers).length,answerCount:Object.keys(s.final.answers).length,
   myWager:me?s.final.wagers[me.id]:undefined,myAnswer:me?s.final.answers[me.id]?.answer:undefined,
   myDraft:me?s.final.drafts?.[me.id]:undefined,
   hintPrice:finalHintPrice(s), maxHints:finalQ.puzzle?1:MAX_FINAL_HINTS,
   puzzleMode:!!finalQ.puzzle,
   tiles:finalQ.puzzle&&['final-question','final-results','finished'].includes(s.phase)?maskPuzzle(finalQ.puzzle,me?s.final.purchasedLetters?.[me.id]??[]:[],s.phase!=='final-question'):undefined,
   myLetterLimit:me&&finalQ.puzzle&&s.phase==='final-wager'?finalLetterLimit(finalQ.puzzle):0,
   myPurchasedLetters:me&&finalQ.puzzle?(s.final.purchasedLetters?.[me.id]?.length??0):0,
   myCanBuyExtraLetter:!!(me&&finalQ.puzzle&&s.phase==='final-question'&&!s.final.answers[me.id]&&!s.final.extraLetterUsed?.[me.id]&&(s.final.purchasedLetters?.[me.id]?.length??0)<(s.final.letterSequence?.length??finalLetterLimit(finalQ.puzzle)+1)&&me.score-(s.final.wagers[me.id]??0)>=FINAL_LETTER_PRICE),
   myExtraLetterUsed:!!(me&&s.final.extraLetterUsed?.[me.id]),
   myUnwageredPoints:me&&s.phase==='final-question'?Math.max(0,me.score-(s.final.wagers[me.id]??0)):undefined,
   myPurchasedHints:me?(s.final.purchasedHints?.[me.id]??0):undefined,
   myPurchasableHints:me&&s.phase==='final-wager'&&s.final.wagers[me.id]===undefined?Math.max(0,(finalQ.puzzle?1:MAX_FINAL_HINTS)-(s.final.purchasedHints?.[me.id]??0)):0,
   myRevealedHints:me&&['final-question','final-results','finished'].includes(s.phase)?finalQ.hints.slice(0,finalQ.puzzle?s.final.purchasedHints?.[me.id]??0:s.final.revealedHints?.[me.id]??0):[],
   myAvailableHints:me&&!finalQ.puzzle&&s.phase==='final-question'&&(s.pausedAt??now)>=(s.final.startedAt??0)?Math.max(0,Math.min(MAX_FINAL_HINTS-(s.final.revealedHints?.[me.id]??0),(s.final.purchasedHints?.[me.id]??0)-(s.final.purchasedHintsUsed?.[me.id]??0))):0,
   results:['final-results','finished'].includes(s.phase)?s.players.filter(p=>actor.kind==='host'||p.id===me?.id).map(p=>({id:p.id,name:p.name,answer:s.final!.answers[p.id]?.answer||'(no answer)',correct:s.final!.answers[p.id]?.correct||false,points:s.final!.answers[p.id]?.points||0,wager:s.final!.wagers[p.id]??0})):undefined,
   disputeIds:s.final.disputeIds,reviewedIds:s.final.reviewedIds,questionId:s.phase==='final-results'?s.final.id:undefined,
 }:undefined;
 return {presentation:s.presentation,openingMusicStartedAt:s.openingMusicStartedAt,finishedAt:s.finishedAt,finalVote:s.finalVote?{options:s.finalVote.options.map(id=>{const q=getFinalQuestion(id)!;return {id,categoryId:q.categoryId,category:q.category,topicPreview:q.topicPreview};}),submittedCount:Object.keys(s.finalVote.ballots).length,eligibleCount:s.finalVote.eligible.length,canVote:!!me&&s.finalVote.eligible.includes(me.id)&&!Object.hasOwn(s.finalVote.ballots,me.id),myVote:me?s.finalVote.ballots[me.id]:undefined}:undefined,revision,serverNow:now,soundtrack:publicAudio(s.audio??initialAudio(s.settings.music,false),now,actor.kind==='host'),soundCue:activeAudioCue(s),phase:s.phase,roomId:s.id,showInstance:s.feedbackShowId??s.id,role:actor,settings:{...s.settings,displayMode:s.settings.displayMode??'tv'},players:s.players.map((p):Player=>{if(actor.kind==='host'&&s.phase==='lobby')return p;const {ageBand,age,pendingChoiceAccess,requestedChoiceAccess,...publicPlayer}=p;return actor.kind==='host'||me?.id===p.id?{...publicPlayer,pendingChoiceAccess,requestedChoiceAccess}:publicPlayer;}),round:s.round,
 maxSeats:seatLimit(s.settings.mode),hostFeaturedCategories:actor.kind==='host'&&s.phase==='lobby'?(s.hostFeaturedCategories??[]):[],featureEligibleCategoryIds:actor.kind==='host'&&s.phase==='lobby'?featureEligible(s,now).map(c=>c.id):[],featuredCategoryIds:s.phase==='lobby'?[]:featuredForRound(s).filter(id=>s.draftPool.includes(id)),
 roundNames:ROUND_NAMES,roundValues:ROUND_VALUES,selected:s.selected,usedKeys:s.usedKeys,chooserId:currentPlayer(s)?.id,
 categories:currentCatalog().categories.filter(c=>!c.activeMonths||availableCategories(new Date(now)).some(x=>x.id===c.id)||(actor.kind==='host'&&s.phase==='lobby'&&s.hostFeaturedCategories?.includes(c.id))||s.draftPool.includes(c.id)||s.selected[0].includes(c.id)||s.selected[1].includes(c.id)).map(c=>({id:c.id,name:c.name,description:c.description,type:c.type})),draftPool:s.draftPool,draftIndex:s.draftIndex,
 draftTurnId:s.players.length&&!s.categoryVote?s.players[(s.draftIndex+s.round*4)%s.players.length]?.id:undefined,
 categoryVote:s.categoryVote?{id:s.categoryVote.id,submittedCount:Object.keys(s.categoryVote.ballots).length,eligibleCount:s.players.length,myBallot:me?s.categoryVote.ballots[me.id]:undefined,totals:s.categoryVote.totals}:undefined,
 active:current,intro,results:res,final:f,feedbackPauseUntil:s.phase==='results'?s.resolution?.feedbackPauseUntil:s.phase==='final-results'?s.final?.feedbackPauseUntil:undefined,
 lastReview:me&&s.resolution&&s.phase==='board'&&s.resolution.round===s.round&&s.resolution.answers[me.id]?.answerFormat==='written'&&!s.resolution.answers[me.id].correct&&s.resolution.answers[me.id].answer.trim()&&s.resolution.answers[me.id].answer!=='(no answer)'&&!s.resolution.reviewedIds?.includes(me.id)?{questionId:s.resolution.questionId}:undefined,myHints:me?.hintsRemaining,paused:!!s.pausedAt,pausedAt:s.pausedAt,announcement:s.announcement,eventLog:s.eventLog.slice(0,10),
 answerFormatRequestCount:s.players.filter(p=>p.pendingChoiceAccess!==undefined).length,yourPlayer:me?.id,playedQuestionIds:s.recentQuestionIds,playedCategoryIds:s.recentCategoryIds??[],offeredCategoryIds:s.recentCategoryOffers??[],
 };
}
export type GameView=ReturnType<typeof makeView>;