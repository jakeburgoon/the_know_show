const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const show=fs.readFileSync('src/components/ShowRoom.tsx','utf8');
const game=fs.readFileSync('src/lib/game.ts','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');
const guide=fs.readFileSync('src/app/guide/page.tsx','utf8');
const home=fs.readFileSync('src/app/page.tsx','utf8');
test('Leaderboard needs no next up text and no No-Show detour',()=>{
 assert.doesNotMatch(show,/THE KNOW SHOW PRESENTS|A TOTAL NO-SHOW!|Next up: back to the board/);
 assert.match(show,/RESULT_TIMING\.regular\.standings/);
});
test('shortened results retain the incorrect-submission review controls',()=>{
 assert.match(game,/endsAt:now\+resultDuration\(\)/);
 assert.match(game,/f\.endsAt=now\+resultDuration\(true\)/);
 assert.match(game,/Only submitted answers marked incorrect can be reviewed/);
 assert.match(show,/Think you got it right\?/);
 assert.match(show,/Ask the host to review your answer/);
 assert.match(show,/r&&!r\.correct&&[^;]*?r\.answer\.trim\(\)/);
});
test('dispute notification switches to host and scrolls to highlighted review row',()=>{
 assert.match(show,/setFocusDispute\(true\);switchTab\('host'\)/);
 assert.match(show,/disputeTargetRef\.current/);
 assert.match(show,/scrollIntoView\(\{behavior:'smooth',block:'center'\}\)/);
 assert.match(show,/ks-host-disputed/);
 assert.match(show,/autoReturnFromDispute\.current/);
});
test('song request closes menu after successful enqueue and audio activation is explained',()=>{
 const music=fs.readFileSync('src/components/RoomMusic.tsx','utf8');
 assert.match(music,/menuRef\.current\.open=false/);assert.match(music,/Song added to the queue/);assert.match(music,/One tap is required by the browser/);assert.match(music,/Generate TV audio code/);
 assert.match(css,/\.v2phonehead:has\(\.ks-room-music\[open\]\)/);
});
test('How to Play guide is short, nontechnical and highlights bank size',()=>{
 assert.match(guide,/over 70 categories/);
 assert.match(guide,/1,047 regular questions/);
 assert.match(guide,/82 Final Word questions/);
 assert.match(guide,/highest score wins/);
 assert.doesNotMatch(guide,/schemaVersion|source verification|v1\.0|tolerant spelling/);
 assert.match(home,/How to play/);
 assert.match(css,/\.v11howlink\{border:1\.5px solid/);
});
