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
  /* Side marks drawn in the spirit of tamgas, and glyphs for towns and camps. */
  const svg = (d, cls) => '<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  const EMBLEMS = ['M12 21V9M5 4l7 5 7-5M8 15h8', 'M2.5 9.5C6 9.5 9 11 12 15c3-4 6-5.5 9.5-5.5M12 15v6M9 21h6', 'M6.5 21v-8.5a5.5 5.5 0 0 1 11 0V21M4 21h5M15 21h5M12 3v4'];
  const emblem = side => svg(EMBLEMS[side], 'ar-emblem');
  const TOWER = 'M6 21V10h12v11M6 10V5.5h2.6v2h2.1v-2h2.6v2h2.1v-2H18V10M10 21v-4.5h4V21';
  const YURT = 'M3 20.5h18M5 20.5V14c0-3.6 3.1-6.5 7-6.5s7 2.9 7 6.5v6.5M9.5 20.5V16h5v4.5M12 7.5V4M5.5 13.5h13';
  /* Board cells, north at the top: rows of 3, 4, 5, 4, 3. Camps: 0 (Golden Eagle), 11 (Tulpar), 16 (player). */
  const PLACES = [
    ['Көкшетау','Кокшетау','Kokshetau'],['Ақмола','Акмола','Akmola'],['Баянауыл','Баянаул','Bayanaul'],
    ['Жайық','Жайык','Zhaiyk'],['Торғай','Тургай','Torgai'],['Қарқаралы','Каркаралы','Karkaraly'],['Семей','Семей','Semey'],
    ['Сарайшық','Сарайчик','Saraishyk'],['Арал','Арал','Aral'],['Ұлытау','Улытау','Ulytau'],['Балқаш','Балхаш','Balkhash'],['Алакөл','Алаколь','Alakol'],
    ['Сығанақ','Сыгнак','Sygnak'],['Отырар','Отрар','Otrar'],['Тараз','Тараз','Taraz'],['Іле','Иле','Ili'],
    ['Түркістан','Туркестан','Turkistan'],['Сайрам','Сайрам','Sairam'],['Талғар','Талгар','Talgar']
  ];
  /* What each region looks like, stitched into its cell: mountains, lakes and seas, rivers, steppe, sands. */
  const TERRAIN = ['peaks','steppe','peaks','river','steppe','peaks','river','river','water','peaks','water','water','sands','river','river','river','sands','peaks','peaks'];
  const LAND = {
    peaks:'M16 86 30 70 37 76 50 61 61 74 67 69 84 86M45 66l5 3 4-3',
    water:'M20 72q5-4 10 0t10 0 10 0 10 0 10 0 10 0M26 81q5-4 10 0t10 0 10 0 10 0 10 0',
    river:'M12 86C26 72 40 90 54 77S76 70 90 62M18 90C32 78 44 94 58 82',
    steppe:'M22 84l3-9 3 9M37 79l3-9 3 9M53 84l3-9 3 9M68 79l3-9 3 9M18 88h66',
    sands:'M12 86q13-12 26 0q13-12 26 0q9-8 20-3M30 75q9-8 18 0'
  };
  const adjacentTo = (a,b) => { const A=rules.cells[a],B=rules.cells[b],q=B.q-A.q,r=B.r-A.r; return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===1; };
  const hexArt = (owner,i,camp) => '<svg class="ar-hex" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon class="ar-hex-fill" points="50,0 100,25 100,75 50,100 0,75 0,25"/>'+
    '<path class="ar-hex-land" d="'+LAND[TERRAIN[i]]+'"/>'+(owner>=0&&!camp?'<g transform="translate(29 16) scale(1.75)"><g class="ar-hex-mark"><path d="'+EMBLEMS[owner]+'"/></g></g>':'')+
    '<polygon class="ar-hex-stitch" points="50,7 93.5,28.5 93.5,71.5 50,93 6.5,71.5 6.5,28.5"/></svg>';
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
      return '<div class="ar-scoreboard">'+scores.map((score,i)=>'<div class="ar-player ar-team-'+i+'"><span class="ar-avatar" aria-hidden="true">'+emblem(i)+'</span><span>'+who(i)+'</span><strong aria-label="'+esc(pick('Ұпай','Очки','Score'))+'">'+score+'</strong></div>').join('')+'</div>';
    }
    function finish(scores,board=true) {
      const high=Math.max(...scores), winners=scores.map((s,i)=>s===high?i:null).filter(i=>i!==null);
      const title=winners.length>1?pick('Тең ойын','Ничья','Draw'):winners[0]===0?pick('Сен жеңдің!','Вы победили!','You won!'):pick('Жеңімпаз: ','Победитель: ','Winner: ')+who(winners[0]);
      const mark=winners.length===1?'<span class="ar-avatar ar-team-'+winners[0]+'" aria-hidden="true">'+emblem(winners[0])+'</span>':'<div class="ar-symbol">'+ic('award')+'</div>';
      return '<div class="ar-finish">'+mark+'<h2>'+esc(title)+'</h2>'+(board?scoreboard(scores):'')+'<button class="ar-primary" data-again>'+pick('Тағы ойнау','Сыграть ещё','Play again')+'</button></div>';
    }
    function again(){bind('[data-again]',()=>{state=null;save(mode,null);draw();});}
    /* Knots stitched for each answer: yes / no once a round is reviewed, mark while answering. */
    const knots=(list,side,label)=>'<span class="ar-knots ar-team-'+side+'" aria-label="'+esc(label)+'">'+list.map(k=>'<i class="'+k+'"></i>').join('')+'</span>';
    function duel(scores,rounds,complete){
      const rows=[0,1,2,3].map(k=>{
        const r=rounds[k], done=r&&complete.includes(r), now=r&&!done;
        const state3=side=>[0,1,2].map(i=>done?(r[side][i]===question(r.ids[i]).correct?'yes':'no'):now&&(side==='player'?i<r.player.length:i<(state.phase==='opponent'?state.botShown:0))?'mark':'');
        const said=side=>done?(state3(side).filter(x=>x==='yes').length+' / 3'):'';
        const name=r?nameOf(r.topic):pick('Әлі таңдалмаған','Ещё не выбран','Not chosen yet');
        return '<li class="'+(done?'done':now?'now':'')+'" title="'+esc(name)+'">'+knots(state3('player'),0,who(0)+' '+said('player'))+'<b>'+(k+1)+'</b><em>'+esc(r?name:'')+'</em>'+knots(state3('bot'),1,who(1)+' '+said('bot'))+'</li>';
      }).join('');
      const side=i=>'<div class="ar-duel-side ar-team-'+i+'"><span class="ar-avatar" aria-hidden="true">'+emblem(i)+'</span><span>'+esc(who(i))+'</span><strong>'+scores[i]+'</strong></div>';
      return '<div class="ar-duel" aria-label="'+esc(pick('Ұпайлар','Счёт','Score'))+'">'+side(0)+'<ol class="ar-duel-rounds">'+rows+'</ol>'+side(1)+'</div>';
    }
    function battle() {
      const rounds=state.rounds,last=rounds.at(-1);
      const reviewed=['review','end'].includes(state.phase)?rounds:rounds.slice(0,-1);
      const complete=['pick','bot-pick'].includes(state.phase)?rounds:reviewed;
      const scores=['player','bot'].map(side=>complete.reduce((sum,r)=>sum+rules.score(r,side,question),0));
      const banner=duel(scores,rounds,complete);
      const available=topics.filter(t=>!rounds.some(r=>r.topic===t.id));
      const openRound=topic=>{rounds.push(rules.beginRound(topic,question,state.level));state.phase='ask';state.botShown=0;repaint();};
      if(state.phase==='end'){chrome(banner+finish(scores,false));again();return;}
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
        chrome(banner+heading+'<div class="ar-track"><span>'+pick('Сұрақ '+(n+1)+' / 3','Вопрос '+(n+1)+' из 3','Question '+(n+1)+' of 3')+'</span></div>'+item.html);item.mount();return;
      }
      if(state.phase==='opponent'){
        chrome(banner+heading+'<section class="ar-reveal" role="status"><span class="ar-avatar ar-team-1" aria-hidden="true">'+emblem(1)+'</span><h2>'+pick('Бүркіт сол үш сұраққа жауап беруде','Беркут отвечает на те же три вопроса','Golden Eagle is answering the same three questions')+'</h2>'+knots([0,1,2].map(i=>i<state.botShown?'mark':''),1,state.botShown+' / 3')+'</section>');
        if(!confirmReset)delay(()=>{if(state.botShown<3)state.botShown++;else state.phase='review';repaint();},520);return;
      }
      const review=last.ids.map((id,i)=>{const q=question(id);return '<article class="ar-review"><h3>'+esc(q.text)+'</h3><div class="ar-picks">'+
        ['player','bot'].map((side,j)=>{const ok=last[side][i]===q.correct;return '<div class="ar-pick ar-team-'+j+(ok?' yes':' no')+'"><span class="ar-log-mark" aria-hidden="true">'+emblem(j)+'</span><span><small>'+esc(who(j))+(ok?pick(' — дұрыс',' — верно',' — correct'):pick(' — қате',' — ошибка',' — wrong'))+'</small>'+esc(q.options[last[side][i]])+'</span></div>';}).join('')+'</div><p class="ar-answer"><strong>'+pick('Дұрыс жауап: ','Верный ответ: ','Correct answer: ')+'</strong>'+esc(q.options[q.correct])+'</p><p>'+esc(q.explanation)+'</p>'+sourceLink(id)+'</article>';}).join('');
      chrome(banner+heading+'<div class="ar-reviews">'+review+'</div><button class="ar-primary" data-next>'+ (rounds.length===4?pick('Қорытынды','Итоги','Results'):pick('Келесі раунд','Следующий раунд','Next round'))+'</button>');
      bind('[data-next]',()=>{state.phase=rounds.length===4?'end':rounds.length%2===1?'bot-pick':'pick';repaint();});
    }
    const region = id => pick(...PLACES[id]);
    const kindOf = id => rules.camps.includes(id)?pick('Орда, оны алуға болмайды','Ставка, её нельзя захватить','A camp, it cannot be taken'):rules.towers.includes(id)?pick('Мұнаралы қала, 2 ұпай','Город с башней, 2 очка','A walled town, 2 points'):pick('Дала өңірі, 1 ұпай','Степная область, 1 очко','Steppe district, 1 point');
    function freshCell(){
      if(state.phase==='judgement'&&state.won)return state.target;
      const move=state.phase==='bots'?state.moves?.at(-1):null;
      return move?.won?move.target:null;
    }
    function failedCell(){
      if(state.phase==='judgement'&&!state.won)return state.target;
      const move=state.phase==='bots'?state.moves?.at(-1):null;
      return move&&move.target!==null&&!move.won?move.target:null;
    }
    /* Campaign arrows: from a neighbouring land of the side that rides out, across the border into the target. */
    function marches(){
      const list=[];
      if(['ask','judgement'].includes(state.phase)&&state.target!==null&&state.target!==undefined)list.push({side:0,target:state.target,won:state.phase==='judgement'?state.won:null});
      if(state.phase==='bots')for(const m of state.moves||[])if(m.target!==null)list.push({side:m.side,target:m.target,won:m.won});
      return list.map(m=>{
        const from=rules.cells.find(c=>c.id!==m.target&&state.owners[c.id]===m.side&&adjacentTo(c.id,m.target)); if(!from)return '';
        const to=rules.cells[m.target], ax=from.x*1.34, ay=from.y, bx=to.x*1.34, by=to.y, dx=bx-ax, dy=by-ay, L=Math.hypot(dx,dy), ux=dx/L, uy=dy/L;
        const sx=ax+dx*.3, sy=ay+dy*.3, ex=ax+dx*.64, ey=ay+dy*.64, cx=(sx+ex)/2-uy*1.8, cy=(sy+ey)/2+ux*1.8;
        const head=[[ex+ux*2.6,ey+uy*2.6],[ex-uy*1.8,ey+ux*1.8],[ex+uy*1.8,ey-ux*1.8]].map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ');
        const line='M'+sx.toFixed(2)+' '+sy.toFixed(2)+'Q'+cx.toFixed(2)+' '+cy.toFixed(2)+' '+ex.toFixed(2)+' '+ey.toFixed(2);
        const cls='ar-march ar-team-'+m.side+(m.won===null?' going':m.won?' won':' lost');
        const cross=m.won===false?'<path class="ar-march-x" d="M'+(ex+ux*1.5-2).toFixed(2)+' '+(ey+uy*1.5-2).toFixed(2)+'l4 4m0-4l-4 4"/>':'';
        return '<g class="'+cls+'"><path class="ar-march-under" d="'+line+'"/><path class="ar-march-line" d="'+line+'"/>'+(m.won===false?cross:'<polygon class="ar-march-head" points="'+head+'"/>')+'</g>';
      }).join('');
    }
    function board(){
      const legal=rules.targets(state.owners,0), fresh=freshCell(), failed=failedCell();
      return '<div class="ar-board" role="group" aria-label="'+pick('Ойын картасы','Игровая карта','Game map')+'">'+rules.cells.map(cell=>{
        const i=cell.id, owner=state.owners[i], camp=rules.camps.includes(i),tower=rules.towers.includes(i), active=state.phase==='select'&&legal.includes(i);
        const label=region(i)+'. '+kindOf(i)+'. '+(owner<0?pick('Бос','Свободна','Neutral'):who(owner));
        const cls='ar-cell ar-owner-'+(owner+1)+(camp?' ar-camp':'')+(tower?' ar-tower':'')+(active?' ar-open':'')+(state.target===i&&['ask','judgement'].includes(state.phase)?' ar-selected':'')+(fresh===i?' ar-fresh':'')+(failed===i?' ar-held':'');
        return '<button type="button" style="--x:'+cell.x+'%;--y:'+cell.y+'%" data-cell="'+i+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" class="'+cls+'" '+(active?'':'disabled')+'>'+
          hexArt(owner,i,camp)+
          (camp?svg(YURT,'ar-glyph'):tower?svg(TOWER,'ar-glyph'):'')+'<span class="ar-cell-name">'+esc(region(i))+'</span></button>';}).join('')+
        '<svg class="ar-deco" viewBox="0 0 134 100" aria-hidden="true"><text class="ar-deco-title" x="5" y="8">'+pick(['ҰЛЫ','ДАЛА'],['ВЕЛИКАЯ','СТЕПЬ'],['THE GREAT','STEPPE']).map((w,k)=>'<tspan x="5" dy="'+(k?3.6:0)+'">'+esc(w)+'</tspan>').join('')+'</text>'+
        '<g class="ar-rose" transform="translate(122 13) scale(.55)"><circle r="7.5"/><path d="M0-10 2-2 10 0 2 2 0 10-2 2-10 0-2-2z"/><path class="ar-rose-n" d="M0-10 2-2H-2z"/><text y="-11.6">'+esc(pick('С','С','N'))+'</text></g>'+
        '<path class="ar-horns" d="M7 95c0-4 3-5.5 5.5-3.5s0 4-2 2.8M21 95c0-4-3-5.5-5.5-3.5s0 4 2 2.8M14 95v-4M113 95c0-4 3-5.5 5.5-3.5s0 4-2 2.8M127 95c0-4-3-5.5-5.5-3.5s0 4 2 2.8M120 95v-4"/></svg>'+
        '<svg class="ar-routes" viewBox="0 0 134 100" aria-hidden="true">'+marches()+'</svg></div>';
    }
    function placeCard(i,line,extra=''){
      const owner=state.owners[i], tower=rules.towers.includes(i);
      return '<div class="ar-place ar-owner-'+(owner+1)+extra+'"><span class="ar-place-tile">'+hexArt(owner,i,false)+(tower?svg(TOWER,'ar-glyph'):'')+'</span><span class="ar-place-text"><strong>'+esc(region(i))+'</strong><span>'+esc(line)+'</span></span></div>';
    }
    function drawId(){if(!state.deck.length)state.deck=rules.shuffled(allIds);return state.deck.pop();}
    function territory(){
      const scores=[0,1,2].map(i=>rules.points(state.owners,i));
      if(state.phase==='end'){chrome(finish(scores)+board());again();return;}
      const legend='<div class="ar-legend"><span>'+svg(TOWER,'ar-glyph')+pick('Мұнаралы қала — 2 ұпай','Город с башней — 2 очка','Walled town — 2 points')+'</span><span>'+svg(YURT,'ar-glyph')+pick('Орда — алынбайды','Ставка — не захватить','Camp — cannot be taken')+'</span></div>';
      const turns='<div class="ar-turns"><span>'+pick('Жүріс '+state.round+' / 8','Ход '+state.round+' из 8','Turn '+state.round+' of 8')+'</span><span class="ar-turn-track" aria-hidden="true">'+Array.from({length:8},(_,k)=>'<i class="'+(k<state.round-1?'done':k===state.round-1?'now':'')+'"></i>').join('')+'</span></div>';
      const counts=[0,1,2].map(i=>state.owners.filter(o=>o===i).length), free=state.owners.filter(o=>o<0).length;
      const share='<div class="ar-share" role="img" aria-label="'+esc(pick('Жер үлесі','Доля земель','Share of the land')+': '+[0,1,2].map(i=>who(i)+' '+counts[i]).join(', ')+', '+pick('бос','свободно','free')+' '+free)+'">'+
        [0,1,2].map(i=>'<i class="ar-owner-'+(i+1)+'" style="flex:'+counts[i]+'"><b>'+counts[i]+'</b></i>').join('')+'<i class="ar-owner-0" style="flex:'+free+'"></i></div>';
      const visual='<div class="ar-map-panel">'+turns+board()+share+legend+'</div>';
      let action='',mount=()=>{};
      if(state.phase==='select'){
        action='<h2>'+pick('Қай жерге аттанамыз?','Куда двинемся?','Where do we ride?')+'</h2><p>'+pick('Өз жерлеріңе көрші өңірлердің бірін таңда: олардың жиегі жыпылықтайды. Сұраққа дұрыс жауап берсең, өңір сенікі.','Выберите область рядом с вашими землями — у таких мигает кайма. Ответите верно на вопрос — область ваша.','Pick a district next to your lands; their borders shimmer. Answer the question correctly and it is yours.')+'</p>';
        if(!rules.targets(state.owners,0).length)action+='<button class="ar-primary" data-pass>'+pick('Жүрісті өткізу','Пропустить ход','Pass turn')+'</button>';
        mount=()=>{bind('[data-cell]:not(:disabled)',el=>{if(confirmReset)return;state.target=Number(el.dataset.cell);state.id=drawId();state.phase='ask';repaint();});bind('[data-pass]',()=>startBots());};
      } else if(state.phase==='ask'){
        const item=card(state.id,answer=>{state.answer=answer;state.won=rules.capture(state.owners,0,state.target,answer===question(state.id).correct);state.phase='judgement';repaint();});
        action=placeCard(state.target,kindOf(state.target))+item.html;mount=item.mount;
      } else if(state.phase==='judgement'){
        const q=question(state.id);
        action=placeCard(state.target,state.won?pick('Енді сенікі','Теперь у вас','Now yours'):pick('Алу мүмкін болмады','Захватить не удалось','Not taken'),state.won?' won':' lost')+'<h2>'+(state.won?pick('Дұрыс жауап','Верно','Correct'):pick('Дұрыс жауап мынау','Верный ответ','The correct answer'))+'</h2><p><b>'+esc(q.options[q.correct])+'</b></p><p>'+esc(q.explanation)+'</p>'+sourceLink(state.id)+'<button class="ar-primary" data-bots>'+pick('Боттар жүрісі','Ход ботов','Bots’ turn')+'</button>';
        mount=()=>bind('[data-bots]',startBots);
      } else {
        action='<h2>'+pick('Қарсыластар жүрісі','Ходы соперников','Rivals’ moves')+'</h2><div class="ar-logs" role="status">'+state.moves.map(move=>{const mark='<span class="ar-log-mark ar-team-'+move.side+'">'+emblem(move.side)+'</span>';if(move.id===null)return '<p class="ar-log">'+mark+esc(pick(who(move.side)+' жүріс жасай алмады',who(move.side)+' пропускает ход',who(move.side)+' has no move'))+'</p>';
          const q=question(move.id), place=region(move.target);
          const line=move.won?pick(who(move.side)+' '+place+' өңірін алды',who(move.side)+' занимает: '+place,who(move.side)+' takes '+place):pick(who(move.side)+' '+place+' өңірін ала алмады',who(move.side)+' не взял: '+place,who(move.side)+' failed to take '+place);
          return '<details class="ar-log'+(move.won?' won':'')+'"><summary>'+mark+esc(line)+'</summary><p>'+esc(q.text)+'</p><p>'+pick('Бот жауабы: ','Ответ бота: ','Bot answer: ')+esc(q.options[move.answer])+'</p>'+sourceLink(move.id)+'</details>';}).join('')+'</div>';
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
      chrome(scoreboard(scores)+'<div class="ar-map-layout">'+visual+'<aside class="ar-orders">'+action+'</aside></div>');
      mount();
    }
    function startBots(){if(confirmReset)return;state.phase='bots';state.moves=[];repaint();}
    function draw(){clearTimeout(timer);if(!state)setup();else if(isBattle)battle();else territory();}
    draw();
    return {title:name(),dispose:()=>clearTimeout(timer)};
  }
  for(const mode of ['battle','territory'])window.TARIH_PLAY.register(mode,{nav:'practice',render:(_,ctx)=>render(mode,ctx)});
})();
