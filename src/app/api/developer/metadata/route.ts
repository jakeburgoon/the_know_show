import {NextResponse,type NextRequest} from 'next/server';
import {db} from '@/lib/db';
import {SESSION_COOKIE,validDeveloperSession} from '@/lib/feedback-server';
import {jsonError,noStore} from '@/lib/http';
import {parseMetadataRegistry} from '@/lib/content-metadata';
import {prepareRegistryUpdate} from '@/lib/metadata-management';
export const runtime='nodejs';export const dynamic='force-dynamic';
const authorized=(r:NextRequest)=>validDeveloperSession(r.cookies.get(SESSION_COOKIE)?.value??'');
async function management(){const {data,error}=await db().rpc('ks_metadata_management_read');if(error)throw error;return {rawRegistry:data.registry,registry:parseMetadataRegistry(data.registry),usage:data.usage as Record<string,number>,optionUsage:data.optionUsage as Record<string,number>};}
export async function GET(request:NextRequest){
 if(!authorized(request))return jsonError('Sign in to view library metadata.',401);
 try{if(request.nextUrl.searchParams.get('manage')==='1')return NextResponse.json(await management(),{headers:noStore});const {data,error}=await db().rpc('ks_content_metadata_registry');if(error)throw error;return NextResponse.json(parseMetadataRegistry(data),{headers:noStore});}
 catch(e){console.error('Content metadata registry:',e);return jsonError('Could not load library metadata. Verify the content metadata migration.',503);}
}
export async function PATCH(request:NextRequest){
 if(!authorized(request)||request.headers.get('sec-fetch-site')==='cross-site')return jsonError('Not authorized.',401);
 if(process.env.VERCEL_ENV==='production')return jsonError('Bundle 2 editorial writes are restricted to testing.',403);
 const b=await request.json().catch(()=>null);if(!b)return jsonError('Invalid registry request.');
 try{const current=await management();let next;try{const expected=parseMetadataRegistry(b.expected);if(JSON.stringify(expected)!==JSON.stringify(current.registry))return jsonError('Registry changed. Reload before editing.',409);next=prepareRegistryUpdate(current.registry,b.next,current.usage);}catch(e){return jsonError(e instanceof Error?e.message:'Invalid registry.');}
 const {error}=await db().rpc('ks_metadata_management_save',{p_expected:current.rawRegistry,p_next:next});if(error){if(error.code==='40001')return jsonError('Registry changed. Reload before editing.',409);throw error;}return NextResponse.json(await management(),{headers:noStore});}
 catch(e){console.error('Metadata save:',e);return jsonError('Could not save registry. Verify Bundle 2 migration.',503);}
}
