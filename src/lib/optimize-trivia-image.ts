import {IMAGE_MAX_BYTES,IMAGE_MAX_EDGE} from './trivia-image';
export async function optimizeTriviaImage(file:File):Promise<Blob>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15_000_000)throw Error('Choose a JPG, PNG or WebP image under 15 MB.');
 const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;await image.decode();if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>60_000_000)throw Error('Image is too large to process safely.');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing is unavailable in this browser.');
 for(const edge of [IMAGE_MAX_EDGE,1200,900,640]){const ratio=Math.min(1,edge/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));ctx.drawImage(image,0,0,canvas.width,canvas.height);
 for(const quality of [.82,.68,.50]){const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality));if(!blob||blob.type!=='image/webp')throw Error('This browser cannot encode WebP. Try a recent Chrome, Safari or Firefox.');if(blob.size<=Math.min(250_000,IMAGE_MAX_BYTES))return blob;}}
 throw Error('Image could not be compressed sufficiently. Choose a smaller image.');}finally{URL.revokeObjectURL(url);}
}
