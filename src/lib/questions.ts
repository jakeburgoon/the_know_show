import type {Interaction} from './structured-response';
import {buildCatalog,scopedCatalog} from './library-context';
import type {FinalPuzzle} from './final-puzzle';
import bank from './question-bank.json';
import categoryFinalBank from './final-category-bank.json';
export type QuestionImage = {src:string;alt:string;width:number;height:number};
export type Question = {interaction?:Interaction;enabled?:boolean;extraTags?:string[];libraryRevision?:number;id:string;level:number;prompt:string;answer:string;hint:string;aliases:string[];distractors?:string[];categoryId:string;editorialStatus?:string;sourceStatus?:string;sourceUrl?:string;image?:QuestionImage};
export type Category = {id:string;name:string;description:string;type:'classic'|'creative';activeMonths?:number[];questionsByLevel: Record<string,Question[]>};
export const CATEGORIES = bank.categories as Category[];
/** Seasonal eligibility is determined by the show's server clock in US Eastern time. */
export function monthForShow(date:Date=new Date()):number {
 return Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',month:'numeric'}).format(date));
}
export function availableCategories(date:Date=new Date()):Category[] {
 const month=monthForShow(date);
 return currentCatalog().categories.filter(c=>!c.activeMonths||c.activeMonths.includes(month));
}
export const CATEGORY_LOOKUP = new Map(CATEGORIES.map(c=>[c.id,c]));
export const QUESTION_LOOKUP = new Map(CATEGORIES.flatMap(c=>Object.values(c.questionsByLevel).flat()).map(q=>[q.id,q]));
export function cellKey(categoryId:string,level:number){return `${categoryId}:${level}`;}
export function getQuestion(id:string){return currentCatalog().questionLookup.get(id);}
export type FinalQuestion = {enabled?:boolean;extraTags?:string[];libraryRevision?:number; id: string; category: string; categoryId?: string; difficulty?: 'medium-hard'|'hard'; prompt: string; answer: string; hint: string; hints: string[]; tier?: 'family'|'teen'|'adult'; puzzle?:FinalPuzzle; topicPreview?:string; finalEligible?:boolean; finalExclusionReason?:string; aliases?: string[]; distractors?:string[]; image?:QuestionImage; sourceUrl?:string };
// Legacy entries are retained solely so rooms already in Final Word can finish safely on deployment.
// New shows draw exclusively from the category-linked Final Word bank below.
export const LEGACY_FINALS: FinalQuestion[] = [
  {id:'f1',distractors:['Asia', 'South America', 'Australia'],category:'Around the World',prompt:'This continent is the only one home to wild giraffes. Name it.',answer:'Africa',hint:'Its largest country by area is Algeria.',hints:["This continent includes both equatorial rainforests and enormous deserts.", "A large part of the Great Rift Valley runs through its eastern region."],tier:'family'},
  {id:'f2',distractors:['Cellular respiration', 'Fermentation', 'Osmosis'],category:'Big Ideas',prompt:'This word describes the process that plants use to turn light into chemical energy.',answer:'Photosynthesis',hint:'Its first part means light.',hints:["Plants use light-absorbing pigments in specialized cell structures for this process.", "Oxygen is a common byproduct of this process."],tier:'family'},
  {id:'f3',distractors:['Buzz Lightyear', 'Jessie', 'Rex'],category:'Movie Magic',prompt:'In the original Toy Story, what is the name of Andy’s cowboy doll?',answer:'Woody',hint:'He has a pull string.',hints:["Early in the movie, this toy feels threatened by a flashy newcomer.", "The character is voiced by Tom Hanks in the original English-language film."],tier:'family'},
  {id:'f4',distractors:['1', '3', '4'],category:'Numbers Matter',prompt:'This number is the smallest positive prime number.',answer:'2',hint:'It is the only even prime.',hints:["The number is smaller than the number of sides on a square.", "Unlike most prime numbers, it has a special relationship with even numbers."],tier:'family',aliases:['two']},
  {id:'f5',distractors:['Lion', 'Jaguar', 'Leopard'],category:'Natural Wonders',prompt:'This is the largest living species of big cat.',answer:'Tiger',hint:'It has stripes.',hints:["Unlike some other large cats, this predator is generally a solitary hunter.", "Its wild populations include animals adapted to tropical forests and cold northern regions."],tier:'family'},
  {id:'f6',distractors:['New Zealand', 'Indonesia', 'Papua New Guinea'],category:'Landmarks',prompt:'This country is home to the Great Barrier Reef.',answer:'Australia',hint:'Its capital is Canberra.',hints:["The country has coastlines on both the Indian and Pacific Oceans.", "The reef stretches along the coast of one of its states, Queensland."],tier:'family'},
  {id:'f7',distractors:['Homonym', 'Synonym', 'Acronym'],category:'Language',prompt:'This is the term for a word with the opposite meaning of another word.',answer:'Antonym',hint:'The opposite of a synonym.',hints:["Think about the relationship between two vocabulary words, rather than how a word is spelled.", "A pair such as “generous” and “stingy” illustrates the relationship."],tier:'teen'},
  {id:'f8',distractors:['Venus', 'Mars', 'Earth'],category:'Space',prompt:'This planet has the shortest year of any planet in the Solar System.',answer:'Mercury',hint:'It is the closest planet to the Sun.',hints:["It is one of the four rocky planets closest to the Sun.", "It completes an orbit in fewer than 100 Earth days."],tier:'teen'},
  {id:'f9',distractors:['Treaty of Paris', 'Gadsden Purchase', 'Alaska Purchase'],category:'U.S. History',prompt:'This 1803 agreement roughly doubled the territory of the United States.',answer:'Louisiana Purchase',hint:'It was negotiated with France.',hints:["The agreement took place during Thomas Jefferson’s presidency.", "The territory extended westward from the Mississippi River across a vast area."],tier:'teen'},
  {id:'f10',distractors:['Galileo Galilei', 'Albert Einstein', 'Johannes Kepler'],category:'Science',prompt:'This scientist developed the three laws of motion and a theory of universal gravitation.',answer:'Isaac Newton',hint:'An apple is often featured in stories about him.',hints:["He was active in England during the late seventeenth century.", "His work also made major contributions to mathematics and the study of light."],tier:'teen',aliases:['Newton']},
  {id:'f11',distractors:['Claude Monet', 'Rembrandt', 'Pablo Picasso'],category:'Art',prompt:'This Dutch painter created The Starry Night.',answer:'Vincent van Gogh',hint:'He was known for his bold brushwork.',hints:["This artist is closely associated with post-Impressionism.", "He produced much of his best-known work while living in southern France."],tier:'teen',aliases:['Van Gogh']},
  {id:'f12',distractors:['Trumpet', 'Tuba', 'French horn'],category:'Music',prompt:'This brass instrument typically has a slide instead of valves.',answer:'Trombone',hint:'Its name comes from Italian.',hints:["You can hear this instrument in orchestras, jazz ensembles, and marching bands.", "Its players commonly read music written in bass clef."],tier:'teen'},
  {id:'f13',distractors:['Athens', 'Rome', 'Antioch'],category:'World History',prompt:'This city was the capital of the Byzantine Empire and was renamed Istanbul in the modern era.',answer:'Constantinople',hint:'It was named for a Roman emperor.',hints:["The city became a major center of Eastern Orthodox Christianity.", "An earlier name for this city was Byzantium."],tier:'adult'},
  {id:'f14',distractors:['Charles’s law', 'Avogadro’s law', 'Gay-Lussac’s law'],category:'Physics',prompt:'This law says that pressure and volume of a gas are inversely related when temperature stays constant.',answer:'Boyle’s law',hint:'Named after a 17th-century scientist.',hints:["It emerged from seventeenth-century experiments involving air pumps.", "Its namesake was an Anglo-Irish natural philosopher who studied gases."],tier:'adult',aliases:['Boyles law']},
  {id:'f15',distractors:['Jorge Luis Borges', 'Isabel Allende', 'Mario Vargas Llosa'],category:'Literature',prompt:'This novelist wrote One Hundred Years of Solitude.',answer:'Gabriel García Márquez',hint:'He won the Nobel Prize in Literature in 1982.',hints:["His fiction is strongly associated with the literary style called magical realism.", "This writer was born in Colombia and also worked as a journalist."],tier:'adult',aliases:['Garcia Marquez','Gabriel Garcia Marquez']},
  {id:'f16',distractors:['Kazakhstan', 'Nepal', 'Kyrgyzstan'],category:'Geography',prompt:'This landlocked Asian country lies between Russia and China.',answer:'Mongolia',hint:'Its capital is Ulaanbaatar.',hints:["Nomadic herding and vast grasslands are important parts of this country’s history.", "The Gobi Desert extends across much of its southern territory."],tier:'adult'},
  {id:'f17',distractors:['Titanium', 'Tantalum', 'Tin'],category:'Chemistry',prompt:'This element, atomic number 74, has the chemical symbol W.',answer:'Tungsten',hint:'The symbol comes from the name wolfram.',hints:["Its very high melting point makes this metal useful in extreme heat.", "Traditional incandescent lightbulbs commonly used it in their filaments."],tier:'adult',aliases:['Wolfram']},
  {id:'f18',distractors:['Lluís Domènech i Montaner', 'Josep Puig i Cadafalch', 'Rafael Moneo'],category:'Architecture',prompt:'This Catalan architect designed Barcelona’s Sagrada Família basilica.',answer:'Antoni Gaudí',hint:'His surname begins with G.',hints:["This architect was a leading figure in Catalan Modernisme.", "His designs often feature flowing organic shapes and colorful mosaic surfaces."],tier:'adult',aliases:['Gaudi','Antoni Gaudi']},
];
export const RELEASE_FINALS = categoryFinalBank as unknown as FinalQuestion[];
export const CATEGORY_FINALS: FinalQuestion[] = RELEASE_FINALS.filter(q=>!q.puzzle);
export const REBUILT_FINALS = RELEASE_FINALS.filter(q=>q.puzzle);
export const ELIGIBLE_CATEGORY_FINALS = CATEGORY_FINALS.filter(q=>q.enabled!==false&&q.finalEligible!==false);
export const FINALS: FinalQuestion[] = [...LEGACY_FINALS,...CATEGORY_FINALS];

const BASE_CATALOG=buildCatalog({categories:CATEGORIES,finals:CATEGORY_FINALS},LEGACY_FINALS);
export function currentCatalog(){return scopedCatalog()??BASE_CATALOG;}
export const getFinalQuestion=(id:string)=>currentCatalog().finals.find(q=>q.id===id);
