import {validSubjectId} from './content-metadata';
export const planningStatuses=['existing','proposed','in-development','under-review','approved','archived'] as const;
export const dispositions=['retain','candidate','merge-target','merge-source','rename','redistribute','reconsider','reserve-expansion','merged'] as const;
export const availabilityKinds=['year-round','seasonal','special-event','expansion'] as const;
export type Artwork={src:string;alt:string;width:number;height:number};
export type CategoryPlan={id:string;name:string;description:string;scope:string;topics:string[];primaryTopic:string;availability:typeof availabilityKinds[number];months:number[];expansion:string;status:typeof planningStatuses[number];disposition:typeof dispositions[number];mergeTarget:string;notes:string;artwork:Artwork|null;categoryType:string;source:string};
export type SavedPlan={plan:CategoryPlan;revision:number};
export type LiveCategory={id:string;name:string;description:string;tags:string[];months:number[];enabled:boolean;playable:boolean;counts:number[];totals:number[];finalCount:number;finalEligible:number};
export type CatalogResponse={categories:SavedPlan[];live:LiveCategory[];expansions:{name:string;status:string}[];watermark:number};
const text=(x:unknown,max:number,required=false)=>{if(typeof x!=='string'||x.length>max||(required&&!x.trim()))throw Error('Invalid or missing category text.');return x.trim();};
const oneOf=<T extends string>(x:unknown,values:readonly T[]):T=>{if(!values.includes(x as T))throw Error('Invalid category classification.');return x as T;};
export const CATEGORY_NAME_MAX=35, CATEGORY_DESCRIPTION_MAX=65;
export function categoryTextIssues(p:{name:string;description:string}){return [p.name.trim().length>CATEGORY_NAME_MAX?`Name exceeds ${CATEGORY_NAME_MAX} characters.`:"",p.description.trim().length>CATEGORY_DESCRIPTION_MAX?`Description exceeds ${CATEGORY_DESCRIPTION_MAX} characters.`:""].filter(Boolean);}
export function validateCategoryPlan(input:unknown,topicIds:string[],typeIds:string[],previous?:CategoryPlan):CategoryPlan{
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid category record.');const p=input as Record<string,unknown>;
 if(!validSubjectId(p.id)||previous&&p.id!==previous.id)throw Error('Invalid or changed category ID.');
 if(!Array.isArray(p.topics)||!p.topics.length||p.topics.some(t=>typeof t!=='string'||!topicIds.includes(t)))throw Error('Choose valid Topics.');
 const topics=[...new Set(p.topics as string[])],primaryTopic=text(p.primaryTopic,100,true);if(!topics.includes(primaryTopic))throw Error('Primary Topic must be selected.');
 const availability=oneOf(p.availability,availabilityKinds);if(!Array.isArray(p.months)||p.months.some(m=>!Number.isInteger(m)||m<1||m>12))throw Error('Invalid months.');
 const months=[...new Set(p.months as number[])].sort((a,b)=>a-b);if(availability==='seasonal'&&!months.length||availability!=='seasonal'&&months.length)throw Error('Select months only for seasonal categories.');
 const expansion=text(p.expansion,160);if(availability==='expansion'&&!expansion||availability!=='expansion'&&expansion)throw Error('Specify an expansion only for expansion categories.');
 const disposition=oneOf(p.disposition,dispositions),mergeTarget=text(p.mergeTarget,160);if(disposition==='merge-source'||disposition==='merged'){if(!validSubjectId(mergeTarget)||mergeTarget===p.id)throw Error('Choose a different consolidation target.');}else if(mergeTarget)throw Error('Only consolidation sources may have a target.');
 const categoryType=text(p.categoryType,80);if(categoryType&&!typeIds.includes(categoryType)&&categoryType!==previous?.categoryType)throw Error('Unknown or archived category type.');
 let artwork:Artwork|null=null;if(p.artwork!==null){const a=p.artwork as Artwork;if(!a||!/^\/api\/trivia-images\/[a-f0-9]{64}\.webp$/.test(a.src)||!Number.isInteger(a.width)||!Number.isInteger(a.height)||a.width<1||a.height<1||a.width>1600||a.height>1600)throw Error('Invalid category artwork.');artwork={src:a.src,alt:text(a.alt,300,true),width:a.width,height:a.height};}
 const name=text(p.name,120,true),description=text(p.description,500);
 if(name.length>CATEGORY_NAME_MAX&&name!==previous?.name)throw Error(`Name must be at most ${CATEGORY_NAME_MAX} characters.`);
 if(description.length>CATEGORY_DESCRIPTION_MAX&&description!==previous?.description)throw Error(`Description must be at most ${CATEGORY_DESCRIPTION_MAX} characters.`);
 if(p.status==='approved'&&previous?.status!=='approved'&&categoryTextIssues({name,description}).length)throw Error('Shorten category text before approval.');
 return {id:p.id,name,description,scope:text(p.scope,4000),topics,primaryTopic,availability,months,expansion,status:oneOf(p.status,planningStatuses),disposition,mergeTarget,notes:text(p.notes,4000),artwork,categoryType,source:previous?.source??text(p.source,300)};
}
export function validateMergeLink(plan:CategoryPlan,all:CategoryPlan[]){if(!plan.mergeTarget)return;const target=all.find(p=>p.id===plan.mergeTarget);if(!target||target.status==='archived'||target.mergeTarget)throw Error('Choose a non-archived target that is not itself a consolidation source.');}
export function emptyCategoryPlan(id:string,topic:string):CategoryPlan{return {id,name:'',description:'',scope:'',topics:[topic],primaryTopic:topic,availability:'year-round',months:[],expansion:'',status:'proposed',disposition:'candidate',mergeTarget:'',notes:'',artwork:null,categoryType:'',source:'Developer-created proposal'};}
