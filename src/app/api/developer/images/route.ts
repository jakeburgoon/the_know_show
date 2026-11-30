import {NextRequest,NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {SESSION_COOKIE,validDeveloperSession} from '@/lib/feedback-server';
import {jsonError,noStore} from '@/lib/http';
import {db} from '@/lib/db';
import {IMAGE_BUCKET,IMAGE_MAX_BYTES,webpDimensions} from '@/lib/trivia-image';
import {readStoredImage} from '@/lib/trivia-image-server';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!validDeveloperSession(request.cookies.get(SESSION_COOKIE)?.value??'')||request.headers.get('sec-fetch-site')==='cross-site')return jsonError('Not authorized.',401);
 if(request.headers.get('content-type')!=='image/webp'||Number(request.headers.get('content-length')??0)>IMAGE_MAX_BYTES)return jsonError('Choose a supported image under the optimized size limit.',413);
 let bytes:Buffer,dimensions:{width:number;height:number};try{bytes=Buffer.from(await request.arrayBuffer());dimensions=webpDimensions(bytes);}catch(e){return jsonError(e instanceof Error?e.message:'Invalid image.');}
 const name=createHash('sha256').update(bytes).digest('hex')+'.webp';
 try{const {error}=await db().storage.from(IMAGE_BUCKET).upload(name,bytes,{contentType:'image/webp',cacheControl:'31536000',upsert:false});if(error){/* Identical content can safely reuse an existing immutable object. */ await readStoredImage(name);}
 return NextResponse.json({image:{src:'/api/trivia-images/'+name,alt:'',...dimensions}},{headers:noStore});}catch(e){console.error('Image upload:',e);return jsonError('Could not store image. Verify the trivia image bucket exists in this Supabase project.',503);}
}
