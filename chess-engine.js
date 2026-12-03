'use strict';
(() => {
  const { Chess } = globalThis.SANA_CHESS_RULES;
  const files = 'abcdefgh';
  const values = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const levels = {
    learner: { depth: 1, ms: 650 }, club: { depth: 2, ms: 1500 }, scholar: { depth: 3, ms: 3000 }
  };

  function outcome(game) {
    if (game.isCheckmate()) return game.turn() === 'w' ? 'lost' : 'won';
    if (game.isStalemate()) return 'stalemate';
    if (game.isThreefoldRepetition()) return 'repetition';
    if (game.isInsufficientMaterial()) return 'insufficient';
    if (game.isDrawByFiftyMoves()) return 'fifty';
    return null;
  }

  function initialIdentities(team, rivals) {
    const ids = {};
    [...files].forEach((file, i) => {
      ids[file+'1'] = team[i];
      ids[file+'8'] = rivals[i];
    });
    return ids;
  }
  function moveIdentity(identities, move) {
    delete identities[move.to]; // Captures remove the piece at the destination.
    if (identities[move.from]) {
      identities[move.to] = identities[move.from];
      delete identities[move.from];
    }
    if (move.isKingsideCastle() || move.isQueensideCastle()) {
      const right = move.isKingsideCastle();
      const rank = move.to[1];
      identities[(right ? 'f' : 'd')+rank] = identities[(right ? 'h' : 'a')+rank];
      delete identities[(right ? 'h' : 'a')+rank];
    }
  }

  function replay(moves, team, rivals) {
    const game = new Chess();
    const identities = initialIdentities(team, rivals);
    for (const notation of moves) moveIdentity(identities, game.move(notation, {strict:true}));
    return {game, identities};
  }

  function evaluate(game) {
    let score = 0;
    for (const rank of game.board()) for (const piece of rank) {
      if (!piece) continue;
      const x = files.indexOf(piece.square[0]), y = Number(piece.square[1])-1;
      const center = 7 - Math.abs(3.5 - x) - Math.abs(3.5 - y);
      const advance = piece.color === 'w' ? y : 7-y;
      let position = 0;
      if (piece.type === 'n' || piece.type === 'b') position = center * 7;
      if (piece.type === 'p') position = advance * 5 + center * 2;
      if (piece.type === 'r') position = advance * 2;
      score += (values[piece.type] + position) * (piece.color === 'w' ? 1 : -1);
    }
    return score * (game.turn() === 'w' ? 1 : -1);
  }

  function chooseMove(game, difficulty='club') {
    if (outcome(game)) return null;
    const level = levels[difficulty] || levels.club;
    const deadline = Date.now() + level.ms;
    const ranked = moves => moves.sort((a,b) => {
      const priority = m => (m.includes('#') ? 100 : 0) + (m.includes('=') ? 20 : 0) + (m.includes('x') ? 8 : 0) + (m.includes('+') ? 4 : 0);
      return priority(b) - priority(a);
    });
    function search(depth, alpha, beta) {
      if (game.isCheckmate()) return -100000 - depth;
      if (game.isDraw()) return 0;
      if (depth === 0 || Date.now() >= deadline) return evaluate(game);
      let best = -Infinity;
      for (const move of ranked(game.moves())) {
        game.move(move);
        const value = -search(depth-1, -beta, -alpha);
        game.undo();
        best = Math.max(best, value);
        alpha = Math.max(alpha,best);
        if (alpha >= beta || Date.now() >= deadline) break;
      }
      return best;
    }
    const moves = ranked(game.moves());
    let candidate = moves[0];
    for (let depth=1; depth<=level.depth; depth++) {
      let best = -Infinity, current = candidate;
      const ordered = [candidate, ...moves.filter(m => m !== candidate)];
      for (const move of ordered) {
        game.move(move);
        const value = -search(depth-1, -Infinity, -best);
        game.undo();
        if (Date.now() >= deadline) return candidate;
        if (value > best) { best = value; current = move; }
      }
      candidate = current;
      if (best >= 100000) break;
    }
    return candidate;
  }
  globalThis.SANA_CHESS = {outcome, initialIdentities, moveIdentity, replay, chooseMove};
})();
