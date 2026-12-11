/** Local-only JSON/ZIP loading. One JSON entry, bounded decompression, no extraction to disk. */
const LIMIT=2_000_000;
export async function readContentPackage(file:Blob):Promise<string>{
 if(file.size>LIMIT)throw Error('File exceeds 2 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes[0]!==0x50||bytes[1]!==0x4b)return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=(p:number)=>v.getUint16(p,true),u32=(p:number)=>v.getUint32(p,true);
 const fail=()=>{throw Error('Unsupported or damaged ZIP. Extract the JSON file and upload it directly.');};
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0)return fail();const count=u16(end+10),offset=u32(end+16),size=u32(end+12);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count>500||offset+size!==end)return fail();
 let pos=offset;const found:{method:number;compressed:number;plain:number;local:number;crc:number;name:string}[]=[];
 for(let k=0;k<count;k++){
  if(pos+46>end||u32(pos)!==0x02014b50)return fail();const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),compressed=u32(pos+20),plain=u32(pos+24),len=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),local=u32(pos+42),next=pos+46+len+extra+comment;
  if(next>end||u16(pos+34)!==0)return fail();const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+len));
  if(/\.json$/i.test(name)&&!name.startsWith('__MACOSX/')&&!name.split('/').pop()?.startsWith('._')){if(flags&1||![0,8].includes(method)||plain>LIMIT||compressed>LIMIT)return fail();found.push({method,compressed,plain,local,crc,name});}pos=next;
 }
 if(pos!==end)return fail();if(found.length!==1)throw Error('ZIP must contain exactly one JSON package. Extract the intended JSON and upload it directly.');
 const e=found[0],p=e.local;if(p+30>offset||u32(p)!==0x04034b50||u16(p+8)!==e.method||(u16(p+6)&1))return fail();const start=p+30+u16(p+26)+u16(p+28);if(start+e.compressed>offset)return fail();
 const packed=bytes.slice(start,start+e.compressed);let output:Uint8Array;
 if(e.method===0)output=packed;else{
  try{const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));const reader=stream.getReader(),chunks:Uint8Array[]=[];let n=0;while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>LIMIT||n>e.plain){await reader.cancel();return fail();}chunks.push(value);}output=new Uint8Array(n);let at=0;for(const c of chunks){output.set(c,at);at+=c.length;}}catch{return fail();}
 }
 if(output.length!==e.plain||output.length>LIMIT)return fail();let crc=0xffffffff;for(const b of output){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}if(((crc^0xffffffff)>>>0)!==e.crc)return fail();
 return new TextDecoder('utf-8',{fatal:true}).decode(output);
}
