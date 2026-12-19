'use strict';
/* Teacher slides as a PowerPoint file: the same list slides.js shows, built with PptxGenJS (vendor/pptxgen.bundle.js, MIT),
   which is loaded only when a file is asked for. 16:9, the site's colours, the full text in the speaker notes,
   pictures turned into JPEG (not every PowerPoint opens WebP). */
(() => {
  const pick = (kk, ru, en) => window.SANA_I18N?.pick(kk, ru, en) || kk;
  const LIB = 'vendor/pptxgen.bundle.js', AUTO = 'sana-slides-download';
  let lib = null;
  /* a failed load is forgotten, so the next press tries again */
  function library() {
    if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
    lib ||= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = LIB;
      s.onload = () => window.PptxGenJS ? resolve(window.PptxGenJS) : reject(new Error('no PptxGenJS'));
      s.onerror = () => { s.remove(); reject(new Error('load failed')); };
      document.head.append(s);
    }).catch(e => { lib = null; throw e; });
    return lib;
  }
  const jpegs = new Map();
  /* an asset picture as a JPEG data URL, cut from the middle to the frame's shape (width / height), at most 1600 px wide */
  function jpeg(src, ratio) {
    const key = src + '|' + ratio;
    if (!jpegs.has(key)) jpegs.set(key, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const sw = Math.min(iw, ih * ratio), sh = sw / ratio, out = Math.min(1600, sw), c = document.createElement('canvas');
        c.width = Math.round(out); c.height = Math.round(out / ratio);
        const g = c.getContext('2d');
        g.fillStyle = '#0d171d'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, c.width, c.height);
        resolve({data: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height});
      };
      img.onerror = () => { jpegs.delete(key); reject(new Error('image ' + src)); };
      img.src = src;
    }));
    return jpegs.get(key);
  }

  const C = {bg: '0D171D', ink: 'F7F1E5', muted: 'C9D1CF', gold: 'E6B767', panel: '302E25'};
  const SERIF = 'Georgia', SANS = 'Arial';
  const W = 13.333, H = 7.5, X = 0.8, TW = W - 1.6;
  const head = (s, text, y = 0.6) => s.addText(text, {x: X, y, w: TW, h: 0.9, fontFace: SERIF, fontSize: 30, bold: true, color: C.gold, valign: 'top'});
  const brand = s => s.addText('SANA History', {x: W - 3.2, y: H - 0.6, w: 2.6, h: 0.35, fontFace: SERIF, fontSize: 14, color: 'B89A5E', align: 'right'});

  async function save(slides, fileName) {
    const PptxGenJS = await library();
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = slides[0]?.title || 'SANA History';
    for (const sl of slides) {
      const s = pptx.addSlide();
      s.background = {color: C.bg};
      if (sl.kind === 'title') {
        if (sl.image) {
          const pic = await jpeg(sl.image, W / H);
          s.addImage({data: pic.data, x: 0, y: 0, w: W, h: H, transparency: 45});
        }
        s.addShape('rect', {x: 0, y: 0, w: W * 0.72, h: H, fill: {color: C.bg, transparency: 25}, line: {type: 'none'}});
        s.addText(sl.title, {x: X, y: 3.6, w: 8.2, h: 2, fontFace: SERIF, fontSize: 40, bold: true, color: C.ink, valign: 'bottom'});
        s.addText(sl.sub || '', {x: X, y: 5.7, w: 8.2, h: 0.7, fontFace: SANS, fontSize: 20, color: C.muted, valign: 'top'});
      } else if (sl.kind === 'hook') {
        head(s, sl.title, 1.4);
        s.addText(sl.sub || '', {x: X, y: 2.5, w: TW, h: 3.4, fontFace: SERIF, fontSize: 30, color: C.ink, valign: 'top'});
      } else if (sl.kind === 'text') {
        head(s, sl.title);
        s.addText(sl.bullets.map(b => ({text: b, options: {bullet: {indent: 22}, breakLine: true, paraSpaceAfter: 10}})),
          {x: X, y: 1.65, w: TW, h: 5.0, fontFace: SANS, fontSize: 24, color: C.ink, valign: 'top', lineSpacingMultiple: 1.1});
      } else if (sl.kind === 'people') {
        head(s, sl.title);
        const n = sl.people.length, size = 2.6, gap = 1.0, left = (W - n * size - (n - 1) * gap) / 2;
        for (const [i, p] of sl.people.entries()) {
          const x = left + i * (size + gap), pic = await jpeg(p.image, 1);
          s.addImage({data: pic.data, x, y: 2.0, w: size, h: size, rounding: true});
          s.addText(p.name, {x: x - 0.5, y: 4.8, w: size + 1, h: 0.8, fontFace: SERIF, fontSize: 20, bold: true, color: C.ink, align: 'center', valign: 'top'});
        }
      } else if (sl.kind === 'terms') {
        head(s, sl.title);
        sl.terms.forEach(([t, d], i) => s.addText([{text: t, options: {bold: true, color: C.gold, breakLine: true, fontSize: 20}}, {text: d, options: {fontSize: 16}}],
          {x: X + (i % 2) * (TW / 2 + 0.2), y: 1.7 + Math.floor(i / 2) * 1.65, w: TW / 2 - 0.2, h: 1.5, fontFace: SANS, color: C.ink, valign: 'top'}));
      } else if (sl.kind === 'question' || sl.kind === 'answer') {
        head(s, sl.title);
        const answer = sl.kind === 'answer';
        s.addText(sl.sub || '', {x: X, y: 1.5, w: TW, h: 1.1, fontFace: SANS, fontSize: answer ? 20 : 24, bold: true, color: C.ink, valign: 'top'});
        const top = answer ? 2.7 : 2.9, row = answer ? 0.78 : 0.95;
        sl.options.forEach((o, i) => {
          const right = answer && i === sl.correct;
          s.addText(`${i + 1}. ${o}`, {x: X, y: top + i * row, w: TW, h: row - 0.12, fontFace: SANS, fontSize: answer ? 18 : 22, color: right ? 'F3D08F' : C.ink, valign: 'middle',
            fill: right ? {color: C.panel} : undefined, line: right ? {color: C.gold, width: 1.25} : undefined, margin: 6});
        });
        if (answer && sl.explanation) s.addText(sl.explanation, {x: X, y: top + sl.options.length * row + 0.15, w: TW, h: Math.max(0.6, H - 0.9 - (top + sl.options.length * row + 0.15)),
          fontFace: SANS, fontSize: 18, color: C.muted, valign: 'top'});
      } else if (sl.kind === 'sources') {
        head(s, sl.title);
        s.addText(sl.sources.map(x => ({text: x.url ? `${x.label} — ${x.url}` : x.label, options: {bullet: {indent: 18}, breakLine: true, paraSpaceAfter: 8}})),
          {x: X, y: 1.65, w: TW, h: 5.0, fontFace: SANS, fontSize: 16, color: C.ink, valign: 'top'});
      }
      brand(s);
      if (sl.notes) s.addNotes(sl.notes);
      else if (sl.kind === 'answer' && sl.explanation) s.addNotes(sl.explanation);
    }
    const blob = await pptx.write({outputType: 'blob', compression: true});
    const a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = fileName; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  /* the file name in Latin letters: some browsers and mail systems turn a Cyrillic name into «download» */
  const LATIN = {а:'a',ә:'a',б:'b',в:'v',г:'g',ғ:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',қ:'q',л:'l',м:'m',н:'n',ң:'n',о:'o',ө:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ұ:'u',ү:'u',ф:'f',х:'h',һ:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'y',і:'i',ь:'',э:'e',ю:'iu',я:'ia'};
  const fileName = slides => 'SANA-' + ([...String(slides[0]?.title || 'slides').toLowerCase()].map(ch => LATIN[ch] ?? ch).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'slides') + '.pptx';

  /* a button that makes the file: busy while it works, a message if it fails, ready again either way */
  async function download(slides, button, status) {
    if (!slides?.length || button?.disabled) return;
    if (button) button.disabled = true;
    if (status) status.textContent = pick('Файл жасалып жатыр…', 'Готовлю файл…', 'Making the file…');
    try {
      await save(slides, fileName(slides));
      if (status) status.textContent = pick('Файл жүктелді.', 'Файл скачан.', 'The file is downloaded.');
    } catch {
      if (status) status.textContent = pick('Файл жасалмады. Интернетті тексеріп, қайталап көріңіз.', 'Не удалось сделать файл. Проверьте интернет и попробуйте ещё раз.', 'The file could not be made. Check the internet and try again.');
    } finally { if (button) button.disabled = false; }
  }
  /* from the teacher block: the lessons in another language are built on the show page, which switches the site to it */
  async function fromLessons(ids, lang, button, status) {
    if (!ids.length || !window.SANA_SLIDES) return;
    if (lang !== (window.SANA_I18N?.lang || 'kk')) {
      const target = window.SANA_SLIDES.href(ids, lang);
      try { sessionStorage.setItem(AUTO, target); } catch {}
      location.hash = target;
      return;
    }
    if (status) status.textContent = pick('Файл жасалып жатыр…', 'Готовлю файл…', 'Making the file…');
    download(await window.SANA_SLIDES.gather(ids, lang), button, status);
  }
  /* the show page asks whether it was opened to make a file */
  function wanted(hash) {
    try { if (sessionStorage.getItem(AUTO) === hash) { sessionStorage.removeItem(AUTO); return true; } } catch {}
    return false;
  }
  window.SANA_SLIDES_PPTX = {save, download, fromLessons, wanted, fileName};
})();
