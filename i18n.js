'use strict';

(() => {
  const codes = ['kk', 'ru', 'en'];
  const storageKey = 'sana-language';
  let current = 'kk';
  try { const saved = localStorage.getItem(storageKey); if (codes.includes(saved)) current = saved; } catch {}
  const messages = {
    language:['Тіл','Язык','Language'],
    languageSaved:['Тіл таңдалды.','Язык выбран.','Language selected.'],
    unavailable:['Бұл материал әзірге қазақ тілінде қолжетімді.','Этот материал пока доступен на казахском языке.','This material is currently available in Kazakh.'],
    coverage:['Аударма жалғасуда.','Перевод материалов продолжается. Пока полностью переведены основные тексты и задания двух уроков:','Content translation is in progress. The main texts and activities of two lessons are currently translated:'],
    khanate:['Қазақ хандығының құрылуы','Образование Казахского ханства','The formation of the Kazakh Khanate'],
    silkRoad:['Жібек жолының тораптары','Узлы Шёлкового пути','Nodes of the Silk Road'],
    original:['Қалған материалдар қазақ тіліндегі түпнұсқада сақталған.','Остальные учебные материалы сохранены на казахском языке.','The remaining learning materials retain their Kazakh original.'],
    languageLimited:['Қазақша түпнұсқа','Казахский оригинал','Kazakh original'],
    points:['{count} ұпай','{count} очк.','{count} points'],
    lessons:['{count} сабақ','Уроков: {count}','Lessons: {count}'],
    tasks:['{count} тапсырма','Заданий: {count}','Activities: {count}'],
    progress:['Аяқталған сабақтар: {done}/{total}','Завершено уроков: {done}/{total}','Lessons completed: {done}/{total}'],
    levelProgress:['Осы деңгейде {done}/{total} сабақ аяқталды.','На этом уровне завершено уроков: {done}/{total}.','Lessons completed in this level: {done}/{total}.'],
    readTime:['Шамамен {count} минут','Около {count} мин.','About {count} minutes'],
    bookIndex:['Кітап: {current}/{total}','Книга: {current}/{total}','Book: {current}/{total}'],
    matchedPairs:['Құрылған жұп: {done} / {total}','Составлено пар: {done} / {total}','Pairs matched: {done} / {total}'],
    selectedCard:['{count}-карточка таңдалды. Оң жақтағы сәйкес карточканы таңда.','Выбрана карточка {count}. Найди подходящую карточку справа.','Card {count} selected. Choose the matching card on the right.'],
    levelLabel:['Оқу жолы · {count}-деңгей','Учебный маршрут · уровень {count}','Learning path · level {count}'],
    horseExperience:['Жылқыңа {count} тәжірибе ұпайы','{count} очков опыта для твоей лошади','{count} experience points for your horse']
  };
  const uiMap = new Map((window.SANA_UI_TRANSLATIONS || []).map(row => [row[0],row]));
  let lessonHeadingsRegistered=false;
  const textOriginals = new WeakMap();
  const attrOriginals = new WeakMap();
  const skip = 'script,style,textarea,input,select,option,[contenteditable],[data-i18n-skip],.ask-history,.ask-chat,.ask-messages,.ask-bubble,.interview-bubble,#ask-log,#ask-messages,#ask-chat';
  const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function pick(kk,ru,en) { return [kk,ru,en][codes.indexOf(current)] ?? kk ?? ''; }
  function t(key, values = {}) {
    const row = messages[key];
    const text = row ? pick(...row) : key;
    return String(text).replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g,(match,name)=>Object.hasOwn(values,name)?String(values[name]):match);
  }
  function ui(input) {
    // Data modules load after this script. Add titles only once they are ready.
    if(!lessonHeadingsRegistered&&window.TARIH_COURSE){
      const originals=window.TARIH_CATEGORIES.flatMap(category=>category.lessons);
      for(const [id,languages] of Object.entries(window.SANA_LESSON_TRANSLATIONS||{})){
        const original=originals.find(item=>item.id===id);
        if(original)for(const field of ['title','period','summary']){
          if(original[field]&&languages.ru?.[field]&&languages.en?.[field])uiMap.set(original[field],[original[field],languages.ru[field],languages.en[field]]);
        }
      }
      lessonHeadingsRegistered=true;
    }
    const text = String(input);
    if(current==='kk') return text;
    const trimmed=text.trim();
    const row=uiMap.get(trimmed);
    let replacement = row ? pick(...row) : null;
    const rules = [
      [/^(\d+) ұпай$/,m=>t('points',{count:m[1]})],
      [/^(\d+) сабақ$/,m=>t('lessons',{count:m[1]})],
      [/^(\d+) тапсырма$/,m=>t('tasks',{count:m[1]})],
      [/^Аяқталған сабақтар: (\d+)\/(\d+)$/,m=>t('progress',{done:m[1],total:m[2]})],
      [/^Аяқталған сабақтар: (\d+)\/(\d+)\. Тәжірибе ұпайы: (\d+)\.$/,m=>t('progress',{done:m[1],total:m[2]})+'. '+t('points',{count:m[3]})+'.'],
      [/^Осы деңгейде (\d+)\/(\d+) сабақ аяқталды\.$/,m=>t('levelProgress',{done:m[1],total:m[2]})],
      [/^Шамамен (\d+) минут$/,m=>t('readTime',{count:m[1]})],
      [/^Кітап: (\d+)\/(\d+)$/,m=>t('bookIndex',{current:m[1],total:m[2]})],
      [/^Құрылған жұп: (\d+) \/ (\d+)$/,m=>t('matchedPairs',{done:m[1],total:m[2]})],
      [/^(\d+)-карточка таңдалды\. Оң жақтағы сәйкес карточканы таңда\.$/,m=>t('selectedCard',{count:m[1]})],
      [/^Оқу жолы · (\d+)-деңгей$/,m=>t('levelLabel',{count:m[1]})],
      [/^Жылқыңа (\d+) тәжірибе ұпайы$/,m=>t('horseExperience',{count:m[1]})],
      [/^(Былғары|Ағаш|Жібек|Темір|Тис ағашы|Болат|Кенеп|Азық-түлік|Мал) ×(\d+)$/,m=>ui(m[1])+' ×'+m[2]],
      [/^(Тарих|Тұлғалар|Дәстүрлі музыка|Салт-дәстүр|Ұлттық ойындар|Ана тілі|Киім және тұрмыс|Сәулет өнері) · ([^\r\n]+)$/,m=>ui(m[1])+' · '+ui(m[2])]
    ];
    if(replacement===null)for(const [pattern,format] of rules){const match=trimmed.match(pattern);if(match){replacement=format(match);break;}}
    return replacement===null ? text : text.slice(0,text.indexOf(trimmed)) + replacement + text.slice(text.indexOf(trimmed)+trimmed.length);
  }
  function setLang(code) {
    if(!codes.includes(code)) return false;
    if(code===current) return true;
    current=code;
    try{localStorage.setItem(storageKey,code);}catch{}
    if(typeof document!=='undefined')document.documentElement.lang=code;
    window.dispatchEvent(new CustomEvent('sana:languagechange',{detail:{lang:code}}));
    return true;
  }
  // Recursively overlay only the authored translated text. The source data stays intact.
  function overlay(original,translated){
    if(Array.isArray(original))return original.map((value,index)=>overlay(value,translated?.[index]));
    if(original && typeof original==='object')return Object.fromEntries(Object.entries(original).map(([key,value])=>[key,overlay(value,translated?.[key])]));
    return typeof original==='string' && typeof translated==='string'?translated:original;
  }
  function hasLesson(id,language=current){return language==='kk'||Boolean(window.SANA_LESSON_TRANSLATIONS?.[id]?.[language]);}
  function lesson(original){
    const translated=window.SANA_LESSON_TRANSLATIONS?.[original.id]?.[current];
    const copy=overlay(original,current==='kk'?undefined:translated);
    copy._sanaLanguage=current==='kk'||!translated?'kk':current;
    copy._sanaTranslated=current==='kk'||Boolean(translated);
    return copy;
  }
  function originalText(node,currentValue,store){
    const previous=store.get(node);
    return previous && currentValue===previous.rendered?previous.original:currentValue;
  }
  function translate(root){
    if(!root || typeof document==='undefined')return;
    const blocked=element=>!element || Boolean(element.closest?.(skip));
    const walker=document.createTreeWalker(root,4);
    let node;
    while((node=walker.nextNode())){
      if(blocked(node.parentElement))continue;
      const original=originalText(node,node.nodeValue,textOriginals);
      const rendered=ui(original);
      if(node.nodeValue!==rendered)node.nodeValue=rendered;
      textOriginals.set(node,{original,rendered});
    }
    for(const element of [root,...root.querySelectorAll('[aria-label],[title],[alt]')]){
      if(blocked(element))continue;
      const saved=attrOriginals.get(element)||{};
      for(const attribute of ['aria-label','title','alt']){
        if(!element.hasAttribute?.(attribute))continue;
        const value=element.getAttribute(attribute);
        const previous=saved[attribute];
        const original=previous&&value===previous.rendered?previous.original:value;
        const rendered=ui(original);
        if(value!==rendered)element.setAttribute(attribute,rendered);
        saved[attribute]={original,rendered};
      }
      attrOriginals.set(element,saved);
    }
  }
  function notice(route=window.location?.hash||''){
    if(current==='kk')return '';
    const [view,id]=route.replace(/^#/,'').split('/');
    if(['comics','comic','comics-admin','ask'].includes(view))return '';
    if(view==='lesson'&&hasLesson(id))return '';
    return `<aside class="sana-translation-note" data-i18n-skip lang="${current}" role="note">${escape(t('coverage'))} <a href="#lesson/khanate">${escape(t('khanate'))}</a> · <a href="#lesson/silk-road">${escape(t('silkRoad'))}</a>. ${escape(t('original'))}</aside>`;
  }
  function mount(){
    if(typeof document==='undefined')return;
    document.documentElement.lang=current;
    const host=document.querySelector('#mast .mast-inner');
    if(host){
      let control=host.querySelector('.sana-language');
      if(!control){control=document.createElement('label');control.className='sana-language';control.setAttribute('data-i18n-skip','');host.append(control);}
      if(!control.querySelector('select')){
        control.innerHTML='<span class="sana-language-label"></span><select id="sana-language"><option value="kk" lang="kk">Қазақша</option><option value="ru" lang="ru">Русский</option><option value="en" lang="en">English</option></select>';
        control.querySelector('select').addEventListener('change',event=>{setLang(event.target.value);mount();document.getElementById('sana-language')?.focus({preventScroll:true});});
      }
      control.querySelector('.sana-language-label').textContent=t('language');
      const select=control.querySelector('select');select.value=current;select.setAttribute('aria-label',t('language'));
    }
    for(const id of ['mast','main','foot'])translate(document.getElementById(id));
    translate(document.querySelector('.skip'));
    const main=document.getElementById('main');
    if(main){
      main.querySelector('#sana-translation-note')?.remove();
      const html=notice();
      if(html){const shell=main.querySelector('.shell')||main;shell.insertAdjacentHTML('afterbegin',html);shell.querySelector('.sana-translation-note').id='sana-translation-note';}
      const reading=main.querySelector('#reading-text');
      if(reading){const id=(window.location.hash||'').split('/')[1];reading.lang=hasLesson(id)?current:'kk';}
    }
  }
  window.SANA_I18N={get lang(){return current;},codes:Object.freeze([...codes]),pick,t,ui,setLang,translate,mount,lesson,hasLesson,notice,escape,
    get coverage(){return {uiStrings:uiMap.size,lessonIds:Object.keys(window.SANA_LESSON_TRANSLATIONS||{}),languages:[...codes]};}};
})();
