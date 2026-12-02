'use strict';
(() => {
  const sheets = window.TARIH_MAP_SHEETS;
  const byId = new Map(sheets.map(map => [map.id, map]));
  const eras = {
    a:'Ежелгі Қазақстан', m:'Орта ғасырлар', h:'Қазақ хандығы',
    i:'Империя кезеңі', s:'ХХ ғасыр', g:'Тарихи география'
  };
  const kinds = {map:'Карта', diagram:'Сызба мен кесте', task:'Карта тапсырмасы'};
  const fileUrl = filename => `assets/${filename}`;
  const pathFor = (id, small=false) => fileUrl('atlasmap-' + id + (small ? '-s.webp' : '.webp'));
  const pageSize = 18;
  const browse = {query:'',era:'',source:'',page:1};
  const lower = text => text.toLocaleLowerCase('kk').trim().normalize('NFC');
  const terms = new Map(sheets.map(map => [map.id, lower([map.title, eras[map.era], kinds[map.item], map.source, map.note || '', ...(map.also || [])].join(' '))]));

  function matches() {
    const words = lower(browse.query).split(/\s+/).filter(Boolean);
    return sheets.filter(map => (!browse.era || browse.era === map.era) &&
      (!browse.source || browse.source === map.catalog || (browse.source === 'd' && map.also)) &&
      words.every(word => terms.get(map.id).includes(word)));
  }
  function reset() { Object.assign(browse,{query:'',era:'',source:'',page:1}); }
  function selectOptions(entries, chosen, esc) {
    return entries.map(([v,title]) => `<option value="${v}"${chosen===v?' selected':''}>${esc(title)}</option>`).join('');
  }
  function catalog(root, ctx) {
    const {esc, crumbs, ic}=ctx;
    root.innerHTML=`<div class="shell inner mk-shell">${crumbs([['Тарихи карталар']])}
      <header class="mk-head"><div><h1 class="page-title">Тарихи карталар</h1><p>Картадан қазақ жеріндегі мемлекеттерді, көші-қон жолдарын және қалалардың орнын зертте.</p></div>
      <div class="mk-total"><strong>${sheets.length}</strong><span>карта мен сызба</span></div></header>
      <form class="mk-tools" role="search"><label class="mk-find"><span>Іздеу</span><input type="search" placeholder="Мысалы, Жібек жолы" value="${esc(browse.query)}"></label>
      <label><span>Кезең</span><select data-mk-era>${selectOptions([['','Барлық кезең'],...Object.entries(eras)],browse.era,esc)}</select></label>
      <label><span>Жинақ</span><select data-mk-source>${selectOptions([['','Барлық материал'],['f','Жеке суреттер'],['p','«Карта.pdf» беттері'],['d','Word құжаттарындағы суреттер']],browse.source,esc)}</select></label>
      </form><div class="mk-list-head"><p data-mk-count role="status"></p><button class="mk-link" type="button" data-mk-reset>Сүзгіні тазарту</button></div>
      <div class="mk-grid" id="mk-list"></div><nav class="mk-pages" aria-label="Карталар тізімінің беттері"></nav>
      <p class="mk-origin">Қор команда ұсынған «КАРТА.rar» архивінен жиналды. Әр парақтың дереккөзі карта ашылғанда көрсетіледі.</p></div>`;
    const form=root.querySelector('.mk-tools'),input=form.querySelector('input'),era=form.querySelector('[data-mk-era]'),source=form.querySelector('[data-mk-source]');
    const grid=root.querySelector('.mk-grid'),pages=root.querySelector('.mk-pages'),count=root.querySelector('[data-mk-count]'),clear=root.querySelector('[data-mk-reset]');
    function draw() {
      const result=matches(),pageCount=Math.max(1,Math.ceil(result.length/pageSize));
      browse.page=Math.min(browse.page,pageCount);
      const first=(browse.page-1)*pageSize,last=Math.min(first+pageSize,result.length);
      count.textContent=result.length ? `Көрсетілгені: ${first+1}–${last} / ${result.length}` : 'Карта табылмады.';
      clear.hidden=!browse.query&&!browse.era&&!browse.source;
      grid.innerHTML=result.slice(first,last).map((map,index) => `<a class="mk-card" href="#maps/${map.id}"><div class="mk-mini"><img ${index>5?'loading="lazy"':''} decoding="async" src="${pathFor(map.id,true)}" alt=""></div><div class="mk-card-body"><small>${eras[map.era]} · ${kinds[map.item]}</small><h2>${esc(map.title)}</h2></div></a>`).join('') || '<p class="mk-empty">Іздеу сөзін қысқартып көр немесе басқа кезеңді таңда.</p>';
      pages.innerHTML=pageCount<2?'':`<button type="button" data-page="${browse.page-1}" ${browse.page===1?'disabled':''}>Алдыңғы бет</button><span>${browse.page} / ${pageCount}</span><button type="button" data-page="${browse.page+1}" ${browse.page===pageCount?'disabled':''}>Келесі бет</button>`;
    }
    function filter() { Object.assign(browse,{query:input.value,era:era.value,source:source.value,page:1}); draw(); }
    form.onsubmit=e=>{ e.preventDefault(); filter(); };
    input.oninput=filter; era.onchange=filter; source.onchange=filter;
    clear.onclick=()=>{reset();input.value=era.value=source.value='';draw();input.focus();};
    pages.onclick=e=>{
      const button=e.target.closest('button[data-page]');
      if(!button||button.disabled) return;
      browse.page=Number(button.dataset.page);draw();
      const first=grid.querySelector('a');
      if(first) first.focus({preventScroll:true});
      grid.scrollIntoView({block:'start'});
    };
    draw();
  }
  function viewer(root,map,ctx) {
    const {esc,crumbs}=ctx;
    let available=matches();
    if(!available.some(m=>m.id===map.id)) available=sheets;
    const index=available.indexOf(map);
    if(available!==sheets || !browse.query&&!browse.era&&!browse.source) browse.page=Math.floor(index/pageSize)+1;
    const adjacent=(offset,label)=>{
      const entry=available[index+offset];
      return entry?`<a href="#maps/${entry.id}" class="mk-navbtn">${label}</a>`:`<span aria-disabled="true" class="mk-navbtn">${label}</span>`;
    };
    const src=map.catalog==='p' ? map.source+' · Intellectual_ik. Түпнұсқа атаулары орыс тілінде.' : map.source;
    root.innerHTML=`<div class="shell inner mk-shell mk-view">${crumbs([['Тарихи карталар','#maps'],[map.title]])}
      <p class="mk-kicker">${eras[map.era]} · ${kinds[map.item]}</p><h1 class="page-title">${esc(map.title)}</h1>
      ${map.note?`<p class="mk-note">${esc(map.note)}</p>`:''}
      <div class="mk-view-nav"><a class="mk-back" href="#maps">Карталар тізімі</a><div>${adjacent(-1,'Алдыңғы карта')}<span class="mk-pos">${index+1} / ${available.length}</span>${adjacent(1,'Келесі карта')}</div></div>
      <section class="mk-paper" aria-label="Картаны оқу"><div class="mk-zoom"><span>Масштаб</span><button type="button" data-zoom="-1" aria-label="Кішірейту">−</button><output>100%</output><button type="button" data-zoom="1" aria-label="Үлкейту">+</button><button type="button" class="mk-fit" data-fit>Бетке сыйдыру</button></div>
      <div class="mk-viewport" tabindex="0" aria-label="Карта. Үлкейткенде жебе пернелерімен немесе саусақпен жылжытуға болады."><img alt="${esc(map.title)}" src="${pathFor(map.id)}" width="${map.w}" height="${map.h}" draggable="false"></div></section>
      <p class="mk-origin"><strong>Дереккөз</strong> · ${esc(src)}${map.also?`<br>Осы бейне сақталған басқа құжаттар: ${esc(map.also.join(' · '))}.`:''}</p></div>`;
    const box=root.querySelector('.mk-viewport'),img=box.querySelector('img'),out=root.querySelector('output');
    const minus=root.querySelector('[data-zoom="-1"]'),plus=root.querySelector('[data-zoom="1"]'),fit=root.querySelector('[data-fit]');
    const zooms=[1,1.5,2,3,4];
    let step=0,pointer=null;
    function layout(newStep=step) {
      const prevW=img.clientWidth,prevH=img.clientHeight,viewW=box.clientWidth,viewH=box.clientHeight;
      const x=prevW ? (box.scrollLeft+viewW/2)/prevW : .5, y=prevH ? (box.scrollTop+viewH/2)/prevH : .5;
      step=Math.max(0,Math.min(zooms.length-1,newStep));
      const base=Math.min(viewW,viewH*map.w/map.h);
      img.style.width=Math.round(base*zooms[step])+'px';
      box.classList.toggle('mk-enlarged',step>0);
      box.scrollLeft=step?Math.max(0,x*img.clientWidth-viewW/2):0;
      box.scrollTop=step?Math.max(0,y*img.clientHeight-viewH/2):0;
      out.textContent=Math.round(zooms[step]*100)+'%';minus.disabled=fit.disabled=step===0;plus.disabled=step===zooms.length-1;
    }
    minus.onclick=()=>layout(step-1);plus.onclick=()=>layout(step+1);fit.onclick=()=>layout(0);
    box.onpointerdown=e=>{if(step&&e.pointerType==='mouse'&&e.button===0){pointer={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop};box.setPointerCapture(e.pointerId);}};
    box.onpointermove=e=>{if(pointer&&pointer.id===e.pointerId){box.scrollLeft=pointer.left+pointer.x-e.clientX;box.scrollTop=pointer.top+pointer.y-e.clientY;}};
    box.onlostpointercapture=box.onpointerup=box.onpointercancel=()=>{pointer=null;};
    layout();
    const observer=new ResizeObserver(()=>layout());observer.observe(box);
    return ()=>observer.disconnect();
  }
  function render(ctx,id) {
    const root=document.getElementById('main'),map=byId.get(id);
    if(map) return viewer(root,map,ctx);
    catalog(root,ctx); return ()=>{};
  }
  window.TARIH_MAP_LIBRARY={render};
})();
