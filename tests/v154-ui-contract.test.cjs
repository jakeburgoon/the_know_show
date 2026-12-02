const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const wizard=fs.readFileSync('src/components/HostWizard.tsx','utf8');
const show=fs.readFileSync('src/components/ShowRoom.tsx','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');

test('host setup covers player mode, host name, display, featured categories, music and settings',()=>{assert.match(wizard,/SETUP_STEPS=6/);assert.match(wizard,/Meet the host/);assert.match(wizard,/Set the stage/);assert.match(wizard,/Set the mood/);assert.match(wizard,/Continue to Green Room/);});
test('Green Room offers player-by-player answer support including all-written and all-choices',()=>{
  assert.match(show,/function PlayerAnswerSupport/);
  assert.match(show,/PLAYER_SUPPORT=\['off','hard','medium-hard','all'\]/);
  assert.match(show,/type="range" min=\{0\} max=\{3\} step=\{1\}/);
  assert.match(show,/Different answer formats can help level the playing field/);
  assert.match(show,/The final question is written for everyone/);
});
test('loading uses unchanged logo path, branded styling and reduced-motion support',()=>{
  assert.match(show,/function BrandedRoomLoading/);
  assert.match(show,/ks-stage-loading/);
  assert.match(show,/src="\/know-show-logo\.png"/);
  assert.match(css,/ks-stage-loading-meter/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
test('the lobby TV link only appears with the TV-plus-phones setting',()=>{
  assert.match(show,/\(view\.settings\.displayMode\?\?'tv'\)==='tv'&&<Link href=\{`\/display\/\$\{code\}`\}>Open TV display/);
  assert.match(show,/!phonesOnly&&<Link className="v2button" href=\{`\/display\/\$\{code\}`\}>Open TV display/);
});
test('host TV return is linked and works when the host has a player credential too',()=>{
  assert.match(show,/returnToHost&&<Link className="ks-tv-back" href=\{`\/room\/\$\{code\}\?view=host`\}/);
  assert.match(show,/\(paired\|\|returningToHost\|\|savedTab==='host'\)&&h\?'host':p\?'player'/);
  assert.match(show,/localStorage\.getItem\(`knowshow:\$\{code\}:host`\)/);
});

test('settings gear retains audio settings and shared soundtrack requests',()=>{
 const music=fs.readFileSync('src/components/RoomMusic.tsx','utf8');
 assert.match(music,/function RoomMusicMenu/);assert.match(music,/Request a Song/);assert.doesNotMatch(music,/Let players request songs/);assert.match(music,/aria-label="Settings"/);assert.match(music,/canRequest=!!player&&!host/);
 assert.match(show,/ks-room-head-actions/);assert.match(css,/ks-room-music-panel/);
});
test('host settings retain countdown controls; players request directly from the soundtrack',()=>{
 assert.match(show,/hostToken&&\(!isPlayer\|\|view.phase==='lobby'\)&&<RoomMusicMenu/);assert.match(show,/hostToken&&<MusicControls/);
 assert.match(show,/asHost\?hostToken:authToken/);
 const music=fs.readFileSync('src/components/RoomMusic.tsx','utf8');assert.match(music,/type:'music-request'/);assert.match(music,/settings:\{countdownMusic:e.target.value as CountdownMode\}/);assert.match(music,/onAction\?\.\(\{type:'music-request',trackId:t.id as GenreId\},false\)/);
});
