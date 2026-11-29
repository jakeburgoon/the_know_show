import {readStoredImage} from '@/lib/trivia-image-server';
import {validImageName} from '@/lib/trivia-image';
export const runtime='nodejs';export const dynamic='force-dynamic';
// Players need only the opaque content hash, not a developer session or Supabase credential.
export async function GET(_request:Request,{params}:{params:Promise<{name:string}>}){
 const {name}=await params;if(!validImageName(name))return new Response(null,{status:404});
 try{const {bytes}=await readStoredImage(name);return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});}catch{return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});}
}
