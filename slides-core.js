'use strict';
/* Teacher slides: the lessons (already in the chosen language) → a list of slides. Pure: slides.js draws them on the site,
   slides-pptx.js puts the same list into a PowerPoint file. No new text: the lesson, «Терең» and the slide labels only. */
(() => {
  const LABELS = {
    hook: ['Сабақ сұрағы', 'Вопрос урока', 'Lesson question'],
    people: ['Тұлғалар', 'Личности', 'People'],
    terms: ['Терминдер', 'Термины', 'Key terms'],
    question: ['Сыныпқа сұрақ', 'Вопрос классу', 'Question for the class'],
    practice: ['Жаттығу сұрағы', 'Тренировочный вопрос', 'Practice question'],
    answer: ['Жауап', 'Ответ', 'Answer'],
    sources: ['Дереккөздер', 'Источники', 'Sources']
  };
  const LANGS = ['kk', 'ru', 'en'];
  const label = (key, lang) => LABELS[key][Math.max(0, LANGS.indexOf(lang))];
  const words = s => s.split(/\s+/).filter(Boolean);
  /* a sentence ends at . ! ? … before a capital, unless the word before the dot is short or has dots in it
     (б.з.б., ғғ., ж., в., г., т.е. are abbreviations, not ends) */
  function sentences(p) {
    const parts = String(p).trim().split(/(?<=[.!?…])\s+(?=[«"(—0-9A-ZА-ЯЁӘҒҚҢӨҰҮҺІ])/u).filter(Boolean), out = [];
    for (const part of parts) {
      const last = out.at(-1)?.split(/\s+/).at(-1) || '';
      const word = last.replace(/[.!?…»")]+$/u, '');
      if (out.length && /\.$/.test(last) && (word.length < 3 || word.includes('.'))) out[out.length - 1] += ' ' + part;
      else out.push(part);
    }
    return out;
  }
  /* the first sentence of every paragraph, then the next ones, while the slide has room; shown in reading order */
  function bullets(paragraphs, maxWords = 60, maxBullets = 4) {
    const all = paragraphs.map(sentences);
    const order = [];
    for (let k = 0; all.some(s => s.length > k); k++) all.forEach((s, i) => { if (k < s.length) order.push([i, k]); });
    const chosen = [];
    let used = 0;
    for (const [i, k] of order) {
      if (chosen.length >= maxBullets) break;
      let text = all[i][k];
      const n = words(text).length;
      if (!chosen.length && n > maxWords) text = words(text).slice(0, maxWords).join(' ').replace(/[.,;:!?…]+$/, '') + '…';
      else if (used + n > maxWords) continue;
      chosen.push({i, k, text});
      used += Math.min(n, maxWords);
    }
    return chosen.sort((a, b) => a.i - b.i || a.k - b.k).map(c => c.text);
  }
  function build(items, lang) {
    const out = [];
    for (const {lesson: l, art, deep, people = []} of items) {
      const useDeep = deep && lang !== 'en' && deep.sections?.length;
      const add = slide => out.push({lesson: l.id, ...slide});
      add({kind: 'title', title: l.title, sub: l.period, image: art});
      add({kind: 'hook', title: label('hook', lang), sub: l.summary});
      if (useDeep) for (const s of deep.sections) add({kind: 'text', title: s.h, bullets: bullets(s.p), notes: s.p.join('\n\n')});
      else (l.paragraphs || []).forEach((p, i, all) => add({kind: 'text', title: `${l.title} · ${i + 1}/${all.length}`, bullets: bullets([p]), notes: p}));
      if (useDeep && people.length) add({kind: 'people', title: label('people', lang), people: people.slice(0, 3)});
      if (useDeep && deep.terms?.length) add({kind: 'terms', title: label('terms', lang), terms: deep.terms.slice(0, 6)});
      const ask = (q, key) => {
        if (!q?.question || !q.options?.length) return;
        add({kind: 'question', title: label(key, lang), sub: q.question, options: q.options});
        add({kind: 'answer', title: label('answer', lang), sub: q.question, options: q.options, correct: q.correct, explanation: q.explanation});
      };
      ask(l, 'question');
      ask(l.practice, 'practice');
      const seen = new Set();
      const sources = [l.source, ...(useDeep ? deep.sources || [] : [])].filter(s => s?.label && !seen.has(s.label + '|' + (s.url || '')) && seen.add(s.label + '|' + (s.url || '')));
      if (sources.length) add({kind: 'sources', title: label('sources', lang), sources});
    }
    return out;
  }
  window.SANA_SLIDES_CORE = {build, bullets, label};
})();
