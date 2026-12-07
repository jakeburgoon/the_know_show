import {NextResponse,type NextRequest} from 'next/server';
import {db} from '@/lib/db';
import {SESSION_COOKIE,validDeveloperSession} from '@/lib/feedback-server';
import {jsonError,noStore} from '@/lib/http';
import {parseMetadataRegistry} from '@/lib/content-metadata';
export const runtime='nodejs';
export const dynamic='force-dynamic';
// Step 1: read-only registry. Management and assignment writes are a later, explicit feature.
export async function GET(request:NextRequest){
 if(!validDeveloperSession(request.cookies.get(SESSION_COOKIE)?.value??''))return jsonError('Sign in to view library metadata.',401);
 try{
  const {data,error}=await db().rpc('ks_content_metadata_registry');if(error)throw error;
  return NextResponse.json(parseMetadataRegistry(data),{headers:noStore});
 }catch(e){console.error('Content metadata registry:',e);return jsonError('Could not load library metadata. Verify the content metadata foundation migration in the testing database.',503);}
}
