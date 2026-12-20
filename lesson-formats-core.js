'use strict';
/* A lesson as a book, fact cards and a topic game: pure functions over the lesson and its «Терең» file (deep/<id>.json).
   No new history text: pages, cards and game rounds are cut from what is already written. */
(() => {
  const count = s => String(s || '').split(/\s+/).filter(Boolean).length;

  function shuffle(list, rand = Math.random) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* simple dates only (a year, «б.з.б.» year, a span of years, a decade «1990-жж.»); centuries and vague dates give null */
  const DECADE = /^(\d{3,4})-жж\.$/;
  const SIMPLE = /^(б\.з\.б\.\s*)?(\d{1,4})(?:\s*[–-]\s*(\d{1,4}))?(\s*жж?\.)?$/;
  function years(y) {
    const s = String(y || '').trim();
    const d = DECADE.exec(s);
    if (d) return [+d[1], +d[1] + 9];
    const m = SIMPLE.exec(s);
    if (!m) return null;
    const sign = m[1] ? -1 : 1, a = sign * +m[2], b = m[3] ? sign * +m[3] : a;
    return [Math.min(a, b), Math.max(a, b)];
  }
  /* the same simple dates in Russian notation */
  function ruDate(y) {
    const s = String(y || '').trim();
    const d = DECADE.exec(s);
    if (d) return d[1] + '-е гг.';
    const m = SIMPLE.exec(s);
    if (!m) return null;
    const base = m[2] + (m[3] ? '–' + m[3] : '');
    if (m[1]) return base + ' до н. э.';
    return m[4] ? base + (m[3] ? ' гг.' : ' г.') : base;
  }

  /* the stems a person is looked for by: every word of the name of 4+ letters, less two letters when 4+ remain */
  const stems = name => String(name || '').toLowerCase().split(/\s+/).filter(w => w.length >= 4).map(w => w.length - 2 >= 4 ? w.slice(0, -2) : w);

  /* the book: a cover, then pages. Терең: a page a section (a guest: the first section, two paragraphs); otherwise 1–2 paragraphs a page */
  function pages({lesson, entry, lang, deep, full, people = []}) {
    let body;
    if (deep && entry && lang !== 'en') {
      const text = entry[lang === 'ru' ? 'ru' : 'kk'];
      body = full ? text.sections.map(s => ({h: s.h, p: [...s.p]})) : [{h: text.sections[0].h, p: text.sections[0].p.slice(0, 2)}];
    } else {
      body = [];
      const ps = lesson.paragraphs || [];
      for (let i = 0; i < ps.length; i++) {
        const page = [ps[i]];
        if (i + 1 < ps.length && count(ps[i]) + count(ps[i + 1]) <= 160) page.push(ps[++i]);
        body.push({h: '', p: page});
      }
    }
    const left = people.map(p => ({...p, stems: stems(p.name)})).filter(p => p.stems.length);
    return [{kind: 'cover', title: lesson.title, sub: lesson.period},
      ...body.map(pg => {
        const text = (pg.h + ' ' + pg.p.join(' ')).toLowerCase();
        const at = left.findIndex(p => p.stems.some(s => text.includes(s)));
        const person = at < 0 ? null : (({name, image}) => ({name, image}))(left.splice(at, 1)[0]);
        return {kind: 'page', h: pg.h, p: pg.p, person};
      })];
  }

  /* fact cards: every term (with its number, the key of the mistake notebook), up to five dates, the three traps */
  function cards(entry, lang) {
    const L = lang === 'ru' ? 'ru' : 'kk', T = entry[L];
    const terms = (T.terms || []).map(([t, d], n) => ({kind: 'term', front: t, back: d, n}));
    const dates = (entry.timeline || []).map(t => ({front: L === 'ru' ? ruDate(t.y) : t.y, back: t[L]})).filter(c => c.front && c.back)
      .slice(0, 5).map(c => ({kind: 'date', ...c}));
    const traps = (T.traps || []).map(t => ({kind: 'trap', front: L === 'ru' ? 'Не перепутай!' : 'Шатастырма!', back: t}));
    return [...terms, ...dates, ...traps];
  }

  /* «Ретімен қой»: four events with simple dates whose spans do not overlap, in true order; null when four cannot be found */
  function orderRound(timeline, lang, rand = Math.random) {
    const L = lang === 'ru' ? 'ru' : 'kk';
    const all = (timeline || []).map(t => ({t, span: years(t.y)})).filter(x => x.span && x.t[L]);
    const pick = list => list.reduce((got, x) => got.length < 4 && got.every(g => x.span[0] > g.span[1] || g.span[0] > x.span[1]) ? [...got, x] : got, []);
    let got = pick(shuffle(all, rand));
    if (got.length < 4) got = pick([...all].sort((a, b) => a.span[0] - b.span[0]));
    if (got.length < 4) return null;
    return got.sort((a, b) => a.span[0] - b.span[0]).map(x => ({text: x.t[L], y: x.t.y}));
  }

  /* «Сәйкестендір»: four term–definition pairs */
  const matchRound = (terms, rand = Math.random) => shuffle(terms || [], rand).slice(0, 4).map(([t, d]) => [t, d]);

  /* a homework question from a term: the right definition (i 0) and two others from the same lesson */
  function termQuestion(terms, n, lang, rand = Math.random) {
    const right = terms?.[n];
    if (!right) return null;
    const others = shuffle(terms.filter((t, k) => k !== n && t[1] !== right[1]), rand).slice(0, 2);
    const options = shuffle([right, ...others].map((t, i) => ({text: t[1], i})), rand);
    return {text: lang === 'ru' ? `Что такое «${right[0]}»?` : `«${right[0]}» деген не?`, options, correct: 0};
  }

  window.SANA_FORMATS_CORE = {years, ruDate, pages, cards, orderRound, matchRound, termQuestion, shuffle};
})();
