import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { bundle } from './bundle.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist');
if (path.dirname(output) !== root || path.basename(output) !== 'dist') throw new Error('Invalid build directory');
// Only the exact generated dist directory within this checkout may be replaced.
await fs.rm(output, { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });
const publicFiles = (await fs.readdir(root)).filter(name => /\.(html|css|js|txt)$/.test(name) || name === '_headers');
for (const name of publicFiles) await fs.copyFile(path.join(root, name), path.join(output, name));
for (const dir of ['assets', 'world3d', 'deep', 'facts', 'vendor']) {
  if (await fs.stat(path.join(root, dir)).catch(() => null)) await fs.cp(path.join(root, dir), path.join(output, dir), { recursive: true });
}
/* deep/index.json: the lessons that have a «Терең» file, so the page knows when to show the switch */
await fs.mkdir(path.join(output, 'deep'), { recursive: true });
const deepIds = (await fs.readdir(path.join(root, 'deep')).catch(() => [])).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => f.slice(0, -5)).sort();
await fs.writeFile(path.join(output, 'deep', 'index.json'), JSON.stringify(deepIds));
await fs.rm(path.join(output, 'deep', '.gitkeep'), { force: true });
/* facts/index.json: the lessons outside history that have terms and dates for the cards and the game */
await fs.mkdir(path.join(output, 'facts'), { recursive: true });
const factIds = (await fs.readdir(path.join(root, 'facts')).catch(() => [])).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => f.slice(0, -5)).sort();
await fs.writeFile(path.join(output, 'facts', 'index.json'), JSON.stringify(factIds));
await fs.mkdir(path.join(output,'locales'),{recursive:true});
for(const file of (await fs.readdir(path.join(root,'locales'))).filter(name=>/\.(js|json)$/.test(name)))await fs.copyFile(path.join(root,'locales',file),path.join(output,'locales',file));
const window = { TARIH_ARCHIVE_PICTURES: [], TARIH_CARD_CAPTIONS: {}, TARIH_PORTRAITS_EARLY: {}, TARIH_PORTRAITS_MODERN: {} };
const context = vm.createContext({ window });
for (const name of ['atlas-early.js', 'atlas-modern.js', 'atlas.js', 'voice-facts.js']) {
  new vm.Script(await fs.readFile(path.join(root, name), 'utf8'), { filename: name }).runInContext(context, { timeout: 2000 });
}
const historicalPeople = Object.fromEntries(window.TARIH_ATLAS.people.map(({id,name,role,period,bio,source}) => [id,{id,name,role,period,bio,source,voiceFacts:window.TARIH_VOICE_FACTS[id] || ''}]));
await fs.mkdir(path.join(root, 'server'), { recursive: true });
await fs.writeFile(path.join(root, 'server/history-data.mjs'), '// Generated from the preserved atlas. Do not edit.\nexport const historicalPeople = '+JSON.stringify(historicalPeople,null,2)+';\n');
/* server/course-ids.mjs: the lessons and units the server accepts coin claims for */
const courseWindow = {};
const courseContext = vm.createContext({ window: courseWindow });
for (const name of ['lessons.js', 'early.js', 'late.js', 'culture.js', 'new-sections.js', 'activity-bank.js', 'history-sources.js', 'curriculum.js']) {
  new vm.Script(await fs.readFile(path.join(root, name), 'utf8'), { filename: name }).runInContext(courseContext, { timeout: 2000 });
}
const course = courseWindow.TARIH_COURSE;
await fs.writeFile(path.join(root, 'server/course-ids.mjs'), '// Generated from the course. Do not edit.\nexport const lessonIds = '+JSON.stringify([...course.lessonLocation.keys()])+';\nexport const unitIds = '+JSON.stringify(course.units.map(u => u.id))+';\nexport const trackUnits = '+JSON.stringify(Object.fromEntries(course.tracks.map(t => [t.id, t.units.map(u => u.id)])))+';\n');
/* server/lesson-text.mjs: our own lesson texts, the only material the teacher's AI helpers may work from */
const lessonText = {};
const allLessons = new Map(course.units.flatMap(u => u.lessons).map(l => [l.id, l]));
for (const id of course.lessonLocation.keys()) {
  const l = allLessons.get(id);
  if (!l || l.id !== id) throw new Error('Lesson text not found: ' + id);
  lessonText[id] = {title: l.title, summary: l.summary || '', paragraphs: (l.paragraphs || []).filter(p => typeof p === 'string')};
}
await fs.writeFile(path.join(root, 'server/lesson-text.mjs'), '// Generated from the course. Do not edit.\nexport const lessonText = '+JSON.stringify(lessonText)+';\n');
const html = await fs.readFile(path.join(output, 'index.html'), 'utf8');
const missing = [];
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  if (/^(?:https?:|data:)/.test(match[1])) continue;
  if (!await fs.stat(path.join(output, match[1])).catch(() => null)) missing.push(match[1]);
}
if (missing.length) throw new Error('Missing public resources: '+missing.join(', '));
const sizes = await bundle(root, output);
console.log(`Bundles: ${sizes}`);
console.log(`Built public site; ${Object.keys(historicalPeople).length} trusted biographies generated for server use.`);
