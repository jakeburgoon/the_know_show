const {test}=require('node:test');const a=require('node:assert/strict');
const g=require('../.engine-build/game.js'),q=require('../.engine-build/questions.js'),lib=require('../.engine-build/library-model.js'),ctx=require('../.engine-build/library-context.js');
const base={categories:q.CATEGORIES,finals:q.CATEGORY_FINALS},host={kind:'host'},now=Date.parse('2026-11-29T18:00:00-05:00');
function seats(count){let s=g.makeGame();s=g.mutate(s,{type:'settings',settings:{answerStyle:'choices'}},host,now);for(let i=0;i<count;i++)s=g.joinGame(s,`Player ${i+1}`,undefined,now+i).state;return s;}
function edit(record,changes={},revision=1){return {kind:'regular',question_id:record.id,revision,payload:{...record,enabled:true,...changes}};}
test('featured categories honor live library coverage, not the stale bundled bank',()=>{
 const category=base.categories.find(c=>!c.activeMonths&&c.questionsByLevel['1'].length>=4);const rows=category.questionsByLevel['1'].slice(0,category.questionsByLevel['1'].length-3).map((r,i)=>edit(r,{enabled:false},i+1));
 const catalog=ctx.buildCatalog(lib.applyRevisions(base,rows),q.LEGACY_FINALS);
 ctx.withCatalog(catalog,()=>{let s=seats(2);a.ok(!g.makeView(s,host,0,now).featureEligibleCategoryIds.includes(category.id));a.throws(()=>g.mutate(s,{type:'set-featured-categories',categoryIds:[category.id]},host,now),/unavailable/);});
});
test('16-player category ballot selects the live pinned revision, and 50/50 keeps the original layout and rejects eliminated choices',()=>{
 const category=base.categories.find(c=>!c.activeMonths&&c.questionsByLevel['1'].length>=4&&[2,3].every(l=>c.questionsByLevel[String(l)].length>=4)),original=category.questionsByLevel['1'][0];
 const changed=lib.applyRevisions(base,[edit(original,{prompt:'Integration test revised prompt?',answer:'A revised answer',aliases:['An alternate revised answer'],distractors:['Wrong A','Wrong B','Wrong C']})]);const catalog=ctx.buildCatalog(changed,q.LEGACY_FINALS);
 ctx.withCatalog(catalog,()=>{
  let s=seats(16);s.recentQuestionIds=category.questionsByLevel['1'].filter(x=>x.id!==original.id).map(x=>x.id);s=g.mutate(s,{type:'set-featured-categories',categoryIds:[category.id]},host,now);s=g.mutate(s,{type:'start-draft'},host,now);
  a.ok(s.draftPool.includes(category.id));const votes=[category.id,...s.draftPool.filter(id=>id!==category.id).slice(0,3)];for(const p of s.players)s=g.mutate(s,{type:'category-ballot',voteId:s.categoryVote.id,categoryIds:votes},{kind:'player',id:p.id},now+1);
  a.equal(s.phase,'board');a.equal(s.questionMap[category.id+':0'],original.id);const chooser={kind:'player',id:s.players[0].id};s=g.mutate(s,{type:'open-question',key:category.id+':0'},chooser,now+10);s=g.tick(s,now+2610);s.players[0].score=1000;
  const at=now+2700;const before=g.makeView(s,chooser,1,at);a.equal(before.active.prompt,'Integration test revised prompt?');s=g.mutate(s,{type:'hint',kind:'fifty-fifty',key:category.id+':0'},chooser,at);const after=g.makeView(s,chooser,2,at);
  a.deepEqual(after.active.myChoiceLayout,before.active.myChoices);a.equal(after.active.myChoices.length,2);const eliminated=after.active.myChoiceLayout.find(x=>!after.active.myChoices.includes(x));a.throws(()=>g.mutate(s,{type:'submit-answer',answer:eliminated},chooser,at+10),/displayed answers/);
  s=g.mutate(s,{type:'submit-answer',answer:'A revised answer',doubleTake:true},chooser,at+20);a.equal(s.active.answers[chooser.id].correct,true);a.equal(s.active.answers[chooser.id].doubleTake,true);a.equal(g.makeView(s,{kind:'player',id:s.players[1].id},3,at+20).active.myChoiceLayout,undefined);
 });
 a.equal(q.getQuestion(original.id).answer,original.answer);
});
