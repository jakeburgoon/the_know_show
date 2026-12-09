'use client';
import StructuredAnswer from './StructuredAnswer';
import {PlayerAvatar,AvatarPicker,FloatingWindow} from './PlayerAvatar';
import type {AvatarId} from '@/lib/avatars';
import {PresentationScreen,FinalVoteScreen,StageLogo,titleTiles} from './ShowPresentation';
import {FinalWordTiles,FinalWordRules,FinalWordPurchases} from './FinalWordTiles';
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useParams,useRouter} from 'next/navigation';
import Link from 'next/link';
import {QRCodeSVG} from 'qrcode.react';
import {Trophy,Play,CheckCircle,Users, RotateCcw, Home, Check, X, Music2, ChevronDown, Lightbulb, Settings as SettingsIcon, BookOpen} from 'lucide-react';
import {GreenRoomWelcome} from './GreenRoom';
import {RoomMusicMenu,AudioOutput,SharedSoundtrack,MusicControls} from './RoomMusic';
import {useRoomAudio} from './useRoomAudio';
import {DoubleTakeIcon} from './GameplayIcons';
import {List} from 'lucide-react';
import HostWizard,{SETUP_STEPS} from './HostWizard';
import DisplayConnection from './DisplayConnection';
import TimerPresets from './TimerPresets';
import {TIMING_PRESETS,timingPreset} from '@/lib/timing';
import {SUPER_CATEGORIES,tagsForCategory} from '@/lib/category-taxonomy';
import {nextFormatTip,lobbyFormatSummary} from '@/lib/answer-format-tip';
import QuestionVisual from './QuestionVisual';
import {GameBoard,AnswerForm,ChoiceForm,CategoryArtwork} from './GameControls';
import {returnedBoardTile} from '@/lib/board-flip';
import {AGE_BANDS,AGE_LABELS,AGE_SUPPORT,isAdultAgeBand,type AgeBand} from '@/lib/age-support';
import type {Action,GameView as BaseGameView,Player,Settings} from '@/lib/game';
import {actorToken,type DeviceTab} from '@/lib/device-session';
import {finalStandings} from '@/lib/standings';
import {nextFinalHintCount,clampFinalWager} from '@/lib/final-decision';
import {FeedbackProvider,FeedbackLink} from './Feedback';
import type {FeedbackOffer} from '@/lib/feedback-types';
type GameView=BaseGameView & {feedback?:FeedbackOffer};

