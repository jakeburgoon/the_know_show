/** Editorial metadata only. Native category, difficulty, enabled, and scoring fields remain authoritative. */
export const metadataKinds=['choice','multi-choice','text','number','boolean','date'] as const;
export type MetadataKind=typeof metadataKinds[number];
export type MetadataScope='question'|'category';
export type MetadataValue=string|string[]|number|boolean;
export type MetadataOption={id:string;label:string;archived:boolean;sortOrder:number};
export type MetadataVariable={id:string;label:string;scope:MetadataScope;kind:MetadataKind;filterable:boolean;archived:boolean;sortOrder:number;options:MetadataOption[];categoryIds?:string[]};
export type MetadataAssignment={scope:MetadataScope;subjectId:string;variableId:string;value:MetadataValue};
export type MetadataRegistry={schemaVersion:1;variables:MetadataVariable[]};
export const validMetadataId=(v:unknown):v is string=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,79}$/.test(v);
export const validSubjectId=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,160}$/.test(v);
function record(v:unknown):Record<string,unknown>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid metadata record.');return v as Record<string,unknown>;}
function label(v:unknown):string{if(typeof v!=='string'||!v.trim()||v.length>120)throw Error('Invalid metadata label.');return v.trim();}
function order(v:unknown):number{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>1000000)throw Error('Invalid metadata sort order.');return v;}
function bool(v:unknown):boolean{if(typeof v!=='boolean')throw Error('Invalid metadata flag.');return v;}
function id(v:unknown):string{if(!validMetadataId(v))throw Error('Invalid metadata ID.');return v;}
export function parseMetadataRegistry(input:unknown):MetadataRegistry{
 const r=record(input);if(r.schemaVersion!==1||!Array.isArray(r.variables))throw Error('Unsupported metadata registry.');
 const seen=new Set<string>();
 const variables:MetadataVariable[]=r.variables.map(raw=>{
  const v=record(raw),key=id(v.id);if(seen.has(key))throw Error('Duplicate variable ID.');seen.add(key);
  if(v.scope!=='question'&&v.scope!=='category')throw Error('Invalid metadata scope.');
  if(!metadataKinds.includes(v.kind as MetadataKind)||!Array.isArray(v.options))throw Error('Invalid metadata kind or options.');
  const optionIds=new Set<string>();
  const options:MetadataOption[]=v.options.map(rawOption=>{const o=record(rawOption),key=id(o.id);if(optionIds.has(key))throw Error('Duplicate option ID.');optionIds.add(key);return {id:key,label:label(o.label),archived:bool(o.archived),sortOrder:order(o.sortOrder)};});
  if(v.kind!=='choice'&&v.kind!=='multi-choice'&&options.length)throw Error('Only choice variables may have options.');
  if(v.categoryIds!==undefined&&(!Array.isArray(v.categoryIds)||v.categoryIds.length>500||v.categoryIds.some(x=>!validSubjectId(x))))throw Error('Invalid category restrictions.');
  const categoryIds=[...new Set((v.categoryIds??[]) as string[])].sort();
  return {...(categoryIds.length?{categoryIds}:{}),id:key,label:label(v.label),scope:v.scope,kind:v.kind as MetadataKind,filterable:bool(v.filterable),archived:bool(v.archived),sortOrder:order(v.sortOrder),options:options.sort((a,b)=>a.sortOrder-b.sortOrder||a.id.localeCompare(b.id))};
 });
 return {schemaVersion:1,variables:variables.sort((a,b)=>a.sortOrder-b.sortOrder||a.id.localeCompare(b.id))};
}
/** Unclassified is represented by no assignment, never a guessed default. Archived values are readable but not newly assignable. */
export function validateMetadataValue(variable:MetadataVariable,input:unknown,previous?:MetadataValue):MetadataValue{
 if(variable.archived&&JSON.stringify(input)!==JSON.stringify(previous))throw Error('Archived variable cannot be changed.');
 const choice=(v:unknown):string=>{if(typeof v!=='string')throw Error('Choose a valid metadata option.');const option=variable.options.find(o=>o.id===v);const retained=previous===v||(Array.isArray(previous)&&previous.includes(v));if(!option||(option.archived&&!retained))throw Error('Unknown or archived metadata option.');return v;};
 switch(variable.kind){
  case 'choice':return choice(input);
  case 'multi-choice':{if(!Array.isArray(input)||input.length===0||input.length>100)throw Error('Choose one or more metadata options.');const values=input.map(choice);if(new Set(values).size!==values.length)throw Error('Duplicate metadata option.');return values;}
  case 'text':if(typeof input==='string'&&input.trim()&&input.length<=2000)return input.trim();break;
  case 'number':if(typeof input==='number'&&Number.isFinite(input))return input;break;
  case 'boolean':if(typeof input==='boolean')return input;break;
  case 'date':if(typeof input==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(input)){const d=new Date(input+'T00:00:00.000Z');if(Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===input&&input.slice(0,4)!=='0000')return input;}break;
 }
 throw Error(`Invalid ${variable.kind} metadata value.`);
}
export function validateMetadataAssignment(registry:MetadataRegistry,input:unknown,previous?:MetadataValue):MetadataAssignment{
 const a=record(input),variable=registry.variables.find(v=>v.id===a.variableId);
 if(!variable||a.scope!==variable.scope||!validSubjectId(a.subjectId))throw Error('Unknown variable, wrong scope or invalid subject ID.');
 return {scope:variable.scope,subjectId:a.subjectId,variableId:variable.id,value:validateMetadataValue(variable,a.value,previous)};
}
export function filterableVariables(registry:MetadataRegistry,scope:MetadataScope){return registry.variables.filter(v=>v.scope===scope&&v.filterable&&!v.archived);}
