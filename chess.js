'use strict';
(() => {
  const E = window.SANA_CHESS;
  const fileNames = 'abcdefgh';
  const backRank = ['r','n','b','q','k','b','n','r'];
  const symbols = {w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
  const tr = (...forms) => window.SANA_I18N.pick(...forms);
  const pieces = {p:['Жаяу әскер','Пешка','Pawn'], n:['Ат','Конь','Knight'], b:['Піл','Слон','Bishop'], r:['Тура','Ладья','Rook'], q:['Уәзір','Ферзь','Queen'], k:['Патша','Король','King']};
  const pieceName = type => tr(...pieces[type]);
  const roster = {
    kerey:['Керей хан','Керей-хан','Kerey Khan'], zhanibek:['Жәнібек хан','Жанибек-хан','Zhanibek Khan'],
    kasym:['Қасым хан','Касым-хан','Kasym Khan'], haknazar:['Хақназар хан','Хакназар-хан','Haqnazar Khan'],
    tauekel:['Тәуекел хан','Тауекель-хан','Tauekel Khan'], esim:['Есім хан','Есим-хан','Esim Khan'],
    zhangir:['Жәңгір хан','Жангир-хан','Zhangir Khan'], tauke:['Тәуке хан','Тауке-хан','Tauke Khan'],
    abylai:['Абылай хан','Абылай-хан','Abylai Khan'], tole:['Төле би','Толе би','Tole Bi'],
    kazybek:['Қазыбек би','Казыбек би','Kazybek Bi'], aiteke:['Әйтеке би','Айтеке би','Aiteke Bi'],
    kabanbai:['Қабанбай батыр','Кабанбай-батыр','Kabanbai Batyr'], bogenbai:['Бөгенбай батыр','Богенбай-батыр','Bogenbai Batyr'],
    bukhar:['Бұқар жырау','Бухар-жырау','Bukhar Zhyrau'], bopai:['Бопай ханым','Бопай-ханым','Bopai Khanym']
  };
  const firstTeam = ['kabanbai','bogenbai','tole','zhanibek','kerey','kazybek','bopai','tauke'];
  const rivalGroups = [
    ['XV–XVI ғғ. · Дешті Қыпшақ және Мәуереннахр','XV–XVI вв. · Дешт-и-Кыпчак и Мавераннахр','15th–16th centuries · Dasht-i Qipchaq and Transoxiana'],
    ['XVII–XVIII ғғ. · Ташкент және Жоңғария','XVII–XVIII вв. · Ташкент и Джунгария','17th–18th centuries · Tashkent and Dzungaria']
  ];
  const rivals = {
    abulkhayr:[0,['Әбілқайыр хан','Абулхайр-хан','Abu’l-Khayr Khan'],'#lesson/khanate'],
    shaybani:[0,['Мұхаммед Шайбани','Мухаммед Шейбани','Muhammad Shaybani'],'https://e-history.kz/media/scorm/269/316/text/text.htm'],
    abdallah:[0,['II Абдаллах','Абдаллах II','Abdallah II'],'https://e-history.kz/ru/history-of-kazakhstan/show/9172'],
    baba:[0,['Баба сұлтан','Баба-султан','Baba Sultan'],'https://e-history.kz/ru/history-of-kazakhstan/show/9174'],
    tursun:[1,['Тұрсын хан','Турсун-хан','Tursun Khan'],'https://e-history.kz/media/scorm/217/154/text/text.htm'],
    batur:[1,['Батыр қонтайшы','Батур-хунтайджи','Batur Khong Tayiji'],'#person/zhangir'],
    galdan:[1,['Қалдан Бошоқты','Галдан-Бошогту','Galdan Boshugtu'],'https://e-history.kz/media/scorm/269/316/text/text.htm'],
    tsewang:[1,['Цеван Рабдан','Цэван-Рабдан','Tsewang Rabtan'],'https://e-history.kz/media/scorm/269/316/text/text.htm']
  };
  const rivalIds = Object.keys(rivals);
  const name = id => tr(...(roster[id] || rivals[id][1]));
  const title = () => tr('Дәуірлер шахматы','Шахматы эпох','Chess of the Ages');
  const labels = {
    won:['Мат. Сен жеңдің!','Мат. Ты победил!','Checkmate. You win!'],lost:['Мат. Қарсылас жеңді.','Мат. Победил соперник.','Checkmate. Your opponent wins.'],
    stalemate:['Пат. Тең ойын.','Пат. Ничья.','Stalemate. Draw.'],repetition:['Үш рет қайталану. Тең ойын.','Троекратное повторение. Ничья.','Threefold repetition. Draw.'],
    insufficient:['Мат қоюға фигура жетпейді. Тең ойын.','Недостаточно материала для мата. Ничья.','Insufficient material. Draw.'],fifty:['50 жүріс ережесі. Тең ойын.','Правило 50 ходов. Ничья.','Fifty-move rule. Draw.']
  };
  const storageKey = 'sana-chess-v1';
  function fresh(){return {team:[...firstTeam],difficulty:'club',playing:false,moves:[]};}
  function read(){
    try{
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (!data || data.team.length!==8 || new Set(data.team).size!==8 || !data.team.every(id=>Object.hasOwn(roster,id)) || !Array.isArray(data.moves)) return fresh();
      if (!['learner','club','scholar'].includes(data.difficulty)) data.difficulty='club';
      E.replay(data.moves,data.team,rivalIds);
      return data;
    }catch{return fresh();}
  }

  function render(_, {esc,crumbs}) {
    const root = document.getElementById('main'), state = read();
    let {game, identities} = E.replay(state.moves,state.team,rivalIds);
    let selected=null, pending=null, inspected=null, timer=null, worker=null, closed=false, confirming=false, botError=false;
    const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}};
    const clean=()=>{closed=true;clearTimeout(timer);worker?.terminate();root.removeEventListener('click',click);root.removeEventListener('change',change);root.removeEventListener('keydown',keyboard);};
    const levelNames={
      learner:tr('Бастапқы','Начинающий','Beginner'),
      club:tr('Клубтық','Клубный','Club'),
      scholar:tr('Тәжірибелі','Опытный','Experienced')
    };
    function portrait(id){
      const record=window.TARIH_MEMORY_PEOPLE.find(p=>p.id===id);
      return record ? '<img class="ce-portrait" src="assets/'+esc(record.art)+'.webp" alt="">' : '';
    }
    function setup(){
      const lineup = state.team.map((id,i)=>`<label class="ce-slot">${portrait(id)}<span class="ce-slot-copy"><small>${fileNames[i]}1 · ${pieceName(backRank[i])}</small><select data-slot="${i}">${Object.keys(roster).map(a=>`<option value="${a}" ${a===id?'selected':''}>${esc(name(a))}</option>`).join('')}</select></span></label>`).join('');
      return `<div class="ce-setup">
        <div class="ce-title"><h1>${title()}</h1><p>${tr('Сегіз фигураға тұлға таңда. Ақтармен ойна, жергілікті қарсылас қаралармен жауап береді.','Выбери восемь исторических персонажей. Ты играешь белыми, локальный соперник отвечает чёрными.','Choose eight historical figures for your back rank. You play White against a local opponent.')}</p></div>
        <section class="ce-roster"><h2>${tr('Сенің құрамың','Твой состав','Your lineup')}</h2><div class="ce-lineup">${lineup}</div>
        <div class="ce-launch"><label>${tr('Қарсылас деңгейі','Уровень соперника','Opponent level')} <select data-level>${Object.entries(levelNames).map(([key,text])=>`<option value="${key}" ${key===state.difficulty?'selected':''}>${text}</option>`).join('')}</select></label>
        <button class="btn" data-action="start">${tr('Партияны бастау','Начать партию','Start game')}</button></div></section>
        <details class="ce-details"><summary>${tr('Қарсыластың сегіз тұлғасы','Восемь фигур соперника','The eight opposing figures')}</summary>
        <p>${tr('Құрамада әр кезеңдегі саяси қарсыластар бар. Партия — шартты кездесу.','За чёрных играют политические соперники разных эпох. Партия представляет условную встречу.','Black represents political rivals from different periods in an imagined match.')}</p>
        ${rivalGroups.map((group,i)=>`<h3>${tr(...group)}</h3><p>${rivalIds.filter(id=>rivals[id][0]===i).map(id=>`<a href="${rivals[id][2]}">${esc(name(id))}</a>`).join(' · ')}</p>`).join('')}</details></div>`;
    }
    function status(){
      const result=E.outcome(game);
      if(result) return tr(...labels[result]);
      if(botError) return tr('Қарсылас жүрісті аяқтай алмады.','Соперник не завершил ход.','The opponent could not complete its turn.');
      const turn=game.turn()==='w'?tr('Сенің жүрісің','Твой ход','Your turn'):tr('Қарсылас ойланып жатыр…','Соперник выбирает ход…','Opponent is thinking…');
      return game.isCheck()?tr('Шах','Шах','Check')+' · '+turn:turn;
    }
    function squareHtml(square,targets,last){
      const p=game.get(square), id=identities[square];
      const arrival=targets.some(move=>move.to===square);
      const desc=[square,p&&tr(...(p.color==='w'?['Ақ','Белые','White']:['Қара','Чёрные','Black'])),p&&pieceName(p.type),id&&name(id)].filter(Boolean).join(' · ');
      const dark=(fileNames.indexOf(square[0])+Number(square[1]))%2===1;
      const classes=['ce-square',dark?'ce-dark':'ce-light',selected===square?'ce-selected':'',arrival?'ce-target':'',p?'ce-occupied':'',p?.color==='w'?'ce-white':'ce-black',last?.from===square||last?.to===square?'ce-last':'',p?.type==='k'&&game.turn()===p.color&&game.isCheck()?'ce-check':''].filter(Boolean);
      return `<button type="button" class="${classes.join(' ')}" data-square="${square}" title="${esc(desc)}" aria-label="${esc(desc)}" aria-pressed="${selected===square}" tabindex="${square===(selected||'e2')?0:-1}">
        ${square[0]==='a'?`<i class="ce-rank">${square[1]}</i>`:''}${square[1]==='1'?`<i class="ce-file">${square[0]}</i>`:''}
        ${p?`<span class="ce-piece" aria-hidden="true">${symbols[p.color][p.type]}</span>`:''}
        ${id?`<small aria-hidden="true">${esc(name(id))}</small>`:''}</button>`;
    }
    function playing(){
      const history=game.history({verbose:true}), last=history.at(-1);
      const targets=selected?game.moves({square:selected,verbose:true}):[];
      const squares=Array.from({length:8},(_,i)=>[...fileNames].map(f=>squareHtml(f+(8-i),targets,last)).join('')).join('');
      const id=identities[inspected], detail=id?`<a href="${roster[id]?'#person/'+id:rivals[id][2]}">${esc(name(id))} · ${tr('Дерек','Источник','Source')}</a>`:'';
      return `<div class="ce-match"><header><h1>${title()}</h1><span class="ce-status${E.outcome(game)?' is-over':''}" role="status">${status()}</span></header>
      <div class="ce-layout"><div class="ce-board-column"><div class="ce-rail"><span>♚ ${tr('Қарсылас','Соперник','Opponent')}</span><small>${levelNames[state.difficulty]}</small></div>
      <div class="ce-board" role="group" aria-label="${tr('Шахмат тақтасы','Шахматная доска','Chessboard')}">${squares}</div>
      <div class="ce-rail"><span>♔ ${tr('Ақтар · сен','Белые · ты','White · you')}</span><small>${tr('Жүріс','Ход','Move')} ${Math.floor(history.length/2)+1}</small></div></div>
      <aside class="ce-panel">${botError?`<button class="btn" data-action="retry">${tr('Қайталау','Повторить','Retry')}</button>`:''}
      ${pending?`<section class="ce-promotion"><h2>${tr('Фигура таңда','Выбери фигуру','Promote your pawn')}</h2>${['q','r','b','n'].map(p=>`<button data-promotion="${p}">${symbols.w[p]} ${pieceName(p)}</button>`).join('')}</section>`:''}
      <h2>${tr('Жүрістер','Запись партии','Move record')}</h2>${history.length?`<ol class="ce-moves">${history.filter((_,i)=>i%2===0).map((m,i)=>`<li><span>${esc(m.san)}</span><span>${esc(history[i*2+1]?.san||'…')}</span></li>`).join('')}</ol>`:`<p>${tr('Фигураны және белгіленген шаршыны таңда.','Выбери фигуру, затем подсвеченное поле.','Choose a piece, then a highlighted square.')}</p>`}
      ${detail?`<p class="ce-inspect">${detail}</p>`:''}
      ${confirming?`<p>${tr('Қазіргі партияны аяқтайсың ба?','Завершить текущую партию?','End this game?')}</p><button class="outline-btn" data-action="reset">${tr('Жаңа құрам','Новый состав','New lineup')}</button><button class="outline-btn" data-action="continue">${tr('Жалғастыру','Продолжить','Continue')}</button>`:`<button class="outline-btn" data-action="new">${tr('Жаңа партия','Новая партия','New game')}</button>`}</aside></div></div>`;
    }
    function paint(focus){
      root.innerHTML=`<div class="shell inner ce-shell">${crumbs([[tr('Жаттығу','Практика','Practice'),'#practice'],[title()]])}${state.playing?playing():setup()}</div>`;
      if(focus)root.querySelector('[data-square="'+focus+'"]')?.focus({preventScroll:true});
      const list=root.querySelector('.ce-moves');if(list)list.scrollTop=list.scrollHeight;
    }
    function apply(notation){
      const move=game.move(notation);
      E.moveIdentity(identities,move);
      state.moves.push(move.san);
      selected=null;pending=null;inspected=move.to;
      save();paint();
    }
    function runBot(){
      if(closed || !state.playing || pending || confirming || botError || game.turn()!=='b' || E.outcome(game))return;
      clearTimeout(timer);worker?.terminate();worker=null;
      const onMove=notation=>{
        worker?.terminate();worker=null;
        if(closed || confirming || game.turn()!=='b')return;
        if(!notation){botError=true;paint();return;}
        apply(notation);
      };
      const fallback=()=>{worker?.terminate();worker=null;timer=setTimeout(()=>{
        if (closed||confirming||game.turn()!=='b')return;
        try{onMove(E.chooseMove(game,'learner'));}catch{onMove(null);}
      },30);};
      timer=setTimeout(()=>{
        try{worker=new Worker('chess-worker.js');worker.onmessage=e=>e.data.error?fallback():onMove(e.data.move);worker.onerror=fallback;worker.postMessage({moves:state.moves,difficulty:state.difficulty});}
        catch{fallback();}
      },260);
    }
    function chooseSquare(square){
      inspected=square;
      if(!state.playing||confirming||pending||game.turn()!=='w'||E.outcome(game)){paint(square);return;}
      const move=selected&&game.moves({square:selected,verbose:true}).find(m=>m.to===square);
      if(move?.promotion){pending={from:selected,to:square};paint();root.querySelector('[data-promotion]')?.focus();return;}
      if(move){apply(move.san);runBot();return;}
      selected=selected!==square&&game.get(square)?.color==='w'?square:null;paint(square);
    }
    function change(e){
      if(e.target.matches('[data-level]'))state.difficulty=e.target.value;
      else if(e.target.matches('[data-slot]')){
        const slot=Number(e.target.dataset.slot), prev=state.team.indexOf(e.target.value);
        if(prev>=0)state.team[prev]=state.team[slot];
        state.team[slot]=e.target.value;paint();
        root.querySelector('[data-slot="'+slot+'"]').focus({preventScroll:true});
      }else return;
      save();
    }
    function click(e){
      const button=e.target.closest('button');if(!button)return;
      if(button.dataset.square){chooseSquare(button.dataset.square);return;}
      if(button.dataset.promotion && pending){apply({...pending,promotion:button.dataset.promotion});runBot();return;}
      switch(button.dataset.action){
        case 'start': state.playing=true;save();paint();break;
        case 'new': clearTimeout(timer);worker?.terminate();worker=null;confirming=true;paint();break;
        case 'continue':confirming=false;paint();runBot();break;
        case 'retry':botError=false;paint();runBot();break;
        case 'reset':
          state.moves=[];state.playing=false;confirming=false;botError=false;pending=null;selected=null;inspected=null;
          ({game,identities}=E.replay([],state.team,rivalIds));save();paint();break;
      }
    }
    function keyboard(e){
      if(!e.target.dataset.square)return;
      const offset={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
      if(!offset)return;e.preventDefault();
      const square=e.target.dataset.square;
      const x=Math.max(0,Math.min(7,fileNames.indexOf(square[0])+offset[0])), y=Math.max(1,Math.min(8,Number(square[1])+offset[1]));
      root.querySelector('[data-square="'+fileNames[x]+y+'"]').focus();
    }
    root.addEventListener('click',click);root.addEventListener('change',change);root.addEventListener('keydown',keyboard);
    paint();runBot();
    return {title:title(),dispose:clean};
  }
  window.TARIH_PLAY.register('chess',{nav:'practice',render});
})();
