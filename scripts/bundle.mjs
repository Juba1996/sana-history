/* Turns the many files of index.html into a few for dist/ (docs/superpowers/specs/2026-12-22-speed-design.md).
   The sources and their order stay as they are; the separate files stay in dist/ too (the 3D pages and the tests read them). */
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import esbuild from 'esbuild';
import {nightCss, paperCss} from './night.mjs';

/* pages that the first file can draw by itself; every other page waits for the later files */
const CORE_VIEWS = ['home', 'library', 'path', 'section', 'people', 'person', 'me', 'gallery'];
/* a line this short goes into the first half of a dictionary: names, titles, buttons */
const SHORT = 60;
const LISTS = ['SANA_CORPUS', 'SANA_UI_TRANSLATIONS', 'SANA_NAME_TRANSLATIONS', 'SANA_MUSIC_TRANSLATIONS', 'SANA_EDITORIAL_TRANSLATIONS', 'SANA_EXTRA_TRANSLATIONS', 'SANA_MAP_TRANSLATIONS', 'SANA_WORLDS_TRANSLATIONS'];

export async function bundle(root, output) {
  const html = await fs.readFile(path.join(root, 'index.html'), 'utf8');
  const read = name => fs.readFile(path.join(root, name), 'utf8');
  await fs.mkdir(path.join(output, 'b'), {recursive: true});
  const sizes = [];
  async function write(name, ext, text) {
    /* the styles stay beside index.html: pages set url(assets/…) in style variables, which are read relative to the style file */
    const file = `${ext === 'css' ? '' : 'b/'}${name}.${crypto.createHash('sha256').update(text).digest('hex').slice(0, 10)}.${ext}`;
    await fs.writeFile(path.join(output, file), text);
    sizes.push(`${name} ${Math.round(Buffer.byteLength(text) / 1024)} KB`);
    return file;
  }
  const minify = async (name, loader) => (await esbuild.transform(await read(name), {loader, minify: true, ...(loader === 'js' ? {target: 'es2020'} : {}), charset: 'utf8', legalComments: 'none', sourcefile: name})).code.trim();

  const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
  /* theme.css and home.css are drawn for the present look; the older files are recoloured (scripts/night.mjs) */
  const own = new Set(['theme.css', 'home.css', 'look.css']);
  /* which cream blocks of theme.css hold the parts of each file */
  const onPaper = {style: '.reading,.quiz,.path-board,.profile-copy,.profile-study,.snd-game,.hw-step', learning: '.reading,.quiz,.path-board', activities: '.quiz', practice: '.quiz', atlas: '.profile-copy,.profile-study', sound: '.snd-game', discovery: '.reading,.quiz',
    'lesson-review': '.quiz', check: '.quiz', 'lesson-formats': '.reading', deep: '.reading', homework: '.hw-step', ent: '.ent-question,.ent-mode', 'ent-plan': '.ep-sample', class: '.cls-hw-item', play: '.pl-stop-panel,.pl-tl-detail',
    privacy: '.prv-box', plus: '.plus-card', pricing: '.plan-featured', onboarding: '.acc-page', i18n: '.reading,.quiz'};
  const parts = await Promise.all(styles.map(async name => {
    const text = await minify(name, 'css');
    if (own.has(name)) return {name, text};
    const base = text.replace(/font(-family)?:([^;{}]*?)Georgia,\s*("Times New Roman"|Times New Roman)?,?\s*serif/g, (all, f, before) => before.includes('var(') ? all : `font${f || ''}:${before}var(--serif)`);
    return {name, text: nightCss(base) + (onPaper[name.slice(0, -4)] ? paperCss(text, `:is(${onPaper[name.slice(0, -4)].split(',').map(c => c + ' *').join(',')})`) : '')};
  }));
  const css = parts.map(p => p.text).join('\n')
    .replace(/url\((["']?)assets\/syrmaq\.webp\1\)/g, 'url(assets/sm/syrmaq.webp)'); // a tile of 106–290 px
  const site = await write('site', 'css', css);

  const scripts = [...html.matchAll(/<script defer( data-later)? src="([^"]+)"><\/script>/g)].map(m => ({later: Boolean(m[1]), name: m[2]}));
  const join = async list => "'use strict';\n" + (await Promise.all(list.map(s => minify(s.name, 'js')))).join('\n;') + '\n';
  const plain = scripts.filter(s => !s.name.startsWith('locales/'));
  const first = plain.filter(s => !s.later), rest = plain.filter(s => s.later);
  const core = await write('core', 'js', await join(first));
  const later = await write('later', 'js', await join(rest));

  /* dictionaries: one language per file; what the first pages say comes first */
  const window = {}, context = vm.createContext({window});
  for (const s of scripts.filter(s => s.name.startsWith('locales/'))) new vm.Script(await read(s.name), {filename: s.name}).runInContext(context);
  const rows = new Map(LISTS.flatMap(k => window[k] || []).map(row => [row[0], row]));
  const interface_ = (await Promise.all(['app.js', 'home.js', 'journey.js', 'play.js', 'practice.js', 'ask.js', 'atlas.js', 'game-hall.js', 'world3d-site.js', 'curriculum.js'].map(read))).join('\n');
  const atlas = {TARIH_ARCHIVE_PICTURES: [], TARIH_CARD_CAPTIONS: {}, TARIH_PORTRAITS_EARLY: {}, TARIH_PORTRAITS_MODERN: {}}, people = vm.createContext({window: atlas});
  for (const name of ['atlas-early.js', 'atlas-modern.js', 'atlas.js']) new vm.Script(await read(name), {filename: name}).runInContext(people);
  const clues = new Set(atlas.TARIH_ATLAS.people.map(p => p.clue)); // «Күн тұлғасы» on the home page: another person every day
  const isFirst = kk => kk.length <= SHORT || kk.includes('⟦') || clues.has(kk) || interface_.includes(kk);
  const dict = {};
  for (const [lang, at] of [['ru', 1], ['en', 2]]) {
    const pairs = [...rows.values()].map(row => [row[0], row[at]]);
    const lessons = Object.fromEntries(Object.entries(window.SANA_LESSON_TRANSLATIONS).map(([id, item]) => [id, item[lang]]));
    const text = data => `(window.SANA_DICT=window.SANA_DICT||[]).push(${JSON.stringify(data)});\n`;
    dict[lang] = [await write(lang, 'js', text({lang, rows: pairs.filter(p => isFirst(p[0])), lessons})),
      await write(lang + '-more', 'js', text({lang, rows: pairs.filter(p => !isFirst(p[0]))}))];
  }

  /* the head: the dictionary of the saved language before the first file, the big picture early, the later files at once for other pages */
  const build = {core: CORE_VIEWS, later, dict};
  /* during a deploy a new file may be missing for a few seconds: the page tries again by itself, for up to 40 seconds.
     The «not found» is kept by the browser like the file itself would be, so the file is first asked for past the cache */
  const again = `<script>window.sanaAgain=src=>{let n=0;try{n=+sessionStorage.getItem('sana-again')||0;sessionStorage.setItem('sana-again',n+1)}catch{n=9}
setTimeout(()=>fetch(src,{cache:'reload'}).catch(()=>{}).then(()=>{if(n<8&&!window.sanaTrying){window.sanaTrying=1;location.reload()}}),2000+n*1000)}</script>`;
  const boot = `<script>(()=>{const B=window.SANA_BUILD=${JSON.stringify(build)};let l='kk';try{l=localStorage.getItem('sana-language')||'kk'}catch{}
const h=location.hash.slice(1).split('/')[0]||'home',p=(as,href,x='')=>document.write('<link rel="preload" as="'+as+'" href="'+href+'"'+x+'>');
if(B.dict[l]){B.lang=l;document.write('<script defer src="'+B.dict[l][0]+'" onerror="sanaAgain(this.src)"><\\/script>')}
if(!B.core.includes(h)){p('script',B.later);if(B.dict[l])p('script',B.dict[l][1])}
if(h==='home'){document.documentElement.dataset.home='';p('image','assets/'+(matchMedia('(max-width: 820px)').matches?'sm/':'')+'home-night.webp',' fetchpriority="high"')}})()</script>`;
  let page = html.replace(/ *<link rel="stylesheet" href="[^"]+">\n/g, '').replace(/ *<script defer(?: data-later)? src="[^"]+"><\/script>\n/g, '');
  page = page.replace('</head>', () => `  ${again}\n  <link rel="stylesheet" href="${site}" onerror="sanaAgain(this.href)">\n  ${boot}\n  <script defer src="${core}" onerror="sanaAgain(this.src)"></script>\n</head>`);
  if (/<script defer data-later|stylesheet" href="(?!site\.)/.test(page)) throw new Error('index.html has a file that the bundle missed');
  await fs.writeFile(path.join(output, 'index.html'), page);
  /* hashed files never change, so the browser keeps them; the source _headers is one of the preserved files */
  await fs.appendFile(path.join(output, '_headers'), `
/site.*
  Cache-Control: public, max-age=31536000, immutable
/b/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=604800
`);
  return sizes.join(', ');
}
