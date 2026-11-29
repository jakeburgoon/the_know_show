export const IMAGE_BUCKET='know-show-trivia-images';
export const IMAGE_MAX_BYTES=900_000;
export const IMAGE_MAX_EDGE=1600;
export const storedImageName=(src:string)=>/^\/api\/trivia-images\/([a-f0-9]{64}\.webp)$/.exec(src)?.[1];
export const validImageName=(name:string)=>/^[a-f0-9]{64}\.webp$/.test(name);
// Validate the bounded WebP container and its canvas dimensions. Only accept static images.
export function webpDimensions(bytes:Uint8Array):{width:number;height:number}{
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=(i:number)=>String.fromCharCode(...bytes.subarray(i,i+4));
 if(bytes.length<25||bytes.length>IMAGE_MAX_BYTES||tag(0)!=='RIFF'||tag(8)!=='WEBP'||d.getUint32(4,true)+8!==bytes.length)throw Error('Invalid or oversized WebP image.');
 let width=0,height=0,found=false,canvas:{width:number;height:number}|undefined;
 for(let i=12;i+8<=bytes.length;){const type=tag(i),size=d.getUint32(i+4,true),p=i+8,end=p+size;if(end+(size%2)>bytes.length)throw Error('Invalid WebP chunk.');
  if(type==='ANIM'||type==='ANMF')throw Error('Animated images are not supported.');
  if(type==='VP8X'){if(size!==10||(bytes[p]&2))throw Error('Invalid WebP canvas.');canvas={width:1+bytes[p+4]+bytes[p+5]*256+bytes[p+6]*65536,height:1+bytes[p+7]+bytes[p+8]*256+bytes[p+9]*65536};}
  if(type==='VP8 '){if(found||size<10||(bytes[p]&1)||bytes[p+3]!==157||bytes[p+4]!==1||bytes[p+5]!==42)throw Error('Invalid WebP frame.');width=d.getUint16(p+6,true)&16383;height=d.getUint16(p+8,true)&16383;found=true;}
  if(type==='VP8L'){if(found||size<5||bytes[p]!==47)throw Error('Invalid WebP frame.');const bits=d.getUint32(p+1,true);width=(bits&16383)+1;height=((bits>>>14)&16383)+1;found=true;}
  i=end+(size%2);if(i===bytes.length)break;if(i+8>bytes.length)throw Error('Invalid WebP trailing bytes.');
 }
 if(!found||width<1||height<1||width>IMAGE_MAX_EDGE||height>IMAGE_MAX_EDGE||(canvas&&(canvas.width!==width||canvas.height!==height)))throw Error('Invalid image dimensions.');return {width,height};
}
