const {test}=require('node:test'),assert=require('node:assert/strict');
const r=require('../.engine-build/structured-response.js'),g=require('../.engine-build/game.js');
const {buildCatalog,withCatalog}=require('../.engine-build/library-context.js');
const {validateRecord}=require('../.engine-build/library-model.js');
const id='dev-d0471089-121b-556e-83fb-05527309ed12';
const raw={kind:'estimation',target:1872,tolerance:15,unit:''};
const ordering={kind:'ordering',options:['C','A','B'],correct:[1,2,0]};
const view=(i,id)=>r.publicInteraction(i,a=>a.reverse(),id);
test('published Sports ordering IDs have semantic anchors; labels stay independent of shuffled options',()=>{
 for(const [id,anchors] of [
 ['dev-730a845c-5c6b-5ab4-89d6-e64ee1540199',['Most popular','Least popular']],
 ['dev-7d339063-a7a7-57fd-9244-2c54fa2f5a3f',['Highest engagement','Lowest engagement']],
 ['dev-a0c1b978-2fea-5e3d-b8d9-9d247e654de5',['Most titles','Fewest titles']],
 ['dev-a94cb4c3-7ce2-515a-9c0e-8d57cc2e01e0',['Earliest','Latest']]]){
 const v=view(ordering,id);assert.deepEqual(v.anchors,anchors);assert.deepEqual(v.options,['B','A','C']);assert.equal(v.correct,undefined);assert.equal(r.gradeInteraction(ordering,v,'[1,0,2]').fraction,1);
 }
 assert.deepEqual(view(ordering).anchors,['First','Last']);
});
test('explicit anchors persist and override legacy labels; invalid anchors rejected',()=>{
 const i={...ordering,anchors:['Longest','Shortest']};assert.deepEqual(r.validateInteraction(i),i);assert.deepEqual(view(i,'dev-a94cb4c3-7ce2-515a-9c0e-8d57cc2e01e0').anchors,i.anchors);
 for(const anchors of [['Earliest'],['Same','same'],['','Latest'],['x'.repeat(31),'Latest']])assert.throws(()=>r.validateInteraction({...ordering,anchors}));
});
test('legacy baseball estimate gets approved slider without changing stored interaction or exposing target',()=>{
 const v=view(raw,id);assert.deepEqual(v.slider,{min:1800,max:2000,step:5});assert.equal(r.sliderMidpoint(v.slider),1900);assert.equal(v.target,undefined);assert.equal(raw.slider,undefined);
 assert.equal(view(raw,'unrelated').slider,undefined);assert.equal(view({...raw,target:1900},id).slider,undefined);assert.equal(view({...raw,slider:null},id).slider,undefined);
 assert.equal(r.gradeInteraction(raw,v,'1870').fraction,1);assert.equal(r.gradeInteraction(raw,v,'1900').fraction,.5);assert.equal(r.gradeInteraction(raw,v,'1910').fraction,0);
 for(const x of ['1795','2005','1872','1900.1'])assert.throws(()=>r.gradeInteraction(raw,v,x));assert.equal(r.gradeInteraction(raw,view(raw),'1872').fraction,1);
});
test('custom slider settings validate, round-trip, and preserve reachable full credit',()=>{
 const i={kind:'estimation',target:2.36,tolerance:.1,unit:'meters',slider:{min:0,max:5,step:.1}};assert.deepEqual(r.validateInteraction(i),i);assert.deepEqual(view(i).slider,i.slider);assert.equal(r.gradeInteraction(i,view(i),'2.4').fraction,1);assert.throws(()=>r.gradeInteraction(i,view(i),'2.45'));
 for(const slider of [{min:10,max:0,step:1},{min:0,max:5,step:0},{min:0,max:5,step:.3},{min:3,max:5,step:.1},{min:0,max:5,step:1},{min:0,max:5,step:.00001}])assert.throws(()=>r.validateInteraction({...i,slider}));
});
test('question validation retains explicit presentation settings in stored payload',()=>{
 const i={...raw,slider:{min:1800,max:2000,step:5}},q={id,categoryId:'sports_classic',level:2,prompt:'Which year?',answer:'1872',aliases:[],distractors:[],enabled:true,interaction:i};const lib={categories:[{id:'sports_classic',name:'Sports',type:'classic',description:'Sports',questionsByLevel:{1:[],2:[q],3:[]}}],finals:[]};assert.deepEqual(validateRecord(lib,'regular',q).interaction,i);
});
test('live game uses published ID compatibility settings and rejects off-step answers',()=>{
 const q={id,categoryId:'sports_classic',level:2,prompt:'Which year?',answer:'1872',aliases:[],distractors:[],enabled:true,interaction:raw};const lib={categories:[{id:'sports_classic',name:'Sports',type:'classic',description:'Sports',questionsByLevel:{1:[],2:[q],3:[]}}],finals:[]};withCatalog(buildCatalog(lib),()=>{const now=Date.UTC(2026,11,8);let s=g.makeGame();s=g.joinGame(s,'Player A',undefined,now).state;s=g.joinGame(s,'Player B',undefined,now).state;s.settings.answerStyle='written';s.phase='intro';s.active={key:'sports_classic:1',questionId:id,introUntilAt:now,answers:{},hintUsers:[],turnId:s.players[0].id};s=g.tick(s,now);const a={kind:'player',id:s.players[0].id};assert.deepEqual(g.makeView(s,a,1,now).active.interaction.slider,{min:1800,max:2000,step:5});assert.throws(()=>g.mutate(s,{type:'submit-answer',key:s.active.key,answer:'1872'},a,now+1),/valid complete/);s=g.mutate(s,{type:'submit-answer',key:s.active.key,answer:'1870'},a,now+1);assert.equal(s.active.answers[a.id].points,300);});
});
