/** Presentation-only transition: never infer an animation from an initial board snapshot. */
export type BoardSnapshot={showInstance:string;round:number;phase:string;usedKeys:readonly string[];results?:{key:string};active?:{key:string};intro?:{key?:string}};
export function returnedBoardTile(before:BoardSnapshot|null|undefined,after:BoardSnapshot):string|undefined{
 if(!before||before.showInstance!==after.showInstance||before.round!==after.round||after.phase!=='board'||!['results','question','intro'].includes(before.phase))return;
 const key=before.results?.key??before.active?.key??before.intro?.key;
 if(key&&after.usedKeys.includes(key))return key;
 const added=after.usedKeys.filter(k=>!before.usedKeys.includes(k));
 return added.length===1?added[0]:undefined;
}
