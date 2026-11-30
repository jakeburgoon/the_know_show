const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const wizard=fs.readFileSync('src/components/HostWizard.tsx','utf8');
const room=fs.readFileSync('src/components/ShowRoom.tsx','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');
const guide=fs.readFileSync('src/app/guide/page.tsx','utf8');

test('TV setup identifies dedicated shared display and does not demand a laptop in every case',()=>{
 assert.match(wizard,/Use your TV as a shared game board/);
 assert.match(wizard,/shared screen shows the game/);
 assert.match(wizard,/compatible TV browser/);
 assert.match(wizard,/Mirror or cast/);
});
test('only the TV selection shows more help, not the phones-only selection',()=>{
 assert.match(wizard,/step===2&&selected==='tv'&&<aside/);
 assert.match(wizard,/own device/);
 assert.match(wizard,/don’t mirror your personal Player View/);
 assert.match(css,/\.ks-wizard-tv-help/);
});
test('Green Room reminder appears only in TV setup and retains TV link condition',()=>{
 assert.match(room,/displayMode\?\?'tv'\)==='tv'&&<div className="ks-lobby-tv-help"/);
 assert.match(room,/Open TV display/);
});
test('How to Play guide briefly explains shared TV and separate player phones',()=>{
 assert.match(guide,/spare device or compatible TV browser/);
 assert.match(guide,/host keeps control on their own device/);
 assert.match(guide,/highest score wins/);
 assert.doesNotMatch(guide,/development process|schemaVersion|Standard Trivia is the single v1\.0/);
});
