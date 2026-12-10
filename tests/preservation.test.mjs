import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import vm from 'node:vm';
const manifest = JSON.parse(await fs.readFile(new URL('../preservation/original-files.json',import.meta.url),'utf8'));
const root = new URL('../',import.meta.url);
const integratedFiles = new Set(['index.html','app.js','interview.js','practice.js','play.js','ask.js','atlas.js','map-archive.js','timeline.js','ask-eval.js']);
test('all 479 original files remain; historical content and media are unchanged',async()=>{
  assert.equal(manifest.files.length,479);
  for(const file of manifest.files){
    const bytes = await fs.readFile(new URL(file.path,root));
    if(!integratedFiles.has(file.path)) assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),file.sha256,file.path);
  }
});
test('all original scripts and styles are still loaded in their original relative order',async()=>{
  const html = await fs.readFile(new URL('index.html',root),'utf8');
  const names = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(m=>m[1]);
  const original = ['lessons.js','early.js','late.js','culture.js','new-sections.js','activity-bank.js','history-sources.js','curriculum.js','activities.js','tutor.js','journey.js','practice.js','rewards.js','memory.js','atlas-early.js','atlas-modern.js','portraits-early.js','portraits-modern.js','portrait-captions.js','atlas.js','sound.js','discovery.js','ask.js','voice-facts.js','interview.js','map-archive-data.js','map-archive.js','ask-eval.js','play.js','quest.js','legend.js','duel.js','timeline.js','costume.js','tour.js','app.js'];
  assert.deepEqual(names.filter(n=>original.includes(n)),original);
  for(const file of manifest.files.filter(f=>f.path.endsWith('.css'))) assert.ok(html.includes(`href="${file.path}"`),file.path);
});
test('build excludes server code, configuration, source control, and secrets',async()=>{
  for(const relative of ['server','.git','.dev.vars','wrangler.jsonc','package.json','preservation','tests']){
    assert.equal(await fs.stat(new URL('dist/'+relative,root)).then(()=>true,()=>false),false,relative);
  }
  const data=await import('../server/history-data.mjs');
  assert.equal(Object.keys(data.historicalPeople).length,100);
  assert.equal(data.historicalPeople.kerey.id,'kerey');
  assert.ok(data.historicalPeople.kerey.source.url.startsWith('https://'));
});
test('all public classic scripts parse',async()=>{
  for(const name of await fs.readdir(root)) if(name.endsWith('.js')) new vm.Script(await fs.readFile(new URL(name,root),'utf8'),{filename:name});
});
