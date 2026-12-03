const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const room=fs.readFileSync('src/components/ShowRoom.tsx','utf8');
const home=fs.readFileSync('src/app/page.tsx','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');
const display=fs.readFileSync('src/app/display/[code]/page.tsx','utf8');
test('TV parks sidebar without unmounting the native transport',()=>{
 const tv=room.slice(room.indexOf('function TV('),room.indexOf('const PLAYER_SUPPORT='));
 assert.match(tv,/const fullStage=questionStage\|\|/);
 assert.match(tv,/<aside className=\{"v2tvside"\+\(questionStage\?" ks-tv-side-parked"/);
 assert.doesNotMatch(tv,/<iframe /);assert.equal((tv.match(/\{!preview&&audioPanel\}/g)||[]).length,1);
 assert.ok(room.indexOf('const audioController=useRoomAudio(')<room.indexOf('if(displayOnly)return <TV'));
 assert.match(css,/\.v2tvside\.ks-tv-side-parked\{position:absolute/);
});
test('display entry uses public read-only route, not participant join or host credentials',()=>{
 assert.match(home,/router.push\(`\/display\/\$\{displayCode\}`\)/);
 assert.match(home,/This does not join as a player/);
 assert.match(display,/<ShowRoom displayOnly\/>/);
 assert.match(room,/const authToken=displayOnly\?'':actorToken/);
});
test('host pairing is visible outside additional settings, preserves player credentials and skips the completed wizard',()=>{
 const extras=room.indexOf('<details className="ks-lobby-extras">');
 const pair=room.indexOf('<details className="ks-lobby-pair ks-lobby-host-pair">');
 assert.ok(room.indexOf('</details>',extras)<pair);
 assert.match(room,/if\(paired\)\{setSetupStep\(SETUP_STEPS\)/);
 assert.match(room,/setTab\(\(paired\|\|returningToHost\|\|savedTab==='host'\)&&h\?'host':p\?'player':h\?'host':'player'\)/);assert.match(room,/FloatingWindow title="Host Controls" onClose=\{closeHostPanel\}/);assert.match(room,/role==='spectator'&&view.phase!=='lobby'&&hostToken/);
 assert.match(room,/if\(p\)localStorage.setItem\(`knowshow:\$\{code\}:player`,p\)/);
});

test('a host command made from player view does not replace the private player view',()=>{
 assert.match(room,/if\(actingToken===authToken\)\{if\(d.revision>=lastRev.current\)/);
 assert.match(room,/else\{if\(actingToken===hostToken&&d.role\?\.kind===\x27host\x27\)setHostSnapshot[\s\S]*?void refresh\(\);\}\s*onResult/);
});
test('new private pairing links use fragments, and old query links remain supported',()=>{
 assert.match(room,/fragment.get\('hostToken'\)\|\|query.get\('hostToken'\)/);
 assert.match(room,/\$\{roomUrl\}#hostToken=/);
 assert.match(room,/fragment.delete\('hostToken'\)/);
});
