/** Private answer keys stay in the server catalog; only PublicInteraction crosses the wire. */
export type Interaction =
 | {kind:'binary'|'ordering'|'multiple-select';options:string[];correct:number[]}
 | {kind:'matching';premises:string[];options:string[];correct:number[]}
 | {kind:'estimation';target:number;tolerance:number;unit:string};
export type PublicInteraction = {kind:Interaction['kind'];options:string[];premises?:string[];unit?:string;tolerance?:number;selectCount?:number};
const unique=(a:unknown[])=>new Set(a).size===a.length;
const fail=()=>{throw Error('Invalid structured interaction or answer.');};
function labels(v:unknown,min:number,max:number):string[]{if(!Array.isArray(v)||v.length<min||v.length>max||v.some(x=>typeof x!=='string'||!x.trim()||x.length>80))return fail();const a=v.map(x=>x.trim());if(!unique(a.map(x=>x.toLowerCase())))return fail();return a;}
function indices(v:unknown,n:number,min:number,max=min):number[]{if(!Array.isArray(v)||v.length<min||v.length>max||!unique(v)||v.some(x=>!Number.isInteger(x)||x<0||x>=n))return fail();return v;}
export function validateInteraction(raw:unknown):Interaction{if(!raw||typeof raw!=='object'||Array.isArray(raw))return fail();const r=raw as Record<string,unknown>;
 if(r.kind==='estimation'){if(typeof r.target!=='number'||!Number.isFinite(r.target)||Math.abs(r.target)>1e12||typeof r.tolerance!=='number'||!Number.isFinite(r.tolerance)||r.tolerance<=0||r.tolerance>1e12||typeof r.unit!=='string'||r.unit.length>40)return fail();return {kind:r.kind,target:r.target,tolerance:r.tolerance,unit:r.unit};}
 if(r.kind==='matching'){const premises=labels(r.premises,3,3),options=labels(r.options,4,4);return {kind:r.kind,premises,options,correct:indices(r.correct,4,3)};}
 if(r.kind==='binary'||r.kind==='ordering'||r.kind==='multiple-select'){const options=labels(r.options,r.kind==='binary'?2:r.kind==='ordering'?3:5,r.kind==='binary'?2:r.kind==='ordering'?4:6);return {kind:r.kind,options,correct:indices(r.correct,options.length,r.kind==='binary'?1:r.kind==='ordering'?options.length:2,r.kind==='multiple-select'?3:undefined)};}
 return fail();}
export function interactionAnswer(i:Interaction):string{if(i.kind==='estimation')return `${i.target}${i.unit?' '+i.unit:''}`;if(i.kind==='matching')return i.premises.map((p,n)=>`${p}: ${i.options[i.correct[n]]}`).join(' · ');return i.correct.map(n=>i.options[n]).join(i.kind==='ordering'?' → ':' · ');}
export function publicInteraction(i:Interaction,order:(options:string[])=>string[]):PublicInteraction{if(i.kind==='estimation')return {kind:i.kind,options:[],unit:i.unit,tolerance:i.tolerance};return {kind:i.kind,options:order([...i.options]),...(i.kind==='matching'?{premises:[...i.premises]}:{}),...(i.kind==='multiple-select'?{selectCount:i.correct.length}:{})};}
export function gradeInteraction(i:Interaction,view:PublicInteraction,answer:string):{fraction:number;correct:boolean;display:string}{
 if(i.kind!==view.kind)return fail();if(i.kind==='estimation'){if(!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(answer))return fail();const n=Number(answer);if(!Number.isFinite(n)||Math.abs(n)>1e12)return fail();const d=Math.abs(n-i.target);const fraction=d<=i.tolerance?1:d<=i.tolerance*2?0.5:0;return {fraction,correct:fraction===1,display:`${n}${i.unit?' '+i.unit:''}`};}
 const picks=indices(JSON.parse(answer),view.options.length,i.kind==='matching'?3:i.kind==='multiple-select'?i.correct.length:i.kind==='binary'?1:view.options.length);const values=picks.map(n=>view.options[n]);const key=i.correct.map(n=>i.options[n]);let fraction=0;if(i.kind==='matching')fraction=values.filter((v,n)=>v===key[n]).length/key.length;else if(i.kind==='multiple-select')fraction=values.every(v=>key.includes(v))?1:0;else fraction=values.every((v,n)=>v===key[n])?1:0;
 return {fraction,correct:fraction===1,display:i.kind==='matching'?i.premises.map((p,n)=>`${p}: ${values[n]}`).join(' · '):values.join(i.kind==='ordering'?' → ':' · ')};
}
export function interactionDuration(i:Interaction|undefined,seconds:number){return i&&['matching','ordering','multiple-select'].includes(i.kind)?Math.max(30,seconds):seconds;}
export const interactionMetadata:Record<Interaction['kind'],{format:string;method:string;scoring:string}>={binary:{format:'either-or',method:'binary-choice',scoring:'exact'},ordering:{format:'sequencing',method:'ordering',scoring:'exact'},matching:{format:'matching',method:'matching',scoring:'partial-credit'},estimation:{format:'estimation',method:'numeric-entry',scoring:'proximity'},'multiple-select':{format:'multiple-answers',method:'multiple-select',scoring:'exact'}};
