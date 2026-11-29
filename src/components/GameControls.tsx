'use client';
export type BoardColumn={id:string;name:string;tiles:{key:string;value:number;used:boolean}[]};
export function GameBoard({columns,onChoose,compact=false}:{columns:BoardColumn[];onChoose?:(key:string)=>void;compact?:boolean}){
 return <div className="v2board" style={compact?{gridTemplateColumns:`repeat(${columns.length},minmax(0,1fr))`}:undefined}>{columns.map(cat=><div className="v2boardcol" key={cat.id}><div className="v2boardcat">{cat.name}</div>{cat.tiles.map(tile=><button type="button" key={tile.key} disabled={!onChoose||tile.used} className={'v2tile '+(tile.used?'used':'')} aria-label={`${cat.name} ${tile.value} points${tile.used?' — played':''}`} onClick={()=>onChoose?.(tile.key)}>{tile.used?'':tile.value.toLocaleString('en-US')}</button>)}</div>)}</div>;
}
export function ChoiceForm({choices,onSubmit,disabled,eliminated=[]}:{choices:string[];onSubmit:(answer:string)=>void;disabled:boolean;eliminated?:string[]}){
 return <div className="v12choices" role="group" aria-label="Choose one answer"><p>Choose your answer — one tap locks it in.</p><div className="v12choicegrid">{choices.map((choice,i)=><button type="button" key={choice} disabled={disabled||eliminated.includes(choice)} className={"v12choice"+(eliminated.includes(choice)?" ks-playtest-eliminated":"")} onClick={()=>onSubmit(choice)}><span aria-hidden="true">{String.fromCharCode(65+i)}</span><strong>{choice}</strong>{eliminated.includes(choice)&&<small>Eliminated</small>}</button>)}</div></div>;
}
export function AnswerForm({value,onChange,onSubmit,disabled,label='Your answer'}:{value:string;onChange:(value:string)=>void;onSubmit:(value:string)=>void;disabled:boolean;label?:string;key?:string}){
 return <form className="v2answerform" onSubmit={e=>{e.preventDefault();if(value.trim()){e.currentTarget.querySelector('input')?.blur();onSubmit(value.trim());}}}><label>{label}<input maxLength={200} placeholder="Type your answer" value={value} onChange={e=>onChange(e.target.value)} disabled={disabled}/></label><button type="submit" disabled={disabled||!value.trim()}>Lock answer</button></form>;
}
