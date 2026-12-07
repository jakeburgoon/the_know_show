import {parseMetadataRegistry,type MetadataRegistry,type MetadataVariable} from './content-metadata';
export function prepareRegistryUpdate(current:MetadataRegistry,input:unknown,usage:Record<string,number>):MetadataRegistry{
 const next=parseMetadataRegistry(input);if(next.variables.length>200||next.variables.some(v=>v.options.length>500))throw Error('Registry is too large.');
 const unique=(vs:{label:string;archived:boolean}[])=>{const labels=vs.filter(v=>!v.archived).map(v=>v.label.toLowerCase());if(new Set(labels).size!==labels.length)throw Error('Active labels must be unique.');};
 unique(next.variables);for(const v of next.variables)unique(v.options);
 for(const old of current.variables){const v=next.variables.find(x=>x.id===old.id);if(!v)throw Error('Archive variables instead of deleting them.');if(v.scope!==old.scope||v.kind!==old.kind){if(old.id==='category-type'||(usage[old.id]??0)>0)throw Error('A variable in use cannot change scope or type.');if(old.options.length&&v.kind!=='choice'&&v.kind!=='multi-choice')throw Error('Keep the choice type to preserve existing option IDs.');}for(const o of old.options)if(!v.options.some(x=>x.id===o.id))throw Error('Archive values instead of deleting them.');}
 return next;
}
export function newMetadataId(label:string,existing:string[]){const base=label.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65);let id=/^[a-z]/.test(base)?base:'v-'+base;if(id==='v-')id='variable';let n=2;const start=id;while(existing.includes(id))id=`${start}-${n++}`;return id;}
export function optionUsageKey(v:MetadataVariable,optionId:string){return `${v.id}:${optionId}`;}