const fmt=(n:number)=>n.toLocaleString('en-US');
const remain=(until:number|undefined,now:number)=>until===undefined? '—' : `${Math.max(0,Math.ceil((until-now)/1000))}s`;
/** Visual countdown only: derives from the existing authoritative deadline and frozen clock when paused. */
function QuestionClock({deadline,now,duration,paused=false,preview=false}:{deadline?:number;now:number;duration:number;paused?:boolean;preview?:boolean}){
 const seconds=deadline===undefined?0:Math.max(0,Math.ceil((deadline-now)/1000));
 const fraction=preview||deadline===undefined?1:Math.max(0,Math.min(1,(deadline-now)/(Math.max(1,duration)*1000)));
 const label=paused?'Paused':preview?'Get ready':deadline===undefined?'Waiting':`${seconds} seconds remaining`;
 return <div className="ks-question-clockline"><div className={'ks-question-ring'+(!preview&&!paused&&deadline!==undefined?(seconds<=5?' ks-ring-urgent':seconds<=10?' ks-ring-warning':''):'')} role="timer" aria-label={label}>
   <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="ks-ring-track" cx="50" cy="50" r="43" fill="none" strokeWidth="8"/><circle className="ks-ring-fill" cx="50" cy="50" r="43" fill="none" strokeWidth="8" pathLength="100" strokeDasharray={`${fraction*100} 100`} strokeLinecap="round" transform="rotate(-90 50 50)"/></svg>
   <div className="ks-ring-label" aria-hidden="true"><strong className={paused||preview||deadline===undefined?'ks-ring-word':''}>{paused?'PAUSED':preview?'READY':deadline===undefined?'—':seconds}</strong>{!paused&&!preview&&deadline!==undefined&&<small>SECONDS</small>}</div>
 </div></div>;
}
function QuestionMeta({view,category,points}:{view:GameView;category?:string;points:number}){
 const difficulty=['Easy','Medium','Hard'][view.roundValues[view.round].findIndex(value=>value===points)];
 return <div className="ks-question-meta"><strong>{category}</strong><span>{difficulty?`${difficulty} · `:''}{fmt(points)} pts</span></div>;
}
function BrandFlourish(){return <svg className="ks-brand-flourish" viewBox="0 0 56 56" aria-hidden="true"><g fill="currentColor" transform="rotate(90 28 28)"><path d="M25 25L23 3Q23 1 25 1H31Q33 1 33 3L31 25Q28 27 25 25Z"/><path d="M18 28L3 12Q2 10 4 8L9 4Q11 3 12 5L23 24Q23 27 18 28Z"/><path d="M38 28L53 12Q54 10 52 8L47 4Q45 3 44 5L33 24Q33 27 38 28Z"/></g></svg>;}
function QuestionHeading({view,category,points,final=false,tv=false}:{view:GameView;category?:string;points?:number;final?:boolean;tv?:boolean}){return <div className="ks-question-heading">{final?<div className="ks-question-meta ks-final-meta"><strong>The Final Word</strong><span>{category}</span></div>:<QuestionMeta view={view} category={category} points={points??0}/>}{tv&&<BrandFlourish/>}</div>;}
function Scoreboard({players,chooserId,previousRanks}:{players:Player[];chooserId?:string;previousRanks?:Record<string,number>}){
 return <div className={"v2scores ks-adaptive-roster"+(players.length>8?" ks-large-scores":"")} data-roster-size={players.length<=4?"small":players.length<=8?"medium":"large"}>{[...players].sort((a,b)=>b.score-a.score).map((p,i)=><div className={'v2score '+(chooserId===p.id?'selecting':'')} key={p.id}><span className="v2rank">{1+players.filter(o=>o.score>p.score).length}</span><PlayerAvatar player={p}/><strong>{p.name}</strong>{previousRanks?.[p.id]!==undefined&&previousRanks[p.id]!==1+players.filter(o=>o.score>p.score).length&&<span className={previousRanks[p.id]>1+players.filter(o=>o.score>p.score).length?"ks-rank-up":"ks-rank-down"} aria-label={previousRanks[p.id]>1+players.filter(o=>o.score>p.score).length?"Moved up":"Moved down"}>{previousRanks[p.id]>1+players.filter(o=>o.score>p.score).length?"▲":"▼"}</span>}<b>{fmt(p.score)}</b></div>)}</div>;
}
/** One shared curtain call for the TV, phones and host. Ties share first place. */
function CurtainCall({players,mode='tv',winnerOnly=false}:{players:Player[];mode?:'tv'|'phone';winnerOnly?:boolean}){const {winners,tied}=finalStandings(players);return <section className="ks-r6-stage ks-r6-closing"><StageLogo/>{winnerOnly?<><div className="ks-r6-winner-avatars">{winners.map(p=><PlayerAvatar key={p.id} player={p} large/>)}</div><h1 className="ks-r6-gold-pill ks-r6-win"><Trophy/> {winners.map(p=>p.name).join(' & ')} {tied?'win!':'wins!'}</h1></>:<><h1 className="ks-r6-kicker">Final standings</h1><div className="ks-r6-standings"><Scoreboard players={players}/></div></>}{winnerOnly&&<div className="v13confetti" aria-hidden="true">{Array.from({length:36},(_,i)=><span key={i} style={{left:`${(i*37+11)%100}%`,animationDelay:`${((i*17)%8)/10}s`,animationDuration:`${2.35+((i*7)%13)/10}s`,backgroundColor:i%2?'#fff6d9':'#f8d375'}}/>)}</div>}</section>}
/** Reveal the correct answer, then briefly show standings on phones and TV. */
function AnswerReveal({view,now,final=false,feedback=false,requestPause}:{view:GameView;now:number;final?:boolean;feedback?:boolean;requestPause?:(offer:FeedbackOffer)=>Promise<number>}){
 const answer=final?view.final?.answer:view.results?.answer;
 const me=view.players.find(p=>p.id===view.yourPlayer);
 const r=me?(final?view.final?.results?.find(x=>x.id===me.id):view.results?.answers[me.id]):undefined;
 const positive=!!r&&(r.correct||r.points>0);
 const showScores=now>=((view.results?.finishedAt??now)+1000);
 return <section className={"ks-r6-stage ks-r6-reveal"+(view.players.length>8?" ks-large-reveal":"")} aria-live="polite"><h2 className="ks-r6-kicker">The answer is</h2>{final&&view.final?.tiles?.length?<FinalWordTiles tiles={view.final.tiles} reveal/>:<h1 className="ks-r6-answer">{answer}</h1>}
 <QuestionVisual image={final?view.final?.image:view.results?.image} compact/>
 {me&&<div className={'ks-r6-personal '+(positive?'correct':'incorrect')}><PlayerAvatar player={me} large/><div><h3>{r?.correct?'You got it!':positive?'Partial credit!':r?'Not quite!':'No answer'}</h3>{r&&<p>Your answer: {r.answer}</p>}<strong>{(r?.points??0)>0?'+':''}{fmt(r?.points??0)} points</strong><small>Total: {fmt(me.score)}</small></div><span className="ks-r6-result-icon">{positive?<Check/>:<X/>}</span></div>}
 {!final&&showScores&&<div className="ks-r6-standings"><Scoreboard players={view.players} previousRanks={view.results?.previousRanks}/></div>}{feedback&&view.feedback?.kind==='question'&&<FeedbackLink offer={view.feedback} requestPause={requestPause}/>}
 </section>;
}
/** Shared pre-question card; no prompt or answer is exposed here. */
function QuestionIntro({view}:{view:GameView}){
 const points=view.intro?.points??0;
 const difficulty=['Easy','Medium','Hard'][view.roundValues[view.round].findIndex(value=>value===points)];
 return <section className="v2card ks-oxford-panel ks-r10-intro" aria-live="polite"><span className="ks-r10-overlap">{view.roundNames[view.round]}</span><div className="ks-r11-intro-core"><h2 className="ks-r10-outlined">{view.intro?.category}</h2><div className="ks-r10-intro-points"><strong>{difficulty}</strong><b>{fmt(points)}</b><small>POINTS</small></div></div><p className="ks-r10-script">Get ready for your question</p></section>;
}
function Board({view,onChoose,tv=false,flipKey}:{view:GameView;onChoose?:(key:string)=>void;tv?:boolean;flipKey?:string}){
 return <GameBoard columns={view.selected[view.round].map(id=>({id,name:view.categories.find(c=>c.id===id)?.name||id,description:view.categories.find(c=>c.id===id)?.description,tiles:view.roundValues[view.round].map((value,i)=>{const key=`${id}:${i}`;return {key,value,used:view.usedKeys.includes(key)};})}))} onChoose={onChoose} tv={tv} flipKey={flipKey}/>;
}
function HostFeaturedPicker({view,busy,onChange,expanded=false}:{view:GameView;busy:boolean;onChange:(ids:string[])=>void;expanded?:boolean}){
 const [search,setSearch]=useState('');
 const [topic,setTopic]=useState<string|null>(null);
 const selected=view.hostFeaturedCategories??[];
 const eligible=new Set(view.featureEligibleCategoryIds??[]);
 const all=view.categories.filter(c=>eligible.has(c.id));
 const query=search.trim().toLowerCase();
 const activeTopic=SUPER_CATEGORIES.find(t=>t.id===topic);
 const options=all.filter(c=>query?`${c.name} ${c.description}`.toLowerCase().includes(query):topic?tagsForCategory(c.id).includes(topic):true).sort((a,b)=>a.name.localeCompare(b.name));
 const Wrapper=expanded?'section':'details';
 return <Wrapper className={"ks-host-featured"+(expanded?" ks-r9-featured-expanded":"")}>
   {!expanded&&<summary>★ It’s Your Show… <span>{selected.length}/4 featured</span></summary>}
   <div className="ks-r9-featured-intro ks-r11-featured-cream"><strong>Make the show your own!</strong><p>Choose up to four categories to feature during Build the Board. They’ll be marked with a gold star, but players still decide which categories to play.</p><div className="ks-featured-count"><span aria-hidden="true">{Array.from({length:4},(_,i)=><b key={i} className={i<selected.length?'filled':''}>{i<selected.length?'★':'☆'}</b>)}</span> {selected.length} of 4 featured</div></div>
   {selected.length>0&&<div className="ks-featured-selected">{selected.map(id=><button type="button" key={id} disabled={busy} onClick={()=>onChange(selected.filter(x=>x!==id))} aria-label={`Remove ${view.categories.find(c=>c.id===id)?.name||id}`}><span>★ {view.categories.find(c=>c.id===id)?.name||id}</span><X size={15}/></button>)}</div>}
   <label>Browse by topic or find a category<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search all categories..."/></label>
   <nav className="ks-topic-nav" aria-label="Topic navigation"><button type="button" className={!topic&&!query?'active':''} aria-pressed={!topic&&!query} onClick={()=>{setTopic(null);setSearch('');}}>▦ All Topics</button>{(activeTopic||query)&&<span className="ks-topic-current">{query?'Search results':activeTopic?.name}</span>}</nav>
   {!topic&&!query?<div className="ks-topic-grid">{SUPER_CATEGORIES.map(t=>{const count=all.filter(c=>tagsForCategory(c.id).includes(t.id)).length;return <button type="button" key={t.id} disabled={!count} onClick={()=>setTopic(t.id)}><strong>{t.name}</strong><small>{count} {count===1?'category':'categories'}</small></button>;})}</div>:<div className="ks-featured-options" role="group" aria-label="Available host-featured categories">{options.map(c=><button type="button" key={c.id} className={selected.includes(c.id)?'selected':''} aria-pressed={selected.includes(c.id)} disabled={busy||(!selected.includes(c.id)&&selected.length>=4)} onClick={()=>onChange(selected.includes(c.id)?selected.filter(id=>id!==c.id):[...selected,c.id])}><strong>{c.name}</strong><span>{selected.includes(c.id)?'✓':'＋'}</span></button>)}{!options.length&&<p>No matching categories.</p>}</div>}

   {selected.length>=4&&<small>Four selected. Remove a category to choose another.</small>}
   {selected.length>0&&<button className="ks-featured-clear" type="button" disabled={busy} onClick={()=>onChange([])}>Clear all featured categories</button>}
 </Wrapper>;
}
function DifficultyLegend({view}:{view:GameView}){return <div className="ks-difficulty-legend" aria-label="Difficulty and points">{view.roundValues[view.round].map((v,i)=><span key={v}>{['Easy','Medium','Hard'][i]} <strong>{fmt(v)}</strong></span>)}</div>;}
function FeaturedLabel(){return <span className="ks-featured-label">★ Host featured</span>;}
function CategoryVoting({view,busy,onVote,onClose}:{view:GameView;busy:boolean;onVote?:(ids:string[])=>void;onClose?:()=>void}){
 const vote=view.categoryVote!;
 const ballotKey=`knowshow:ballot:${view.roomId}:${vote.id}:${view.yourPlayer??'host'}`;
 const [picks,setPicks]=useState<string[]>(()=>{try{const saved=JSON.parse(sessionStorage.getItem(ballotKey)||'[]');return Array.isArray(saved)?saved.filter((id:unknown)=>typeof id==='string'&&view.draftPool.includes(id)).slice(0,4):[];}catch{return [];}});
 useEffect(()=>{if(!onVote)return;try{if(vote.myBallot!==undefined)sessionStorage.removeItem(ballotKey);else sessionStorage.setItem(ballotKey,JSON.stringify(picks));}catch{}},[ballotKey,picks,vote.myBallot,onVote]);
 const locked=vote.myBallot!==undefined;
 const chosen=vote.myBallot??picks;
 return <section className="v2draftscene ks-compact-draft" aria-label="Category voting">
   <header className="v2drafthero ks-r11-draft-header"><div className="ks-draft-title"><div className="ks-r11-draft-titleline"><h1>Build the Board</h1><span className="ks-r11-draft-round">{view.roundNames[view.round]}</span></div><strong className="ks-ballot-count">{vote.submittedCount}/{vote.eligibleCount} voted</strong></div><div className="v2draftturn" role="status"><strong>{locked?'Your vote is locked in!':onVote?`Vote for up to 4 · ${chosen.length}/4 selected`:'Vote totals are hidden until voting closes.'}</strong></div></header>
   <div className="v2draftavailable"><div className="v2draftoptions">{view.draftPool.map(id=>{const cat=view.categories.find(c=>c.id===id);if(!cat)return null;const checked=chosen.includes(id);const content=<><strong>{cat.name}</strong>{view.featuredCategoryIds?.includes(id)&&<FeaturedLabel/>}<span className="v2draftdescription">{cat.description}</span>{checked&&<span className="ks-draft-check" aria-hidden="true">✓ Selected</span>}</>;return onVote?<button type="button" key={id} aria-pressed={checked} disabled={busy||view.paused||locked||(!checked&&picks.length>=4)} className={'v2draftoption'+(checked?' ks-vote-picked':'')} onClick={()=>setPicks(old=>old.includes(id)?old.filter(x=>x!==id):old.length<4?[...old,id]:old)}>{content}</button>:<div key={id} className="v2draftoption v2draftoptionread">{content}</div>;})}</div>
   {onVote&&!locked&&<button type="button" className="v2primary ks-vote-submit" disabled={busy||view.paused||!picks.length} onClick={()=>onVote(picks)}>Submit vote ({picks.length}/4)</button>}
   {locked&&<p role="status">Waiting for the remaining players.</p>}
   {onClose&&<><button type="button" className="v2small ks-vote-submit" disabled={busy||view.paused} onClick={()=>{if(window.confirm(`Close voting with ${vote.submittedCount} of ${vote.eligibleCount} ballots? Ties and unfilled places are decided randomly.`))onClose();}}>Close voting now</button><small>Use this only if someone cannot submit. All submitted ballots count.</small></>}
   </div></section>;
}
function CategoryVoteResult({view}:{view:GameView}){
 const vote=view.categoryVote;
 if(!vote?.totals||view.usedKeys.some(key=>view.selected[view.round].some(id=>key.startsWith(`${id}:`))))return null;
 return <div className="ks-vote-results" role="status"><strong>The votes are in!</strong><span>{vote.submittedCount} of {vote.eligibleCount} ballots · Winning categories</span><div>{view.selected[view.round].map(id=><span key={id}>{view.categories.find(c=>c.id===id)?.name||id} · {vote.totals?.[id]??0} votes</span>)}</div></div>;
}
function DraftStage({view,chooserName,canPick,disabled=false,onChoose}:{view:GameView;chooserName:string;canPick:boolean;disabled?:boolean;onChoose?:(id:string)=>void}){
 const chosen=view.selected[view.round];
 return <section className="v2draftscene ks-compact-draft" aria-label="Category draft">
   <header className="v2drafthero ks-r11-draft-header">
     <div className="ks-draft-title"><div className="ks-r11-draft-titleline"><h1>Build the Board</h1><span className="ks-r11-draft-round">{view.roundNames[view.round]}</span></div><div className="v2draftprogress" role="progressbar" aria-label="Categories chosen" aria-valuemin={0} aria-valuemax={4} aria-valuenow={chosen.length}><strong>{chosen.length} / 4 selected</strong>{Array.from({length:4},(_,i)=><span key={i} className={i<chosen.length?'filled':''} aria-hidden="true"/>)}</div></div>
     <div className={'v2draftturn '+(canPick?'yourturn':'')} role="status"><strong className="ks-r11-turn-copy">{canPick?(view.settings.mode==='teams'?'Your team’s turn to choose!':'It’s your turn to choose!'):`${chooserName}’s turn to choose`}</strong></div>
   </header>
   <div className="v2draftavailable"><div className="v2draftoptions">{view.draftPool.map(id=>{
     const cat=view.categories.find(c=>c.id===id);if(!cat)return null;
     const selectionIndex=chosen.indexOf(id);const picked=selectionIndex>=0;const selectedBy=picked&&view.players.length?view.players[(selectionIndex+view.round*4)%view.players.length]?.name:undefined;const featured=view.featuredCategoryIds?.includes(id);
     const content=<><strong>{cat.name}</strong>{featured&&<FeaturedLabel/>}<span className="v2draftdescription">{cat.description}</span>{picked&&<span className="ks-draft-check">✓ {selectedBy?`Selected by ${selectedBy}`:'Selected'}</span>}</>;
     const label=`${cat.name}${featured?' (Host featured)':''}${picked?' (Selected)':''}: ${cat.description}`;
     return canPick&&!picked?<button type="button" key={id} className="v2draftoption" disabled={disabled||view.paused} onClick={()=>onChoose?.(id)} aria-label={`Choose ${label}`}>{content}</button>:<div key={id} className={'v2draftoption v2draftoptionread'+(picked?' ks-draft-picked':'')} aria-label={label}>{content}</div>;
   })}</div></div>
 </section>;
}
function TVDraftHeading({view}:{view:GameView}){return <div className="ks-tv-draft-heading ks-r11-draft-header"><div className="ks-r11-draft-titleline"><h2 className="ks-draft-title-pill">Build the Board</h2><span className="ks-r11-draft-round">{view.roundNames[view.round]}</span></div><div className="ks-draft-chooser">{view.categoryVote?'Vote on your phone!':`${view.players.find(p=>p.id===view.draftTurnId)?.name||(view.settings.mode==='teams'?'A team':'A player')} is choosing.`}</div><div className="ks-draft-progress-pill" role="status">{view.categoryVote?`${view.categoryVote.submittedCount} / ${view.categoryVote.eligibleCount} ballots submitted`:`${view.selected[view.round].length} of 4 categories selected`}</div></div>;}
function TV({view,code,origin,now,preview=false,returnToHost=false,audioPanel,connectionNotice,flipKey}:{view:GameView;code:string;origin:string;now:number;preview?:boolean;returnToHost?:boolean;audioPanel?:ReactNode;connectionNotice?:ReactNode;flipKey?:string}){
 const questionStage=['intro','question','final-question'].includes(view.phase);
 const cinematicStage=questionStage&&(view.phase!=='intro'||Boolean(view.intro?.prompt));
 const fullStage=questionStage||['draft','finished','results','final-results','final-vote','final-wager'].includes(view.phase);
 return <main className={"v2tv ks-phase-"+view.phase+(view.phase==='finished'?" v13tvfinished":"")+(view.phase==='draft'?" ks-tv-draft-compact":"")+(view.phase==='board'?" ks-tv-board-phase":"")+(questionStage?" ks-tv-question-phase":"")}>
   <header className={'v2tvhead'+(cinematicStage?' ks-cinematic-head':view.phase==='draft'?' ks-draft-head':'')}><Link href="/"><img className="v1brandlogo" src={['board','draft'].includes(view.phase)?'/know-show-logo-tight.png':'/know-show-logo.png'} alt="The Know Show"/></Link>{cinematicStage?<QuestionHeading tv view={view} final={view.phase==='final-question'} category={view.phase==='final-question'?view.final?.category:view.phase==='intro'?view.intro?.category:view.active?.category} points={view.phase==='intro'?view.intro?.points:view.active?.points}/>:['draft','board'].includes(view.phase)?null:<span>{view.phase==='lobby'?'THE GREEN ROOM':view.phase.startsWith('final')?'THE FINAL WORD':view.phase==='finished'?'THE CURTAIN CALL':view.roundNames[view.round]}</span>}<div className="ks-tv-head-actions">{view.phase==='lobby'&&<span>{code}</span>}{returnToHost&&<Link className="ks-tv-back" href={`/room/${code}?view=host`}>← Back to {view.phase==='lobby'?'Green Room':'Host View'}</Link>}</div></header>
   {connectionNotice}<div className={"v2tvcolumns"+(fullStage?" ks-tv-full-stage":"")}><section className="v2tvmain">
     {view.phase==='lobby'&&<div className="ks16-tv-lobby"><GreenRoomWelcome view={view} tv/><div className="ks16-tv-invite"><h2>Scan to join</h2>{origin&&<div className="v2qrcard"><QRCodeSVG value={`${origin}/room/${code}`} size={200} level="M" marginSize={2}/></div>}<p className="v2roomcode">Room code: <strong>{code}</strong></p></div></div>}
     {view.phase==='draft'&&<section className="v2tvdraft" aria-label="Category draft on TV"><TVDraftHeading view={view}/>
       <div className="v2tvdraftoptions ks-tv-draft-eight">{view.draftPool.map(id=>{const cat=view.categories.find(c=>c.id===id);const selectionIndex=view.selected[view.round].indexOf(id);const picked=selectionIndex>=0;const selectedBy=picked&&!view.categoryVote&&view.players.length?view.players[(selectionIndex+view.round*4)%view.players.length]?.name:undefined;return <div className={'v2tvdraftitem'+(picked?' ks-tv-draft-picked':'')} key={id}><CategoryArtwork id={id}/><strong>{cat?.name||id}</strong>{view.featuredCategoryIds?.includes(id)&&<FeaturedLabel/>}<small>{cat?.description||''}</small>{picked&&<div className="ks-tv-selected-by"><Check size={21} strokeWidth={3}/>{selectedBy?`Selected by ${selectedBy}`:'Selected by vote'}</div>}</div>;})}</div>
     </section>}
     {view.phase==='board'&&<><div className="ks-board-turn" role="status"><span className="ks-board-round ks-r10-outlined">{view.roundNames[view.round]}</span><span className="ks-r11-turn-copy">{view.players.find(p=>p.id===view.chooserId)?.name} chooses the next question</span></div><CategoryVoteResult view={view}/><Board view={view} tv flipKey={flipKey}/></>}
     {view.phase==='intro'&&!view.intro?.prompt&&<QuestionIntro view={view}/>}
     {view.phase==='intro'&&view.intro?.prompt&&<div className="v2tvstage ks-cinematic-question"><div className="ks-question-panel"><h2 className="v2question">{view.intro.prompt}</h2><QuestionVisual image={view.intro.image}/></div><QuestionClock now={now} duration={view.settings.answerSeconds} paused={view.paused} preview/><p className="ks-preview-status ks-question-status">Read the question</p></div>}
     {view.phase==='question'&&<div className="v2tvstage ks-cinematic-question"><div className="ks-question-panel"><h2 className="v2question">{view.active?.prompt}</h2><QuestionVisual image={view.active?.image}/></div><QuestionClock now={now} deadline={view.soundCue?.deadline??((view.active?.deadlineAt||0)+(view.settings.mode==='individual'?Math.max(0,...view.players.map(p=>p.bonusTimeSeconds||0))*1000:0))} duration={(view.active?.responseSeconds??view.settings.answerSeconds)+(view.settings.mode==='individual'?Math.max(0,...view.players.map(p=>p.bonusTimeSeconds||0)):0)} paused={view.paused}/><p className="ks-question-status">{view.settings.mode==='individual'?`${view.active?.submissionCount||0}/${view.players.length} answers received`:`${view.players.find(p=>p.id===view.active?.answeringId)?.name} ${view.active?.stealTurn?'can steal':'is answering'}`}</p></div>}
     {view.phase==='results'&&view.results&&<AnswerReveal view={view} now={now}/>}
     {view.phase==='final-vote'&&<FinalVoteScreen view={view}/>}
     {view.phase==='final-wager'&&<div className="v2tvstage"><FinalWordTiles tiles={titleTiles}/><p>Place your private wager on your phone.</p><p>{view.final?.wagerCount||0} / {view.players.length} wagers locked</p><h3 className="ks-r6-gold-pill">{view.final?.category}</h3>{view.final?.topicPreview&&<p>{view.final.topicPreview}</p>}</div>}
     {view.phase==='final-question'&&<div className="v2tvstage ks-cinematic-question ks-final-cinematic"><div className="ks-question-panel"><div className="ks-final-prompt-content"><h2 className="v2question">{view.final?.prompt}</h2><QuestionVisual image={view.final?.image}/></div></div><QuestionClock now={now} deadline={view.final?.deadlineAt} duration={view.settings.finalSeconds} paused={view.paused} preview={now<(view.final?.startedAt??0)}/><FinalWordTiles tiles={view.final?.tiles}/><p className="ks-question-status">{now<(view.final?.startedAt??0)?'Read the question':`${view.final?.answerCount||0}/${view.players.length} final answers received`}</p></div>}
     {view.phase==='final-results'&&<AnswerReveal view={view} now={now} final/>}
     {view.phase==='finished'&&<CurtainCall players={view.players} winnerOnly={now<(view.finishedAt??0)+5000}/>}
     {(view.feedbackPauseUntil??0)>now&&<p className="v2alert" role="status">A brief feedback break — gameplay resumes in {remain(view.feedbackPauseUntil,now)}.</p>}
     {view.paused&&<div className="v2paused">THE SHOW IS PAUSED</div>}
   </section><aside className={"v2tvside"+(questionStage?" ks-tv-side-parked":fullStage?" ks-tv-full-audio":"")} aria-hidden={questionStage} inert={questionStage}>{(['board','draft'].includes(view.phase)||(!fullStage&&view.phase!=='lobby'))&&<section className="ks-r11-tv-scores"><h3>Leaderboard</h3><Scoreboard players={view.players} chooserId={view.phase==='board'?view.chooserId:view.phase==='draft'?view.draftTurnId:undefined}/></section>}
   {!preview&&audioPanel}
   </aside></div>
 </main>;
}

