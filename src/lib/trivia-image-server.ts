import {createHash} from 'node:crypto';
import {db} from './db';
import {IMAGE_BUCKET,webpDimensions,validImageName} from './trivia-image';
export async function readStoredImage(name:string){
 if(!validImageName(name))throw Error('Invalid image name.');
 const {data,error}=await db().storage.from(IMAGE_BUCKET).download(name);if(error||!data)throw Error('Image not found in this environment.');
 const bytes=Buffer.from(await data.arrayBuffer());const dimensions=webpDimensions(bytes);
 if(createHash('sha256').update(bytes).digest('hex')+'.webp'!==name)throw Error('Image checksum mismatch.');return {bytes,...dimensions};
}
