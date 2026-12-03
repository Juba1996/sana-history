'use strict';
importScripts('chess-rules.js', 'chess-engine.js');
self.onmessage = ({data}) => {
  try {
    const game = new SANA_CHESS_RULES.Chess();
    for (const move of data.moves) game.move(move,{strict:true});
    self.postMessage({move:SANA_CHESS.chooseMove(game, data.difficulty)});
  } catch {
    self.postMessage({error:true});
  }
};
