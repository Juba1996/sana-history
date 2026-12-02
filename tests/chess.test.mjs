import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const engine = vm.createContext({});
for (const file of ['chess-rules.js','chess-engine.js']) {
  vm.runInContext(await fs.readFile(new URL('../'+file, import.meta.url),'utf8'),engine);
}
const {Chess}=engine.SANA_CHESS_RULES;
const E=engine.SANA_CHESS;
const team='abcdefgh'.split('').map(s=>'white-'+s);
const rivals='abcdefgh'.split('').map(s=>'black-'+s);
test('historical identities follow castling and replay after a reload',()=>{
  const sequence=['e4','e5','Nf3','Nc6','Bc4','Nf6','O-O'];
  const {game,identities}=E.replay(sequence,team,rivals);
  assert.equal(game.get('g1').type,'k');assert.equal(identities.g1,'white-e');
  assert.equal(identities.f1,'white-h');assert.equal(identities.h1,undefined);
  assert.equal(identities.c4,'white-f');assert.equal(game.turn(),'b');
});
test('ordinary pawns capture en passant and may underpromote',()=>{
  const {game,identities}=E.replay(['e4','a6','e5','d5','exd6'],team,rivals);
  assert.equal(game.get('d5'),undefined);assert.equal(game.get('d6').type,'p');
  assert.equal(identities.d6,undefined);
  const end=new Chess('7k/P7/8/8/8/8/8/K7 w - - 0 1');
  assert.deepEqual(Array.from(end.moves({square:'a7',verbose:true}),m=>m.promotion).sort(),['b','n','q','r']);
  const move=end.move({from:'a7',to:'a8',promotion:'n'});
  E.moveIdentity(identities,move);
  assert.equal(end.get('a8').type,'n');assert.equal(identities.a8,undefined);
});
test('draws, mate, and repetition survive saved move reconstruction',()=>{
  const {game}=E.replay(['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'],team,rivals);
  assert.equal(E.outcome(game),'repetition');assert.equal(E.chooseMove(game),null);
  assert.equal(E.outcome(new Chess('k7/2Q5/2K5/8/8/8/8/8 b - - 0 1')),'stalemate');
  assert.equal(E.outcome(new Chess('k7/8/2K5/8/8/8/8/8 b - - 0 1')),'insufficient');
  assert.equal(E.outcome(new Chess('6k1/8/8/8/8/8/R7/K7 b - - 100 55')),'fifty');
});
test('CPU takes mate in one without modifying the input position',()=>{
  const {game}=E.replay(['f3','e5','g4'],team,rivals);
  const original=game.fen(), move=E.chooseMove(game,'club');
  assert.equal(game.fen(),original);
  assert.equal(move,'Qh4#');game.move(move);assert.equal(E.outcome(game),'lost');
});
