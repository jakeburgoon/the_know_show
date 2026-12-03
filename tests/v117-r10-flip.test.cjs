const {test}=require('node:test');const a=require('node:assert/strict');const {returnedBoardTile}=require('../.engine-build/board-flip.js');
const board=(keys=['a:0'],overrides={})=>({showInstance:'show',round:0,phase:'board',usedKeys:keys,...overrides});
test('only the completed question flips on a return from results',()=>{a.equal(returnedBoardTile(board(['a:0','b:1'],{phase:'results',results:{key:'b:1'}}),board(['a:0','b:1'])),'b:1');});
test('initial board and normal refresh do not flip historical tiles',()=>{a.equal(returnedBoardTile(null,board()),undefined);a.equal(returnedBoardTile(board(),board()),undefined);});
test('round changes and rematches never replay the previous tile',()=>{const before=board(['a:0'],{phase:'results',results:{key:'a:0'}});a.equal(returnedBoardTile(before,board(['a:0'],{round:1})),undefined);a.equal(returnedBoardTile(before,board(['a:0'],{showInstance:'new'})),undefined);});
test('a client that misses results can identify a single completed active tile',()=>{a.equal(returnedBoardTile(board([],{phase:'question',active:{key:'a:0'}}),board()),'a:0');a.equal(returnedBoardTile(board([],{phase:'question'}),board(['a:0','b:1'])),undefined);});
test('a skipped or uncompleted tile never flips unless used',()=>{a.equal(returnedBoardTile(board([],{phase:'intro',intro:{key:'b:0'}}),board([])),undefined);});
