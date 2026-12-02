'use strict';

(() => {
  const originalPortraits = [
    {
      id:'abylai', name:'Абылай хан', caption:'1771 жылы хан сайланды.', clue:'1771 жылы Түркістанда хан сайланды.',
      file:'2000_Stamp_of_Kazakhstan_-_Abylai_Khan_(cropped).jpg',
      credit:'Қазпошта, 2000 жылғы пошта маркасындағы бейненің қиындысы. Қоғамдық игілік.',
      factSource:{label:'«Қазақстан тарихы» порталы',url:'https://e-history.kz/kz/history-of-kazakhstan/show/8616'}
    },
    {
      id:'abai',name:'Абай Құнанбайұлы',caption:'Қара сөздер жазды.',clue:'Он тоғызыншы қара сөзінде естілік туралы жазды.',
      file:'Abai_Kunanbaev.jpg',credit:'Мұрағат фотосуреті. Қоғамдық игілік.',
      factSource:{label:'Абай академиясы',url:'https://www.abaiacademy.kz/kz/abaevedenie/abaj-ara-szderini-tsindirmesi/Onyzynshy-sz'}
    },
    {
      id:'shokan',name:'Шоқан Уәлиханов',caption:'Қашғарияны зерттеді.',clue:'Қашғарияға сапар жасап, өлкеге ғылыми сипаттама берді.',
      file:'Russian_scientist_and_traveller_Shokan_Valikhanov_during_his_visit_in_Saint-Petersburg_in_1860.jpg',
      credit:'Санкт-Петербург, 1860 жыл. Фотосурет И. А. Кордовскийге телінеді. Қоғамдық игілік.',
      factSource:{label:'Шоқан Уәлихановтың еңбектері',url:'https://shoqan.kz/kz/works/'}
    },
    {
      id:'altynsarin',name:'Ыбырай Алтынсарин',caption:'Торғайда мектеп ашты.',clue:'1864 жылы Торғайда балаларға мектеп ашты.',
      file:'Altynsarin.jpg',credit:'XIX ғасырдағы фотосурет, фотографы белгісіз. Қоғамдық игілік.',
      factSource:{label:'«Қазақстан тарихы» порталы',url:'https://e-history.kz/media/scorm/248/205/text/text.htm'}
    },
    {
      id:'bokeikhan',name:'Әлихан Бөкейхан',caption:'Алашорданы басқарды.',clue:'Алашорда үкіметінің төрағасы болып сайланды.',
      file:'Bukeykhanov.jpg',credit:'«Выборгский процесс» кітабындағы портрет, 1908 жыл. Фотографы белгісіз. Қоғамдық игілік.',
      factSource:{label:'«Алаш» ғылыми-зерттеу институты',url:'https://alash-institute.kz/'}
    },
    {
      id:'dulatuly',name:'Міржақып Дулатұлы',caption:'«Оян, қазақ!» жинағын жазды.',clue:'1909 жылы «Оян, қазақ!» жинағы жарық көрді.',
      file:'Dulatov_Mirjakip.jpg',credit:'1916 жылғы фотосурет. Фотографы белгісіз. Қоғамдық игілік.',
      factSource:{label:'Семей медицина университеті',url:'https://smu.edu.kz/en/2026/06/05/mirzhakyp-dulatov-memory-and-great-heritage/'}
    },
    {
      id:'aliya',name:'Әлия Молдағұлова',caption:'Мергендер мектебін бітірді.',clue:'Мергендер мектебін бітіріп, майданға аттанды.',
      file:'Sniper_Aliya_Nurmuhametqyzy_Moldagulova.jpg',
      credit:'«Казахстанская правда», 1944 жылғы 25 маусым. Фотографы белгісіз. Қоғамдық игілік. Портрет тұсы қиылды.',
      factSource:{label:'ҚР Мәдениет және ақпарат министрлігі',url:'https://www.gov.kz/org/mam/press/news/details/1240642?lang=kk'}
    },
    {
      id:'manshuk',name:'Мәншүк Мәметова',caption:'Невель түбінде пулеметші болды.',clue:'Невель түбіндегі шайқасқа пулеметші ретінде қатысты.',
      file:'M._Mametova,_Komsomolskaya_Pravda_image.jpg',
      credit:'«Комсомольская правда», 1944 жылғы 16 сәуір. Фотографы белгісіз. Қоғамдық игілік.',
      factSource:{label:'Целиноград аудандық кітапханасы',url:'https://cb-celin.akmo.gov.kz/page/read/Manshuk_Mametova.html'}
    },
    {
      id:'kanysh',name:'Қаныш Сәтбаев',caption:'Ғылым академиясын басқарды.',clue:'Қазақ КСР Ғылым академиясының тұңғыш президенті болды.',
      file:'Qanyş_Sätpaev_2024_stamp_(1444).jpg',
      credit:'А. Сағырбаев, Қазпошта, 2024 жылғы пошта маркасы. Қоғамдық игілік. Портрет тұсы қиылды.',
      factSource:{label:'Қазақстан Республикасы Президентінің Архиві',url:'https://archive.president.kz/news/k-i-satpaev-i-fundamentalnaya-nauka-kazakhstana/'}
    },
    {
      id:'denis-ten',name:'Денис Тен',caption:'Сочиде мұзда қола алды.',clue:'Сочиде мәнерлеп сырғанаудан Олимпиада қоласын алды.',
      file:'Denis_Ten_at_the_2016_Trophée_de_France_-_Awarding_ceremony_(cropped).jpg',
      credit:'David W. Carmichael, davecskatingphoto.com, 2016 жыл. Қиылған фотосурет кішірейтіліп, WebP пішімінде сақталды.',
      license:{label:'CC BY-SA 3.0',url:'https://creativecommons.org/licenses/by-sa/3.0/'},
      factSource:{label:'Халықаралық конькимен жүгіру одағы',url:'https://isu-skating.com/en/figure-skating/skaters/denis-ten/'}
    }
  ].map(p=>({...p,art:'portrait-'+p.id,source:{label:'Портреттің түпнұсқасы',url:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.file)}}));

  function element(tag,className,text){
    const item=document.createElement(tag);
    if(className)item.className=className;
    if(text!==undefined)item.textContent=text;
    return item;
  }
  function button(className,text){
    const item=element('button',className,text);item.type='button';return item;
  }
  function photo(person){
    const image=element('img'),key=person.art;
    image.src=`assets/${key}.webp`;
    image.alt=person.name+' · '+(person.imageLabel||'Портрет');
    image.draggable=false;
    return image;
  }
  function link(source){
    const a=element('a','',source.label);a.href=source.url;
    if(!source.url.startsWith('#')){a.target='_blank';a.rel='noopener noreferrer';}
    return a;
  }
  function pictureGuide(people){
    const details=element('details','memory-guide');
    details.append(element('summary','','Тұлғаларды танып ал · дереккөздер'));
    const list=element('div','memory-references');
    for(const person of people){
      const row=element('article'),content=element('div');
      const meta=element('small','memory-credit',person.credit+' ');
      if(person.license)meta.append(link(person.license));
      const refs=element('div','memory-links');refs.append(link(person.source),link(person.factSource));
      content.append(element('h3','',person.name),element('p','',person.clue),meta,refs);
      const img=photo(person);img.alt='';img.loading='lazy';row.append(img,content);list.append(row);
    }
    details.append(list);return details;
  }

  function shuffle(items){
    for(let last=items.length-1;last>0;last--){
      const other=Math.floor(Math.random()*(last+1));
      [items[last],items[other]]=[items[other],items[last]];
    }
    return items;
  }

  function mountMemory(root,options={}){
    if(!root)return;
    const launch=button('memory-launch');
    launch.setAttribute('aria-haspopup','dialog');
    launch.innerHTML='<span class="memory-icon" aria-hidden="true"><i></i><b>✧</b></span><span><strong>Тұлғаны таны</strong><small>20 карточканы ашып, портрет пен деректі жұптастыр.</small></span><span class="memory-play">Ойнау</span>';
    root.replaceChildren(launch);
    launch.onclick=()=>openGame(root,launch);
    if(options.open)openGame(root,launch);
  }

  function openGame(root,launch){
    if(!root)return;
    if(root.querySelector('.memory-dialog[open]'))return;
    const dialog=element('dialog','memory-dialog');
    dialog.setAttribute('aria-label','Тұлғаны таны');
    dialog.innerHTML='<div class="memory-header"><h2>Тұлғаны таны</h2><button type="button" class="memory-close" aria-label="Ойынды жабу">×</button></div>'+
      '<p class="memory-intro">Әр айналымда тарихи бейнесі сақталған 70 тұлғаның арасынан 10 адам кездейсоқ таңдалады: фотосурет, марка, мүсін не көне портрет. ImageGen салған көркем бейнелер бұл ойынға қосылмайды. Бейнені сол адам туралы дерекпен жұптастыр.</p>'+
      '<div class="memory-toolbar"><div class="memory-tally"><b class="memory-count"></b><span class="memory-moves"></span></div><label class="memory-slow"><input type="checkbox"> Оқуға көбірек уақыт</label><button type="button" class="memory-replay memory-redeal">Жаңа ондық</button></div>'+
      '<div class="memory-note"><p class="memory-status" role="status" aria-live="polite" aria-atomic="true"></p></div>'+
      '<div class="memory-board" role="group" aria-label="Жабық карточкалар алаңы"></div>'+
      '<div class="memory-finish" hidden><h3>Барлық он тұлғаны таныдың!</h3><p></p><button type="button" class="memory-replay">Қайта ойнау</button></div>';
    root.append(dialog);
    const board=dialog.querySelector('.memory-board');
    const status=dialog.querySelector('.memory-status');
    const slow=dialog.querySelector('.memory-slow input');
    const finish=dialog.querySelector('.memory-finish');
    const replay=finish.querySelector('.memory-replay');
    let people=[],first=null,locked=false,pairs=0,turns=0,timer=0;
    function tally(){
      dialog.querySelector('.memory-count').textContent='Табылған жұп '+pairs+' / '+people.length;
      dialog.querySelector('.memory-moves').textContent='Жүріс саны '+turns;
    }
    function back(card,slot){
      card.className='memory-card';
      card.setAttribute('aria-label',(slot+1)+'-карточка, жабық');
      card.setAttribute('aria-pressed','false');
      const motif=element('span','memory-seal');motif.setAttribute('aria-hidden','true');
      const number=element('span','memory-number',String(slot+1));number.setAttribute('aria-hidden','true');
      card.replaceChildren(motif,number);
    }
    function open(card,person,side){
      card.classList.add('memory-open','memory-'+side);
      card.setAttribute('aria-pressed','true');
      const number=Number(card.dataset.slot)+1;
      card.setAttribute('aria-label',number+'-карточка. '+(side==='portrait'?'Портрет. '+person.name:'Дерек. '+person.clue));
      if(side==='portrait')card.replaceChildren(photo(person),element('span','memory-image-kind',person.imageLabel));
      else card.replaceChildren(element('span','memory-clue-copy memory-full',person.clue),element('span','memory-clue-copy memory-short',person.caption));
    }
    function choose(card,person,side){
      if(locked||first?.card===card||!board.contains(card))return;
      open(card,person,side);
      if(!first){
        first={card,person,side};
        status.textContent=side==='portrait'?'Портрет ашылды. Жұбын ізде.':person.clue+' Енді портретін ізде.';
        return;
      }
      const previous=first;
      first=null;locked=true;turns++;
      const correct=previous.person===person&&previous.side!==side;
      if(correct)pairs++;
      tally();
      status.textContent=correct?'Жұп табылды! '+person.name+'.':'Бұл екі карточка жұп құрмайды. Орындарын есте сақта.';
      for(const c of [previous.card,card])c.classList.add(correct?'memory-hit':'memory-miss');
      timer=window.setTimeout(()=>{
        if(!dialog.open||!dialog.isConnected)return;
        locked=false;
        if(correct){
          const restore=[previous.card,card].includes(document.activeElement);
          previous.card.remove();card.remove();
          if(pairs===people.length){
            board.hidden=true;finish.hidden=false;
            finish.querySelector('p').textContent='20 карточканың жұбын '+turns+' жүрісте таптың.';
            status.textContent=person.name+' — соңғы жұп. Ойын аяқталды.';replay.focus();
          }else if(restore){
            const remaining=[...board.querySelectorAll('button')];
            const target=remaining.find(b=>Number(b.dataset.slot)>Number(card.dataset.slot))||remaining[0];
            target.focus({preventScroll:true});
          }
        }else{
          back(previous.card,Number(previous.card.dataset.slot));back(card,Number(card.dataset.slot));
          status.textContent='Карточкалар жабылды. Келесі жұпты ізде.';
        }
      },correct?540:slow.checked?5500:1900);
    }
    function deal(){
      window.clearTimeout(timer);first=null;locked=false;turns=0;pairs=0;
      const candidates=shuffle(window.TARIH_MEMORY_PEOPLE.filter(p=>p.kind!=='illustration'));
      people=candidates.slice(0,10);
      const signature=()=>people.map(p=>p.id).sort().join('|');
      if(signature()===lastGroup)people[9]=candidates[10];
      lastGroup=signature();
      try{sessionStorage.setItem('tarih-memory-last-ten',lastGroup);}catch{}
      const deck=shuffle(people.flatMap(person=>['portrait','clue'].map(side=>({person,side}))));
      dialog.querySelector('.memory-guide')?.remove();
      dialog.append(pictureGuide(people));
      board.replaceChildren();board.hidden=false;finish.hidden=true;
      deck.forEach(({person,side},index)=>{
        const cell=element('div','memory-cell'),card=button('memory-card');
        card.dataset.slot=String(index);card.dataset.id=person.id;card.dataset.side=side;back(card,index);
        card.onclick=()=>choose(card,person,side);
        cell.append(card);board.append(cell);
      });
      status.textContent='Бірінші карточканы таңда.';tally();
    }
    board.addEventListener('keydown',event=>{
      const moves=['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'];
      if(!moves.includes(event.key)||!event.target.matches('button'))return;
      event.preventDefault();
      const cards=[...board.querySelectorAll('button')],n=cards.length;
      const key=event.key,at=cards.indexOf(event.target);
      let index=at;
      if(key==='Home')index=0;
      else if(key==='End')index=n-1;
      else if(key==='ArrowRight')index=(at+1)%n;
      else if(key==='ArrowLeft')index=(at+n-1)%n;
      else{
        const columns=getComputedStyle(board).gridTemplateColumns.split(' ').length;
        const slot=Number(event.target.dataset.slot),step=key==='ArrowDown'?columns:-columns;
        let current=slot+step;
        while(current>=0&&current<people.length*2){
          const possible=cards.findIndex(c=>Number(c.dataset.slot)===current);
          if(possible>=0){index=possible;break;}
          current+=step;
        }
      }
      cards[index].focus();
    });
    dialog.querySelector('.memory-close').onclick=()=>dialog.close();
    replay.onclick=()=>{deal();board.querySelector('button').focus();};
    dialog.querySelector('.memory-redeal').onclick=replay.onclick;
    dialog.addEventListener('close',()=>{
      window.clearTimeout(timer);dialog.remove();
      if(launch?.isConnected)launch.focus();
    },{once:true});
    deal();dialog.showModal();board.querySelector('button').focus({preventScroll:true});
    return dialog;
  }
  let lastGroup='';
  try{lastGroup=sessionStorage.getItem('tarih-memory-last-ten')||'';}catch{}
  window.TARIH_ARCHIVE_PICTURES=originalPortraits;
  window.mountMemory=mountMemory;
  window.openTarihMemory=openGame;
})();
