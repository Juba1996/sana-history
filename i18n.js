'use strict';

(() => {
  const codes = ['kk', 'ru', 'en'];
  const storageKey = 'sana-language';
  let current = 'kk';
  try { const saved = localStorage.getItem(storageKey); if (codes.includes(saved)) current = saved; } catch {}
  const messages = {
    language:['Тіл','Язык','Language'],
    languageSaved:['Тіл таңдалды.','Язык выбран.','Language selected.'],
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
  let rows = [...(window.SANA_CORPUS || []), ...(window.SANA_UI_TRANSLATIONS || []), ...(window.SANA_NAME_TRANSLATIONS || []), ...(window.SANA_MUSIC_TRANSLATIONS || []), ...(window.SANA_EDITORIAL_TRANSLATIONS || []), ...(window.SANA_EXTRA_TRANSLATIONS || []), ...(window.SANA_MAP_TRANSLATIONS || []), ...(window.SANA_WORLDS_TRANSLATIONS || [])];
  const uiMap = new Map(rows.map(row => [row[0],row]));
  const memo = {en:new Map(), ru:new Map()};
  let templates = [];
  const escapePattern = text => Array.from(text, ch => '.*+?^$[]{}()|'.includes(ch)||ch.charCodeAt(0)===92 ? String.fromCharCode(92)+ch : ch).join('');
  const token = /⟦(\d+)⟧/g;
  function addTemplate(source,row) {
    if (!source.includes('⟦')) return;
    const parts=source.split(/⟦\d+⟧/g);
    if (!parts.some(s=>/[\p{L}]{3}/u.test(s)) || parts.some((s,i)=>i>0 && i<parts.length-1 && !s.trim())) return;
    const indexes=Array.from(source.matchAll(token),m=>m[1]);
    templates.push({regex:new RegExp('^'+parts.map(escapePattern).join('(.+?)')+'$','u'), indexes,row,weight:parts.join('').length});
  }
  for (const [source,row] of uiMap) addTemplate(source,row);
  templates.sort((a,b)=>b.weight-a.weight);
  rows=null;
  let lessonHeadingsRegistered=false;
  const dictionaries=new Set();
  /* the build (scripts/bundle.mjs) sends one language at a time: {lang, rows:[[kk,text]], lessons:{id:{…}}} */
  function addDictionary({lang,rows:pairs,lessons}) {
    const at=codes.indexOf(lang);
    for(const [source,text] of pairs){
      let row=uiMap.get(source);
      if(!row){row=[source];uiMap.set(source,row);addTemplate(source,row);}
      row[at]=text;
    }
    templates.sort((a,b)=>b.weight-a.weight);
    if(lessons){const all=window.SANA_LESSON_TRANSLATIONS||={};for(const [id,item] of Object.entries(lessons))(all[id]||={})[lang]=item;lessonHeadingsRegistered=false;}
    memo[lang].clear();
  }
  (window.SANA_DICT||[]).forEach(addDictionary);
  window.SANA_DICT={push:addDictionary};
  const textOriginals = new WeakMap();
  const attrOriginals = new WeakMap();
  const skip = 'script,style,[contenteditable],[data-i18n-skip],.msg.user,.interview-bubble.user';
  const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function pick(kk,ru,en) { return [kk,ru,en][codes.indexOf(current)] ?? kk ?? ''; }
  function t(key, values = {}) {
    const row = messages[key];
    const text = row ? pick(...row) : key;
    return String(text).replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g,(match,name)=>Object.hasOwn(values,name)?String(values[name]):match);
  }
  function ui(input,depth=0) {
    // Data modules load after this script. Add titles only once they are ready.
    if(!lessonHeadingsRegistered&&window.TARIH_COURSE){
      const originals=window.TARIH_CATEGORIES.flatMap(category=>category.lessons);
      for(const [id,languages] of Object.entries(window.SANA_LESSON_TRANSLATIONS||{})){
        const original=originals.find(item=>item.id===id);
        if(original)for(const field of ['title','period','summary']){
          if(original[field]&&(languages.ru?.[field]||languages.en?.[field]))uiMap.set(original[field],[original[field],languages.ru?.[field],languages.en?.[field]]);
        }
      }
      lessonHeadingsRegistered=true;
    }
    const text = String(input);
    if(current==='kk') return text;
    const trimmed=text.trim();
    if(/\.(?:jpe?g|png|pdf|webp|svg)$/iu.test(trimmed))return text;
    if(!trimmed || !/[\u0400-\u052f]/u.test(trimmed))return text;
    if(!depth && memo[current].has(text))return memo[current].get(text);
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
    for(const [pattern,format] of rules){const match=trimmed.match(pattern);if(match){replacement=format(match);break;}}
    if(replacement===null && depth<3){
      for(const entry of templates){const match=entry.regex.exec(trimmed);if(!match)continue;
        const values=new Map(entry.indexes.map((id,i)=>[id,ui(match[i+1],depth+1)]));
        replacement=pick(...entry.row).replace(token,(all,id)=>values.get(id)??all);break;
      }
      if(replacement===null && trimmed.includes(' · '))replacement=trimmed.split(' · ').map(part=>ui(part,depth+1)).join(' · ');
    }
    const out=replacement===null ? text : text.slice(0,text.indexOf(trimmed)) + replacement + text.slice(text.indexOf(trimmed)+trimmed.length);
    if(!depth){if(memo[current].size>=15000)memo[current].clear();memo[current].set(text,out);}
    return out;
  }
  function setLang(code) {
    if(!codes.includes(code)) return false;
    if(code===current) return true;
    current=code;
    // in the built site this language may still be on its way: what is ready shows now, the rest when it arrives
    if(window.SANA_LATER&&window.SANA_BUILD&&code!=='kk'&&!dictionaries.has(code))window.SANA_LATER.dict(code).then(()=>{dictionaries.add(code);if(current===code)window.dispatchEvent(new CustomEvent('sana:languagechange',{detail:{lang:code}}));},()=>{});
    try{localStorage.setItem(storageKey,code);}catch{}
    if(typeof document!=='undefined')document.documentElement.lang=code;
    window.dispatchEvent(new CustomEvent('sana:languagechange',{detail:{lang:code}}));
    return true;
  }
  // Recursively overlay only the authored translated text. The source data stays intact.
  function overlay(original,translated){
    if(Array.isArray(original))return original.map((value,index)=>overlay(value,translated?.[index]));
    if(original && typeof original==='object')return Object.fromEntries(Object.entries(original).map(([key,value])=>[key,overlay(value,translated?.[key])]));
    return typeof original==='string' && current!=='kk' ? (typeof translated==='string' ? translated : ui(original)) : original;
  }
  function hasLesson(id,language=current){const item=window.TARIH_CATEGORIES?.flatMap(category=>category.lessons).find(l=>l.id===id);return language==='kk'||(codes.includes(language)&&Boolean(item&&uiMap.get(item.title)?.[codes.indexOf(language)]));}
  function lesson(original){
    const translated=window.SANA_LESSON_TRANSLATIONS?.[original.id]?.[current];
    const copy=overlay(original,current==='kk'?undefined:translated);
    copy._sanaTranslated=hasLesson(original.id);
    copy._sanaLanguage=copy._sanaTranslated?current:'kk';
    return copy;
  }
  function originalText(node,currentValue,store){
    const previous=store.get(node);
    return previous && currentValue===previous.rendered?previous.original:currentValue;
  }
  function translate(root){
    if(!root || typeof document==='undefined')return;
    const blocked=element=>!element || Boolean(element.closest?.(skip));
    if(blocked(root.nodeType===3?root.parentElement:root))return;
    const walker=document.createTreeWalker(root,4);
    let node;
    node=root.nodeType===3?root:walker.nextNode();
    for(;node;node=walker.nextNode()){
      if(blocked(node.parentElement))continue;
      if(node.parentElement?.tagName==='OPTION'&&!node.parentElement.hasAttribute('value'))node.parentElement.value=node.parentElement.textContent;
      const original=originalText(node,node.nodeValue,textOriginals);
      const rendered=ui(original);
      if(node.nodeValue!==rendered)node.nodeValue=rendered;
      textOriginals.set(node,{original,rendered});
    }
    if(!root.querySelectorAll)return;
    for(const element of [root,...root.querySelectorAll('[aria-label],[title],[alt],[placeholder],optgroup[label]')]){
      if(blocked(element))continue;
      const saved=attrOriginals.get(element)||{};
      for(const attribute of ['aria-label','title','alt','placeholder','label']){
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
  function notice(){return '';}
  let observer;
  function observe(){
    if(observer || typeof MutationObserver==='undefined')return;
    observer=new MutationObserver(records=>{
      const roots=new Set();
      for(const record of records){
        if(record.type==='childList'){for(const child of record.addedNodes)if(child.nodeType===1||child.nodeType===3)roots.add(child);}
        else roots.add(record.target);
      }
      for(const node of roots)if(node.isConnected)translate(node);
    });
    for(const id of ['main','mast','foot','announce']){const el=document.getElementById(id);if(el)observer.observe(el,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','title','alt','placeholder','label']});}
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
    observe();
    const description=document.querySelector('meta[name="description"]');
    if(description)description.content=pick('SANA History — Қазақстан тарихы мен мәдениетінің интерактивті атласы. Ежелгі дәуірден тәуелсіздікке дейінгі тарихты оқы, салт-дәстүрді таны және тапсырмаларды орындап, келесі деңгейді аш.','SANA History — интерактивный атлас истории и культуры Казахстана. Изучайте историю от древности до независимости, знакомьтесь с традициями и выполняйте задания, чтобы открыть следующий уровень.','SANA History is an interactive atlas of Kazakhstan’s history and culture. Explore history from antiquity to independence, discover traditions and complete activities to unlock the next level.');
    const main=document.getElementById('main');
    if(main){
      const reading=main.querySelector('#reading-text');
      if(reading){const id=(window.location.hash||'').split('/')[1];reading.lang=hasLesson(id)?current:'kk';}
    }
  }
  window.SANA_I18N={get lang(){return current;},codes:Object.freeze([...codes]),pick,t,ui,setLang,translate,mount,lesson,hasLesson,notice,escape,
    get coverage(){return {uiStrings:uiMap.size,lessonIds:(window.TARIH_CATEGORIES||[]).flatMap(c=>c.lessons).filter(l=>hasLesson(l.id,'en')&&hasLesson(l.id,'ru')).map(l=>l.id),languages:[...codes]};}};
})();
