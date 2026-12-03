/** Shared puzzle formatting. Only masked tokens, never raw segments, go to live clients. */
export const FINAL_LETTER_PRICE=250;
export type FinalPuzzle={format:string;segments:{text:string;hidden:boolean}[];requiresImage?:boolean;reviewStatus?:string;editorialDifficulty?:string};
export type TileToken={kind:'text';text:string}|{kind:'word';cells:{letter:string|null;revealed:boolean}[]};
export const isLetter=(c:string)=>/^\p{L}$/u.test(c);
export function hiddenAnswer(puzzle:FinalPuzzle){return puzzle.segments.filter(s=>s.hidden).map(s=>s.text.trim()).join(' ');}
export function letterPositions(puzzle:FinalPuzzle){let n=0;return puzzle.segments.flatMap(s=>s.hidden?Array.from(s.text).filter(isLetter).map(()=>n++):[]);}
/** Choose a whole sequence from a nonadjacent pool, not independently per player. */
export function finalLetterLimit(puzzle:FinalPuzzle){const count=letterPositions(puzzle).length;return Math.min(count>=15?3:2,Math.max(0,Math.floor((count-1)/2)));}
export function finalLetterSequence(puzzle:FinalPuzzle,random:()=>number=Math.random){
 let index=0;const pool:number[]=[];const adjacent=new Set<number>();
 for(const segment of puzzle.segments){if(!segment.hidden)continue;for(const word of segment.text.split(/\s+/u)){const letters=Array.from(word).filter(isLetter);for(let i=0;i<letters.length;i++){pool.push(index);if(i>0)adjacent.add(index);index++;}}}
 for(let i=pool.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[pool[i],pool[j]]=[pool[j],pool[i]];}
 const target=Math.min(finalLetterLimit(puzzle)+1,Math.max(0,index-1));
 const search=(chosen:number[],start:number):number[]|undefined=>{if(chosen.length===target)return chosen;for(let i=start;i<pool.length;i++){const n=pool[i];if(chosen.some(x=>Math.abs(x-n)===1&&adjacent.has(Math.max(x,n))))continue;const found=search([...chosen,n],i+1);if(found)return found;}return undefined;};
 return search([],0)??[];
}
export function pickLetter(puzzle:FinalPuzzle,already:number[],random:()=>number=Math.random){const pool=letterPositions(puzzle).filter(n=>!already.includes(n));return pool.length?pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]:undefined;}
export function maskPuzzle(puzzle:FinalPuzzle,positions:readonly number[]=[],all=false):TileToken[]{
 let index=0;const tokens:TileToken[]=[];
 for(const s of puzzle.segments){for(const part of s.text.split(/\s+/u).filter(Boolean)){
  if(!s.hidden){tokens.push({kind:'text',text:part});continue;}
  tokens.push({kind:'word',cells:Array.from(part).map(c=>{if(!isLetter(c))return {letter:c,revealed:false};const show=all||positions.includes(index++);return {letter:show?c.toUpperCase():null,revealed:show};})});
 }}return tokens;
}
export function puzzlePattern(puzzle:FinalPuzzle){return puzzle.segments.map(s=>s.hidden?'{{'+s.text+'}}':s.text).join('');}
export function parsePuzzlePattern(pattern:string){const segments:FinalPuzzle['segments']=[];for(const part of pattern.split(/(\{\{[^{}]+\}\})/g).filter(Boolean)){if(part.includes('{')||part.includes('}')){if(!/^\{\{[^{}]+\}\}$/.test(part))throw Error('Use double braces around each hidden portion.');segments.push({text:part.slice(2,-2),hidden:true});}else segments.push({text:part,hidden:false});}return segments;}
