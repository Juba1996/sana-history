'use strict';

(() => {
  const model = {
    size: 2075617856,
    file: 'Qolda-Q3_K_M.gguf',
    base: 'https://huggingface.co/issai/Qolda_GGUF/resolve/d59a178a52cb0abf68e6323037907d411a0763f6/Q3_K_M/',
    cacheKey: 'tarih-qolda-q3km-a1e32493.gguf'
  };
  const localAsset = filename => `assets/${filename}`;
  const assetUrl = file => new URL(localAsset(file), document.baseURI).href;
  const conversations = new Map();
  let engine;
  let preparing;
  let cancelView = () => {};

  async function storage() {
    try { return await navigator.storage.getDirectory(); } catch { return null; }
  }
  async function storedFile(dir) {
    if (!dir) return null;
    try {
      const file = await (await dir.getFileHandle(model.cacheKey)).getFile();
      if (file.size === model.size) return file;
    } catch {}
    return null;
  }
  async function download(dir, signal, update) {
    const cached = await storedFile(dir);
    if (cached) return cached;
    if (!dir) throw new Error('Браузер модельді сақтай алмады. Төмендегі сілтемеден GGUF файлын алып, «Модель файлын таңдау» арқылы аш.');
    const response = await fetch(model.base + model.file + '?download=true', {signal, credentials:'omit'});
    if (!response.ok || !response.body) throw new Error('Модель жүктелмеді. Интернетті тексер немесе GGUF файлын компьютерден таңда.');
    const handle = await dir.getFileHandle(model.cacheKey, {create:true});
    const writer = await handle.createWritable();
    const reader = response.body.getReader();
    let length = 0, percent = -1;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        length += part.value.length;
        await writer.write(part.value);
        const progress = Math.floor(100 * length / model.size);
        if (progress !== percent) { percent = progress; update('Модель жүктелуде · ' + progress + '%'); }
      }
      if (length !== model.size) throw new Error('Модель толық жүктелмеді. Қайта жүктеп көр.');
      await writer.close();
    } catch (error) {
      await writer.abort().catch(()=>{});
      throw error;
    } finally { reader.releaseLock(); }
    return handle.getFile();
  }
  async function enable(file, signal, update) {
    if (engine) return engine;
    if (preparing) {
      try { await preparing; } catch {}
      signal.throwIfAborted();
      if (engine) return engine;
      return enable(file,signal,update);
    }
    const work = async () => {
      let weights = file;
      if (!weights) {
        update('Сақталған модель ізделуде…');
        const dir = await storage();
        weights = navigator.locks
          ? await navigator.locks.request(model.cacheKey, {signal}, () => download(dir, signal, update))
          : await download(dir, signal, update);
      }
      if (weights.size !== model.size || await weights.slice(0,4).text() !== 'GGUF')
        throw new Error('Мұнда Qolda-Q3_K_M.gguf файлы қажет. Үлгіге сілтеме төменде берілген.');
      signal.throwIfAborted();
      update('Модель құрылғының жадына жүктелуде…');
      const {Wllama} = await import(assetUrl('interview-runtime.mjs'));
      let adapter;
      try { adapter = await navigator.gpu?.requestAdapter(); } catch {}
      const gpu = adapter && !adapter.info?.isFallbackAdapter && !adapter.isFallbackAdapter;
      const modes = gpu ? [undefined,0] : [0];
      for (const n_gpu_layers of modes) {
        signal.throwIfAborted();
        const candidate = new Wllama({default:assetUrl('interview-engine.wasm')}, {allowOffline:true, suppressNativeLog:true});
        candidate.setCompat({wasm:assetUrl('interview-compat.wasm')});
        try {
          await candidate.loadModel([weights], {n_ctx:2048, n_batch:128, n_threads:Math.min(4,navigator.hardwareConcurrency || 1), n_gpu_layers});
          signal.throwIfAborted();
          engine = candidate;
          return engine;
        } catch (error) {
          await candidate.exit().catch(()=>{});
          if (signal.aborted || n_gpu_layers === 0) throw error;
          update('Модель процессорда іске қосылуда…');
        }
      }
    };
    preparing = work();
    try { return await preparing; } finally { preparing = null; }
  }
  function sources(person, question, previous) {
    const ask = window.TARIH_ASK;
    const result = ask.ask(question, person.id);
    const docs = [{text:person.bio, title:person.name, source:person.source, href:'#person/'+person.id}];
    const candidates = (result.ranking || []).map(r=>r.doc);
    const firstName = person.name.split(' ')[0].toLocaleLowerCase('kk');
    for (const doc of [...candidates,...(previous || [])]) {
      if (doc.text===person.bio || !doc.source?.url || (doc.owner && doc.owner!==person.id)) continue;
      if (doc.owner !== person.id && !doc.text.toLocaleLowerCase('kk').includes(firstName)) continue;
      docs.push(doc); break;
    }
    return docs;
  }
  function modelPrompt(person, docs, history, question) {
    const facts = window.TARIH_VOICE_FACTS?.[person.id] || person.bio;
    const extra = docs[1]?.text.match(/^.{1,240}?(?:[.!?](?=\s|$)|$)/u)?.[0] || '';
    const example=/мысал|мысалмен|мысалға|елестет|күнделікті/u.test(question.toLocaleLowerCase('kk'));
    const prefix=example?'Мысалы,':'Мен';
    const last=history.at(-1);
    const previous=last ? '\nБұған дейін оқушы былай сұрады: '+last.question.slice(0,160)+
      '\nАлдыңғы жауаптың тірек сөздері: '+[...new Set(last.answer.toLocaleLowerCase('kk').match(/[\p{L}]{4,}/gu)||[])].slice(0,16).join(', ') : '';
    const task=example?' Give a NEW simple example from a student’s everyday life that illustrates the idea. It is a hypothetical example, not an event in your biography.':
      ' Answer the latest question directly. Use the notes for historical facts. You may explain ideas in your own words. If unsure, say so.';
    const system = 'You are '+person.name+' ('+person.role+', '+person.period+'). Speak as this person in natural Kazakh. Write one or two short sentences.'+task+'\nӨмірбаян: '+facts+(extra?'\nҚосымша дерек: '+extra:'')+previous;
    const message=(role,content)=>'<|im_start|>'+role+'\n'+String(content).replaceAll('<|','‹|').replaceAll('|>','|›')+'<|im_end|>\n';
    return {prefix,prompt:message('system',system)+message('user',question)+'<|im_start|>assistant\n<think>\n\n</think>\n\n'+prefix};
  }
  function tidyAnswer(text, finish) {
    const complete = finish==='length' ? text.match(/^[\s\S]*[.!?…][»”"]?/u)?.[0] : text;
    const answer = (complete || '').trim();
    const tokens=answer.toLocaleLowerCase('kk').match(/[\p{L}\p{N}]+/gu) || [];
    const phrases=new Set();
    for(let i=0;i<tokens.length-4;i++) {
      const phrase=tokens.slice(i,i+5).join(' ');
      if(phrases.has(phrase)) throw new Error('ЖИ жауабында бір ой қайталанды. Сұрақты қысқаша қойып көр.');
      phrases.add(phrase);
    }
    if(answer.length<8) throw new Error('Жауапты нақтылау қажет. Қысқаша сұрап көр немесе өмірбаяндағы дереккөзді аш.');
    return answer;
  }
  function render(person, ctx) {
    cancelView();
    const {esc,ic,crumbs,state,save} = ctx;
    const atlas = window.TARIH_ATLAS;
    const root = document.getElementById('main');
    const history = conversations.get(person.id) || [];
    conversations.set(person.id,history);
    const options = atlas.eras.map((era,i)=>`<optgroup label="${esc(era.short)}">${atlas.people.filter(p=>p.era===i).map(p=>`<option value="${p.id}" ${p.id===person.id?'selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
    const examples = person.id==='abai'?['Қара сөздеріңде қандай қасиеттерді дәріптедің?', 'Оқушыға еңбектің мәнін қалай түсіндірер едің?']:['Өзіңді таныстырып берші.', 'Заманыңда қандай ісіңмен танылдың?'];
    const modelUrl = model.base + model.file + '?download=true';
    root.innerHTML = `<div class="shell inner ask-page interview">${crumbs([['Тұлғамен сұхбат']])}
      <h1 class="page-title">Тұлғамен сұхбат</h1><p class="ask-intro">Сұрағыңды өз сөзіңмен қой. ЖИ тұлғаның атынан жауап құрастырады. Бұл — тарихи дерекке сүйенген оқу диалогі.</p>
      <div class="ask-layout"><aside class="ask-side"><label class="ask-pick"><span>Сұхбаттас</span><select id="ask-person">${options}</select></label>
      <a class="text-link" href="#ask/library">${ic('book')} Атлас деректерінен іздеу</a>
      <details class="interview-model" ${engine?'':'open'}><summary>Сұхбат моделі</summary>
        <p>Назарбаев Университетінің ISSAI институты әзірлеген Qolda сұрақтарды осы құрылғыда өңдейді. Алғашқы жүктеу көлемі — 2,08 ГБ. Браузерде сақталған соң модель интернетсіз іске қосылады.</p>
        <button class="outline-btn" id="ask-load" type="button">Модельді іске қосу</button>
        <label class="interview-local">Модель файлын таңдау<input type="file" id="ask-model-file" accept=".gguf"></label>
        <a class="text-link" href="${modelUrl}" target="_blank" rel="noopener">GGUF файлын алу</a></details></aside>
      <section class="ask-chat" aria-label="Тұлғамен сұхбат"><div class="ask-persona"><span class="ask-avatar">${atlas.imageOrSeal(person,ctx,true)}</span><div><h2>${esc(person.name)}</h2><p>${esc(person.role)} · ${esc(person.period)}</p><a class="text-link" href="#person/${person.id}">Өмірбаяны мен дереккөзі</a></div></div>
      <div class="ask-log" id="ask-log" aria-label="Хабарламалар"></div><div class="ask-suggest">${examples.map((s,i)=>`<button class="chip" type="button" data-example="${i}">${esc(s)}</button>`).join('')}</div>
      <form class="ask-form" id="ask-form"><input id="ask-input" aria-label="Сұрағың" maxlength="400" autocomplete="off" required placeholder="Сұрағыңды жаз…"><button class="btn" type="submit">${engine?'Сұрау':'Жүктеп, жауап алу'}</button></form>
      <div class="interview-state"><span role="status" id="ask-status"></span><button type="button" class="text-link" id="ask-stop" hidden>Тоқтату</button></div></section></div></div>`;
    const find = id => root.querySelector('#'+id);
    const log = find('ask-log'), input=find('ask-input'), form=find('ask-form'), status=find('ask-status'), stop=find('ask-stop'), load=find('ask-load'), picker=find('ask-model-file');
    const send=form.querySelector('button');
    let controller=null, disposed=false;
    function bubble(role, text) {
      const el=document.createElement('div'); el.className='msg '+role; el.textContent=text; log.append(el); return el;
    }
    function refRow(docs) {
      const box=document.createElement('div');box.className='ask-source';
      for (const [url, label] of new Map(docs.filter(d=>d.source?.url).map(d=>[d.source.url,d.source.label || d.title]))) {
        const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;box.append(link);
      }
      return box;
    }
    function display(item) { bubble('user',item.question); bubble('bot',item.answer).append(refRow(item.docs)); }
    history.forEach(display);
    function controls(busy) {
      send.disabled=busy;load.disabled=busy || !!engine;picker.disabled=busy || !!engine;stop.hidden=!busy;
      if (engine) send.textContent='Сұрау';
    }
    function report(text) { if (!disposed) status.textContent=text; }
    function reward() {
      state.askedPeople=Array.isArray(state.askedPeople)?state.askedPeople:[];
      if (state.askedPeople.includes(person.id)) return;
      state.askedPeople.push(person.id);
      if(state.mats) state.mats.linen=(Number(state.mats.linen)||0)+1;
      save();bubble('reward','Алғашқы сұхбатың үшін 1 бірлік кенеп алдың.');
    }
    async function run(question, file) {
      if (controller) return;
      controller=new AbortController();
      const {signal}=controller;
      controls(true);
      let reply, submitted;
      try {
        const llm=await enable(file,signal,report);
        signal.throwIfAborted();
        if (!question) { report('Модель дайын. Сұрағыңды қоя бер.'); return; }
        const docs=sources(person,question,history.at(-1)?.docs);
        submitted=bubble('user',question);
        reply=bubble('bot','…');
        input.value='';report('ЖИ сұрағыңды оқып жатыр. Құрылғының жылдамдығына қарай бірнеше минут кетуі мүмкін.');log.scrollTop=log.scrollHeight;
        const {prompt,prefix}=modelPrompt(person,docs,history,question);
        const stream=await llm.createCompletion({prompt,stream:true,
          stop:['<|im_end|>','<|im_start|>','\n\n'],temperature:.22,top_p:.85,repeat_penalty:1.14,
          cache_prompt:true,max_tokens:140,abortSignal:signal});
        let answer=prefix, finish;
        for await(const part of stream) {
          signal.throwIfAborted();
          const choice=part.choices?.[0];
          if(choice?.finish_reason) finish=choice.finish_reason;
          if(choice?.text) {
            if(answer===prefix) report('ЖИ жауап жазып жатыр…');
            answer+=choice.text;reply.textContent=answer;log.scrollTop=log.scrollHeight;
          }
        }
        signal.throwIfAborted();
        answer=tidyAnswer(answer,finish);
        const previous=history.at(-1);
        if(previous && previous.question!==question && previous.answer===answer) throw new Error('ЖИ алдыңғы жауапты қайталады. Қай ойын нақтылағың келетінін жазып көр.');
        reply.textContent=answer;reply.append(refRow(docs));
        history.push({question,answer,docs});if(history.length>12)history.shift();
        reward();report('Жауап дайын.');log.scrollTop=log.scrollHeight;
      } catch (error) {
        if (reply) {reply.remove();submitted.remove();if(!input.value)input.value=question;}
        if(signal.aborted) report('Тоқтатылды.');
        else report(/^[А-ЯӘҒҚҢӨҰҮҺІ]/u.test(error.message || '') ? error.message : 'ЖИ іске қосылмады. Жедел жадты босатып, жаңартылған браузерде қайта көр немесе GGUF файлын таңда.');
        if(!disposed && !signal.aborted) console.warn('SANA History · модель',String(error.message || error).slice(0,220));
      } finally {
        controller=null;
        if(!disposed) controls(false);
      }
    }
    controls(false);report(engine?'Модель дайын.':'Алғашқы сұхбат үшін модельді жүкте немесе сақталған GGUF файлын таңда.');
    form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q)run(q);};
    stop.onclick=()=>controller?.abort();
    load.onclick=()=>run('');
    picker.onchange=()=>{const f=picker.files[0];if(f)run('',f);picker.value='';};
    find('ask-person').onchange=e=>{location.hash='#ask/'+e.target.value;};
    root.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{input.value=examples[Number(b.dataset.example)];input.focus();});
    cancelView=()=>{disposed=true;controller?.abort();};
    return person.name+' · Сұхбат';
  }
  window.TARIH_INTERVIEW={render,dispose(){cancelView();}};
})();
