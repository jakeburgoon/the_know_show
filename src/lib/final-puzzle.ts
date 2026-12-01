/** Shared puzzle formatting. Only masked tokens, never raw segments, go to live clients. */
export const FINAL_LETTER_PRICE=250;
export type FinalPuzzle={format:string;segments:{text:string;hidden:boolean}[];requiresImage?:boolean;reviewStatus?:string;editorialDifficulty?:string};
export type TileToken={kind:'text';text:string}|{kind:'word';cells:{letter:string|null;revealed:boolean}[]};
export const isLetter=(c:string)=>/^\p{L}$/u.test(c);
export function hiddenAnswer(puzzle:FinalPuzzle){return puzzle.segments.filter(s=>s.hidden).map(s=>s.text.trim()).join(' ');}
export function letterPositions(puzzle:FinalPuzzle){let n=0;return puzzle.segments.flatMap(s=>s.hidden?Array.from(s.text).filter(isLetter).map(()=>n++):[]);}
export function pickLetter(puzzle:FinalPuzzle,already:number[],random:()=>number=Math.random){const pool=letterPositions(puzzle).filter(n=>!already.includes(n));return pool.length?pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]:undefined;}
export function maskPuzzle(puzzle:FinalPuzzle,positions:readonly number[]=[],all=false):TileToken[]{
 let index=0;const tokens:TileToken[]=[];
 for(const s of puzzle.segments){for(const part of s.text.split(/\s+/u).filter(Boolean)){
  if(!s.hidden){tokens.push({kind:'text',text:part});continue;}
  tokens.push({kind:'word',cells:Array.from(part.toUpperCase()).map(c=>{if(!isLetter(c))return {letter:c,revealed:false};const show=all||positions.includes(index++);return {letter:show?c:null,revealed:show};})});
 }}return tokens;
}
export function puzzlePattern(puzzle:FinalPuzzle){return puzzle.segments.map(s=>s.hidden?'{{'+s.text+'}}':s.text).join('');}
export function parsePuzzlePattern(pattern:string){const segments:FinalPuzzle['segments']=[];for(const part of pattern.split(/(\{\{[^{}]+\}\})/g).filter(Boolean)){if(part.includes('{')||part.includes('}')){if(!/^\{\{[^{}]+\}\}$/.test(part))throw Error('Use double braces around each hidden portion.');segments.push({text:part.slice(2,-2),hidden:true});}else segments.push({text:part,hidden:false});}return segments;}
