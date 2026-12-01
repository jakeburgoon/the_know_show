const {test}=require('node:test');const a=require('node:assert/strict');
const lib=require('../.engine-build/library-model.js'),q=require('../.engine-build/questions.js');
const base={categories:q.CATEGORIES,finals:q.RELEASE_FINALS};
test('Preview starts from current production content without inheriting its database revision numbers',()=>{
 const item=lib.findRecord(base,'earth-l3-1').record;
 a.equal(item.libraryRevision,1);a.ok(item.aliases.includes('Divergent'));
 const p=lib.libraryBaselineForEnvironment(base,1,true);a.equal(p.appliedThrough,0);a.equal(lib.findRecord(p.data,item.id).record.libraryRevision,undefined);a.deepEqual(lib.findRecord(p.data,item.id).record.aliases,item.aliases);a.equal(item.libraryRevision,1);
 const over=lib.applyRevisions(p.data,[{revision:1,kind:'regular',question_id:item.id,payload:{...item,enabled:true,aliases:[...item.aliases,'Test alias']}}]);a.equal(lib.findRecord(over,item.id).record.libraryRevision,1);a.ok(lib.findRecord(over,item.id).record.aliases.includes('Test alias'));a.ok(!item.aliases.includes('Test alias'));
 a.equal(p.data.finals.length,base.finals.length);a.ok(lib.previewLibrary(p.data).finals.some(f=>f.puzzle&&f.finalEligible));
});
test('Production retains the original ledger and canonical revision metadata',()=>{
 const p=lib.libraryBaselineForEnvironment(base,1,false);a.equal(p.appliedThrough,1);a.equal(p.data,base);a.equal(lib.findRecord(p.data,'earth-l3-1').record.libraryRevision,1);
});
test('Preview build and runtime use independent watermarks while production check remains strict',()=>{
 const fs=require('node:fs');const server=fs.readFileSync('src/lib/library-server.ts','utf8'),script=fs.readFileSync('scripts/library-sync.cjs','utf8');a.match(server,/libraryBaselineForEnvironment\(.*process\.env\.VERCEL_ENV==='preview'/);a.match(server,/r\.revision>baseline\.appliedThrough/);a.match(script,/preview\?\{\.\.\.ledger,appliedThrough:0\}:ledger/);a.match(script,/preview&&!check/);a.match(script,/exported\.watermark!==ledger\.appliedThrough/);
});
