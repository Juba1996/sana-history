'use strict';

(() => {
  function shuffled(items, random = Math.random) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  const accuracy = [.48, .68, .85];
  function botAnswer(question, level, random = Math.random) {
    if (random() < accuracy[level]) return question.correct;
    return shuffled(question.options.map((_, i) => i).filter(i => i !== question.correct), random)[0];
  }
  function beginRound(topic, questionFor, level, random = Math.random) {
    const ids = shuffled(topic.lessons, random).slice(0, 3);
    return {topic:topic.id, ids, player:[], bot:ids.map(id => botAnswer(questionFor(id), level, random))};
  }
  function score(round, side, questionFor) {
    return round[side].filter((answer, i) => answer === questionFor(round.ids[i]).correct).length;
  }
  // Axial coordinates, radius 2. Corners marked as camps cannot change hands.
  const cells = [];
  for (let r = -2; r <= 2; r++) {
    for (let q = Math.max(-2, -r - 2); q <= Math.min(2, -r + 2); q++) {
      cells.push({id:cells.length,q,r,x:50+(q+r/2)*16,y:50+r*18});
    }
  }
  const camps = [16,0,11];
  const towers = [3,7,9,14];
  const adjacent = cells.map(cell => cells.filter(other => {
    const q = other.q-cell.q, r=other.r-cell.r;
    return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r)) === 1;
  }).map(other => other.id));
  function initialOwners() {
    return cells.map(c => camps.indexOf(c.id));
  }
  function targets(owners, side) {
    return cells.filter(c => !camps.includes(c.id) && owners[c.id] !== side &&
      adjacent[c.id].some(id => owners[id] === side)).map(c => c.id);
  }
  function points(owners, side) {
    return owners.reduce((total, owner, i) => total + (owner === side ? towers.includes(i) ? 2 : 1 : 0), 0);
  }
  function botTarget(owners, side, random = Math.random) {
    const available = shuffled(targets(owners, side),random);
    const value = id => (towers.includes(id) ? 2 : 1) + (owners[id] >= 0 ? .5 : 0);
    return available.sort((a,b) => value(b)-value(a))[0] ?? null;
  }
  function capture(owners, side, id, correct) {
    if (!correct || !targets(owners, side).includes(id)) return false;
    owners[id] = side;
    return true;
  }
  window.SANA_ARENA = {shuffled, botAnswer, beginRound, score, cells, camps, towers, initialOwners, targets, points, botTarget, capture};
})();
