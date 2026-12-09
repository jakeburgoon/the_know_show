const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const wizard=fs.readFileSync('src/components/HostWizard.tsx','utf8');
const room=fs.readFileSync('src/components/ShowRoom.tsx','utf8');
const game=fs.readFileSync('src/lib/game.ts','utf8');
const home=fs.readFileSync('src/app/page.tsx','utf8');
const guide=fs.readFileSync('src/app/guide/page.tsx','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');
test('individual and phones are defaults; new rooms use unified choices',()=>{
 assert.match(game,/mode:'individual'/);assert.match(game,/displayMode:'phones'/);assert.match(wizard,/settings.mode:settings.displayMode/);assert.match(wizard,/setSelected\(o.value\)/);assert.match(wizard,/answerStyle:'recall'/);assert.match(fs.readFileSync('src/app/api/rooms/route.ts','utf8'),/state.settings.answerStyle='choices'/);
});
test('onboarding is six steps and the return path is cumulative',()=>{
 assert.match(room,/setupStep<SETUP_STEPS/);assert.match(room,/setupStep>=SETUP_STEPS/);assert.match(room,/Review show setup/);assert.match(room,/setup16/);assert.match(home,/Set up your show/);assert.match(guide,/review game settings/);
});
test('support slider changes just the selected player and does not touch global styles',()=>{
 assert.match(room,/PLAYER_SUPPORT=\['off','hard','medium-hard','all'\]/);
 assert.match(room,/onSave=\{choiceAccess=>act\(\{type:'player-bonuses',playerId:p\.id,choiceAccess\},hostToken\)\}/);
 assert.match(room,/The final question is written for everyone/);
 assert.match(css,/\.ks-player-support input\[type=range\]/);
});
test('Green Room settings have a short name and no redundant music arrangement',()=>{
 const start=room.indexOf('<details className="ks-lobby-extras">');
 const end=room.indexOf('</details>',start);
 const section=room.slice(start,end);
 assert.match(section,/<summary>Game Settings/);assert.match(section,/<TimerPresets/);
 assert.doesNotMatch(section,/Soundtrack arrangement|Additional settings &amp; accommodations/);
 assert.match(section,/Extra time/);
 assert.doesNotMatch(section,/Extra hints|Standard hints/);
});
test('native host music controls are available in Green Room and player header',()=>{
 assert.match(room,/className="ks-host-soundtrack"><SharedSoundtrack/);assert.match(room,/phonesOnly&&hostToken&&view.soundtrack.trackId!==\x27off\x27&&!audioController.own&&<AudioOutput/);assert.match(room,/<RoomMusicMenu/);assert.match(wizard,/Music starts when you enter the Green Room/);
});
test('live support control, welcoming explanation, late review action are present',()=>{
 assert.match(room,/Player answer format/);assert.match(room,/more relaxing and enjoyable/);assert.match(room,/live-support-\$\{p.id\}/);assert.match(room,/Host controls/);assert.match(room,/view.lastReview/);assert.match(room,/requestFeedbackPause/);
});
