const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const show=fs.readFileSync('src/components/ShowRoom.tsx','utf8');
const css=fs.readFileSync('src/app/globals.css','utf8');
const game=fs.readFileSync('src/lib/game.ts','utf8');
const timing=fs.readFileSync('src/lib/timing.ts','utf8');
const wizard=fs.readFileSync('src/components/HostWizard.tsx','utf8');
test('phones and TV share answer and standings with no all-missed animation',()=>{
 assert.doesNotMatch(show,/NoShowBeat|noShowBeat|A TOTAL NO-SHOW!/);
 assert.doesNotMatch(css,/ks-noshow/);
 assert.match(show,/view\.phase==='results'&&view\.results&&<AnswerReveal view=\{view\}/);
 assert.match(show,/view\.phase==='final-results'&&<AnswerReveal view=\{view\}/);
 assert.match(show,/const showScores=now>=\(\(view.results\?\.finishedAt\?\?now\)\+1000\)/);assert.match(show,/!final&&showScores&&<div className="ks-r6-standings">/);
});
test('server and client share shorter deadlines, including after reviews',()=>{
 assert.match(timing,/regular:\{answer:4000,standings:2000,afterReview:4000\}/);
 assert.match(timing,/final:\{answer:7000,standings:3000,afterReview:7000\}/);
 assert.match(game,/endsAt:now\+resultDuration\(\)/);
 assert.match(game,/f\.endsAt=now\+resultDuration\(true\)/);
 assert.match(game,/RESULT_TIMING.regular.afterReview/);
 assert.match(game,/RESULT_TIMING.final.afterReview/);
});
test('setup has six equally sized responsive segments and distinguishes current step',()=>{
 assert.match(wizard,/SETUP_STEPS=6/);
 assert.match(wizard,/stages.map/);
 assert.match(wizard,/i<step\?'done':i===step\?'current'/);
 assert.match(wizard,/aria-current=\{i===step\?'step'/);
 assert.match(css,/\.ks-step-dots\{display:flex/);
 assert.match(css,/\.ks-step-dots span\{flex:1 1 0;min-width:0/);
 assert.doesNotMatch(wizard,/% complete/);
});
