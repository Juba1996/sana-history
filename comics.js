'use strict';
(() => {
  const pick=(kk,ru,en)=>window.SANA_I18N?.pick(kk,ru,en)||kk;
  const lang=()=>window.SANA_I18N?.lang||document.documentElement.lang||'kk';
  const title=()=>pick('Хандықтың құрылуы','Рождение ханства','Birth of the Kazakh Khanate');
  const localized=value=>value?.[lang()]||value?.kk||value?.ru||value?.en||'';
  const MAX=20*1024*1024;
  // Keep one unsaved editor form across route/language rerenders in this tab.
  // Files stay in memory only; a full reload still uses the browser's leave warning.
  let pendingDraft=null;
  const errors={
    unauthorized:['Редактор ретінде кіріңіз.','Войдите как редактор.','Sign in as editor.'],
    invalid_credentials:['Кілт дұрыс емес.','Неверный ключ редактора.','Incorrect editor key.'],
    not_configured:['Жүктеу әлі қосылмаған.','Загрузка выпусков ещё не подключена.','Issue uploads are not connected yet.'],
    too_large:['Бір файл 20 МБ-тан аспауы керек.','Размер каждого файла — не более 20 МБ.','Each file must be 20 MB or smaller.'],
    unsupported_file:['PNG, JPEG, WebP немесе PDF таңдаңыз.','Выберите PNG, JPEG, WebP или PDF.','Choose PNG, JPEG, WebP or PDF.'],
    invalid_issue:['Атауды және шығарылым беттерін тексеріңіз.','Проверьте название и страницы выпуска.','Check the title and issue pages.'],
    pdf_must_be_only_file:['Бір PDF немесе сурет беттерін таңдаңыз.','Выберите один PDF либо страницы-изображения.','Choose one PDF or a set of image pages.'],
    storage_full:['Браузерде орын жетпеді. Файлдарды кішірейтіп көріңіз.','В браузере не хватило места. Попробуйте уменьшить файлы.','The browser ran out of space. Try smaller files.'],
    no_storage:['Бұл браузер файлдарды сақтай алмайды.','Этот браузер не может сохранять файлы.','This browser cannot store files.'],
    edit_conflict:['Шығарылым басқа терезеде өзгертілген. Бетті жаңартыңыз.','Выпуск изменён в другом окне. Обновите страницу.','This issue changed in another window. Reload the page.']
  };
  // Without a server, issues are kept in this browser (IndexedDB): pages are stored as Blobs.
  const local={
    db:null,
    open(){
      if(this.db)return this.db;
      this.db=new Promise((resolve,reject)=>{
        if(!window.indexedDB){reject(new Error('no_storage'));return;}
        const request=indexedDB.open('sana-comics',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('issues',{keyPath:'number'});
        request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      this.db.catch(()=>{this.db=null;});
      return this.db;
    },
    async run(mode,work){const db=await this.open();return new Promise((resolve,reject)=>{const tx=db.transaction('issues',mode),req=work(tx.objectStore('issues'));tx.oncomplete=()=>resolve(req?.result);tx.onerror=tx.onabort=()=>reject(tx.error||new Error('storage_full'));});},
    all(){return this.run('readonly',store=>store.getAll()).then(list=>(list||[]).map(issue=>({...issue,local:true})));},
    put(issue){const copy={...issue};delete copy.local;return this.run('readwrite',store=>store.put(copy));},
    remove(number){return this.run('readwrite',store=>store.delete(number));}
  };
  const message=error=>errors[error.message]?pick(...errors[error.message]):pick('Сақтау орындалмады. Байланысты тексеріп, қайталаңыз.','Операция не завершена. Проверьте соединение и повторите.','The operation did not finish. Check your connection and retry.');
  /* the editor's button is for the site owner; a local copy without sign-in is the owner's too */
  const owner=()=>Boolean(window.SANA_AUTH?.user?.admin||window.SANA_AUTH?.known&&!window.SANA_AUTH.enabled);
  /* The menu shows comics only when there is something to read: asked once a visit, kept as «comics-ready» for app.js. */
  const mark=count=>{try{localStorage.setItem('comics-ready',count?'1':'0');}catch{}};
  async function check(){
    try{if(sessionStorage.getItem('comics-asked'))return;sessionStorage.setItem('comics-asked','1');}catch{return;}
    try{const r=await fetch('/api/comics',{cache:'no-store'});if(r.ok)mark(((await r.json()).issues||[]).length);}catch{}
  }
  setTimeout(check,4000);
  function render(id,ctx,admin=false){
    const {esc,crumbs}=ctx,root=document.getElementById('main'),controller=new AbortController();
    const urls=new Set();let closed=false,localMode=false,issues=[],current=null,selected=[],cover=null,busy=false,dirty=false,editingNumber=1,expectedRevision=null;
    const $=selector=>root.querySelector(selector);
    const on=(element,event,handler)=>element?.addEventListener(event,handler,{signal:controller.signal});
    const notify=text=>{const box=$('[data-comic-status]');if(box)box.textContent=text;};
    async function api(path,options={}){
      const response=await fetch(path,{credentials:'same-origin',signal:controller.signal,...options});
      let result;try{result=await response.json();}catch{throw new Error('network_error');}
      if(!response.ok)throw new Error(result.error||'network_error');return result;
    }
    function page(content){if(closed)return;root.innerHTML=`<div class="shell inner comics-page">${crumbs([[pick('Комикстер','Комиксы','Comics'),'#comics']])}${content}<p class="comics-status" role="status" aria-live="polite" data-comic-status></p></div>`;}
    function smallTitle(){return `<div class="comics-eyebrow">SANA STORIES</div><h1 class="page-title">${esc(title())}</h1>`;}
    function releaseUrls(){for(const url of urls)URL.revokeObjectURL(url);urls.clear();}
    function rememberDraft(){
      const form=$('[data-editor]');if(!admin||!form||(!dirty&&!busy))return;
      const clone=item=>{const copy={...item};delete copy.localUrl;return copy;};
      const values={title:{},synopsis:{},notes:{}};
      for(const key of Object.keys(values))for(const code of ['kk','ru','en'])values[key][code]=form.elements[`${key}_${code}`]?.value||'';
      pendingDraft={number:editingNumber,revision:expectedRevision,selected:selected.map(clone),cover:cover?clone(cover):null,...values};
    }
    function fileUrl(file){if(!file.localUrl){file.localUrl=URL.createObjectURL(file.file||file.blob);urls.add(file.localUrl);}return file.localUrl;}
    function safeUrl(file){return file.file||file.blob?fileUrl(file):/^\/api\/comics\/media\/[a-f0-9-]{36}\.(png|jpg|webp|pdf)$/.test(file.url||'')?file.url:'';}
    function thumb(file,alt='',previewPdf=false){const url=safeUrl(file);return file.type==='application/pdf'?(previewPdf?`<a class="comics-pdf" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(pick('PDF қарау','Предпросмотр PDF','Preview PDF'))}">PDF</a>`:`<span class="comics-pdf">PDF</span>`):`<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy">`;}
    function catalogue(){
      mark(issues.length);
      if(!issues.length&&!owner()){
        page(`<section class="comics-hero">${smallTitle()}<p>${pick('Алғашқы шығарылымдар дайындалып жатыр. Дайын болғанда осы жерде және мәзірде пайда болады.','Первые выпуски ещё рисуются. Когда они будут готовы, появятся здесь и в меню.','The first issues are still being drawn. They will appear here and in the menu when they are ready.')}</p><div class="comics-hero-meta"><a class="btn" href="#library">${pick('Кітапхана','Библиотека','Library')}</a></div></section>`);
        return;
      }
      const map=new Map(issues.map(issue=>[issue.number,issue]));
      page(`<section class="comics-hero">${smallTitle()}<p>${pick('Қазақ хандығының қалыптасуы туралы суретті хикая. Он бес шығарылым — бір тарихи сапар.','Графическая история становления Казахского ханства. Пятнадцать выпусков — одно путешествие в прошлое.','A graphic story of the formation of the Kazakh Khanate. Fifteen issues, one journey into the past.')}</p><div class="comics-hero-meta"><span>${issues.length} / 15 ${pick('шығарылым қолжетімді','выпусков доступно','issues available')}</span>${owner()?`<a class="outline-btn" href="#comics-admin">${pick('Комикс қосу','Добавить комикс','Add a comic')}</a>`:''}</div></section>
        <p class="comics-context">${pick('Көркем тарихи реконструкция. Деректер мен авторлық көріністер әр шығарылымның түсіндірмесінде ажыратылады.','Художественная историческая реконструкция. Факты и авторские сцены поясняются в примечаниях к каждому выпуску.','An artistic historical reconstruction. Facts and imagined scenes are distinguished in each issue’s notes.')}</p>
        <div class="comics-grid">${Array.from({length:15},(_,i)=>{
          const n=i+1,issue=map.get(n),name=issue?localized(issue.title):pick('Әзірге жүктелмеген','Пока не загружен','Not uploaded yet');
          const body=`<div class="comics-cover">${issue?thumb(issue.cover||issue.pages[0],name):'<span class="comics-cover-symbol" aria-hidden="true">✦</span>'}<span class="comics-number">${String(n).padStart(2,'0')}</span>${!issue?`<span class="comics-await">${pick('Жақында','Скоро','Coming soon')}</span>`:''}</div><div class="comics-card-text"><span>${pick('Шығарылым','Выпуск','Issue')} ${n}${issue?.local?` · ${pick('осы құрылғыда','на этом устройстве','on this device')}`:''}</span><h2>${esc(name)}</h2>${issue?`<p>${esc(localized(issue.synopsis))}</p><b>${pick('Оқу','Читать','Read')}</b>`:''}</div>`;
          return issue?`<a class="comics-card" href="#comics/${n}">${body}</a>`:`<article class="comics-card comics-pending">${body}</article>`;
        }).join('')}</div><div class="comics-continuation"><span aria-hidden="true">✦</span><h2>${pick('Жалғасы дайындалып жатыр','Продолжение готовится','More chapters are in the making')}</h2><p>${pick('Жаңа шығарылымдар дайын болғанда осы жерде пайда болады.','Новые выпуски появятся здесь по мере готовности.','New issues will appear here when they are ready.')}</p></div>`);
    }
    function reader(issue){
      let index=0,zoom=false;
      try{index=Math.min(issue.pages.length-1,Math.max(0,Number(localStorage.getItem(`sana-comic-${issue.number}`))||0));}catch{}
      const pdf=issue.pages[0].type==='application/pdf';
      page(`<div class="comics-reader-head"><div><div class="comics-eyebrow">${pick('Шығарылым','Выпуск','Issue')} ${issue.number}</div><h1>${esc(localized(issue.title))}</h1><p>${esc(localized(issue.synopsis))}</p></div><a class="outline-btn" href="#comics">${pick('Барлық шығарылымдар','Все выпуски','All issues')}</a></div>
        ${pdf?`<div class="comics-pdf-reader"><p>${pick('PDF шығарылымын жаңа терезеде ашыңыз.','Откройте PDF-выпуск в новой вкладке.','Open this PDF issue in a new tab.')}</p><a class="btn" href="${esc(safeUrl(issue.pages[0]))}" target="_blank" rel="noopener">${pick('PDF оқу','Читать PDF','Read PDF')}</a></div>`:`<div class="comics-reader-tools"><button class="outline-btn" data-prev>${pick('Алдыңғы бет','Предыдущая','Previous')}</button><span aria-live="polite" data-page-count></span><button class="outline-btn" data-next>${pick('Келесі бет','Следующая','Next')}</button><button class="outline-btn" data-zoom aria-pressed="false">${pick('Үлкейту','Увеличить','Zoom')}</button></div><div class="comics-page-image" data-page-image><img data-reader-image alt=""></div>`}
        <aside class="comics-notes"><h2>${pick('Тарихи түсіндірме','Историческое примечание','Historical notes')}</h2><p>${esc(localized(issue.notes)||pick('Автордың түсіндірмесі әзірге қосылмаған.','Авторское примечание пока не добавлено.','The author has not added notes yet.'))}</p></aside>`);
      if(!pdf){
        function show(){const image=$('[data-reader-image]');image.src=safeUrl(issue.pages[index]);image.alt=`${localized(issue.title)} — ${pick('бет','страница','page')} ${index+1}`;$('[data-page-count]').textContent=`${index+1} / ${issue.pages.length}`;$('[data-prev]').disabled=index===0;$('[data-next]').disabled=index===issue.pages.length-1;try{localStorage.setItem(`sana-comic-${issue.number}`,String(index));}catch{}}
        function change(delta){const next=Math.max(0,Math.min(issue.pages.length-1,index+delta));if(next!==index){index=next;show();$('[data-page-image]').scrollIntoView({block:'start'});}}
        on($('[data-prev]'),'click',()=>change(-1));on($('[data-next]'),'click',()=>change(1));
        on($('[data-zoom]'),'click',()=>{zoom=!zoom;$('[data-page-image]').classList.toggle('comics-zoom',zoom);$('[data-zoom]').setAttribute('aria-pressed',String(zoom));});
        on(document,'keydown',event=>{if(/input|textarea|select/i.test(event.target.tagName))return;if(event.key==='ArrowLeft'){event.preventDefault();change(-1);}if(event.key==='ArrowRight'){event.preventDefault();change(1);}});show();
      }
    }
    function login(configured){
      page(`${smallTitle()}<section class="comics-admin-intro"><h2>${pick('Комикстер редакторы','Редактор комиксов','Comics editor')}</h2><p>${pick('Бұл бөлім сайт иесіне арналған. Жүктелген шығарылымдар жарияланғаннан кейін барлық оқырманға көрінеді.','Этот раздел предназначен владельцу сайта. После публикации выпуски будут доступны всем читателям.','This area is for the site owner. Published issues will be available to every reader.')}</p>${configured?`<form data-login><label>${pick('Редактор кілті','Ключ редактора','Editor key')}<input type="password" name="token" required autocomplete="current-password" maxlength="1024"></label><button class="btn" type="submit">${pick('Кіру','Войти','Sign in')}</button></form>`:`<div class="comics-notice">${pick('Файл жүктеу әлі қосылмаған. Сайт иесі сақтау орнын қосқаннан кейін мұнда шығарылымдарды кодсыз жариялауға болады.','Загрузка файлов ещё не подключена. После подключения хранилища владелец сможет публиковать здесь выпуски без кода.','File uploads are not connected yet. Once storage is connected, the owner can publish issues here without code.')}</div>`}<a class="text-link" href="#comics">${pick('Кітапханаға оралу','Вернуться в библиотеку','Back to library')}</a></section>`);
      on($('[data-login]'),'submit',async event=>{event.preventDefault();const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;try{await api('/api/comics/session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:form.elements.token.value})});form.reset();await loadAdmin();}catch(e){notify(message(e));button.disabled=false;}});
    }
    function preview(){
      const node=$('[data-preview]');if(!node)return;
      node.innerHTML=`<div class="comics-preview-title"><h3>${pick('Жариялау алдындағы қарау','Предпросмотр перед публикацией','Preview before publishing')}</h3><span>${selected.length} ${pick('файл','файлов','files')}</span></div>${cover?`<div class="comics-cover-preview">${thumb(cover,pick('Мұқаба','Обложка','Cover'))}<button type="button" class="text-link" data-remove-cover>${pick('Мұқабаны алып тастау','Убрать обложку','Remove cover')}</button></div>`:''}<ol class="comics-preview-pages">${selected.map((file,i)=>`<li>${thumb(file,`${i+1}`,true)}<div><b>${i+1}. ${esc(file.name)}</b><span>${(file.bytes/1024/1024).toFixed(1)} MB</span><div class="comics-order"><button type="button" class="outline-btn" data-up="${i}" ${i===0?'disabled':''}>${pick('Жоғары','Выше','Up')}</button><button type="button" class="outline-btn" data-down="${i}" ${i===selected.length-1?'disabled':''}>${pick('Төмен','Ниже','Down')}</button><button type="button" class="text-link" data-remove="${i}">${pick('Алып тастау','Убрать','Remove')}</button></div></div></li>`).join('')}</ol>${!selected.length?`<p class="comics-empty-preview">${pick('Беттерді таңдаңыз: олар осы жерде ретімен көрсетіледі.','Выберите страницы: они появятся здесь в порядке чтения.','Choose pages to preview them in reading order.')}</p>`:''}`;
      for(const button of node.querySelectorAll('[data-up],[data-down],[data-remove]'))on(button,'click',()=>{const i=Number(button.dataset.up??button.dataset.down??button.dataset.remove);if(button.hasAttribute('data-remove'))selected.splice(i,1);else{const other=i+(button.hasAttribute('data-up')?-1:1);[selected[i],selected[other]]=[selected[other],selected[i]];}dirty=true;preview();});
      on(node.querySelector('[data-remove-cover]'),'click',()=>{cover=null;dirty=true;preview();});
    }
    function choose(files,isCover){
      const list=[...files];if(!list.length)return;
      const allowed=isCover?['image/png','image/jpeg','image/webp']:['image/png','image/jpeg','image/webp','application/pdf'];
      if(list.some(f=>!allowed.includes(f.type))){notify(message(new Error('unsupported_file')));return;}
      if(list.some(f=>f.size>MAX)){notify(message(new Error('too_large')));return;}
      if(!isCover&&(list.length>100||(list.some(f=>f.type==='application/pdf')&&list.length!==1))){notify(message(new Error('pdf_must_be_only_file')));return;}
      const mapped=list.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).map(file=>({file,name:file.name,type:file.type,bytes:file.size}));
      if(isCover)cover=mapped[0];else selected=mapped;dirty=true;preview();notify('');
    }
    function editor(number=1){
      releaseUrls();editingNumber=number;current=issues.find(i=>i.number===number)||null;expectedRevision=current?.revision||current?.updatedAt||null;selected=current?current.pages.map(p=>({...p})):[];cover=current?.cover?{...current.cover}:null;dirty=false;
      const restored=pendingDraft?.number===number?pendingDraft:null;
      if(restored){current={...(current||{}),title:restored.title,synopsis:restored.synopsis,notes:restored.notes};expectedRevision=restored.revision;selected=restored.selected.map(item=>({...item}));cover=restored.cover?{...restored.cover}:null;dirty=true;}
      page(`${smallTitle()}<div class="comics-admin-top"><p>${pick('Жүктеу · қарау · жариялау','Загрузка · предпросмотр · публикация','Upload · preview · publish')}</p>${localMode?`<a class="outline-btn" href="#comics">${pick('Кітапханаға оралу','Вернуться в библиотеку','Back to library')}</a>`:`<button class="outline-btn" data-logout>${pick('Шығу','Выйти','Sign out')}</button>`}</div>${localMode?`<div class="comics-notice comics-local-note">${pick('Комикстер осы браузерде сақталады: интернетсіз де ашылады, бірақ басқа құрылғыларда көрінбейді. Жарияланған шығарылым осы құрылғыдағы кітапханада пайда болады.','Комиксы сохраняются в этом браузере: открываются даже без интернета, но не видны на других устройствах. Опубликованный выпуск появится в библиотеке на этом устройстве.','Comics are saved in this browser: they open offline but are not visible on other devices. A published issue appears in the library on this device.')}</div>`:''}<form data-editor class="comics-editor"><fieldset><legend>${pick('Шығарылым мәліметтері','Информация о выпуске','Issue information')}</legend><label>${pick('Шығарылым нөмірі','Номер выпуска','Issue number')}<select name="number">${Array.from({length:15},(_,i)=>`<option value="${i+1}"${number===i+1?' selected':''}>${i+1}${issues.find(issue=>issue.number===i+1)?' · '+(issues.find(issue=>issue.number===i+1).status==='published'?pick('жарияланған','опубликован','published'):pick('жоба','черновик','draft')):''}</option>`).join('')}</select></label><div class="comics-language-fields">${['kk','ru','en'].map((code,i)=>`<details ${i===0?'open':''}><summary>${['Қазақша','Русский','English'][i]}${i===0?' *':''}</summary><label>${pick('Атау','Название','Title')}<input name="title_${code}" maxlength="160" ${i===0?'required':''} value="${esc(current?.title?.[code]||'')}"></label><label>${pick('Қысқаша мазмұны','Краткое описание','Synopsis')}<textarea name="synopsis_${code}" maxlength="1500" rows="2">${esc(current?.synopsis?.[code]||'')}</textarea></label><label>${pick('Деректер мен көркем реконструкция туралы түсіндірме','Примечание об источниках и художественном вымысле','Notes on sources and artistic reconstruction')}<textarea name="notes_${code}" maxlength="6000" rows="4">${esc(current?.notes?.[code]||'')}</textarea></label></details>`).join('')}</div></fieldset><fieldset><legend>${pick('Беттер мен мұқаба','Страницы и обложка','Pages and cover')}</legend><p class="comics-hint">${pick('PNG, JPEG, WebP беттері немесе бір PDF. Әр файл 20 МБ-тан аспасын. Беттерді төменде реттеуге болады.','Страницы PNG, JPEG, WebP или один PDF. До 20 МБ на файл. Порядок страниц можно изменить ниже.','PNG, JPEG, WebP pages or one PDF. Up to 20 MB per file. Reorder pages below.')}</p><label class="comics-upload">${pick('Беттерді таңдау немесе ауыстыру','Выбрать или заменить страницы','Choose or replace pages')}<input type="file" name="pages" accept="image/png,image/jpeg,image/webp,application/pdf" multiple></label><label class="comics-upload">${pick('Мұқаба (міндетті емес)','Обложка (необязательно)','Cover (optional)')}<input type="file" name="cover" accept="image/png,image/jpeg,image/webp"></label><p class="comics-hint">${pick('Мұқаба болмаса, бірінші бет көрсетіледі. Аудармасы жоқ мәтін қазақша көрсетіледі.','Без обложки используется первая страница. Если перевод не заполнен, читатель увидит казахский текст.','The first page is used if there is no cover. Missing translations fall back to Kazakh.')}</p><div data-preview></div></fieldset><div class="comics-save"><progress max="1" value="0" hidden data-upload-progress></progress><button type="submit" class="outline-btn" name="save" value="draft">${pick('Жоба ретінде сақтау','Сохранить черновик','Save draft')}</button><button type="submit" class="btn" name="save" value="published">${pick('Жариялау','Опубликовать','Publish')}</button><p>${pick('Жоба мен оның файлдары тек редакторға көрінеді.','Черновик и его файлы доступны только редактору.','Drafts and their files are only available to the editor.')}</p>${localMode&&current?.local?`<button type="button" class="text-link comics-delete" data-delete>${pick('Шығарылымды өшіру','Удалить выпуск','Delete issue')}</button>`:''}</div></form>`);
      const form=$('[data-editor]');preview();
      if(restored)notify(pick('Сақталмаған өзгерістер осы қойындыда қалпына келтірілді. Жариялау үшін сақтаңыз.','Несохранённые изменения восстановлены в этой вкладке. Сохраните их для публикации.','Unsaved changes were restored in this tab. Save them when ready to publish.'));
      on(form,'input',event=>{if(event.target.name!=='number')dirty=true;});
      on(form.elements.number,'change',event=>{const n=Number(event.target.value);if(dirty&&!confirm(pick('Сақталмаған өзгерістер жоғалады. Басқа шығарылымға өту керек пе?','Несохранённые изменения будут потеряны. Перейти к другому выпуску?','Unsaved changes will be lost. Switch issues?'))){event.target.value=String(number);return;}if(pendingDraft?.number===number)pendingDraft=null;editor(n);});
      on(form.elements.pages,'change',event=>choose(event.target.files,false));on(form.elements.cover,'change',event=>choose(event.target.files,true));
      on($('[data-delete]'),'click',async()=>{
        if(busy||!confirm(pick('Бұл шығарылым осы құрылғыдан өшіріледі. Жалғастыру керек пе?','Выпуск будет удалён с этого устройства. Продолжить?','This issue will be deleted from this device. Continue?')))return;
        try{await local.remove(number);issues=issues.filter(issue=>issue.number!==number);pendingDraft=null;dirty=false;editor(number);notify(pick('Шығарылым өшірілді.','Выпуск удалён.','Issue deleted.'));}catch(error){notify(message(error));}
      });
      on($('[data-logout]'),'click',async()=>{
        if(busy)return;
        if(dirty&&!confirm(pick('Сақталмаған өзгерістерді алып тастап, шығу керек пе?','Выйти и удалить несохранённые изменения?','Sign out and discard unsaved changes?')))return;
        try{await api('/api/comics/session',{method:'DELETE'});pendingDraft=null;dirty=false;selected=[];cover=null;releaseUrls();login(true);}catch(error){notify(message(error));}
      });
      on(form,'submit',async event=>{
        event.preventDefault();if(busy)return;if(!selected.length){notify(message(new Error('invalid_issue')));return;}
        const status=event.submitter?.value||'draft',values=new FormData(form),payload={number,revision:expectedRevision,status,title:{},synopsis:{},notes:{}};
        for(const key of ['title','synopsis','notes'])for(const code of ['kk','ru','en'])payload[key][code]=String(values.get(`${key}_${code}`)||'');
        busy=true;for(const control of form.querySelectorAll('input,button,select,textarea'))control.disabled=true;
        const progress=$('[data-upload-progress]');progress.hidden=false;const uploads=[...selected,...(cover?[cover]:[])].filter(item=>item.file);progress.max=uploads.length+1;progress.value=0;
        if(localMode){
          try{
            notify(pick('Сақталуда…','Сохранение…','Saving…'));
            try{await navigator.storage?.persist?.();}catch{}
            const keep=item=>item.file?{id:crypto.randomUUID(),name:item.name,type:item.type,bytes:item.bytes,blob:item.file}:{id:item.id,name:item.name,type:item.type,bytes:item.bytes,blob:item.blob};
            const now=new Date().toISOString();
            const issue={...payload,pages:selected.map(keep),cover:cover?keep(cover):null,revision:now,updatedAt:now};
            await local.put(issue);issues=issues.filter(item=>item.number!==number).concat({...issue,local:true});
            progress.value=progress.max;dirty=false;busy=false;pendingDraft=null;editor(number);
            notify(status==='published'?pick('Шығарылым осы құрылғыдағы кітапханаға қосылды.','Выпуск добавлен в библиотеку на этом устройстве.','Issue added to the library on this device.'):pick('Жоба осы құрылғыда сақталды.','Черновик сохранён на этом устройстве.','Draft saved on this device.'));
          }catch(e){if(!closed){notify(message(e.name==='QuotaExceededError'?new Error('storage_full'):e));for(const control of form.querySelectorAll('input,button,select,textarea'))control.disabled=false;preview();}}finally{busy=false;}
          return;
        }
        try{
          for(let i=0;i<uploads.length;i++){const item=uploads[i];notify(`${pick('Жүктелуде','Загрузка','Uploading')}: ${i+1}/${uploads.length} — ${item.name}`);const result=await api('/api/comics/upload?name='+encodeURIComponent(item.name),{method:'POST',headers:{'content-type':item.type},body:item.file});Object.assign(item,result);delete item.file;progress.value=i+1;}
          payload.pages=selected.map(({key,name})=>({key,name}));payload.cover=cover?{key:cover.key,name:cover.name}:null;
          const result=await api('/api/comics/'+number,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});issues=issues.filter(issue=>issue.number!==number).concat(result.issue);dirty=false;busy=false;pendingDraft=null;editor(number);notify(status==='published'?pick('Шығарылым жарияланды. Кітапханадан ашуға болады.','Выпуск опубликован. Он доступен в библиотеке.','Issue published. It is now available in the library.'):pick('Жоба сақталды. Оқырмандар оны әлі көрмейді.','Черновик сохранён. Читатели его пока не видят.','Draft saved. Readers cannot see it yet.'));
        }catch(e){if(!closed){notify(message(e));for(const control of form.querySelectorAll('input,button,select,textarea'))control.disabled=false;preview();}}finally{busy=false;}
      });
    }
    async function serverSession(){try{return await api('/api/comics/session');}catch(e){if(controller.signal.aborted)throw e;return {configured:false};}}
    async function loadAdmin(){const status=await serverSession();if(closed)return;
      if(!status.configured){localMode=true;issues=await local.all();if(!closed)editor(Number(id)>=1&&Number(id)<=15?Number(id):(pendingDraft?.number||1));return;}
      if(!status.authenticated){login(status.configured);return;}const result=await api('/api/comics?admin=1');issues=result.issues;if(!closed)editor(Number(id)>=1&&Number(id)<=15?Number(id):(pendingDraft?.number||1));}
    page(`${smallTitle()}<p class="comics-loading">${pick('Жүктелуде…','Загрузка…','Loading…')}</p>`);
    (async()=>{try{if(admin){await loadAdmin();return;}let server=[];try{server=(await api('/api/comics')).issues||[];}catch(e){if(controller.signal.aborted)throw e;}let mine=[];try{mine=(await local.all()).filter(issue=>issue.status==='published'&&!server.some(item=>item.number===issue.number));}catch{}if(closed)return;issues=[...server,...mine].sort((a,b)=>a.number-b.number);const issue=issues.find(item=>String(item.number)===id);if(issue)reader(issue);else{catalogue();if(id)notify(pick('Бұл шығарылым әлі жарияланбаған.','Этот выпуск ещё не опубликован.','This issue has not been published yet.'));}}catch(e){if(!closed){page(`${smallTitle()}<div class="comics-notice">${pick('Кітапхананы жүктеу мүмкін болмады. Бетті жаңартып көріңіз.','Не удалось загрузить библиотеку. Попробуйте обновить страницу.','The library could not be loaded. Try refreshing the page.')}</div>`);}}})();
    on(window,'beforeunload',event=>{if(dirty||busy||pendingDraft){event.preventDefault();event.returnValue='';}});
    return {title:title(),dispose(){rememberDraft();closed=true;controller.abort();releaseUrls();}};
  }
  window.TARIH_PLAY.register('comics',{nav:'comics',render:(id,ctx)=>render(id,ctx)});
  window.TARIH_PLAY.register('comics-admin',{nav:'comics',render:(id,ctx)=>render(id,ctx,true)});
})();
