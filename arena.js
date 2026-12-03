'use strict';

(() => {
  const {question,topics} = window.SANA_ARENA_BANK;
  const rules = window.SANA_ARENA;
  const pick = (...values) => window.SANA_I18N.pick(...values);
  const battleName = () => pick('Дала сайысы','Баттл знаний','Steppe Challenge');
  const mapName = () => pick('Дала бекіністері','Крепости степи','Steppe Strongholds');
  const topicNames = {
    ancient:['Ежелгі Қазақстан','Древний Казахстан','Ancient Kazakhstan'],
    turkic:['Түркі дәуірі','Тюркская эпоха','Turkic era'],
    medieval:['Орта ғасырлар','Средневековье','Medieval steppe'],
    'khanate-era':['Қазақ хандығы','Казахское ханство','Kazakh Khanate'],
    imperial:['Империя дәуірі','Имперская эпоха','Imperial era'],
    modern:['Кеңестік Қазақстан','Советский Казахстан','Soviet Kazakhstan'],
    republic:['Тәуелсіздік','Независимый Казахстан','Independence']
  };
  const nameOf = id => pick(...topicNames[id]);
  const who = side => [pick('Сен','Вы','You'),pick('Бүркіт','Беркут','Golden Eagle'),pick('Тұлпар','Тулпар','Tulpar')][side];
  const levelNames = () => [pick('Жеңіл','Легко','Easy'),pick('Орташа','Средне','Medium'),pick('Қиын','Сложно','Hard')];
  const allIds = topics.flatMap(topic => topic.lessons);
  const memory = {};
  // Navigation and language changes retain the game. Different tabs can play independently.
  function save(mode,state) {
    memory[mode] = state;
    try { sessionStorage.setItem('sana-arena-v1-'+mode,JSON.stringify(state)); } catch {}
  }
  function restore(mode) {
    if (memory[mode]) return memory[mode];
    try {
      const value = JSON.parse(sessionStorage.getItem('sana-arena-v1-'+mode) || 'null');
      if (!value || ![0,1,2].includes(value.level)) return null;
      if (mode === 'battle') {
        if (!['pick','bot-pick','ask','opponent','review','end'].includes(value.phase) ||
            !Array.isArray(value.rounds) || value.rounds.length > 4 ||
            value.rounds.some(r => !topics.some(t => t.id === r.topic) || r.ids?.length !== 3 ||
              !r.ids.every(id=>allIds.includes(id)) || !Array.isArray(r.player) || r.player.length>3 || r.bot?.length!==3)) return null;
      } else if (!['select','ask','judgement','bots','end'].includes(value.phase) || value.owners?.length !== rules.cells.length ||
        !value.owners.every(x => [-1,0,1,2].includes(x)) || !Number.isInteger(value.round) ||
        !Array.isArray(value.deck) || value.deck.some(id=>!allIds.includes(id)) || !Array.isArray(value.log)) return null;
      return value;
    } catch { return null; }
  }
  function render(mode,ctx) {
    const isBattle = mode === 'battle';
    const {esc,crumbs,ic} = ctx;
    const main = document.getElementById('main');
    let state = restore(mode), level = state?.level ?? 1, timer = 0, confirmReset = false;
    const name = isBattle ? battleName : mapName;
    const bind = (selector,callback) => main.querySelectorAll(selector).forEach(el => el.addEventListener('click',event=>callback(el,event)));
    const delay = (callback, duration) => {clearTimeout(timer);timer=setTimeout(callback,duration);};
    const repaint = () => {if(state)save(mode,state); draw();};
    const roundWord = () => pick('Раунд','Раунд','Round');
    const sourceLink = id => '<a class="ar-source" href="#lesson/'+esc(id)+'">'+ic('book')+pick('Сабақты оқу','Открыть урок','Read the lesson')+'</a>';
    function frame(body,tools='') {
      main.innerHTML = '<section class="shell inner ar-stage ar-'+mode+'" data-i18n-skip>'+
        crumbs([[pick('Жаттығу','Практика','Practice'),'#practice'],[name()]])+
        '<div class="ar-top"><h1>'+esc(name())+'</h1>'+tools+'</div>'+body+'</section>';
    }
    function difficulty() {
      return '<fieldset class="ar-level"><legend>'+pick('Бот деңгейі','Сложность бота','Bot difficulty')+'</legend>'+
        levelNames().map((label,i)=>'<label><input type="radio" name="arena-level" value="'+i+'" '+(i===level?'checked':'')+'><span>'+label+'</span></label>').join('')+'</fieldset>';
    }
    function setup() {
      const entry = isBattle ? pick('Кезекпен тақырып таңдап, әр раундта ботпен бірдей үш сұраққа жауап бер. Төрт раундта көбірек ұпай жина.','Вы с ботом по очереди выбираете тему и отвечаете на одни и те же три вопроса. Победит тот, кто наберёт больше очков за четыре раунда.','Take turns picking a topic. You and the bot answer the same three questions each round. The higher score after four rounds wins.')
        : pick('Екі ботқа қарсы сегіз айналым ойна. Көрші аймақты таңда да, атластағы сұраққа дұрыс жауап беріп, оны иелен. Мұнара екі ұпай береді.','Сыграйте восемь ходов против двух ботов. Выберите соседнюю область и ответьте на вопрос атласа, чтобы занять её. За башню дают два очка.','Play eight turns against two bots. Pick an adjacent district and answer an atlas question to claim it. Towers are worth two points.');
      frame('<div class="ar-entry"><div><div class="ar-symbol" aria-hidden="true">'+ic(isBattle?'award':'map')+'</div><h2>'+pick(isBattle?'Тақырыпты сен таңда':'Картаға шық',isBattle?'Выберите свою тему':'Разверните карту',isBattle?'Pick your ground':'Unfold the map')+'</h2><p>'+entry+'</p>'+difficulty()+
        '<button type="button" class="ar-primary" data-start>'+pick('Ойынды бастау','Начать игру','Start game')+'</button></div></div>');
      bind('[data-start]',()=>{
        level=Number(main.querySelector('[name="arena-level"]:checked').value);
        state=isBattle ? {level,rounds:[],phase:'pick',botShown:0}
          : {level,owners:rules.initialOwners(),phase:'select',round:1,deck:rules.shuffled(allIds),log:[],moves:[],target:null,id:null,answer:null};
        repaint();
      });
    }
    function chrome(body) {
      const tools = '<button type="button" class="ar-subtle" data-reset>'+pick('Қайта бастау','Начать заново','Restart')+'</button>';
      const confirm = confirmReset ? '<div class="ar-confirm"><strong>'+pick('Партияны басынан бастаймыз ба?','Начать новую партию?','Start a new game?')+'</strong><button class="ar-primary" data-yes>'+pick('Иә','Да','Yes')+'</button><button class="ar-subtle" data-no>'+pick('Жалғастыру','Продолжить','Continue')+'</button></div>' : '';
      frame(confirm+body,tools);
      bind('[data-reset]',()=>{clearTimeout(timer);confirmReset=true;draw();});
      bind('[data-yes]',()=>{save(mode,null);state=null;confirmReset=false;draw();});
      bind('[data-no]',()=>{confirmReset=false;draw();});
    }
    function card(id,onAnswer) {
      const q=question(id);
      return {html:'<div class="ar-question"><h2>'+esc(q.text)+'</h2><div class="ar-options">'+q.options.map((opt,i)=>
        '<button data-answer="'+i+'"><b aria-hidden="true">'+String.fromCharCode(65+i)+'</b><span>'+esc(opt)+'</span></button>').join('')+'</div></div>',
        mount:()=>bind('[data-answer]',el=>{if(!confirmReset)onAnswer(Number(el.dataset.answer));})};
    }
    function scoreboard(scores) {
      return '<div class="ar-scoreboard">'+scores.map((score,i)=>'<div class="ar-player ar-team-'+i+'"><span class="ar-avatar" aria-hidden="true">'+ic(['compass','award','workshop'][i])+'</span><span>'+who(i)+'</span><strong aria-label="'+esc(pick('Ұпай','Очки','Score'))+'">'+score+'</strong></div>').join('')+'</div>';
    }
    function finish(scores) {
      const high=Math.max(...scores), winners=scores.map((s,i)=>s===high?who(i):null).filter(Boolean);
      const title=winners.length>1?pick('Тең ойын','Ничья','Draw'):winners[0]===who(0)?pick('Сен жеңдің!','Вы победили!','You won!'):pick('Жеңімпаз','Победитель','Winner')+' · '+winners[0];
      return '<div class="ar-finish"><div class="ar-symbol">'+ic('award')+'</div><h2>'+esc(title)+'</h2>'+scoreboard(scores)+'<button class="ar-primary" data-again>'+pick('Тағы ойнау','Сыграть ещё','Play again')+'</button></div>';
    }
    function again(){bind('[data-again]',()=>{state=null;save(mode,null);draw();});}
    function battle() {
      const rounds=state.rounds,last=rounds.at(-1);
      const reviewed=['review','end'].includes(state.phase)?rounds:rounds.slice(0,-1);
      const complete=['pick','bot-pick'].includes(state.phase)?rounds:reviewed;
      const scores=['player','bot'].map(side=>complete.reduce((sum,r)=>sum+rules.score(r,side,question),0));
      const banner=scoreboard(scores);
      const available=topics.filter(t=>!rounds.some(r=>r.topic===t.id));
      const openRound=topic=>{rounds.push(rules.beginRound(topic,question,state.level));state.phase='ask';state.botShown=0;repaint();};
      if(state.phase==='end'){chrome(finish(scores));again();return;}
      if(['pick','bot-pick'].includes(state.phase)){
        const bot=state.phase==='bot-pick';
        chrome(banner+'<div class="ar-round"><span>'+roundWord()+' '+(rounds.length+1)+' / 4</span><h2>'+ (bot?pick('Бүркіт тақырып таңдап жатыр…','Беркут выбирает тему…','Golden Eagle is choosing a topic…'):pick('Тақырып таңда','Выберите тему','Choose a topic'))+'</h2></div>'+
          '<div class="ar-topics">'+available.map(t=>'<button data-topic="'+t.id+'" '+(bot?'disabled':'')+' style="--art:url(assets/'+t.art+'.webp)"><span>'+esc(nameOf(t.id))+'</span></button>').join('')+'</div>');
        if(bot&&!confirmReset) delay(()=>openRound(rules.shuffled(available)[0]),950);
        else bind('[data-topic]',el=>{if(!confirmReset&&!bot)openRound(available.find(t=>t.id===el.dataset.topic));});
        return;
      }
      const heading='<div class="ar-round"><span>'+roundWord()+' '+rounds.length+' / 4</span><h2>'+esc(nameOf(last.topic))+'</h2></div>';
      if(state.phase==='ask'){
        const n=last.player.length, item=card(last.ids[n],answer=>{last.player.push(answer);if(last.player.length===3)state.phase='opponent';repaint();});
        chrome(banner+heading+'<div class="ar-track" aria-label="'+pick('Сұрақ','Вопрос','Question')+' '+(n+1)+' / 3">'+[0,1,2].map(i=>'<i class="'+(i<=n?'lit':'')+'"></i>').join('')+'<span>'+(n+1)+' / 3</span></div>'+item.html);item.mount();return;
      }
      if(state.phase==='opponent'){
        chrome(banner+heading+'<section class="ar-reveal" role="status"><span class="ar-symbol">'+ic('award')+'</span><h2>'+pick('Бүркіт сол үш сұраққа жауап беруде','Беркут отвечает на те же три вопроса','Golden Eagle is answering the same three questions')+'</h2><p>'+state.botShown+' / 3</p></section>');
        if(!confirmReset)delay(()=>{if(state.botShown<3)state.botShown++;else state.phase='review';repaint();},520);return;
      }
      const review=last.ids.map((id,i)=>{const q=question(id);return '<article class="ar-review"><h3>'+esc(q.text)+'</h3><div class="ar-picks">'+
        ['player','bot'].map((side,j)=>'<span class="'+(last[side][i]===q.correct?'yes':'no')+'">'+esc(who(j))+' · '+esc(q.options[last[side][i]])+'</span>').join('')+'</div><p><strong>'+pick('Дұрыс жауап','Верный ответ','Correct answer')+' · </strong>'+esc(q.options[q.correct])+'</p><p>'+esc(q.explanation)+'</p>'+sourceLink(id)+'</article>';}).join('');
      chrome(banner+heading+'<div class="ar-reviews">'+review+'</div><button class="ar-primary" data-next>'+ (rounds.length===4?pick('Қорытынды','Итоги','Results'):pick('Келесі раунд','Следующий раунд','Next round'))+'</button>');
      bind('[data-next]',()=>{state.phase=rounds.length===4?'end':rounds.length%2===1?'bot-pick':'pick';repaint();});
    }
    const region = id => {
      const col=rules.cells[id].q+Math.min(2,rules.cells[id].r+2);
      return String.fromCharCode(65+rules.cells[id].r+2)+(col+1);
    };
    function board(){
      const legal=rules.targets(state.owners,0);
      return '<div class="ar-board" role="group" aria-label="'+pick('Ойын картасы','Игровая карта','Game map')+'">'+rules.cells.map(cell=>{
        const i=cell.id, owner=state.owners[i], camp=rules.camps.includes(i),tower=rules.towers.includes(i), active=state.phase==='select'&&legal.includes(i);
        const label=region(i)+' · '+(camp?pick('Орда','Ставка','Camp'):tower?pick('Мұнара','Башня','Tower'):pick('Аймақ','Область','District'))+' · '+(owner<0?pick('Бос','Свободно','Neutral'):who(owner));
        return '<button type="button" style="--x:'+cell.x+'%;--y:'+cell.y+'%" data-cell="'+i+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" class="ar-cell ar-owner-'+(owner+1)+(active?' ar-open':'')+(state.target===i?' ar-selected':'')+'" '+(active?'':'disabled')+'><span>'+(camp?'⚑':tower?'♜':'')+' '+region(i)+'</span></button>';}).join('')+'</div>';
    }
    function drawId(){if(!state.deck.length)state.deck=rules.shuffled(allIds);return state.deck.pop();}
    function territory(){
      const scores=[0,1,2].map(i=>rules.points(state.owners,i));
      if(state.phase==='end'){chrome(finish(scores)+board());again();return;}
      const label=side=>'<span class="ar-key ar-team-'+side+'">'+esc(who(side))+'</span>';
      const legend='<div class="ar-legend">'+[0,1,2].map(label).join('')+'<span>♜ '+pick('2 ұпай','2 очка','2 points')+'</span></div>';
      const visual='<div class="ar-map-panel">'+board()+legend+'</div>';
      let action='',mount=()=>{};
      if(state.phase==='select'){
        action='<h2>'+pick('Қай аймақты таңдайсың?','Какую область занять?','Which district will you claim?')+'</h2><p>'+pick('Белгіленген көрші аймақты таңда. Әр бекіністің өз байрағы бар.','Выберите подсвеченную соседнюю область. Стартовые ставки защищены.','Choose a highlighted neighbouring district. Starting camps are protected.')+'</p>';
        if(!rules.targets(state.owners,0).length)action+='<button class="ar-primary" data-pass>'+pick('Жүрісті өткізу','Пропустить ход','Pass turn')+'</button>';
        mount=()=>{bind('[data-cell]:not(:disabled)',el=>{if(confirmReset)return;state.target=Number(el.dataset.cell);state.id=drawId();state.phase='ask';repaint();});bind('[data-pass]',()=>startBots());};
      } else if(state.phase==='ask'){
        const item=card(state.id,answer=>{state.answer=answer;state.won=rules.capture(state.owners,0,state.target,answer===question(state.id).correct);state.phase='judgement';repaint();});
        action='<span class="ar-place">'+region(state.target)+'</span>'+item.html;mount=item.mount;
      } else if(state.phase==='judgement'){
        const q=question(state.id);
        action='<span class="ar-place">'+region(state.target)+'</span><h2>'+(state.won?pick('Аймақ сенікі','Область ваша','District claimed'):pick('Аймақ қолдан шықты','Область удержана','Claim unsuccessful'))+'</h2><p><b>'+esc(q.options[q.correct])+'</b></p><p>'+esc(q.explanation)+'</p>'+sourceLink(state.id)+'<button class="ar-primary" data-bots>'+pick('Боттар жүрісі','Ход ботов','Bots’ turn')+'</button>';
        mount=()=>bind('[data-bots]',startBots);
      } else {
        action='<h2>'+pick('Қарсыластар жүрісі','Ходы соперников','Rivals’ moves')+'</h2><div class="ar-logs" role="status">'+state.moves.map(move=>{const prefix=esc(who(move.side));if(move.id===null)return '<p>'+prefix+' · '+pick('Жүріс жоқ','Нет хода','No move')+'</p>';
          const q=question(move.id);
          return '<details><summary>'+prefix+' · '+region(move.target)+' · '+(move.won?pick('иеленді','захвачено','claimed'):pick('иелене алмады','без захвата','held'))+'</summary><p>'+esc(q.text)+'</p><p>'+pick('Бот жауабы','Ответ бота','Bot answer')+' · '+esc(q.options[move.answer])+'</p>'+sourceLink(move.id)+'</details>';}).join('')+'</div>';
        if(state.moves.length===2)action+='<button class="ar-primary" data-next>'+(state.round===8?pick('Қорытынды','Итоги','Results'):pick('Келесі жүріс','Следующий ход','Next turn'))+'</button>';
        mount=()=>{
          if(state.moves.length<2&&!confirmReset)delay(()=>{
            const side=state.moves.length+1,target=rules.botTarget(state.owners,side);
            const move={side,target,id:null};
            if(target!==null){move.id=drawId();const q=question(move.id);move.answer=rules.botAnswer(q,state.level);move.won=rules.capture(state.owners,side,target,move.answer===q.correct);}
            state.moves.push(move);repaint();
          },600);
          bind('[data-next]',()=>{if(state.round>=8)state.phase='end';else {state.round++;state.phase='select';}state.target=null;repaint();});
        };
      }
      chrome(scoreboard(scores)+'<div class="ar-map-turn">'+roundWord()+' '+state.round+' / 8</div><div class="ar-map-layout">'+visual+'<aside class="ar-orders">'+action+'</aside></div>');
      mount();
    }
    function startBots(){if(confirmReset)return;state.phase='bots';state.moves=[];repaint();}
    function draw(){clearTimeout(timer);if(!state)setup();else if(isBattle)battle();else territory();}
    draw();
    return {title:name(),dispose:()=>clearTimeout(timer)};
  }
  for(const mode of ['battle','territory'])window.TARIH_PLAY.register(mode,{nav:'practice',render:(_,ctx)=>render(mode,ctx)});
})();
