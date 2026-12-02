'use strict';

(() => {
  const pick = (kk,ru,en) => window.SANA_I18N?.pick(kk,ru,en) || kk;
  const language = () => window.SANA_I18N?.lang || 'kk';
  const providerKey = 'sana-interview-provider';
  let providerChoice;
  function selectedProvider() { if(providerChoice)return providerChoice;try { return localStorage.getItem(providerKey)==='gemini'?'gemini':'qolda'; } catch { return 'qolda'; } }
  const model = {
    size: 2075617856,
    file: 'Qolda-Q3_K_M.gguf',
    base: 'https://huggingface.co/issai/Qolda_GGUF/resolve/d59a178a52cb0abf68e6323037907d411a0763f6/Q3_K_M/',
    cacheKey: 'tarih-qolda-q3km-a1e32493.gguf'
  };
  const localAsset = filename => `assets/${filename}`;
  const assetUrl = file => new URL(localAsset(file), document.baseURI).href;
  const conversations = new Map();
  const drafts = new Map();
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
    if (!dir) throw new Error(pick('Браузер модельді сақтай алмады. Төмендегі сілтемеден GGUF файлын алып, «Модель файлын таңдау» арқылы аш.','Браузер не смог сохранить модель. Скачай GGUF по ссылке ниже и открой через «Выбрать файл модели».','The browser could not save the model. Download the GGUF below and open it with “Choose model file”.'));
    const response = await fetch(model.base + model.file + '?download=true', {signal, credentials:'omit'});
    if (!response.ok || !response.body) throw new Error(pick('Модель жүктелмеді. Интернетті тексер немесе GGUF файлын компьютерден таңда.','Модель не загрузилась. Проверь интернет или выбери GGUF на устройстве.','The model did not download. Check your connection or choose a GGUF file on your device.'));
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
        if (progress !== percent) { percent = progress; update(pick('Модель жүктелуде','Загрузка модели','Downloading model')+' · '+progress+'%'); }
      }
      if (length !== model.size) throw new Error(pick('Модель толық жүктелмеді. Қайта жүктеп көр.','Модель загрузилась не полностью. Попробуй ещё раз.','The model download is incomplete. Try again.'));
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
        update(pick('Сақталған модель ізделуде…','Поиск сохранённой модели…','Looking for the saved model…'));
        const dir = await storage();
        weights = navigator.locks
          ? await navigator.locks.request(model.cacheKey, {signal}, () => download(dir, signal, update))
          : await download(dir, signal, update);
      }
      if (weights.size !== model.size || await weights.slice(0,4).text() !== 'GGUF')
        throw new Error(pick('Мұнда Qolda-Q3_K_M.gguf файлы қажет. Үлгіге сілтеме төменде берілген.','Нужен файл Qolda-Q3_K_M.gguf. Ссылка приведена ниже.','Select Qolda-Q3_K_M.gguf. The download link is below.'));
      signal.throwIfAborted();
      update(pick('Модель құрылғының жадына жүктелуде…','Загрузка модели в память устройства…','Loading the model into device memory…'));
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
          update(pick('Модель процессорда іске қосылуда…','Запуск модели на процессоре…','Starting the model on the CPU…'));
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
    const prefix=example?pick('Мысалы,','Например,','For example,'):pick('Мен','Я','I');
    const last=history.at(-1);
    const previous=last ? '\nБұған дейін оқушы былай сұрады: '+last.question.slice(0,160)+
      '\nАлдыңғы жауаптың тірек сөздері: '+[...new Set(last.answer.toLocaleLowerCase('kk').match(/[\p{L}]{4,}/gu)||[])].slice(0,16).join(', ') : '';
    const task=example?' Give a NEW simple example from a student’s everyday life that illustrates the idea. It is a hypothetical example, not an event in your biography.':
      ' Answer the latest question directly. Use the notes for historical facts. You may explain ideas in your own words. If unsure, say so.';
    const system = 'You are an educational historical reconstruction of '+person.name+' ('+person.role+', '+person.period+'). Speak as this person in natural '+({kk:'Kazakh',ru:'Russian',en:'English'}[language()])+'. Write one or two short sentences. Your words are not authentic quotes. Do not invent historical facts or claim knowledge of events after your lifetime.'+task+'\nӨмірбаян: '+facts+(extra?'\nҚосымша дерек: '+extra:'')+previous;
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
      if(phrases.has(phrase)) throw new Error(pick('ЖИ жауабында бір ой қайталанды. Сұрақты қысқаша қойып көр.','В ответе повторяется одна мысль. Попробуй задать вопрос короче.','The answer repeats itself. Try a shorter question.'));
      phrases.add(phrase);
    }
    if(answer.length<8) throw new Error(pick('Жауапты нақтылау қажет. Қысқаша сұрап көр немесе өмірбаяндағы дереккөзді аш.','Ответ не удалось сформировать. Уточни вопрос или открой источник в биографии.','The model could not form an answer. Clarify your question or open the biography source.'));
    return answer;
  }
  function render(person, ctx) {
    cancelView();
    const {esc,ic,crumbs,state,save} = ctx;
    const atlas = window.TARIH_ATLAS;
    const root = document.getElementById('main');
    const provider = selectedProvider();
    const historyKey = provider+':'+person.id;
    const history = conversations.get(historyKey) || [];
    conversations.set(historyKey,history);
    const options = atlas.eras.map((era,i)=>`<optgroup label="${esc(era.short)}">${atlas.people.filter(p=>p.era===i).map(p=>`<option value="${p.id}" ${p.id===person.id?'selected':''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
    const examples = person.id==='abai'?
      [pick('Қара сөздеріңде қандай қасиеттерді дәріптедің?','Какие качества ты ценил в «Словах назидания»?','What qualities did you value in the Book of Words?'),pick('Оқушыға еңбектің мәнін қалай түсіндірер едің?','Как бы ты объяснил ученику значение труда?','How would you explain the value of work to a student?')]:
      [pick('Өзіңді таныстырып берші.','Расскажи о себе.','Tell me about yourself.'),pick('Заманыңда қандай ісіңмен танылдың?','Чем ты был известен в своё время?','What were you known for in your time?')];
    const modelUrl = model.base + model.file + '?download=true';
    const title=pick('Тұлғамен сұхбат','Диалог с исторической личностью','A conversation across time');
    root.innerHTML = `<div class="shell inner ask-page interview">${crumbs([[title]])}
      <h1 class="page-title">${title}</h1><p class="ask-intro">${pick('Сұрағыңды өз сөзіңмен қой. ЖИ тұлғаның атынан жауап құрастырады. Бұл — тарихи дерекке сүйенген оқу диалогі.','Задавай вопросы своими словами. ИИ составляет ответ от лица исторического персонажа, опираясь на материалы сайта.','Ask in your own words. AI composes a reply in the voice of a historical figure using the site materials.')}</p>
      <p class="interview-reconstruction">${pick('Оқу реконструкциясы · Жауаптар тұлғаның шынайы дәйексөздері емес.','Учебная реконструкция · Ответы не являются подлинными цитатами.','Educational reconstruction · Replies are not authentic quotations.')}</p>
      <div class="ask-layout"><aside class="ask-side"><label class="ask-pick"><span>${pick('Сұхбаттас','Собеседник','Historical figure')}</span><select id="ask-person">${options}</select></label>
      <fieldset class="interview-provider"><legend>${pick('ЖИ таңдау','Выбор ИИ','Choose your AI')}</legend>
        <label class="interview-provider-card ${provider==='qolda'?'selected':''}"><input type="radio" name="interview-provider" value="qolda" ${provider==='qolda'?'checked':''}><span><strong>Qolda</strong><small>${pick('Осы құрылғыда','На устройстве','On this device')}</small></span><span class="interview-provider-icon">${ic('box')}</span></label>
        <label class="interview-provider-card ${provider==='gemini'?'selected':''}"><input type="radio" name="interview-provider" value="gemini" ${provider==='gemini'?'checked':''}><span><strong>Gemini</strong><small>${pick('Онлайн','Онлайн','Online')}</small></span><span class="interview-provider-icon">${ic('spark')}</span></label>
      </fieldset>
      <a class="text-link" href="#ask/library">${ic('book')} ${pick('Атлас деректерінен іздеу','Поиск по материалам атласа','Search the atlas materials')}</a>
      <details class="interview-model" ${engine?'':'open'} ${provider==='gemini'?'hidden':''}><summary>${pick('Qolda моделі','Модель Qolda','Qolda model')}</summary>
        <p>${pick('Назарбаев Университетінің ISSAI институты әзірлеген Qolda сұрақтарды осы құрылғыда өңдейді. Алғашқы жүктеу көлемі — 2,08 ГБ. Браузерде сақталған соң модель интернетсіз іске қосылады.','Qolda, разработанная институтом ISSAI Назарбаев Университета, обрабатывает вопросы на устройстве. Первая загрузка — 2,08 ГБ. После сохранения модель может работать без интернета.','Qolda, developed by Nazarbayev University’s ISSAI, processes questions on your device. The first download is 2.08 GB. Once saved, the model can run offline.')}</p>
        <button class="outline-btn" id="ask-load" type="button">${pick('Модельді іске қосу','Запустить модель','Start model')}</button>
        <label class="interview-local">${pick('Модель файлын таңдау','Выбрать файл модели','Choose model file')}<input type="file" id="ask-model-file" accept=".gguf"></label>
        <a class="text-link" href="${modelUrl}" target="_blank" rel="noopener">${pick('GGUF файлын алу','Скачать GGUF','Download GGUF')}</a></details>
      <div class="interview-cloud-note" ${provider!=='gemini'?'hidden':''}><strong>${pick('Құрылғыға модель жүктелмейді','Без загрузки модели на устройство','No model download needed')}</strong><p>${pick('Сұрағың, осы Gemini сұхбатының соңғы хабарлары және тұлға туралы деректер Google қызметіне жіберіледі. Qolda сұхбаты жіберілмейді.','Твой вопрос, последние сообщения этого диалога Gemini и сведения о персонаже отправляются в сервис Google. Диалог Qolda не передаётся.','Your question, recent messages from this Gemini conversation and character notes are sent to Google. Your Qolda conversation is not sent.')}</p><p id="ask-cloud-status" role="status">${pick('Қолжетімділігі тексерілуде…','Проверяем доступность…','Checking availability…')}</p></div></aside>
      <section class="ask-chat" aria-label="${title}"><div class="ask-persona"><span class="ask-avatar">${atlas.imageOrSeal(person,ctx,true)}</span><div><h2>${esc(person.name)}</h2><p>${esc(person.role)} · ${esc(person.period)}</p><a class="text-link" href="#person/${person.id}">${pick('Өмірбаяны мен дереккөзі','Биография и источник','Biography and source')}</a></div></div>
      <div class="ask-log" id="ask-log" data-i18n-skip aria-label="${pick('Хабарламалар','Сообщения','Messages')}" aria-live="polite"></div><div class="ask-suggest">${examples.map((s,i)=>`<button class="chip" type="button" data-example="${i}">${esc(s)}</button>`).join('')}</div>
      <form class="ask-form" id="ask-form"><input id="ask-input" data-i18n-skip aria-label="${pick('Сұрағың','Твой вопрос','Your question')}" maxlength="400" autocomplete="off" required placeholder="${pick('Сұрағыңды жаз…','Напиши свой вопрос…','Write your question…')}"><button class="btn" type="submit"></button></form>
      <div class="interview-state"><span role="status" id="ask-status"></span><button type="button" class="text-link" id="ask-stop" hidden>${pick('Тоқтату','Остановить','Stop')}</button></div></section></div></div>`;
    const find = id => root.querySelector('#'+id);
    const log = find('ask-log'), input=find('ask-input'), form=find('ask-form'), status=find('ask-status'), stop=find('ask-stop'), load=find('ask-load'), picker=find('ask-model-file');
    const send=form.querySelector('button');
    const statusController=new AbortController();
    let controller=null, disposed=false, cloudReady=false, activeQuestion='';
    input.value=drafts.get(historyKey)||'';
    function bubble(role, text) {
      const el=document.createElement('div'); el.className='msg '+role; el.textContent=text; log.append(el); return el;
    }
    function refRow(docs) {
      const box=document.createElement('div');box.className='ask-source';
      for (const [url, label] of new Map(docs.filter(d=>/^https?:\/\//i.test(d.source?.url || '')).map(d=>[d.source.url,d.source.label || d.title]))) {
        const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=label;box.append(link);
      }
      return box;
    }
    function display(item) { bubble('user',item.question); bubble('bot',item.answer).append(refRow(item.docs)); }
    history.forEach(display);
    function controls(busy) {
      send.disabled=busy || (provider==='gemini'&&!cloudReady);load.disabled=busy || !!engine;picker.disabled=busy || !!engine;stop.hidden=!busy;
      root.querySelectorAll('[name="interview-provider"]').forEach(radio=>{radio.disabled=busy;});
      send.textContent=provider==='gemini'||engine?pick('Сұрау','Спросить','Ask'):pick('Жүктеп, жауап алу','Загрузить и спросить','Download and ask');
    }
    function report(text) { if (!disposed) status.textContent=text; }
    function reward() {
      state.askedPeople=Array.isArray(state.askedPeople)?state.askedPeople:[];
      if (state.askedPeople.includes(person.id)) return;
      state.askedPeople.push(person.id);
      if(state.mats) state.mats.linen=(Number(state.mats.linen)||0)+1;
      save();bubble('reward',pick('Алғашқы сұхбатың үшін 1 бірлік кенеп алдың.','За первый диалог ты получил 1 единицу полотна.','You earned 1 unit of linen for your first conversation.'));
    }
    function onlineError(code) {
      const messages={
        not_configured:['Gemini әлі қосылмаған. Qolda режимін таңдауға болады.','Gemini ещё не подключён. Можно выбрать Qolda.','Gemini has not been connected yet. You can choose Qolda.'],
        rate_limited:['Сұрау шегіне жеттің. Бір минуттан кейін қайталап көр.','Достигнут лимит запросов. Попробуй через минуту.','You reached the request limit. Try again in a minute.'],
        provider_busy:['Gemini уақытша бос емес. Бір минуттан кейін қайталап көр.','Gemini временно перегружен. Попробуй через минуту.','Gemini is temporarily busy. Try again in a minute.'],
        provider_configuration:['Gemini баптауларын сайт иесі тексеруі керек. Qolda қолжетімді.','Владельцу сайта нужно проверить настройки Gemini. Qolda остаётся доступной.','The site owner needs to check the Gemini settings. Qolda is still available.'],
        incomplete_answer:['Gemini жауабы аяқталмады. Сұрақты қысқартып, қайталап көр.','Gemini не завершил ответ. Попробуй задать вопрос короче.','Gemini did not finish its answer. Try a shorter question.'],
        request_timeout:['Gemini жауабын күту уақыты аяқталды. Қайта сұрап көр.','Время ожидания Gemini истекло. Попробуй ещё раз.','Gemini took too long to respond. Please try again.']
      };
      return pick(...(messages[code]||['Жауап алынбады. Интернетті тексеріп, қайталап көр.','Не удалось получить ответ. Проверь интернет и попробуй ещё раз.','Could not get an answer. Check your connection and try again.']));
    }
    async function online(question, signal) {
      const response=await fetch('/api/ai/interview',{method:'POST',credentials:'same-origin',signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({personId:person.id,question,language:language(),history:history.slice(-4).map(turn=>({question:turn.question.slice(0,400),answer:turn.answer.slice(0,1600)}))})});
      let data;
      try { data=await response.json(); } catch { throw new Error(onlineError('provider_unavailable')); }
      if(!response.ok) throw new Error(onlineError(data.error));
      if(typeof data.answer!=='string'||!data.answer.trim()) throw new Error(onlineError('empty_answer'));
      return {answer:data.answer,docs:(Array.isArray(data.sources)?data.sources:[]).map(source=>({title:source.title,source:{url:source.url,label:source.title}}))};
    }
    async function run(question, file) {
      if (controller || (provider==='gemini'&&!cloudReady)) return;
      activeQuestion=question;
      controller=new AbortController();
      const {signal}=controller;
      controls(true);
      let reply, submitted;
      try {
        const llm=provider==='qolda'?await enable(file,signal,report):null;
        signal.throwIfAborted();
        if (!question) { report(pick('Модель дайын. Сұрағыңды қоя бер.','Модель готова. Задавай вопрос.','The model is ready. Ask your question.')); return; }
        let docs=sources(person,question,history.at(-1)?.docs);
        submitted=bubble('user',question);
        reply=bubble('bot','…');
        input.value='';
        report(provider==='gemini'?pick('Gemini жауап дайындап жатыр…','Gemini готовит ответ…','Gemini is preparing a reply…'):pick('ЖИ сұрағыңды оқып жатыр. Құрылғының жылдамдығына қарай бірнеше минут кетуі мүмкін.','ИИ обрабатывает вопрос. В зависимости от устройства это может занять несколько минут.','AI is processing your question. Depending on your device, this may take a few minutes.'));
        log.scrollTop=log.scrollHeight;
        let answer;
        if(provider==='gemini') {
          const result=await online(question,signal);answer=result.answer;docs=result.docs;
        } else {
          const {prompt,prefix}=modelPrompt(person,docs,history,question);
          const stream=await llm.createCompletion({prompt,stream:true,
            stop:['<|im_end|>','<|im_start|>','\n\n'],temperature:.22,top_p:.85,repeat_penalty:1.14,
            cache_prompt:true,max_tokens:140,abortSignal:signal});
          answer=prefix;let finish;
          for await(const part of stream) {
            signal.throwIfAborted();
            const choice=part.choices?.[0];
            if(choice?.finish_reason) finish=choice.finish_reason;
            if(choice?.text) {
              if(answer===prefix) report(pick('ЖИ жауап жазып жатыр…','ИИ пишет ответ…','AI is writing a reply…'));
              answer+=choice.text;reply.textContent=answer;log.scrollTop=log.scrollHeight;
            }
          }
          answer=tidyAnswer(answer,finish);
        }
        signal.throwIfAborted();
        const previous=history.at(-1);
        if(previous && previous.question!==question && previous.answer===answer) throw new Error(pick('ЖИ алдыңғы жауапты қайталады. Қай ойын нақтылағың келетінін жазып көр.','ИИ повторил предыдущий ответ. Уточни, о чём хочешь узнать.','AI repeated its previous answer. Clarify what you want to know.'));
        reply.textContent=answer;reply.append(refRow(docs));
        history.push({question,answer,docs});if(history.length>12)history.shift();
        activeQuestion='';
        reward();report(pick('Жауап дайын.','Ответ готов.','The reply is ready.'));log.scrollTop=log.scrollHeight;
      } catch (error) {
        if (reply) {reply.remove();submitted.remove();if(!input.value)input.value=question;}
        if(signal.aborted) report(pick('Тоқтатылды.','Остановлено.','Stopped.'));
        else if(provider==='gemini') report(error instanceof TypeError?onlineError('provider_unavailable'):error.message);
        else report(error.message || pick('ЖИ іске қосылмады. GGUF файлын таңда немесе қайта көр.','Не удалось запустить ИИ. Выбери файл GGUF или попробуй ещё раз.','Could not start the AI. Choose a GGUF file or try again.'));
      } finally {
        controller=null;
        if(!disposed) controls(false);
      }
    }
    function rerender() { const draft=input.value; document.title=render(person,ctx)+' · SANA History'; root.querySelector('#ask-input').value=draft; }
    controls(false);
    report(provider==='gemini'?pick('Gemini қолжетімділігі тексерілуде…','Проверяем доступность Gemini…','Checking Gemini availability…'):engine?pick('Модель дайын.','Модель готова.','The model is ready.'):pick('Алғашқы сұхбат үшін модельді жүкте немесе сақталған GGUF файлын таңда.','Для первого диалога загрузи модель или выбери сохранённый GGUF.','For your first conversation, download the model or choose a saved GGUF file.'));
    if(provider==='gemini') {
      fetch('/api/ai/status',{signal:statusController.signal,cache:'no-store'}).then(async response=>{
        if(!response.ok) throw new Error('unavailable');
        const data=await response.json();if(disposed)return;
        cloudReady=data.configured===true;
        const message=cloudReady?pick('Gemini дайын. Сұрағыңды қоя бер.','Gemini готов. Можно задать вопрос.','Gemini is ready. You can ask a question.'):onlineError('not_configured');
        find('ask-cloud-status').textContent=message;report(message);controls(false);
      }).catch(()=>{if(!disposed){const message=onlineError('not_configured');find('ask-cloud-status').textContent=message;report(message);controls(false);}});
    }
    form.onsubmit=e=>{e.preventDefault();const q=input.value.trim();if(q)run(q);};
    stop.onclick=()=>controller?.abort();
    load.onclick=()=>run('');
    picker.onchange=()=>{const f=picker.files[0];if(f)run('',f);picker.value='';};
    root.querySelectorAll('[name="interview-provider"]').forEach(radio=>radio.onchange=()=>{providerChoice=radio.value;try{localStorage.setItem(providerKey,radio.value);}catch{}rerender();});
    find('ask-person').onchange=e=>{location.hash='#ask/'+e.target.value;};
    root.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{input.value=examples[Number(b.dataset.example)];input.focus();});
    cancelView=()=>{drafts.set(historyKey,input.value||activeQuestion);disposed=true;controller?.abort();statusController.abort();};
    return person.name+' · '+pick('Сұхбат','Диалог','Conversation');
  }
  window.TARIH_INTERVIEW={render,dispose(){cancelView();}};
})();