/** The selected show format is the default; hosts may customize individual seats. */
const PLAYER_SUPPORT=['off','hard','medium-hard','all'] as const;
const PLAYER_SUPPORT_LABELS=['Write first','Choices for Hard questions','Choices for Medium and Hard questions','Choices for all regular questions'] as const;
const formatLabel=(value:Player['choiceAccess'])=>PLAYER_SUPPORT_LABELS[Math.max(0,PLAYER_SUPPORT.indexOf(value??'off'))];
function AnswerFormatPicker({value,onChange}:{value:NonNullable<Player['choiceAccess']>;onChange:(value:NonNullable<Player['choiceAccess']>)=>void}){return <div className="ks-format-picker"><label>How would you like to answer questions?<select value={value==='off'?'off':value==='all'?'all':'mixed'} onChange={e=>onChange(e.target.value==='mixed'?'hard':e.target.value as NonNullable<Player['choiceAccess']>)}><option value="off">Write my own answers</option><option value="all">Choose from four options</option><option value="mixed">A mixture of both</option></select></label>{(value==='hard'||value==='medium-hard')&&<label>When would you like answer choices?<select value={value} onChange={e=>onChange(e.target.value as 'hard'|'medium-hard')}><option value="hard">Hard questions only</option><option value="medium-hard">Medium and Hard questions</option></select></label>}<small>Choose the experience you’ll enjoy most. Your host may adjust settings to suit the group. The final question is written for everyone.</small></div>;}
function PlayerAnswerSupport({player,busy,onSave,individual,onAgeSave,settings}:{player:Player;busy:boolean;onSave:(choice:Player['choiceAccess'])=>Promise<boolean>;individual:boolean;onAgeSave:(age:AgeBand|null)=>Promise<boolean>;settings:Settings}){
 const currentIndex=()=>Math.max(0,PLAYER_SUPPORT.indexOf(player.choiceAccess??'off'));
 const [level,setLevel]=useState(currentIndex);
 const [localMinorAge,setLocalMinorAge]=useState<AgeBand|null>(null);
 const pending=useRef<number|null>(null);
 const saveTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const onSaveRef=useRef(onSave);onSaveRef.current=onSave;
 const serverLevel=useRef(currentIndex());serverLevel.current=currentIndex();
 useEffect(()=>{
   if(pending.current===serverLevel.current)pending.current=null;
   if(pending.current===null)setLevel(serverLevel.current);
 },[player.choiceAccess]);
 useEffect(()=>()=>{if(saveTimer.current!==null)clearTimeout(saveTimer.current);},[]);
 const choose=(next:number)=>{
   setLevel(next);pending.current=next;
   if(saveTimer.current!==null)clearTimeout(saveTimer.current);
   saveTimer.current=setTimeout(async()=>{
     const saved=await onSaveRef.current(PLAYER_SUPPORT[next]);
     if(!saved){pending.current=null;setLevel(serverLevel.current);}
   },350);
 };
 const chooseAge=async(value:string)=>{
   // An age selection supersedes any slider change that has not been sent yet.
   if(saveTimer.current!==null){clearTimeout(saveTimer.current);saveTimer.current=null;}
   pending.current=null;setLevel(serverLevel.current);
   const age=value==='unspecified'?null:value as AgeBand;
   if(await onAgeSave(age))setLocalMinorAge(age&&!isAdultAgeBand(age)?age:null);
 };
 const summary=lobbyFormatSummary(settings);
 const controls=<>
   {individual&&(player.ageBand??localMinorAge)&&<div className="ks-age-note">Age-based suggestion: {formatLabel(AGE_SUPPORT[(player.ageBand??localMinorAge)!])}. <button type="button" className="v2small" disabled={busy} onClick={()=>choose(PLAYER_SUPPORT.indexOf(AGE_SUPPORT[(player.ageBand??localMinorAge)!]))}>Use suggestion</button></div>}
   <label htmlFor={`support-${player.id}`}>When should this player see answer choices?</label>
   <p className="ks-support-selected">{PLAYER_SUPPORT_LABELS[level]}</p>
   <input id={`support-${player.id}`} type="range" min={0} max={3} step={1} value={level} disabled={busy} aria-label={`When should ${player.name} see answer choices?`} aria-valuetext={PLAYER_SUPPORT_LABELS[level]} onChange={e=>choose(Number(e.target.value))}/>
   <div className="ks-support-ticks" aria-hidden="true"><span>Never</span><span>Hard only</span><span>Medium + Hard</span><span>All</span></div>
   <small className="ks-age-note">{summary.individual?'Respect player preferences whenever possible. ':''}Adjust the answer format to suit the group. Different answer formats can help level the playing field across ages and abilities, or make the game more relaxing and enjoyable.</small>
 </>;
 return <div className="ks-player-support">
   <div className="ks-player-format-current"><strong>{PLAYER_SUPPORT_LABELS[level]}</strong>{!summary.individual&&PLAYER_SUPPORT[level]!==summary.defaultAccess&&<small>Customized</small>}</div>
   {individual&&<div className="ks-age-support"><label htmlFor={`age-${player.id}`}>Player age range (optional)</label><select id={`age-${player.id}`} value={player.ageBand??localMinorAge??'unspecified'} disabled={busy} onChange={e=>void chooseAge(e.target.value)}><option value="unspecified">Not specified</option>{AGE_BANDS.map(age=><option key={age} value={age}>{AGE_LABELS[age]}</option>)}</select><small>Adult age ranges help improve question difficulty. Age-based format suggestions are optional.</small></div>}
   {summary.individual&&player.requestedChoiceAccess!==undefined&&<small>Requested: {formatLabel(player.requestedChoiceAccess)}</small>}{player.pendingChoiceAccess!==undefined&&<small>New request: {formatLabel(player.pendingChoiceAccess)} — {summary.individual?'adjust the slider':'open Customize answer format'} to respond.</small>}
   {summary.individual?<div className="ks-player-format-controls">{controls}</div>:<details className="ks-player-format-customize"><summary>Customize answer format <ChevronDown size={16} aria-hidden="true"/></summary><div className="ks-player-format-controls">{controls}</div></details>}
 </div>;
}
function PlayerAgeOnly({player,busy,onSave}:{player:Player;busy:boolean;onSave:(age:AgeBand|null)=>Promise<boolean>}){const [minor,setMinor]=useState<AgeBand|null>(null);return <label className="ks161-age">Age range (optional)<select aria-label={`Age range for ${player.name}`} value={player.ageBand??minor??'unspecified'} disabled={busy} onChange={async e=>{const age=e.target.value==='unspecified'?null:e.target.value as AgeBand;if(await onSave(age))setMinor(age&&!isAdultAgeBand(age)?age:null);}}><option value="unspecified">Not specified</option>{AGE_BANDS.map(age=><option key={age} value={age}>{AGE_LABELS[age]}</option>)}</select></label>;}
function BrandedRoomLoading(){
 return <main className="ks-stage-loading" role="status" aria-live="polite" aria-label="Preparing The Know Show">
   <div className="ks-stage-loading-card">
     <img src="/know-show-logo.png" alt="The Know Show" />
     <p>SETTING THE STAGE</p>
     <h1>Getting your show ready…</h1>
     <div className="ks-stage-loading-meter" aria-hidden="true"><span/></div>
   </div>
 </main>;
}
function activeForDraft(view:GameView,id?:string){return Boolean(view.active&&(view.settings.mode==='individual'||view.active.answeringId===id));}
export default function ShowRoom(props:{displayOnly?:boolean}){return <FeedbackProvider><ShowRoomContent {...props}/></FeedbackProvider>;}
function ShowRoomContent({displayOnly=false}:{displayOnly?:boolean}){
 const params=useParams<{code:string}>(),router=useRouter();const code=String(params.code||'').toUpperCase();
 const [ready,setReady]=useState(false),[hostToken,setHostToken]=useState(''),[playerToken,setPlayerToken]=useState(''),[tab,setTab]=useState<DeviceTab>('player'),[origin,setOrigin]=useState('');
 const [connectionLost,setConnectionLost]=useState(false);
 const [hostPanelOpen,setHostPanelOpen]=useState(false),[hostSnapshot,setHostSnapshot]=useState<GameView|null>(null),[hostPanelError,setHostPanelError]=useState('');
 const closeHostPanel=()=>{setHostPanelOpen(false);setFocusDispute(false);setFocusFormatReview(false);autoReturnFromDispute.current=false;};
 const [view,setView]=useState<GameView|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[now,setNow]=useState(Date.now());
 // Only animate an observed return to the board; initial load and reconnect do not replay history.
 const previousBoardView=useRef<GameView|null>(null);
 const flippedKeys=useRef(new Set<string>());
 const [flipKey,setFlipKey]=useState<string|undefined>();
 useLayoutEffect(()=>{
   const before=previousBoardView.current;previousBoardView.current=view;
   if(!view||before?.showInstance!==view.showInstance){flippedKeys.current.clear();setFlipKey(undefined);return;}
   if(view.phase!=='board'){setFlipKey(undefined);return;}
   const key=returnedBoardTile(before,view);
   if(key&&!flippedKeys.current.has(key)){flippedKeys.current.add(key);setFlipKey(key);}
 },[view]);
 useEffect(()=>{if(!flipKey)return;const timer=window.setTimeout(()=>setFlipKey(undefined),850);return()=>window.clearTimeout(timer);},[flipKey]);
 const [joinAvatar,setJoinAvatar]=useState<AvatarId|undefined>(undefined);
 const [standingsOpen,setStandingsOpen]=useState(false),[qrOpen,setQrOpen]=useState(false),[featuredOpen,setFeaturedOpen]=useState(false);
 const [joinFormat,setJoinFormat]=useState<NonNullable<Player['choiceAccess']>>('off');
 const [requestFormat,setRequestFormat]=useState<NonNullable<Player['choiceAccess']>|null>(null);
 const [wagerNotice,setWagerNotice]=useState('');
 const [name,setName]=useState(''),[answerDraft,setAnswerDraft]=useState(''),[finalDraft,setFinalDraft]=useState(''),[doubleTake,setDoubleTake]=useState(false),[wager,setWager]=useState(0);
 const [pairOpen,setPairOpen]=useState(false),[joinOpen,setJoinOpen]=useState(true),[scoreEdits,setScoreEdits]=useState<Record<string,string>>({});
 const [setupStep,setSetupStep]=useState(0),[hostPlaying,setHostPlaying]=useState(true),[hostName,setHostName]=useState('');
 const [timerSounds,setTimerSounds]=useState(false),[draftSaved,setDraftSaved]=useState(false),[returnToHost,setReturnToHost]=useState(false);
 const [focusDispute,setFocusDispute]=useState(false);
 const [focusFormatReview,setFocusFormatReview]=useState(false);
 const formatReviewTargetRef=useRef<HTMLDivElement>(null);
 const [showPlayerSettingsTip,setShowPlayerSettingsTip]=useState(false);
 const firstPlayerSettingsTip=useRef(false);
 const disputeTargetRef=useRef<HTMLElement>(null);
 const [serverOffset,setServerOffset]=useState(0);
 const serverOffsetRef=useRef(0),serverClockReady=useRef(false);
 const lastSoundSecond=useRef<number|null>(null),lastSoundQuestion=useRef(''),soundContext=useRef<AudioContext|null>(null),autoReturnFromDispute=useRef(false);
 const draftRef=useRef(''),finalDraftRef=useRef(''),finalHydrated=useRef('');
 draftRef.current=answerDraft;finalDraftRef.current=finalDraft;
 const saveId=useRef(0);
 const lastRev=useRef(-1);const lastKey=useRef('');const [shareMessage,setShareMessage]=useState('');
 const authToken=displayOnly?'':actorToken(tab,{hostToken,playerToken});
 const authMarker=`${tab}:${authToken}`;
 const authRef=useRef(authMarker);
 authRef.current=authMarker;
 useEffect(()=>{
   let cancelled=false;
   setOrigin(window.location.origin);
   try {const legacy=Number(localStorage.getItem(`knowshow:${code}:setupStep`)||0);setSetupStep(Math.min(SETUP_STEPS,Math.max(0,Number(localStorage.getItem(`knowshow:${code}:setup16`)??(legacy>=3?SETUP_STEPS:0)))));setHostName(localStorage.getItem(`knowshow:${code}:hostName`)||'');setHostPlaying(localStorage.getItem(`knowshow:${code}:hostOnly`)!=='true');setTimerSounds(false);}catch{/* Private browsing is fine. */}
   if(displayOnly){
     try{setReturnToHost(Boolean(localStorage.getItem(`knowshow:${code}:host`)));}catch{/* Some TV browsers disable storage. */}
     setReady(true);return;
   }
   async function initialize(){
     const query=new URLSearchParams(window.location.search);const fragment=new URLSearchParams(window.location.hash.slice(1));const paired=fragment.get('hostToken')||query.get('hostToken');const returningToHost=query.get('view')==='host';
     // Pair links carry their private token in a fragment, never in a server request URL. Accept old query links too.
     if(paired||returningToHost){query.delete('hostToken');query.delete('view');fragment.delete('hostToken');window.history.replaceState(null,'',window.location.pathname+(query.size?'?'+query.toString():'')+(fragment.size?'#'+fragment.toString():''));}
     let h=paired||localStorage.getItem(`knowshow:${code}:host`)||'';
     let p=localStorage.getItem(`knowshow:${code}:player`)||'';
     // v0.2 kept one credential. Identify its role once and retain BOTH credentials.
     const legacy=localStorage.getItem(`knowshow:${code}`)||'';
     if(legacy&&legacy!==h&&legacy!==p){
       try{
         const res=await fetch(`/api/rooms/${code}`,{headers:{Authorization:`Bearer ${legacy}`},cache:'no-store'});
         if(res.ok){const d=await res.json();if(d.role?.kind==='host'&&!h)h=legacy;else if(d.role?.kind==='player'&&!p)p=legacy;}
       }catch{/* The room may be temporarily unavailable; saved credentials remain untouched. */}
     }
     if(cancelled)return;
     if(h)localStorage.setItem(`knowshow:${code}:host`,h);
     if(paired){setSetupStep(SETUP_STEPS);localStorage.setItem(`knowshow:${code}:setup16`,String(SETUP_STEPS));}
     if(p)localStorage.setItem(`knowshow:${code}:player`,p);
     setHostToken(h);setPlayerToken(p);const savedTab=localStorage.getItem(`knowshow:${code}:view`);setTab((paired||returningToHost||savedTab==='host')&&h?'host':p?'player':h?'host':'player');setReady(true);
   }
   void initialize().catch(()=>{if(!cancelled){setError('Could not restore this device’s saved seat. Check browser storage and retry.');setReady(true);}});return()=>{cancelled=true;};
 },[code,displayOnly]);
 const switchTab=(next:DeviceTab)=>{
   // During play, Host Controls is a dialog, not a role/tab transition.
   if(next==='host'&&hostToken&&view&&view.phase!=='lobby'&&view.phase!=='finished'&&view.phase!=='closed'){setHostPanelOpen(true);return;}
   if(next===tab)return;
   // Audio transport lives above the view branches; switching tabs does not stop it.
   // Role-gated panels remain hidden until the new role-specific view arrives.
   lastRev.current=-1;setError('');setTab(next);try{localStorage.setItem(`knowshow:${code}:view`,next);}catch{}
 };
 // A paired host entering a live room keeps the normal player/spectator surface underneath.
 useEffect(()=>{if(!displayOnly&&tab==='host'&&view?.role.kind==='host'&&view.phase!=='lobby'&&view.phase!=='finished'&&view.phase!=='closed'){setHostPanelOpen(true);lastRev.current=-1;setTab('player');}},[displayOnly,tab,view?.role.kind,view?.phase]);
 useEffect(()=>{if(!hostPanelOpen||!hostToken)return;let cancelled=false;let pending=false;const controller=new AbortController();setHostPanelError('');
   const load=async()=>{if(pending)return;pending=true;try{const response=await fetch(`/api/rooms/${code}`,{headers:{Authorization:`Bearer ${hostToken}`},cache:'no-store',signal:controller.signal});const data:GameView=await response.json();if(!response.ok||data.role?.kind!=='host')throw Error('Host controls could not be loaded.');if(!cancelled){setHostSnapshot(old=>!old||data.revision>=old.revision?data:old);setHostPanelError('');}}catch(e){if(!cancelled)setHostPanelError(e instanceof Error?e.message:'Reconnecting host controls…');}finally{pending=false;}};
   void load();const timer=window.setInterval(()=>void load(),1250);return()=>{cancelled=true;controller.abort();window.clearInterval(timer);};
 },[hostPanelOpen,hostToken,code]);
 useEffect(()=>{if(!hostPanelOpen)setHostSnapshot(null);},[hostPanelOpen]);
 const refresh=useCallback(async()=>{
   if(!ready)return;
   const marker=authMarker,requestStarted=Date.now();
   try{
     const res=await fetch(`/api/rooms/${code}`,{headers:authToken?{Authorization:`Bearer ${authToken}`}:{},cache:'no-store',signal:AbortSignal.timeout?.(8000)});
     const d=await res.json();if(marker!==authRef.current)return false;
     if(!res.ok)throw new Error(d.error||'Could not load room.');
     if(authToken&&d.role?.kind!==(tab==='host'?'host':'player'))throw new Error('Saved seat could not be authenticated. Retry using the same browser; do not create a new seat.');
     setConnectionLost(false);
     if(typeof d.serverNow==='number'){
       // Anchor timers to server time. Ignore small polling-latency fluctuations so seconds don't jump.
       const offset=d.serverNow-Math.round((requestStarted+Date.now())/2);
       if(!serverClockReady.current||Math.abs(offset-serverOffsetRef.current)>2000){
         serverClockReady.current=true;serverOffsetRef.current=offset;setServerOffset(offset);
       }
     }
     if(d.revision>=lastRev.current){lastRev.current=d.revision;setView(d);setError('');}
   }catch(e){if(marker===authRef.current){setConnectionLost(true);setError(e instanceof Error?e.message:'Could not refresh room.');}}
 },[code,ready,authToken,authMarker]);
 useEffect(()=>{if(!ready)return;void refresh();const retry=()=>{void refresh();};const visible=()=>{if(document.visibilityState==='visible')retry();};const t=setInterval(retry,1250);window.addEventListener('online',retry);window.addEventListener('pageshow',retry);document.addEventListener('visibilitychange',visible);return()=>{clearInterval(t);window.removeEventListener('online',retry);window.removeEventListener('pageshow',retry);document.removeEventListener('visibilitychange',visible);};},[ready,refresh]);
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),300);return()=>clearInterval(t);},[]);
 useEffect(()=>{if(!ready||view?.phase!=='intro'||!view.intro||view.paused)return;const t=window.setTimeout(()=>void refresh(),Math.max(100,view.intro.until-Date.now()-serverOffsetRef.current+30));return()=>window.clearTimeout(t);},[ready,view?.phase,view?.intro?.until,view?.intro?.prompt,view?.paused,refresh]);
 const act=useCallback(async(action:Action,actingToken=authToken,onResult?:(data:GameView)=>void):Promise<boolean>=>{if(busy)return false;
   const marker=authMarker;setBusy(true);setError('');
   try{
     const res=await fetch(`/api/rooms/${code}/action`,{method:'POST',headers:{'Content-Type':'application/json',...(actingToken?{Authorization:`Bearer ${actingToken}`}:{})},body:JSON.stringify(action)});
     const d=await res.json();if(marker!==authRef.current)return false;
     if(!res.ok)throw new Error(d.error||'Action failed.');
     // A host action from Player View must not replace the private player snapshot with a host snapshot.
     if(actingToken===authToken){if(d.revision>=lastRev.current){lastRev.current=d.revision;setView(d);}}else{if(actingToken===hostToken&&d.role?.kind==='host')setHostSnapshot(old=>!old||d.revision>=old.revision?d:old);void refresh();}
     onResult?.(d);return true;
   }catch(e){if(marker===authRef.current){setError(e instanceof Error?e.message:'Could not update game.');void refresh();}return false;}finally{setBusy(false);}
 },[busy,code,authToken,authMarker,refresh,hostToken]);
 const requestFeedbackPause=async(offer:FeedbackOffer,token=authToken)=>{let ms=0;if(offer.question)await act({type:'feedback-pause',questionId:offer.question.id},token,d=>{ms=Math.max(0,(d.feedbackPauseUntil??0)-d.serverNow);});return ms;};
 const join=async(joinName=name,keepHost=false)=>{setBusy(true);setError('');try{const res=await fetch(`/api/rooms/${code}/join`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:joinName,avatarId:joinAvatar,choiceAccess:view?.settings.answerStyle==='individual'?joinFormat:undefined})});const d=await res.json();if(!res.ok)throw new Error(d.error||'Could not join.');localStorage.setItem(`knowshow:${code}:player`,d.token);setJoinAvatar(d.view.players.find((p:Player)=>p.id===d.view.yourPlayer)?.avatarId);lastRev.current=-1;setPlayerToken(d.token);if(!keepHost){try{localStorage.setItem(`knowshow:${code}:view`,'player');}catch{}setTab('player');setView(d.view);lastRev.current=d.view.revision;}else{setHostPlaying(true);void refresh();}return true;}catch(e){setError(e instanceof Error?e.message:'Could not join.');return false;}finally{setBusy(false);}};
 const role=view?.role.kind||'spectator',isHost=!displayOnly&&tab==='host'&&role==='host',isPlayer=!displayOnly&&tab==='player'&&role==='player';
 const advanceSetup=async(update:Partial<Settings>)=>{if(!await act({type:'settings',settings:update},hostToken))return;
   if(setupStep===SETUP_STEPS-1&&hostPlaying&&!playerToken){if(hostName.trim().length<2){setError('Enter your name before continuing.');return;}if(!await join(hostName.trim(),true))return;}
   setSetupStep(step=>{const next=Math.min(SETUP_STEPS,step+1);try{localStorage.setItem(`knowshow:${code}:setup16`,String(next));}catch{}return next;});
 };
 const playTone=useCallback((kind:'tick'|'end')=>{
   try{
     const ctx=soundContext.current??new AudioContext();soundContext.current=ctx;
     if(ctx.state==='suspended')void ctx.resume();
     const notes=kind==='tick'?[{freq:570,delay:0,duration:.075}]:[{freq:880,delay:0,duration:.12},{freq:1175,delay:.13,duration:.35}];
     for(const note of notes){const osc=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+note.delay;
       osc.type=kind==='tick'?'square':'sine';osc.frequency.value=note.freq;
       gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(kind==='tick'?.055:.11,start+.013);gain.gain.exponentialRampToValueAtTime(.0001,start+note.duration);
       osc.connect(gain);gain.connect(ctx.destination);osc.start(start);osc.stop(start+note.duration+.02);
     }
   }catch{/* Audio may be unavailable or disallowed on this device. */}
 },[]);
 const clockNow=now+serverOffset;
 const timerNow=view?.paused&&view.pausedAt?view.pausedAt:clockNow;
 const finalPreview=view?.phase==='final-question'&&timerNow<(view.final?.startedAt??0);
 const questionClockId=view?.phase==='question'?`q:${view.active?.key}:${view.active?.stealTurn?'steal':'first'}`:view?.phase==='final-question'?`final:${view.final?.deadlineAt}`:'none';
 const clockDeadline=view?.phase==='question'?(view.active?.myDeadlineAt??view.active?.deadlineAt):view?.phase==='final-question'?view.final?.deadlineAt:undefined;
 useEffect(()=>{if(!timerSounds||!view||!isFinite(now)||view.paused||!clockDeadline)return;
   if(questionClockId!==lastSoundQuestion.current){lastSoundQuestion.current=questionClockId;lastSoundSecond.current=null;}
   const seconds=Math.max(0,Math.ceil((clockDeadline-clockNow)/1000));
   const participating=view.role.kind==='player'&&(view.phase==='final-question'?view.final?.myAnswer===undefined:view.active?.mySubmission===undefined);
   if(!participating||questionClockId==='none'||lastSoundSecond.current===seconds)return;
   lastSoundSecond.current=seconds;
   if(seconds>=1&&seconds<=5)playTone('tick');
   else if(seconds===0&&clockNow-clockDeadline<1300)playTone('end');
 },[timerSounds,clockNow,view,clockDeadline,questionClockId,playTone]);
 // Persist drafts before the timer reaches zero. The server scores saved drafts at the deadline.
 useEffect(()=>{if(connectionLost||!isPlayer||view?.phase!=='question'||!activeForDraft(view,me?.id)||view.active?.myChoices||view.active?.interaction||view.paused||view.active?.mySubmission!==undefined)return;
   setDraftSaved(false);
   const draft=answerDraft;const id=++saveId.current;const expected=`${view.showInstance}:${view.round}:${view.active?.key}:${view.active?.stealTurn?'steal':'first'}`;if(lastKey.current!==expected)return;
   const timer=setTimeout(async()=>{
     try{const res=await fetch(`/api/rooms/${code}/action`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${playerToken}`},body:JSON.stringify({type:'save-draft',scope:'question',answer:draft,doubleTake,draftContext:expected})});
       if(res.ok&&id===saveId.current&&draftRef.current===draft)setDraftSaved(true);
     }catch{/* Keep the editable answer; user may still lock it manually. */}
   },240);return()=>clearTimeout(timer);
 },[answerDraft,doubleTake,view?.phase,view?.active?.key,view?.active?.mySubmission,view?.paused,view?.active?.myChoices,code,playerToken,connectionLost,isPlayer,view?.showInstance,view?.active?.stealTurn]);
 useEffect(()=>{if(connectionLost||!isPlayer||view?.phase!=='final-question'||finalPreview||view.final?.myAnswer!==undefined||view.paused)return;
   if(finalHydrated.current!==view.showInstance)return;const draft=finalDraft;const id=++saveId.current;setDraftSaved(false);
   const timer=setTimeout(async()=>{
     try{const res=await fetch(`/api/rooms/${code}/action`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${playerToken}`},body:JSON.stringify({type:'save-draft',scope:'final',answer:draft,draftContext:`${view.showInstance}:final`})});
       if(res.ok&&id===saveId.current&&finalDraftRef.current===draft)setDraftSaved(true);
     }catch{/* Manual locking remains available. */}
   },240);return()=>clearTimeout(timer);
 },[finalDraft,view?.phase,view?.final?.myAnswer,view?.paused,code,playerToken,finalPreview,connectionLost,isPlayer,view?.showInstance]);
 useEffect(()=>{if(!view||view.phase!=='closed'||!ready)return;
   try{localStorage.removeItem(`knowshow:${code}:host`);localStorage.removeItem(`knowshow:${code}:player`);localStorage.removeItem(`knowshow:${code}:setupStep`);localStorage.removeItem(`knowshow:${code}`);}catch{/* Private browsing restrictions */}
   router.replace('/');
 },[view?.phase,ready,code,router]);
 const disputes=(view?.phase==='results'?view.results?.disputeIds:view?.phase==='final-results'?view.final?.disputeIds:[])??[];
 const panelView=hostPanelOpen&&hostSnapshot?.showInstance===view?.showInstance&&hostSnapshot?.phase===view?.phase?hostSnapshot:null;
 const panelDisputes=(panelView?.phase==='results'?panelView.results?.disputeIds:panelView?.phase==='final-results'?panelView.final?.disputeIds:[])??[];
 useEffect(()=>{if(autoReturnFromDispute.current&&hostPanelOpen&&panelView&&panelDisputes.length===0){closeHostPanel();}},[hostPanelOpen,panelView?.revision,panelDisputes.length]);
 // Wait for the authenticated Host View to render before scrolling to the review panel.
 useEffect(()=>{if(!focusDispute||!panelView)return;if(!panelDisputes.length){setFocusDispute(false);return;}const target=disputeTargetRef.current;if(target){target.focus({preventScroll:true});target.scrollIntoView({behavior:'smooth',block:'start'});setFocusDispute(false);}},[focusDispute,panelView?.revision,panelDisputes.length]);
 useEffect(()=>{if(!focusFormatReview||!panelView)return;if(!panelView.answerFormatRequestCount){setFocusFormatReview(false);return;}const target=formatReviewTargetRef.current;if(target){target.focus({preventScroll:true});target.scrollIntoView({behavior:'smooth',block:'center'});setFocusFormatReview(false);}},[focusFormatReview,panelView?.answerFormatRequestCount,panelView?.revision]);
 useEffect(()=>{if(view?.phase==='lobby'||view?.phase==='finished'||view?.phase==='closed')closeHostPanel();},[view?.phase]);
 useEffect(()=>{if(view?.phase==='lobby'){firstPlayerSettingsTip.current=false;setShowPlayerSettingsTip(false);return;}if(isPlayer&&!hostToken&&view&&!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&!['finished','closed'].includes(view.phase)&&!firstPlayerSettingsTip.current){firstPlayerSettingsTip.current=true;setShowPlayerSettingsTip(true);}},[isPlayer,hostToken,view?.phase]);
 useEffect(()=>{if(!showPlayerSettingsTip)return;const timer=setTimeout(()=>setShowPlayerSettingsTip(false),9500);return()=>clearTimeout(timer);},[showPlayerSettingsTip]);

 const me=view?.players.find(p=>p.id===view.role.id),canChoose=Boolean(me&&view?.chooserId===me.id);
 const draftTurn=view?.players.find(p=>p.id===view.draftTurnId);
 const lastDisplayedPhase=useRef('');
 useEffect(()=>{
   const stamp=`${tab}:${view?.phase||''}:${view?.active?.key||''}`;
   if(stamp!==lastDisplayedPhase.current){
     lastDisplayedPhase.current=stamp;
     if(!displayOnly&&tab==='player'&&view&&['board','intro','question','results','final-results'].includes(view.phase))window.scrollTo(0,0);
   }
 },[tab,view?.phase,view?.active?.key,displayOnly]);
 const activeKey=view?.active?.key??'';
 const choiceScrollKey=useRef('');const choicesRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(view?.phase!=='question'||activeKey!==choiceScrollKey.current){choiceScrollKey.current='';return;}if(!view.active?.myChoices?.length)return;choiceScrollKey.current='';const frame=requestAnimationFrame(()=>{const el=choicesRef.current;if(el&&el.getBoundingClientRect().bottom>window.innerHeight-12)el.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});return()=>cancelAnimationFrame(frame);},[view?.phase,activeKey,Boolean(view?.active?.myChoices?.length)]);
 useEffect(()=>{if(!isPlayer||!activeKey)return;const stamp=`${view?.showInstance}:${view?.round}:${activeKey}:${view?.active?.stealTurn?'steal':'first'}`;if(stamp!==lastKey.current){lastKey.current=stamp;setAnswerDraft(view?.active?.myDraft??'');setDoubleTake(Boolean(view?.active?.myDraftDoubleTake));setDraftSaved(false);}},[activeKey,isPlayer,view?.active?.stealTurn,view?.round,view?.showInstance]);
 useEffect(()=>{
   if(!isPlayer||view?.phase!=='final-wager'||view.final?.myWager!==undefined)return;
   const allowed=clampFinalWager(wager,me?.score??0);
   if(allowed<wager){setWager(allowed);setWagerNotice(`Wager adjusted to ${fmt(allowed)} points to fit your available balance.`);}
 },[isPlayer,view?.phase,view?.final?.myWager,me?.score,wager]);
 const enteredFinalWager=useRef(false);
 useEffect(()=>{if(view?.phase==='lobby'){enteredFinalWager.current=false;lastKey.current='';}if(view?.phase==='final-wager'&&!enteredFinalWager.current){enteredFinalWager.current=true;setFinalDraft('');setDraftSaved(false);setWager(0);setWagerNotice('');}else if(isPlayer&&view?.phase==='final-question'&&finalHydrated.current!==view.showInstance){finalHydrated.current=view.showInstance;setFinalDraft(view.final?.myDraft??'');}},[view?.phase,isPlayer,view?.showInstance]);
 // Keep this host's category and question histories between separate rooms.
 // This works even when the host is playing on the same device and using Player View.
 useEffect(()=>{
   if(!hostToken||!view)return;
   try{
     for(const [key,ids,limit] of [
       ['knowshow:recentQuestionIds',view.playedQuestionIds,1129],
       ['knowshow:recentCategoryIds',view.playedCategoryIds,76],
       ['knowshow:recentCategoryOffers',view.offeredCategoryIds,76],
     ] as const){
       if(!ids?.length)continue;
       const old=JSON.parse(localStorage.getItem(key)||'[]') as string[];
       // The room's history is ordered oldest-first; move its latest entries to the end.
       const next=[...old.filter(id=>!ids.includes(id)),...ids].slice(-limit);
       localStorage.setItem(key,JSON.stringify(next));
     }
   }catch{/* Local storage is unavailable; rematches still retain history on the server. */}
 },[hostToken,view?.playedQuestionIds,view?.playedCategoryIds,view?.offeredCategoryIds]);
 const audioController=useRoomAudio({view,code,hostToken,displayOnly,serverOffset,refresh});
 const autoAudioRequested=useRef(false);
 useEffect(()=>{if(autoAudioRequested.current&&setupStep>=SETUP_STEPS&&view?.phase==='lobby'&&audioController.eligible&&!view.soundtrack.owner&&view.soundtrack.trackId!=='off'){autoAudioRequested.current=false;void audioController.activate();}},[setupStep,view?.phase,view?.soundtrack.owner,view?.soundtrack.trackId,audioController.eligible]);
 useEffect(()=>{const selector='details.ks-room-music, details.ks-player-settings';const close=(except?:Element)=>document.querySelectorAll<HTMLDetailsElement>(selector).forEach(d=>{if(d!==except)d.open=false;});const outside=(e:PointerEvent)=>{const target=e.target instanceof Element?e.target.closest(selector):null;close(target??undefined);};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};},[]);
 if(!ready||(!view&&!error))return <BrandedRoomLoading/>;
 if(!view)return <main className="v2loading"><h2>Can't open this room</h2><p>{error}</p><button type="button" onClick={()=>void refresh()}>Retry saved connection</button><Link href="/">Create a new show</Link></main>;
 if(view.phase==='closed')return <main className="v2loading"><p>Taking everyone back to the homepage…</p><Link href="/">Return home</Link></main>;
 const connectionNotice=connectionLost?<div className="ks-connection-warning" role="status">Connection interrupted. Reconnecting to the same room and seat… <button type="button" onClick={()=>void refresh()}>Retry now</button></div>:null;
 if(view.presentation&&timerNow<view.presentation.endsAt)return <PresentationScreen view={view} now={timerNow} onSkip={!displayOnly&&hostToken?()=>void act({type:'skip-presentation'},hostToken):undefined}/>;
 if(displayOnly)return <TV connectionNotice={connectionNotice} flipKey={flipKey} view={view} code={code} origin={origin} now={timerNow} returnToHost={returnToHost} audioPanel={<section className="ks-native-tv-audio">{!['intro','question','final-question','final-vote','final-wager','final-results','finished'].includes(view.phase)&&<SharedSoundtrack view={view} controller={audioController} now={clockNow}/>}<AudioOutput view={view} controller={audioController}/></section>}/>;
 if(isHost&&view.phase==='lobby'&&setupStep<SETUP_STEPS)return <HostWizard key={setupStep} step={setupStep} settings={view.settings} busy={busy} error={connectionLost?`Reconnecting to this room… ${error}`:error} onNext={advanceSetup} prepareAudio={()=>{autoAudioRequested.current=true;void audioController.prepare();}} hostName={hostName} setHostName={name=>{setHostName(name);try{localStorage.setItem(`knowshow:${code}:hostName`,name);}catch{}}} avatarPicker={<AvatarPicker value={joinAvatar} onChoose={setJoinAvatar} busy={busy} used={view.players.map(p=>p.avatarId)}/>} hostPlaying={hostPlaying} setHostPlaying={playing=>{setHostPlaying(playing);try{localStorage.setItem(`knowshow:${code}:hostOnly`,String(!playing));}catch{}}} alreadyJoined={Boolean(playerToken)} displayConnection={<DisplayConnection view={view} code={code} origin={origin} busy={busy} onAction={action=>act(action,hostToken)}/>} featured={<HostFeaturedPicker view={view} busy={busy} expanded onChange={categoryIds=>void act({type:'set-featured-categories',categoryIds},hostToken)}/>} onBack={()=>{setSetupStep(step=>{const next=Math.max(0,step-1);localStorage.setItem(`knowshow:${code}:setup16`,String(next));return next;});}}/>;
 if(isHost&&view.phase==='lobby'&&setupStep>=SETUP_STEPS){const formatSummary=lobbyFormatSummary(view.settings);const roomUrl=`${origin}/room/${code}`,privateHostUrl=`${roomUrl}#hostToken=${encodeURIComponent(hostToken)}`;

   return <main className="ks-lobby ks-brand-lobby">{qrOpen&&<FloatingWindow title="Scan to join" onClose={()=>setQrOpen(false)}><button className="ks-qr-large" onClick={()=>setQrOpen(false)}><QRCodeSVG value={roomUrl} size={420} marginSize={4}/></button><h2>{code}</h2></FloatingWindow>}<section className="ks-lobby-hero"><img className="ks16-host-logo" src="/know-show-logo-tight.png" alt="The Know Show"/><h1>Welcome to the show!</h1><p>Get ready to show what you know.</p><div className="ks-host-lobby-pairgrid"><div className="ks-host-invite"><h2>Scan to join</h2>
       {origin&&<button type="button" className="ks-lobby-qr" onClick={()=>setQrOpen(true)} aria-label="Enlarge join QR code"><QRCodeSVG value={roomUrl} size={235} marginSize={2}/></button>}
       <div className="ks-lobby-code">ROOM CODE <strong>{code}</strong></div>
       <div className="ks-lobby-share"><button type="button" onClick={async()=>{try{if(navigator.share)await navigator.share({title:'Join The Know Show',url:roomUrl});else{await navigator.clipboard.writeText(roomUrl);setShareMessage('Join link copied!');}}catch{/* User may dismiss share. */}}}>Share invite</button>{(view.settings.displayMode??'tv')==='tv'&&<Link href={`/display/${code}`}>Open TV display ↗</Link>}</div></div><div className="ks-r6-lobby-names ks-adaptive-roster" data-roster-size={view.players.length<=4?"small":view.players.length<=8?"medium":"large"}><h2>{view.settings.mode==='teams'?'Teams':'Players'} ({view.players.length})</h2>{view.players.map(p=><div key={p.id}><PlayerAvatar player={p}/><strong>{p.name}</strong></div>)}</div><div className="ks-r6-lobby-featured"><h2>★ It’s Your Show...</h2><p>Feature up to four categories.</p>{view.hostFeaturedCategories.map(id=><p key={id}>{view.categories.find(c=>c.id===id)?.name??id}</p>)}<button type="button" onClick={()=>setFeaturedOpen(true)}>Choose categories</button></div></div><div className="ks-host-soundtrack"><SharedSoundtrack view={view} controller={audioController} now={clockNow} host busy={busy} showSettings onAction={action=>act(action,hostToken)}/>{view.soundtrack.trackId!=='off'&&audioController.eligible&&!audioController.own&&<AudioOutput view={view} controller={audioController}/>}</div>
       {(view.settings.displayMode??'tv')==='tv'&&<DisplayConnection view={view} code={code} origin={origin} busy={busy} onAction={action=>act(action,hostToken)}/>}
       {shareMessage&&<p role="status">{shareMessage}</p>}
     </section>
     {featuredOpen&&<FloatingWindow title="It’s Your Show…" onClose={()=>setFeaturedOpen(false)}><HostFeaturedPicker view={view} busy={busy} expanded onChange={categoryIds=>void act({type:'set-featured-categories',categoryIds},hostToken)}/></FloatingWindow>}
     <section className="ks-lobby-players"><div className="ks-lobby-heading"><h2><Users size={22}/> {view.settings.mode==='teams'?'Teams':'Players'} ({view.players.length}/{view.maxSeats??(view.settings.mode==='teams'?8:16)})</h2><span>LIVE JOIN LIST</span></div>
      {!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&<div className="ks-lobby-support-help"><strong className="ks-lobby-format-title">Answer format: {formatSummary.title}</strong><span>{formatSummary.description} {formatSummary.individual?'Review the requested formats and adjust as needed for a fair and enjoyable show.':'You can make individual adjustments if needed.'} <strong>The final question is written for everyone.</strong></span></div>}
      {view.players.length===0?<p className="ks-empty">Waiting for your first {view.settings.mode==='teams'?'team':'player'} to join…</p>:<div className="ks-player-list ks-adaptive-roster" data-roster-size={view.players.length<=4?"small":view.players.length<=8?"medium":"large"}>{view.players.map(p=><div className={'ks-player-item'+((view.settings.unifiedChoices||view.settings.answerStyle==='recall')?' ks161-player-item':'')} key={p.id}><strong className="ks-player-name"><PlayerAvatar player={p}/>{p.name}</strong>{(view.settings.unifiedChoices||view.settings.answerStyle==='recall')?(view.settings.mode==='individual'&&<PlayerAgeOnly player={p} busy={busy} onSave={ageBand=>act({type:'player-age-band',playerId:p.id,ageBand},hostToken)}/>):<PlayerAnswerSupport player={p} busy={busy} settings={view.settings} individual={view.settings.mode==='individual'} onAgeSave={ageBand=>act({type:'player-age-band',playerId:p.id,ageBand},hostToken)} onSave={choiceAccess=>act({type:'player-bonuses',playerId:p.id,choiceAccess},hostToken)}/>}</div>)}</div>}
      {!playerToken?<div className="ks-lobby-hostplay"><label className="ks-host-checkbox"><input type="checkbox" checked={hostPlaying} onChange={e=>setHostPlaying(e.target.checked)}/><strong>Join as a player instead</strong></label>
      {hostPlaying&&<form onSubmit={e=>{e.preventDefault();if(hostName.trim())void join(hostName.trim(),true);}}><label>{view.settings.mode==='teams'?'Your team name':'Your name'}<input value={hostName} maxLength={28} minLength={2} required placeholder={view.settings.mode==='teams'?'Enter your team name':'Enter your player name'} onChange={e=>setHostName(e.target.value)}/></label>{view.settings.answerStyle==='individual'&&<AnswerFormatPicker value={joinFormat} onChange={setJoinFormat}/>}<AvatarPicker value={joinAvatar} onChoose={setJoinAvatar} used={view.players.map(p=>p.avatarId)} busy={busy}/><button disabled={busy||hostName.trim().length<2}>{view.settings.mode==='teams'?'Join the teams':'Join the players'}</button></form>}</div>:<div className="ks-lobby-hostplay"><CheckCircle size={19}/> You’re playing too! Your player seat is connected to this host device.</div>}
     </section>
     <details className="ks-lobby-extras"><summary>Game Settings · {view.settings.answerSeconds}s questions / {view.settings.finalSeconds}s Final Word</summary><TimerPresets value={timingPreset(view.settings)} disabled={busy} onChange={preset=>void act({type:'settings',settings:TIMING_PRESETS[preset]})}/>{view.players.map(p=><div key={p.id}><strong>{p.name}</strong><label>Extra time<select value={p.bonusTimeSeconds} disabled={busy} onChange={e=>void act({type:'player-bonuses',playerId:p.id,bonusTimeSeconds:Number(e.target.value)})}>{[0,5,10,15,20,30].map(n=><option key={n} value={n}>{n}s</option>)}</select></label></div>)}</details><details className="ks-lobby-pair ks-lobby-host-pair"><summary>Use host controls on another device (private)</summary><p>Scan this QR with your phone’s camera if you started on another device. It grants full host access. Keep it off the TV and never share with players.</p>{origin&&<div className="ks-lobby-qr"><QRCodeSVG value={privateHostUrl} size={180} marginSize={2}/></div>}</details>

     {playerToken&&<AvatarPicker value={joinAvatar} used={view.players.map(p=>p.avatarId)} busy={busy} onChoose={async id=>{const ok=await act({type:'set-avatar',avatarId:id},playerToken);if(ok)setJoinAvatar(id);return ok;}}/>}<div className="ks-lobby-actions"><button className="ks-start" type="button" disabled={busy||view.players.length<2} onClick={async()=>{if(await act({type:'start-draft'},hostToken))switchTab('player');}}>START THE SHOW! <Play size={23} fill="currentColor"/></button><small>{view.players.length<2?'At least two players or teams are needed to start.':view.settings.mode==='individual'&&view.players.length>8?'The category vote begins immediately. Everyone votes.':view.settings.mode==='teams'?'The category draft begins immediately. Teams take turns choosing categories.':'The category draft begins immediately. Players take turns choosing categories.'}</small><button className="ks-edit-setup" type="button" onClick={()=>{setSetupStep(0);localStorage.setItem(`knowshow:${code}:setup16`,'0');}}>Review show setup</button></div>
     {connectionNotice}{error&&!connectionLost&&<p role="alert" className="v2error">{error}</p>}
   </main>;
 }
 if(view.phase==='finished'){const formatTip=nextFormatTip(view.settings);return <main className={"v13phonefinish ks-r9-aftershow"+(timerNow<(view.finishedAt??0)+5000?" ks-r9-winner-only":"")}>
   
   <CurtainCall players={view.players} mode="phone" winnerOnly={timerNow<(view.finishedAt??0)+5000}/>
   <section className="ks-aftershow" aria-label="Play again options"><h2>Ready for another show?</h2>{hostToken?<><p>Keep the same players or start fresh.</p><div className="ks-aftershow-actions"><button type="button" className="ks-rematch" disabled={busy} onClick={async()=>{if(await act({type:'new-game'},hostToken)){setSetupStep(3);try{localStorage.setItem(`knowshow:${code}:setup16`,'3');}catch{}switchTab('host');}}}><RotateCcw size={20}/> Rematch · Same players</button><button type="button" className="ks-startfresh" disabled={busy} onClick={async()=>{if(await act({type:'close-show'},hostToken))router.replace('/');}}><Home size={19}/> Start a new show</button></div></>:<><p>The host can start a rematch with the same players. Your phone will follow automatically.</p><Link href="/" className="ks-startfresh"><Home size={19}/> Back to homepage</Link></>}{!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&<details className="ks-next-format-tip"><summary>Try a different answer format</summary><h3>{formatTip.title}</h3><p>{formatTip.text}</p><small>{hostToken?'Choose your answer format when setting up the rematch or a new show.':'Ask your host about trying a different answer format next show.'}</small></details>}{error&&<p role="alert">{error}</p>}{view.feedback?.kind==='show'&&<FeedbackLink offer={view.feedback}/>}</section>
 </main>;}
 const stage=view.phase==='lobby'?'Green Room':view.phase==='draft'?'Category Draft':view.phase.startsWith('final')?'The Final Word':view.roundNames[view.round];
 const phonesOnly=(view.settings.displayMode??'tv')==='phones';
 const roomUrl=`${origin}/room/${code}`,hostUrl=`${roomUrl}#hostToken=${encodeURIComponent(hostToken)}`;
 const activeForPlayer=view.phase==='question'&&view.active&&(view.settings.mode==='individual'||view.active.answeringId===me?.id);
 const myDeadline=view.active?.myDeadlineAt??view.active?.deadlineAt;
 const myHasAnswered=Boolean(me&&view.active?.mySubmission!==undefined);
 const wagerMax=Math.max(0,me?.score??0);
 const wagerPreview=clampFinalWager(wager,wagerMax);
 const finalPreviewWager=view.final?.myWager??wagerPreview;
 const finalHintCount=view.final?.myPurchasedHints??0;
 const finalHintPrice=view.final?.hintPrice??1000;
 return <main className={'v2phone ks-phase-'+view.phase+(view.phase==='draft'?' v2draftphase':'')+(phonesOnly?' v25phonesonly':'')+(view.phase==='lobby'?' v11lobby'+(isPlayer?' ks-brand-waiting':''):'')+(['board','draft'].includes(view.phase)?' ks-brand-play':'')+(tab==='host'?' v11hostmode':'')+(tab==='player'&&['intro','question','final-question'].includes(view.phase)?' ks-player-question-phase':'')}><header className="v2phonehead"><Link href="/"><img className="v1brandlogo" src={['board','draft'].includes(view.phase)?'/know-show-logo-tight.png':'/know-show-logo.png'} alt="The Know Show"/></Link><div className="ks-room-head-actions">{hostToken&&tab!=='host'&&<button type="button" className="ks-r6-host-control ks-r7-inline-control" onClick={()=>switchTab('host')}>Host Controls</button>}{view.phase==='lobby'&&<span>{isHost?'HOST':isPlayer?(view.settings.mode==='teams'?'TEAM':'PLAYER'):'GUEST'} · {code}</span>}{hostToken&&(!isPlayer||view.phase==='lobby')&&<RoomMusicMenu view={view} controller={audioController} now={clockNow} host={Boolean(hostToken)} player={isPlayer} busy={busy} onAction={(action,asHost)=>act(action,asHost?hostToken:authToken)}/>}{isPlayer&&me&&view.phase!=='lobby'&&<details className="ks-player-settings"><summary aria-label={(view.settings.unifiedChoices||view.settings.answerStyle==='recall')?'How to play':'Player settings'} title={(view.settings.unifiedChoices||view.settings.answerStyle==='recall')?'How to play':'Player settings'}><SettingsIcon size={19} aria-hidden="true"/>{!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&me.pendingChoiceAccess!==undefined&&<span className="ks-settings-dot" aria-label="Request pending"/>}</summary><div className="ks-player-settings-panel"><div className="ks-music-menu-heading"><h3>{(view.settings.unifiedChoices||view.settings.answerStyle==='recall')?'How to play':'Player Settings'}</h3><button type="button" aria-label="Close settings" onClick={e=>{const d=e.currentTarget.closest('details');if(d)d.open=false;}}><X size={18}/></button></div>{!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&<><small>Current answer format</small><strong>{formatLabel(me.choiceAccess)}</strong><label>Requested format<select value={requestFormat??me.pendingChoiceAccess??me.choiceAccess??'off'} onChange={e=>setRequestFormat(e.target.value as NonNullable<Player['choiceAccess']>)}>{PLAYER_SUPPORT.map((option,i)=><option key={option} value={option}>{PLAYER_SUPPORT_LABELS[i]}</option>)}</select></label><button type="button" disabled={busy||(requestFormat??me.pendingChoiceAccess??me.choiceAccess??'off')===(me.pendingChoiceAccess??me.choiceAccess??'off')} onClick={()=>void act({type:'request-answer-format',choiceAccess:requestFormat??me.choiceAccess??'off'},authToken,()=>setRequestFormat(null))}>{me.pendingChoiceAccess!==undefined?'Update request':'Request change'}</button><small>Changes require host approval and start with the next question.</small>{me.pendingChoiceAccess!==undefined&&<small role="status">Waiting for host: {formatLabel(me.pendingChoiceAccess)}</small>}</>}<>{hostToken&&<MusicControls view={view} controller={audioController} now={clockNow} host busy={busy} onAction={(action,asHost)=>act(action,asHost?hostToken:authToken)}/>}</><details className="ks-player-quick-rules" open={(view.settings.unifiedChoices||view.settings.answerStyle==='recall')}><summary><BookOpen size={16} aria-hidden="true"/> How to play</summary><ul><li><strong>See Choices:</strong> {(view.settings.unifiedChoices||view.settings.answerStyle==='recall')?'Free; correct written answers earn a 10% Recall Bonus.':'Costs 25% of question value.'} 50/50 costs 25% of base points.</li>{view.settings.mode==='individual'&&<li><strong>Double Take:</strong> Double base points once per round.</li>}<li><strong>Review:</strong> Written answers only, before the next question or the end of the round.</li><li><strong>Final Word:</strong> Buy a hint (1,000) or letters (250 each), wager, then write.</li></ul></details></div></details>}</div></header>
   {showPlayerSettingsTip&&isPlayer&&!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&<div className="ks-music-tip" role="status"><SettingsIcon size={18} aria-hidden="true"/><span>Want to change how you answer questions? Use the <strong>settings icon</strong> at the top to request a different answer format.</span><button type="button" aria-label="Dismiss player settings tip" onClick={()=>setShowPlayerSettingsTip(false)}>×</button></div>}
   {hostToken&&tab!=='host'&&<button type="button" className="ks-r6-host-control ks-r7-stage-control" onClick={()=>switchTab('host')}>Host Controls</button>}
   {phonesOnly&&hostToken&&view.soundtrack.trackId!=='off'&&!audioController.own&&<AudioOutput view={view} controller={audioController}/>}
   {tab==='tv'&&hostToken?<div className="v2tvpreview"><div className="v2tvpreviewnote"><strong>TV Preview</strong> · For the actual shared TV, open the full-screen TV display from Host Controls. <button type="button" onClick={()=>switchTab(playerToken?'player':hostToken?'host':'player')}>← Back to {playerToken?'Player':'Host'} View</button></div><TV flipKey={flipKey} view={view} code={code} origin={origin} now={timerNow} preview/></div>:<>
   {view.phase!=='lobby'&&!['board','draft','results','final-results','final-vote'].includes(view.phase)&&!(tab==='player'&&['intro','question','final-question','final-wager'].includes(view.phase))&&<div className="v2phonestage"><span>{stage}</span><h1>{view.phase==='intro'?'Up next!':view.phase==='results'?'The answer is in':view.phase==='question'?view.active?.category:stage}</h1></div>}
   {connectionNotice}{error&&!connectionLost&&<div className="v2error" role="alert">{error}<button onClick={()=>setError('')}>Dismiss</button></div>}
   {view.paused&&<div className="v2alert">Game paused by the host</div>}
   {(view.feedbackPauseUntil??0)>clockNow&&<div className="v2alert" role="status">A brief feedback break — gameplay resumes in {remain(view.feedbackPauseUntil,clockNow)}.</div>}
   {tab==='player'&&hostToken&&!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&view.answerFormatRequestCount>0&&<div className="v1hostdispute" role="status"><span>{view.answerFormatRequestCount} answer format request(s) awaiting review.</span><button type="button" onClick={()=>{autoReturnFromDispute.current=false;setFocusDispute(false);setFocusFormatReview(true);switchTab('host');}}>Review</button></div>}
   {tab==='player'&&Boolean(hostToken)&&Boolean((view.phase==='results'?view.results?.disputeIds:view.phase==='final-results'?view.final?.disputeIds:[])?.length)&&<div className="v1hostdispute" role="alert"><strong>⚑ A player has disputed a result.</strong><span>Review the answer in Host Controls to continue the game.</span><button type="button" onClick={()=>{autoReturnFromDispute.current=true;setFocusFormatReview(false);setFocusDispute(true);switchTab('host');}}>Review answer now</button></div>}
      {tab==='player'&&role==='spectator'&&view.phase==='lobby'&&<section className="v2card ks161-join"><header><img src="/know-show-logo.png" alt="The Know Show"/><h2>{view.settings.mode==='teams'?'Gather your teammates!':'Join the Show!'}</h2><p>{view.settings.mode==='teams'?'Get ready to show what you know together. One device per team.':'Get ready to show what you know.'}</p></header><form onSubmit={e=>{e.preventDefault();void join();}} className="v2form"><label>{view.settings.mode==='teams'?'Your team name':'Your player name'}<input required minLength={2} maxLength={28} autoComplete="nickname" placeholder={view.settings.mode==='teams'?'Enter your team name…':'Enter your name…'} value={name} onChange={e=>setName(e.target.value)}/></label>{view.settings.answerStyle==='individual'&&<AnswerFormatPicker value={joinFormat} onChange={setJoinFormat}/>}<AvatarPicker value={joinAvatar} onChoose={setJoinAvatar} used={view.players.map(p=>p.avatarId)} busy={busy}/><button disabled={busy||name.trim().length<2}>Join the Show</button></form></section>}
   {tab==='player'&&role==='spectator'&&view.phase!=='lobby'&&hostToken&&<div className="ks-spectator"><p>You're hosting without playing. Here's the live show. Use Host Controls to manage the show.</p><TV flipKey={flipKey} view={view} code={code} origin={origin} now={timerNow} preview/></div>}
   {tab==='player'&&role==='spectator'&&view.phase!=='lobby'&&!hostToken&&<div className="v2card"><p>This show is already in progress.</p><Link href={`/display/${code}`}>Watch the TV display</Link></div>}
   {tab==='host'&&!isHost&&<section className="v2card"><h2>Host access unavailable</h2><p>Scan the private host QR code from a device that already has host access. Your player view is unaffected.</p><button className="v2small" onClick={()=>switchTab('player')}>Back to Player View</button></section>}
   {hostPanelOpen&&hostToken&&<FloatingWindow title="Host Controls" onClose={closeHostPanel}>
     {error&&!connectionLost&&<p role="alert">{error}</p>}
     {hostPanelError&&<p role="alert">{hostPanelError} Retrying…</p>}
     {!panelView?<p role="status">Loading host controls…</p>:(()=>{const view=panelView;const disputes=panelDisputes;const wrongs=view.results?.answers||{};const draftTurn=view.players.find(p=>p.id===view.draftTurnId);const hostAct=(action:Action,token=hostToken)=>act(action,token);return <>
     {view.phase==='final-vote'&&<FinalVoteScreen view={view} busy={busy} onClose={()=>void hostAct({type:'close-final-vote'},hostToken)}/>}
     {view.phase==='draft'&&(view.categoryVote?<CategoryVoting key={view.categoryVote.id} view={view} busy={busy} onClose={()=>void hostAct({type:'close-category-vote',voteId:view.categoryVote!.id},hostToken)}/>:<DraftStage view={view} chooserName={draftTurn?.name||'Another player'} canPick disabled={busy} onChoose={id=>void hostAct({type:'draft-category',categoryId:id})}/>)}
     <section className="v2card"><div className="v2between"><h2>Host controls</h2><button className="v2small" disabled={busy} onClick={()=>void hostAct({type:'pause'})}>{view.paused?'Resume':'Pause'} game</button></div>
       <p className="ks-host-rejoin-code">Room code for rejoining: <strong>{code}</strong></p><p>{phonesOnly?'Your phone runs the show. Everyone sees the board, questions, and scores on their own device.':'Manage the show here; the main board appears on the TV/laptop.'}</p>
       <div className="v2buttonrow">{!phonesOnly&&<Link className="v2button" href={`/display/${code}`}>Open TV display ↗</Link>}<button className="v2button muted" onClick={()=>setPairOpen(!pairOpen)}>Private host QR {pairOpen?'−':'+'}</button></div>
       {pairOpen&&<div className="v2private"><p><strong>Private host pairing</strong> — Only use this to add host controls to another device (such as your phone if you created the show on a laptop). If you already have the Host Controls tab, you do not need to scan again. Keep this code off the shared TV.</p><div className="v2qrcard"><QRCodeSVG value={hostUrl} size={190} marginSize={2}/></div><p><button className="v2small" onClick={()=>void navigator.clipboard.writeText(hostUrl)}>Copy host link</button></p></div>}
     </section>
     {!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&view.players.some(p=>p.pendingChoiceAccess!==undefined)&&<section className="v2card"><h2>Answer format requests</h2>{view.players.filter(p=>p.pendingChoiceAccess!==undefined).map((p,i)=><div key={p.id} ref={i===0?formatReviewTargetRef:undefined} tabIndex={-1} className="v2hostresult ks-host-disputed"><div><b>{p.name}</b><p>Current: {formatLabel(p.choiceAccess)} · Requested: {formatLabel(p.pendingChoiceAccess)}</p></div><div className="v2buttonrow"><button disabled={busy} onClick={()=>void hostAct({type:'resolve-answer-format',playerId:p.id,approve:true},hostToken)}>Approve</button> <button disabled={busy} onClick={()=>void hostAct({type:'resolve-answer-format',playerId:p.id,approve:false},hostToken)}>Decline</button></div></div>)}</section>}
     {view.phase!=='lobby'&&!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&<section className="v2card"><h2>Player answer format</h2><p>Answer choices are a play preference. They can help balance ages and abilities or make the show more relaxing and enjoyable. Change anytime; the new setting takes effect at the next question. Final Word is always written.</p>{view.players.map(p=><div className="ks-live-support" key={p.id}><label htmlFor={`live-support-${p.id}`}><strong>{p.name}</strong></label><select id={`live-support-${p.id}`} value={p.choiceAccess??'off'} disabled={busy} onChange={e=>void hostAct({type:'player-bonuses',playerId:p.id,choiceAccess:e.target.value as Player['choiceAccess']},hostToken)}>{PLAYER_SUPPORT.map((option,i)=><option key={option} value={option}>{PLAYER_SUPPORT_LABELS[i]}</option>)}</select></div>)}</section>}
     <section className="v2card"><h2>Where everyone plays</h2><p>Switch at any time without restarting the game or losing scores. Players will see the board and questions on their phones in either setting.</p><div className="v2form"><label>Display arrangement<select value={view.settings.displayMode??'tv'} disabled={busy} onChange={e=>void hostAct({type:'settings',settings:{displayMode:e.target.value as NonNullable<Settings['displayMode']>}})}><option value="tv">TV + Phones — shared game screen</option><option value="phones">Phones Only — no TV needed</option></select></label></div></section>
     <SharedSoundtrack view={view} controller={audioController} now={clockNow} host busy={busy} onAction={action=>hostAct(action,hostToken)}/>
     {view.phase==='lobby'&&<>
       <section className="v2card"><h2>Game settings</h2><div className="v2form"><p><strong>Standard Trivia</strong> — 61 year-round categories plus seasonal categories, with Easy, Medium, and Hard questions in each.</p><small>A separate kid-friendly edition may be added in the future.</small>
        <label>Mode<select value={view.settings.mode} disabled={busy} onChange={e=>void hostAct({type:'settings',settings:{mode:e.target.value as Settings['mode']}})}><option value="individual">Individual — Everyone Answers</option><option value="teams">Team — Turn Based</option></select></label>
        <TimerPresets value={timingPreset(view.settings)} disabled={busy} onChange={preset=>void hostAct({type:'settings',settings:TIMING_PRESETS[preset]})}/>
        
       </div></section>
       <HostFeaturedPicker view={view} busy={busy} onChange={categoryIds=>void hostAct({type:'set-featured-categories',categoryIds},hostToken)}/>
       <section className="v2card"><div className="v2between"><h2>{view.settings.mode==='teams'?'Teams':'Players'} ({view.players.length}/{view.maxSeats??(view.settings.mode==='teams'?8:16)})</h2><button className="v2small" onClick={()=>setJoinOpen(!joinOpen)}>Join QR {joinOpen?'−':'+'}</button></div>
         <p>{phonesOnly?'Show this QR on your phone, or send the invite by text. No TV or laptop required.':'Players can scan the public QR on the TV or your phone.'}</p>
         <div className="v2buttonrow"><button className="v2small" onClick={async()=>{try{if(navigator.share){await navigator.share({title:'Join The Know Show',text:`Join my trivia game! Room ${code}`,url:roomUrl});}else{await navigator.clipboard.writeText(roomUrl);setShareMessage('Join link copied');}}catch{/* Dismissing a native share sheet is normal. */}}}>Share invite</button><button className="v2small" onClick={async()=>{try{await navigator.clipboard.writeText(roomUrl);setShareMessage('Join link copied');}catch{setShareMessage('Copy this link: '+roomUrl);}}}>Copy join link</button></div>
         {shareMessage&&<p role="status" className="v25sharestatus">{shareMessage}</p>}
         {joinOpen&&<div className="v2qrcard"><QRCodeSVG value={roomUrl} size={200} marginSize={2}/><p>Scan to join · {code}</p></div>}
         {view.players.length===0&&<p>Waiting for players…</p>}

         <button className="v2primary" disabled={busy||view.players.length<2} onClick={()=>void hostAct({type:'start-draft'})}>Begin category draft</button></section>
     </>}
     {view.players.length>0&&(view.phase==='lobby'||view.paused)&&<section className="v2card v2accommodationspanel"><h2>Player accommodations</h2><p>{view.phase==='lobby'?'Customize assistance before starting the game.':'The game is paused. Changes will take effect when play resumes.'}</p>{view.players.map(p=><div key={p.id} className="v2accommodation"><h3>{p.name}</h3><div className="v2twocol"><label>Extra answer time<select value={p.bonusTimeSeconds} disabled={busy} onChange={e=>void hostAct({type:'player-bonuses',playerId:p.id,bonusTimeSeconds:Number(e.target.value)})}>{[0,5,10,15,20,30].map(n=><option key={n} value={n}>{n}s</option>)}</select></label></div>{!view.settings.unifiedChoices&&view.settings.answerStyle!=='recall'&&<label className="v12choiceselect">Answer format<select value={p.choiceAccess??'off'} disabled={busy} onChange={e=>void hostAct({type:'player-bonuses',playerId:p.id,choiceAccess:e.target.value as Player['choiceAccess']})}><option value="off">Write answers (standard)</option><option value="all">Four choices — every question</option><option value="medium-hard">Four choices — Medium &amp; Hard only</option><option value="hard">Four choices — Hard only</option></select></label>}</div>)}</section>}

     {view.phase==='board'&&<section className="v2card"><CategoryVoteResult view={view}/><h2>Question selection</h2><p>{view.players.find(p=>p.id===view.chooserId)?.name} chooses next. As host, you can also select.</p><Board view={view} flipKey={flipKey} onChoose={key=>void hostAct({type:'open-question',key})}/></section>}
     {(view.phase==='intro'||view.phase==='question')&&<section className="v2card"><h2>{view.intro?.category} · {fmt(view.intro?.points||0)}</h2>{view.phase==='question'?<><p className="v2prompt">{view.active?.prompt}</p><QuestionVisual image={view.active?.image}/><p className="v2hostanswer">Answer is hidden during play so the host can compete fairly.</p><p>{view.active?.submissionCount} / {view.players.length} submitted</p></>:view.intro?.prompt?<><p className="v2prompt">{view.intro.prompt}</p><QuestionVisual image={view.intro.image}/><p>Get ready to answer…</p></>:<p>Question appears shortly…</p>}<button className="v2small danger" disabled={busy} onClick={()=>void hostAct({type:'skip-question'})}>Skip faulty question</button></section>}
     {view.phase==='results'&&view.results&&<section className="v2card" ref={disputeTargetRef} tabIndex={-1}><h2>{disputes.length?'Review disputed answers':'Results'}</h2><p>{view.results.category} · {fmt(view.results.points)} points</p><p className="v2prompt">{view.results.prompt}</p><QuestionVisual image={view.results.image}/><FeedbackLink offer={view.feedback} requestPause={offer=>requestFeedbackPause(offer,hostToken)}/><p>Correct answer: <strong>{view.results.answer}</strong></p><p>Returns to board automatically unless disputed.</p>
       {view.players.map(p=>{const r=wrongs[p.id],disputed=view.results!.disputeIds.includes(p.id);return <div key={p.id} className={"v2hostresult"+(disputed?" ks-host-disputed":"")}><div><b>{p.name}</b><p>{r?.answer||'(no answer)'} · {r?.correct?'Correct':r&&r.points>0?'Partial credit':'Incorrect'}</p>{disputed&&<small>DISPUTE — REVIEW REQUIRED</small>}</div>{r&&!view.results?.structured?<div className="v2buttonrow"><button className="v2small" disabled={busy} onClick={()=>void hostAct({type:'resolve-dispute',playerId:p.id,correct:true,questionId:view.results?.questionId??view.final?.questionId})}>Mark correct</button><button className="v2small" disabled={busy} onClick={()=>void hostAct({type:'resolve-dispute',playerId:p.id,correct:false,questionId:view.results?.questionId??view.final?.questionId})}>Mark wrong</button></div>:disputed&&<button className="v2small" disabled={busy} onClick={()=>void hostAct({type:'dismiss-dispute',playerId:p.id,questionId:view.results?.questionId})}>Dismiss dispute</button>}</div>;})}
     </section>}
     {view.phase==='final-wager'&&<section className="v2card"><h2>The Final Word</h2><p>Category: {view.final?.category}</p>{view.final?.topicPreview&&<p>{view.final.topicPreview}</p>}<p>{view.final?.wagerCount}/{view.players.length} wagers received.</p><p className="v1wagerprogress">The question will appear automatically when all wagers are locked.</p></section>}
     {view.phase==='final-question'&&<section className="v2card"><h2>The Final Word</h2><p>{view.final?.prompt}</p><QuestionVisual image={view.final?.image}/><FinalWordTiles tiles={view.final?.tiles}/><p>Answer remains hidden until all final answers are revealed.</p><p>{view.final?.answerCount}/{view.players.length} submitted · {view.paused?'PAUSED':finalPreview?'Get ready…':remain(view.final?.deadlineAt,timerNow)}</p></section>}
     {view.phase==='final-results'&&<section className="v2card" ref={disputeTargetRef} tabIndex={-1}><h2>{disputes.length?'Review disputed answers':'Final results'}</h2><p>Final Word · {view.final?.category}</p><p className="v2prompt">{view.final?.prompt}</p><QuestionVisual image={view.final?.image}/><FeedbackLink offer={view.feedback} requestPause={offer=>requestFeedbackPause(offer,hostToken)}/><p>Answer: <strong>{view.final?.answer}</strong></p>{view.final?.results?.map(p=><div key={p.id} className={"v2hostresult"+(disputes.includes(p.id)?" ks-host-disputed":"")}><div><b>{p.name}: {p.answer}</b><p>{p.correct?'Correct':'Incorrect'}</p>{disputes.includes(p.id)&&<small>REVIEW REQUESTED</small>}</div><div className="v2buttonrow"><button className="v2small" disabled={busy} onClick={()=>void hostAct({type:'resolve-dispute',playerId:p.id,correct:true,questionId:view.results?.questionId??view.final?.questionId})}>Correct</button><button className="v2small" disabled={busy} onClick={()=>void hostAct({type:'resolve-dispute',playerId:p.id,correct:false,questionId:view.results?.questionId??view.final?.questionId})}>Incorrect</button></div></div>)}<button className="v2primary" disabled={busy||disputes.length>0||(view.feedbackPauseUntil??0)>clockNow} onClick={()=>void hostAct({type:'finish'})}>Show final standings</button></section>}
     {view.phase!=='lobby'&&<section className="v2card"><h2>Score adjustments</h2>{view.players.map(p=><div className="v2scoreedit" key={p.id}><span>{p.name} · {fmt(p.score)}</span><input inputMode="numeric" aria-label={`Score adjustment for ${p.name}`} placeholder="+100 or -100" value={scoreEdits[p.id]||''} onChange={e=>setScoreEdits(v=>({...v,[p.id]:e.target.value}))}/><button className="v2small" disabled={busy||!Number.isInteger(Number(scoreEdits[p.id]))||!scoreEdits[p.id]} onClick={()=>{void hostAct({type:'adjust-score',playerId:p.id,delta:Number(scoreEdits[p.id])});setScoreEdits(v=>({...v,[p.id]:''}));}}>Apply</button></div>)}</section>}
   </>;})()}
   </FloatingWindow>}
   {isPlayer&&<>
     {view.lastReview&&<div className="ks-review-prompt" role="status"><span>Still want to review the previous answer?</span><button className="ks-dispute-button" disabled={busy} onClick={()=>void act({type:'dispute',questionId:view.lastReview!.questionId})}>Ask the host to review the last answer</button><small>Available until the next question is selected or this round ends.</small></div>}
     {view.phase==='lobby'&&me&&<AvatarPicker value={me.avatarId} used={view.players.map(p=>p.avatarId)} busy={busy} onChoose={avatarId=>act({type:'set-avatar',avatarId})}/>}
     {view.phase==='lobby'&&<GreenRoomWelcome view={view} meId={me?.id} soundtrack={<SharedSoundtrack view={view} controller={audioController} now={clockNow} host={!!hostToken} player={isPlayer} busy={busy} onAction={(action,asHost)=>act(action,asHost?hostToken:authToken)}/>}/>}
     {['board','draft'].includes(view.phase)&&<div className="ks-play-layout"><div className="ks-play-main">
     {view.phase==='draft'&&(view.categoryVote?<CategoryVoting key={view.categoryVote.id} view={view} busy={busy} onVote={categoryIds=>void act({type:'category-ballot',voteId:view.categoryVote!.id,categoryIds})}/>:<DraftStage view={view} chooserName={draftTurn?.name||'Another player'} canPick={view.draftTurnId===me?.id} disabled={busy} onChoose={id=>void act({type:'draft-category',categoryId:id})}/>)}
     {view.phase==='board'&&<section className="v2card v2boardcard"><CategoryVoteResult view={view}/><div className="v2boardheading"><span className="ks-board-round ks-r10-outlined">{view.roundNames[view.round]}</span><h2 className="ks-r11-turn-copy">{canChoose?(view.settings.mode==='teams'?'Your team’s turn to choose!':'It’s your turn to choose!'):`${view.players.find(p=>p.id===view.chooserId)?.name}’s turn to choose`}</h2></div>{canChoose?<Board view={view} flipKey={flipKey} onChoose={key=>void act({type:'open-question',key})}/>:<div className="v2boardmini"><Board view={view} flipKey={flipKey}/></div>}</section>}
     </div><aside className="ks-play-rail"><section className="v2card ks-play-scores"><h3>Leaderboard</h3><Scoreboard players={view.players} chooserId={view.phase==='board'?view.chooserId:undefined}/></section><SharedSoundtrack view={view} controller={audioController} now={clockNow} host={!!hostToken} player busy={busy} onAction={(action,asHost)=>act(action,asHost?hostToken:authToken)}/></aside></div>}
     {view.phase==='intro'&&!view.intro?.prompt&&<QuestionIntro view={view}/>}
     {view.phase==='intro'&&view.intro?.prompt&&<section className="v2card v2questioncard ks-phone-question" aria-live="polite"><div className="v2questiondisplay"><QuestionHeading view={view} category={view.intro.category} points={view.intro.points}/><div className="ks-phone-question-stage"><QuestionClock now={timerNow} duration={view.settings.answerSeconds} paused={view.paused} preview/><div className="ks-question-panel"><h2 className="v2prompt">{view.intro.prompt}</h2><QuestionVisual image={view.intro.image}/></div></div><p className="ks-preview-ready ks-question-status" role="status">{view.paused?'PAUSED':'Get ready to answer…'}</p></div></section>}
     {view.phase==='question'&&view.active&&<section className="v2card v2questioncard ks-phone-question"><div className="v2questiondisplay">
       <QuestionHeading view={view} category={view.active.category} points={view.active.points}/><div className="ks-phone-question-stage"><QuestionClock now={timerNow} deadline={myDeadline} duration={(view.active.responseSeconds??view.settings.answerSeconds)+(me?.bonusTimeSeconds||0)} paused={view.paused}/><div className="ks-question-panel"><h2 className="v2prompt">{view.active.prompt}</h2><QuestionVisual image={view.active.image}/></div></div>

       {activeForPlayer&&!myHasAnswered?<>
         <div className="ks-question-tools" role="group" aria-label="Question advantages">
           {view.settings.mode==='individual'&&<button type="button" className={'ks-question-tool'+(doubleTake?' ks-tool-selected':'')} aria-pressed={doubleTake} disabled={busy||view.paused||Boolean(myDeadline&&timerNow>=myDeadline)||!me?.doubleTakesRemaining} onClick={()=>setDoubleTake(v=>!v)}><DoubleTakeIcon size={34}/><span><strong>Double Take</strong><small>{doubleTake?'✓ Selected · tap to deselect':me?.doubleTakesRemaining?<>Double base points<span className="ks-r10-tool-status">1 left</span></>:'Used this round'}</small></span></button>}
           {!view.active.interaction&&(view.active.myHintPurchases?.fiftyFifty?<div className="ks-question-tool ks-tool-selected ks-tool-locked" role="status"><Lightbulb size={26} aria-hidden="true"/><span><strong>50/50</strong><small>{view.settings.unifiedChoices?'Playing for half the base points':'✓ Used · locked'}</small></span></div>:<button type="button" className="ks-question-tool ks-hint-purchase" disabled={busy||view.paused||Boolean(myDeadline&&timerNow>=myDeadline)||(view.active.myHintPrice>0&&(me?.score??0)<view.active.myHintPrice)} onClick={()=>{if(!view.active?.myChoices)choiceScrollKey.current=view.active!.key;void act({type:'hint',kind:view.active?.myChoices?'fifty-fifty':'options',key:view.active!.key});}}>{view.active.myChoices?<Lightbulb size={26} strokeWidth={2} aria-hidden="true"/>:<List size={26} aria-hidden="true"/>}<span><strong>{view.active.myChoices?'50/50':'See Choices'}</strong><small>{view.active.myChoices?'Eliminate 2 wrong answers':'Tap to reveal'}<span className="ks-r10-tool-status">{view.settings.unifiedChoices?'Half points if correct':view.active.myHintPrice===0?'Free':`${fmt(view.active.myHintPrice)} pts`}</span></small>{view.active.myHintPrice>0&&(me?.score??0)<view.active.myHintPrice&&<small>Not enough points</small>}</span></button>)}
         </div>
         {doubleTake&&view.settings.mode==='individual'&&<p className="ks-double-value" role="status">Double Take selected · {fmt(view.active.points*2*(view.settings.unifiedChoices&&view.active.myHintPurchases?.fiftyFifty?0.5:1))} base points if correct</p>}
         {view.active.interaction?<StructuredAnswer key={view.active.key+(view.active.stealTurn?'-steal':'-first')} interaction={view.active.interaction} disabled={busy||view.paused||Boolean(myDeadline&&timerNow>=myDeadline)} onSubmit={val=>void act({type:'submit-answer',key:view.active!.key,answer:val,doubleTake})}/>:Boolean(view.active.myChoices?.length)
           ? <div ref={choicesRef} className="ks-r9-choice-anchor"><ChoiceForm choices={view.active.myChoices!} layout={view.active.myChoiceLayout} disabled={busy||view.paused||Boolean(myDeadline&&timerNow>myDeadline)} onSubmit={val=>void act({type:'submit-answer',answer:val,doubleTake})}/></div>
           : <AnswerForm key={view.active.key+(view.active.stealTurn?'-steal':'-first')} value={answerDraft} onChange={v=>{setAnswerDraft(v);setDraftSaved(false);}} disabled={busy||view.paused||Boolean(myDeadline&&timerNow>myDeadline)} onSubmit={val=>void act({type:'submit-answer',answer:val,doubleTake})}/>}
         {!view.active.interaction&&!view.active.myChoices&&answerDraft.trim()&&<p className="ks-autosave">{draftSaved?"✓ Draft saved — will count when time runs out":"Saving draft for automatic submission…"}</p>}
       </>:myHasAnswered?<div className="v2locked">✓ Answer locked: {view.active.mySubmission}</div>:<div className="v2locked">{view.settings.mode==='teams'?`${view.players.find(p=>p.id===view.active?.answeringId)?.name} is ${view.active.stealTurn?'attempting a steal':'answering'}.`:'Time to see how everyone does.'}</div>}
     </div>
     {activeForPlayer&&!myHasAnswered&&<>
       {view.settings.mode==='teams'&&<button className="v2small" disabled={busy} onClick={()=>void act({type:'pass'})}>Pass to next team</button>}
     </>}
     </section>}
     {view.phase==='results'&&view.results&&<section className="ks-results-panel"><AnswerReveal view={view} now={timerNow} feedback requestPause={requestFeedbackPause}/>{(()=>{const r=me?view.results?.answers[me.id]:undefined;return r&&!r.correct&&r.answerFormat==='written'&&r.answer.trim()&&r.answer!=='(no answer)'&&!view.results?.reviewedIds?.includes(me!.id)?<div className="ks-review-prompt"><span>Think you got it right?</span><button className="ks-dispute-button" disabled={busy||view.results!.disputeIds.includes(me!.id)} onClick={()=>void act({type:'dispute',questionId:view.results!.questionId})}>{view.results!.disputeIds.includes(me!.id)?'Host is reviewing your answer':'Ask the host to review your answer'}</button></div>:null;})()}</section>}
     {view.phase==='final-vote'&&<FinalVoteScreen view={view} busy={busy} onVote={id=>void act({type:'final-vote',optionId:id})}/>}
     {view.phase==='final-wager'&&<section className="ks-finaldecision" aria-label="Final Word hints and wager">
       <header className="ks-finaldecision-head"><h2 className="ks-r6-gold-pill">The Final Word · {view.final?.category}</h2><p className="ks-final-category-description">{view.final?.topicPreview||view.categories.find(c=>c.name===view.final?.category)?.description||'A final challenge from this trivia category.'}</p><p className="ks-final-how">{view.final?.puzzleMode?"Choose any help you want, then make your wager before the question appears.":"Buy any hints and make your wager before the question appears. A correct answer wins your wager; a wrong answer loses it."}</p></header>
       {view.final?.puzzleMode&&<FinalWordRules hintPrice={finalHintPrice}/>}
       {standingsOpen&&<FloatingWindow title="Current standings" onClose={()=>setStandingsOpen(false)}><Scoreboard players={view.players}/></FloatingWindow>}
       <div className="ks-finaldecision-balance"><span>YOUR BALANCE</span><strong>{fmt(me?.score??0)} <small>points</small></strong><button type="button" className="v2small" onClick={()=>setStandingsOpen(true)}>View standings</button></div>
       {view.final?.puzzleMode?<FinalWordPurchases hintPrice={finalHintPrice} hintCount={finalHintCount} letterCount={view.final.myPurchasedLetters} letterLimit={view.final.myLetterLimit} balance={wagerMax} locked={busy||!!view.paused||view.final.myWager!==undefined} onHint={()=>void act({type:'buy-final-hint'})} onLetter={()=>void act({type:'buy-final-letter'})}/>:<div className="ks-finaldecision-section">
         <div className="ks-finaldecision-sectionhead"><h3>Purchase hints</h3><span>{finalHintCount} / {view.final?.maxHints??2}</span></div>
         <div className="ks-finaldecision-hints" aria-label={`${finalHintCount} of two hints purchased`}>
           {Array.from({length:view.final?.maxHints??2},(_,i)=>{
             const selected=i<finalHintCount,next=nextFinalHintCount(finalHintCount,i),cost=(next-finalHintCount)*finalHintPrice;
             return <button key={i} type="button" className={'ks-finalhint-tile'+(selected?' purchased':'')} aria-pressed={selected} aria-label={`Hint ${i+1}, ${selected?(view.final?.myWager!==undefined?'selected and locked':'selected, tap to deselect'):`${fmt(cost)} points to select`}`} disabled={busy||view.paused||view.final?.myWager!==undefined||(cost>0&&wagerMax<cost)} onClick={()=>void act({type:'set-final-hints',count:next})}>
               <Lightbulb size={34} strokeWidth={2} aria-hidden="true"/><strong>Hint {i+1}</strong><small>{selected?(view.final?.myWager!==undefined?'✓ Locked':'✓ Selected'):`${fmt(finalHintPrice)} pts`}</small>
             </button>;
           })}
         </div>
         <div className="ks-hint-instructions"><p>Tap to purchase or deselect a hint.</p><small>Hints must be purchased in order, so selecting Hint 2 also selects Hint 1.</small></div>
         {view.final?.myWager!==undefined&&<span className="ks-finaldecision-locknote">Hint selections are locked.</span>}
         {view.final?.myWager===undefined&&finalHintCount<2&&wagerMax<finalHintPrice&&<small>You need at least {fmt(finalHintPrice)} points for another hint.</small>}
         <div className="ks-finaldecision-cost"><span>Total hint cost</span><b>{fmt(finalHintCount*finalHintPrice)} pts</b></div>
         <small>The first hint helps recall related knowledge. The second offers a stronger or different connection. Purchased hints will be revealed alongside the Final Word question. Your selections become final when you lock in your wager.</small>
       </div>}
       <form className="ks-finaldecision-section ks-finaldecision-wager" onSubmit={e=>{e.preventDefault();if(view.final?.myWager===undefined)void act({type:'wager',amount:wagerPreview});}}>
         <div className="ks-finaldecision-sectionhead"><h3>Your wager</h3><span>Max {fmt(wagerMax)} pts</span></div>
         {view.final?.myWager===undefined?<>
           <input type="range" min={0} max={Math.max(1,wagerMax)} step={1} value={wagerPreview} disabled={busy||view.paused||wagerMax===0} onChange={e=>{setWager(Number(e.target.value));setWagerNotice('');}} aria-label="Your Final Word wager" className="ks-finaldecision-slider"/>
           <div className="ks-finaldecision-wagerline"><span>0</span><label><input aria-label="Wager amount in points" type="number" inputMode="numeric" min={0} max={wagerMax} step={1} value={wagerPreview} disabled={busy||view.paused} onChange={e=>{setWager(clampFinalWager(Number(e.target.value)||0,wagerMax));setWagerNotice('');}}/><small>pts</small></label><span>{fmt(wagerMax)}</span></div>
           <div className="ks-finaldecision-shortcuts"><button type="button" disabled={busy||view.paused} onClick={()=>{setWager(0);setWagerNotice('');}}>No wager</button><button type="button" disabled={busy||view.paused} onClick={()=>{setWager(Math.floor(wagerMax/2));setWagerNotice('');}}>Half</button><button type="button" disabled={busy||view.paused} onClick={()=>{setWager(wagerMax);setWagerNotice('');}}>All in</button></div>
         </>:<p className="ks-finaldecision-locked">✓ Locked: {fmt(view.final.myWager)} pts · Waiting for other players</p>}
         {wagerNotice&&view.final?.myWager===undefined&&<p className="ks-wager-notice" role="status">{wagerNotice}</p>}
         <div className="ks-finaldecision-outcomes" aria-live="polite">
           <div className="correct"><span>✓ If correct</span><strong>{fmt((me?.score??0)+finalPreviewWager)}</strong><small>points</small></div>
           <div className="incorrect"><span>✕ If incorrect</span><strong>{fmt((me?.score??0)-finalPreviewWager)}</strong><small>points</small></div>
         </div>
         {view.final?.myWager===undefined&&<button className="ks-finaldecision-submit" type="submit" disabled={busy||view.paused}>Lock wager <span aria-hidden="true">↗</span></button>}
         {view.final?.myWager===undefined&&<p className="ks-finaldecision-disclaimer">Once locked, you cannot change your wager. Save 250 points for an extra letter if available.</p>}
       </form>
     </section>}
     {view.phase==='final-question'&&<section className="v2card v2questioncard ks-finalquestion ks-phone-question ks-final-cinematic"><div className="v2questiondisplay">
       <QuestionHeading view={view} final category={view.final?.category}/><div className="ks-phone-question-stage"><div className="ks-question-panel"><h2 className="v2prompt">{view.final?.prompt}</h2><QuestionVisual image={view.final?.image}/></div><QuestionClock now={timerNow} deadline={view.final?.deadlineAt} duration={view.settings.finalSeconds} paused={view.paused} preview={finalPreview}/><FinalWordTiles tiles={view.final?.tiles}/></div>
       {!finalPreview&&view.final?.deadlineAt&&<div className="ks-timebar ks-final-time-accessible" role="progressbar" aria-label="Final Word time remaining" aria-valuenow={Math.max(0,Math.ceil((view.final.deadlineAt-timerNow)/1000))} aria-valuemin={0} aria-valuemax={view.settings.finalSeconds}><span style={{width:`${Math.max(0,Math.min(100,((view.final.deadlineAt-timerNow)/(Math.max(1,view.settings.finalSeconds)*1000))*100))}%`}}/></div>}
       <div className="ks-finalhintpanel">{!view.final?.puzzleMode&&<div className="ks-finalhinthead"><strong className="ks-hint-status"><Lightbulb size={18} aria-hidden="true"/> Final Word hints</strong><span>{view.final?.myAvailableHints||0} available · {view.final?.myRevealedHints?.length||0} of {view.final?.maxHints??2} revealed</span></div>}
       {(view.final?.myRevealedHints||[]).map((hint,i)=><p className="ks-finalhintline" key={i}><b>Hint {i+1}</b> {hint}</p>)}
       {view.final?.myAnswer===undefined&&Boolean(view.final?.myAvailableHints)&&<button type="button" className="ks-finalhintbutton" disabled={busy||view.paused||Boolean(view.final?.deadlineAt&&timerNow>view.final.deadlineAt)} onClick={()=>void act({type:'final-hint'})}><Lightbulb size={18} aria-hidden="true"/> Reveal remaining hint (from an earlier game)</button>}

       </div>
       {finalPreview?<p className="ks-preview-ready">Read the question. Your answer timer starts shortly.</p>:<>{view.final?.puzzleMode&&<><p className="ks-final-how">Use the letters as clues. Type your complete answer or missing words in the answer box.</p>{view.final.myAnswer===undefined&&<button type="button" className="ks-finalhintbutton" disabled={busy||view.paused||!view.final.myCanBuyExtraLetter||Boolean(view.final.deadlineAt&&timerNow>=view.final.deadlineAt)} onClick={()=>void act({type:'buy-final-letter'})}>{view.final.myExtraLetterUsed?'Additional letter purchased':'Reveal one more letter · 250 pts'}{!view.final.myExtraLetterUsed&&view.final.myUnwageredPoints!==undefined&&view.final.myUnwageredPoints<250?' (not enough unwagered points)':''}</button>}</>}
       {view.final?.myAnswer!==undefined?<p className="v2locked">✓ Final answer locked: {view.final.myAnswer}</p>:<AnswerForm key="final-word" value={finalDraft} onChange={v=>{setFinalDraft(v);setDraftSaved(false);}} disabled={busy||view.paused||Boolean(view.final?.deadlineAt&&timerNow>view.final.deadlineAt)} onSubmit={a=>void act({type:'final-answer',answer:a})}/ >}
       {finalDraft.trim()&&view.final?.myAnswer===undefined&&<p className="ks-autosave">{draftSaved?"✓ Final draft saved — will count at zero":"Saving your Final Word draft…"}</p>}</>}
     </div></section>}
     {view.phase==='final-results'&&<section className="ks-results-panel"><AnswerReveal view={view} now={timerNow} final feedback requestPause={requestFeedbackPause}/>{(()=>{const r=view.final?.results?.find(x=>x.id===me?.id);return r&&!r.correct&&r.answer.trim()&&r.answer!=='(no answer)'&&!view.final?.reviewedIds?.includes(me!.id)?<div className="ks-review-prompt"><span>Think you got it right?</span><button className="ks-dispute-button" disabled={busy||Boolean(view.final?.disputeIds.includes(me!.id))} onClick={()=>void act({type:'dispute',questionId:view.final?.questionId})}>{view.final?.disputeIds.includes(me!.id)?'Host is reviewing your answer':'Ask the host to review your answer'}</button></div>:null;})()}</section>}
   </>}
   {tab==='player'&&role==='spectator'&&hostToken&&['board','draft'].includes(view.phase)&&<SharedSoundtrack view={view} controller={audioController} now={clockNow} host busy={busy} onAction={action=>act(action,hostToken)}/>}
   {!(isPlayer&&['board','draft'].includes(view.phase))&&!(role==='spectator'&&hostToken)&&!['lobby','intro','question','results','final-results','final-vote','final-wager','final-question'].includes(view.phase)&&<section className={'v2card'+(phonesOnly?' v25detailscores':'')}><h3>{phonesOnly?'Full leaderboard':'Live scores'}</h3><Scoreboard players={view.players} chooserId={view.phase==='board'?view.chooserId:undefined}/></section>}
   <footer className="v2phonefooter">{hostToken&&!phonesOnly&&<Link className="v2small" href={`/display/${code}`}>Open TV display ↗</Link>}<span>The Know Show · v1.17.0</span></footer>
   </>}
 </main>;
}
