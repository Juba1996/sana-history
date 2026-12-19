'use strict';

/* «Тұлғадан сұра» — офлайн жұмыс істейтін сұрақ-жауап көмекшісі.
   1) Қазақша мәтінді токендерге бөледі, көмекші сөздерді алып тастайды және
      жалғауларды қысқартып, сөздің түбірін табады (жеңіл стеммер).
   2) Атластағы 74 сабақ пен 100 тұлғаның өмірбаянын BM25 әдісімен рейтингтейді.
   3) Жауапты ойдан құрастырмайды: тек табылған дерек сөйлемін дереккөзімен
      бірге көрсетеді. Сенімділік төмен болса, жауап беруден бас тартады. */
(() => {
  const atlas = window.TARIH_ATLAS;
  const STOP = new Set(('кім кімнің кімге кімді кімсің кімсіз не неге неліктен нені несі нешеде қалай қашан қай қайда қайдан қайсы қандай неше қанша ' +
    'мен сен ол бұл сол осы және да де та те ма ме ба бе па пе ғой ғана үшін туралы бар жоқ еді болды болған болып бір оның сенің менің саған маған ' +
    'сіз сізді сіздің сізге деген айтшы айтыңызшы айт айтып айтасың бересің беріңізші бер жайлы жөнінде ше әлде немесе екен ал бірақ сені мені өзің өзіңнің ' +
    'өз кезде кезінде білесің білесіз білгім келеді еді едің едіңіз ма ед шы ші қалай бізге біз біздің олар оларды олардың соны мұны мына сондай ' +
    'неде неден нешеу осындағы барлығы барлық қайсысы дұрыс нұсқа нұсқада нұсқасы берілген тікелей ең алдымен айрықша мақсаты мәні себепті себебі').split(' '));
  const SUFFIXES = ['ларымыз','леріміз','ларың','лерің','ларын','лерін','лары','лері','дары','дері','тары','тері','лар','лер','дар','дер','тар','тер',
    'ның','нің','дың','дің','тың','тің','нан','нен','дан','ден','тан','тен','нда','нде','мен','бен','пен','ымыз','іміз','ыңыз','іңіз',
    'ған','ген','қан','кен','атын','етін','йтын','йтін','ушы','уші','лық','лік','дық','дік','тық','тік','шы','ші',
    'сы','сі','ға','ге','қа','ке','на','не','ны','ні','ды','ді','ты','ті','да','де','та','те','ын','ін','ым','ім','ың','ің','ы','і','а','е','н']
    .sort((a, b) => b.length - a.length);
  const WORD = /[\p{L}\p{N}]+/gu;
  /* Өткен шақтың -ды/-ді/-ты/-ті жалғауы үш әріпті түбірге де жалғанады: құр-ды, кен-ді, сал-ды. */
  const VERB2 = new Set(['ды', 'ді', 'ты', 'ті']);

  function kazakhStem(word) {
    let w = word;
    for (let pass = 0; pass < 3; pass++) {
      const s = SUFFIXES.find(x => w.endsWith(x) && w.length - x.length >= (x.length === 1 ? 5 : x.length === 2 && !VERB2.has(x) ? 4 : 3));
      if (!s) break;
      w = w.slice(0, -s.length);
    }
    return w;
  }
  const language=()=>window.SANA_I18N?.lang||'kk';
  const ui=text=>window.SANA_I18N?.ui(text)??text;
  const pick=(kk,ru,en)=>window.SANA_I18N?.pick(kk,ru,en)??kk;
  const norm = s => String(s).toLowerCase().normalize('NFC').replace(/ё/g, 'е');
  const stopWords={
    kk:STOP,
    ru:new Set('кто что когда где как почему чем какой какая какое какие каких каком какую котором сколько откуда был была были было есть это эти этот и или но из за от до для с под по у об про в во на мне нас мы я ты вы они его она их еще бы ли же рассказать расскажи расскажите скажи пожалуйста такое такой произошло случилось происходило городе город'.split(' ')),
    en:new Set('who what when where how why which whom whose does do did is am are was were a an the has have had of in into on at to from for and or as with about by than me my i you your we they he she it its his her their there please tell explain describe happened happen city'.split(' '))
  };
  const ruEndings='иями ями ами ого его ому ему ыми ими аях иях ую юю ая яя ое ее ие ые ий ый ой ых их ам ям ах ях ом ем ов ев ей а я у ю ы и е о'.split(' ');
  const enRoots={
    founded:'found',founding:'found',foundation:'found',formation:'found',formed:'found',establishment:'found',established:'found',establish:'found',
    'dombyra':'dombra',abay:'abai',qazaq:'kazakh',kirghiz:'kyrgyz'
  };
  function stem(word,lang=language()){
    if(lang==='kk')return kazakhStem(word);
    if(lang==='ru'){
      if(/^(основан|основал|основыва|образовал|образован|сформиров|создан|создал|возник)/u.test(word))return 'основа';
      const suffix=ruEndings.find(ending=>word.endsWith(ending)&&word.length-ending.length>=3);
      return suffix?word.slice(0,-suffix.length):word;
    }
    if(enRoots[word])return enRoots[word];
    if(word.length>5&&word.endsWith('ies'))return word.slice(0,-3)+'y';
    if(word.length>4&&word.endsWith('s')&&!word.endsWith('ss'))return word.slice(0,-1);
    return word;
  }
  function tokenize(text,lang=language()) {
    return (norm(text).match(WORD) || []).map(word => ({word, stop: stopWords[lang].has(word) || word.length < 2, stem: stem(word,lang)}));
  }
  const sentences = text => String(text).split(/(?<=[\p{L}\p{N}»)"]{2}[.!?…])\s+(?=[\p{Lu}«"0-9])/u).filter(Boolean);

  /* ---------- Корпус ---------- */
  const lessonOwner = {abylai: 'abylai', abai: 'abai', shokan: 'shokan', altynsarin: 'altynsarin', yasawi: 'yasawi', 'first-khaganate': 'bumyn', khanate: 'kerey'};
  const libraryTopics=[
    ['Қазақ хандығы қашан құрылды?','khanate'],
    ['Арал теңізіне не болды?','aral-from-space'],
    ['Талғар қаласы туралы айтшы','silk-road'],
    ['Домбыра туралы айтшы','dombra']
  ];
  const CONFIG = {coverage: .3, minScore: 2.2, unknownRule: true, unknownMode: 'any'};
  function buildEngine(lang){
    const terms = text => tokenize(text,lang).filter(t => !t.stop).map(t => t.stem);
    const passages = [];
    for (const p of atlas.people) {
      passages.push({owner: p.id, text: ui(p.bio), title: ui(p.name), href: '#person/' + p.id, source: p.source, kind: 'person'});
    }
    const lessonIds = new Set();
    for (const c of window.TARIH_CATEGORIES) for (const l of c.lessons) {
      if (!Array.isArray(l.paragraphs) || lessonIds.has(l.id)) continue;
      lessonIds.add(l.id);
      const owner = lessonOwner[l.id] || (atlas.byId.has(l.id) ? l.id : null);
      const translated=lang==='kk'?l:window.SANA_I18N?.lesson(l)||l;
      const add=(text,paragraph)=>passages.push({owner,text,title:translated.title,href:'#lesson/'+l.id,source:l.source,kind:'lesson',paragraph});
      translated.paragraphs.forEach(add);
      if (translated.explanation) add(translated.explanation,-1);
    }
    const vocabulary = new Set();
    let totalLength = 0;
    const df = new Map();
    for (const doc of passages) {
      doc.terms = terms(doc.title + ' ' + doc.text);
      doc.tf = new Map();
      for (const t of doc.terms) doc.tf.set(t, (doc.tf.get(t) || 0) + 1);
      for (const t of doc.tf.keys()) { df.set(t, (df.get(t) || 0) + 1); vocabulary.add(t); }
      totalLength += doc.terms.length;
    }
    const avgLength = totalLength / passages.length;
    const idf = t => Math.log(1 + (passages.length - (df.get(t) || 0) + .5) / ((df.get(t) || 0) + .5));
    /* Сұрақтағы түбірді сөздіктегі ұқсас түбірлерге жайып шығу (морфологияға төзімділік). */
    function expand(q) {
      const out = [[q, 1]];
      if (q.length < 4) return out;
      for (const v of vocabulary) {
        if (v !== q && v.length >= 4 && (v.startsWith(q) || q.startsWith(v))) out.push([v, .7]);
      }
      return out;
    }
    function bm25(doc, query) {
      let score = 0;
      const matched = new Set();
      for (const [q, variants] of query) {
        let best = 0;
        for (const [t, weight] of variants) {
          const f = doc.tf.get(t);
          if (!f) continue;
          const s = weight * idf(t) * (f * 2.4) / (f + 1.4 * (1 - .75 + .75 * doc.terms.length / avgLength));
          if (s > best) best = s;
        }
        if (best) { score += best; matched.add(q); }
      }
      return {score, matched};
    }

    /* ---------- Сұрақтың ниеті ---------- */
    const intents = {
      greet: /^(сәлем|салем|сәлеметсіз|амансыз|қайырлы|привет|здравствуй|hello\b|hi\b|hey\b)/u,
      about: /(кімсің|кімсіз|кім едің|кім едіңіз|өзің туралы|өзіңіз туралы|таныстыр|өмірбаян|белгілі|атақты|не істедің|не істедіңіз|еңбег|кто (ты|вы)|о себе|биографи|чем (ты |вы )?извест|who (are|were) you|yourself|biography|known for)/u,
      when: /(қашан|қай жыл|қай ғасыр|қай кезең|қай заман|неше жыл|қай уақыт|когда|каком (год|век)|какие годы|\bwhen\b|what year|what century)/u
    };
    const hasDate = s => /\d|ғасыр|жыл|мыңжылдық|век|год|centur|millenni/u.test(s);
    /* Тұлғаның өзі туралы жалпы сұрақтарда кездесетін түбірлер. */
    const SELF = ['кезең','өмір','сүр','туған','ғасыр','жыл','заман','уақыт','белгілі','атақты','істе','еңбег','өмірбаян','таныстыр','кімс','себе','биограф','извест','родил','жил','год','век','live','born','yourself','biography','known','year','century'];
    const isSelf = t => SELF.some(s => t.startsWith(s) || (t.length >= 3 && s.startsWith(t)));
    const termWeight = ([q, variants]) => Math.max(...variants.map(([t, w]) => df.has(t) ? w * idf(t) : 0), df.has(q) ? 0 : idf('~'));

    const knownTerm = t => df.has(t) || (t.length >= 4 && expand(t).length > 1);
    function ask(question, personId) {
      const person = atlas.byId.get(personId) || null;
      const q = norm(question).trim();
      const tokens = tokenize(question,lang);
      const intent = intents.greet.test(q) ? 'greet' : intents.about.test(q) ? 'about' : intents.when.test(q) ? 'when' : 'fact';
      const query = [...new Set(tokens.filter(t => !t.stop).map(t => t.stem))]
        .filter(t => !(person && terms(ui(person.name)).includes(t)) || tokens.length <= 2)
        .map(t => [t, expand(t)]);

      if (person && (intent === 'greet' || ((intent === 'about' || intent === 'when') && query.every(([t]) => isSelf(t))))) {
        const bio = sentences(ui(person.bio));
        const picked = intent === 'when' ? [bio.find(hasDate) || bio[0]] : bio.slice(0, 2);
        const name=ui(person.name),role=ui(person.role),period=ui(person.period);
        const lead = intent === 'greet' ? pick(`Сәлем! Мен — ${name}. ${role}, ${period}.`,`Здравствуйте! Я — ${name}. ${role} · ${period}.`,`Hello! I am ${name}. ${role} · ${period}.`)
          : intent === 'when' ? pick(`Менің заманым — ${period}.`,`Моя эпоха — ${period}.`,`My era was ${period}.`) : pick(`Мен — ${name}, ${role.toLocaleLowerCase('kk')}.`,`Я — ${name}. ${role}.`,`I am ${name}. ${role}.`);
        return {kind: 'answer', intent, tokens, lead, quote: intent === 'greet' ? [] : picked, matched: new Set(), confidence: 'high',
          doc: passages.find(d => d.kind === 'person' && d.owner === person.id), ranking: []};
      }
      if (!query.length) return {kind: 'empty', tokens};
      /* Сұрақтың негізгі сөзі атласта мүлде кездеспесе, тақырып атлас аясынан тыс деп есептейміз. */
      const missing = query.map(([t]) => t).filter(t => !knownTerm(t));
      const tooManyUnknown=lang==='kk'?(CONFIG.unknownMode === 'any'||query.length<=3||missing.length/query.length>=1/3):missing.length/query.length>=.5;
      if (CONFIG.unknownRule && missing.length && tooManyUnknown) {
        const words = tokens.filter(t => !t.stop && missing.includes(t.stem)).map(t => t.word);
        return {kind: 'unknown', tokens, ranking: [], query, missing: words};
      }

      const suggested=person||lang==='kk'?null:libraryTopics.find(([prompt])=>norm(ui(prompt))===q);
      const biography=/^(кто (?:такой |такая )?|who (?:is|was) )/u.test(q);
      const ranking = passages.map(doc => {
        const r = bm25(doc, query);
        let score = r.score;
        if (!score) return {doc, score, matched: r.matched};
        const title = new Set(terms(doc.title));
        for (const [q] of query) if (title.has(q)) score += .8 * idf(q);
        if (intent === 'when' && hasDate(doc.text)) score *= 1.3;
        if (person && doc.owner === person.id) score *= 1.6;
        if (suggested && doc.href==='#lesson/'+suggested[1])score*=2;
        if (lang!=='kk'){
          if(doc.paragraph===-1)score*=.55;
          if(doc.paragraph===0&&intent!=='when')score*=1.12;
          if(intent==='when'&&/\d{3,4}/u.test(doc.text))score*=1.15;
          if(biography&&doc.kind==='person'&&query.every(([term])=>title.has(term)))score*=3;
        }
        return {doc, score, matched: r.matched};
      }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
      const best = ranking[0];
      /* Сұрақтағы сөздердің маңыздылығы (IDF) бойынша қамту үлесі: белгісіз сирек сөз көп салмақ алады. */
      const totalWeight = query.reduce((sum, item) => sum + termWeight(item), 0);
      const coverage = best ? query.filter(([q]) => best.matched.has(q)).reduce((sum, item) => sum + termWeight(item), 0) / totalWeight : 0;
      if (!best || coverage < CONFIG.coverage || best.score < CONFIG.minScore) return {kind: 'unknown', tokens, ranking: ranking.slice(0, 3), query};

      const parts = sentences(best.doc.text);
      const queryStems = new Set(query.flatMap(([, v]) => v.map(([t]) => t)));
      const scored = parts.map((s, i) => {
        const own = terms(s);
        let score = own.filter(t => queryStems.has(t)).length;
        if (intent === 'when' && hasDate(s)) score += 1.5;
        return {s, i, score};
      });
      const top = parts.length <= 3 ? scored.slice() : scored.slice().sort((a, b) => b.score - a.score || a.i - b.i).slice(0, parts.length <= 2 ? parts.length : 2)
        .filter((x, k) => k === 0 || x.score > 0).sort((a, b) => a.i - b.i);
      if (parts.length > 3 && top.length === 1 && top[0].i + 1 < parts.length) top.push(scored[top[0].i + 1]);
      const quote = top.map(x => x.s);
      const confidence = coverage >= .8 && best.score > 5 ? 'high' : coverage >= .65 ? 'medium' : 'low';
      let lead;
      if (!person) lead = 'Атлас деректерінде былай делінген:';
      else if (best.doc.owner === person.id) lead = ['Бұл туралы деректерде былай жазылған:', 'Тарихшылар бұл жайында осылай баяндайды:', 'Жақсы сұрақ. Дерек былай дейді:'][question.length % 3];
      else lead = 'Бұл менің өміріме тікелей қатысты емес. Бірақ атласта мынадай дерек бар:';
      return {kind: 'answer', intent, tokens, lead:ui(lead), quote, matched: queryStems, confidence, doc: best.doc, ranking: ranking.slice(0, 3)};
    }
    return {ask,passages};
  }
  const engines=new Map();
  function engine(){
    const lang=language();
    if(!engines.has(lang))engines.set(lang,buildEngine(lang));
    return engines.get(lang);
  }
  const ask=(question,personId)=>engine().ask(question,personId);

  /* ---------- Интерфейс ---------- */
  const featured = ['abylai', 'abai', 'tomiris', 'farabi', 'kenesary', 'shokan', 'aliya', 'satbayev'];
  const suggestionsFor = {
    abylai: ['Хан болып қалай сайландың?', 'Неге екі империямен келіссөз жүргіздің?'],
    abai: ['Қара сөздер туралы айтшы', 'Адам жақсы мен жаманды қалай ажыратады?'],
    shokan: ['Қашғарияға қашан бардың?', 'Манас жырын қалай жазып алдың?'],
    tomiris: ['Кирмен соғыс туралы айтшы'],
    farabi: ['Бағдатта нені зерттедің?', 'Музыка туралы не жаздың?'],
    kenesary: ['Қашан хан болып сайландың?'],
    aliya: ['Ерлігің туралы айтшы'],
    satbayev: ['Жезқазған туралы айтшы']
  };
  const librarySuggestions = libraryTopics.map(([question])=>question);
  const logsByLanguage = new Map();
  let currentPerson = null;

  function highlight(text, stems, esc) {
    return String(text).split(/([\p{L}\p{N}]+)/u).map((part, i) => {
      if (i % 2 === 0) return esc(part);
      const s = stem(norm(part));
      const hit = stems.size && !stopWords[language()].has(norm(part)) && [...stems].some(q => q === s || (q.length >= 4 && s.length >= 4 && (s.startsWith(q) || q.startsWith(s))));
      return hit ? `<mark>${esc(part)}</mark>` : esc(part);
    }).join('');
  }
  const confLabel = {high: 'Сенімділік: жоғары', medium: 'Сенімділік: орташа', low: 'Сенімділік: төмен — дерекпен салыстырып оқы'};

  function botMessage(r, ctx) {
    const {esc, ic} = ctx;
    const tokenChips = r.tokens.map(t => `<span class="tok ${t.stop ? 'stop' : ''}" title="${t.stop ? 'Көмекші сөз — іздеуге қатыспайды' : 'Түбір: ' + esc(t.stem)}">${esc(t.word)}${!t.stop && t.stem !== t.word ? `<small>→ ${esc(t.stem)}</small>` : ''}</span>`).join('');
    const why = `<details class="ask-why"><summary>${ic('spark')} ЖИ жауапты қалай тапты?</summary>
      <ol><li><b>Токендеу.</b> Сұрақ сөздерге бөлініп, жалғаулары қысқартылды. Сұр түстегілер — көмекші сөздер.<div class="tok-row">${tokenChips || '—'}</div></li>
      <li><b>Іздеу.</b> ${engine().passages.length} дерек үзіндісі BM25 әдісімен салыстырылды.${r.ranking?.length ? `<div class="rank">${r.ranking.map(x => `<div><span>${esc(x.doc.title)}</span><i style="--w:${Math.round(100 * x.score / r.ranking[0].score)}%"></i></div>`).join('')}</div>` : ''}</li>
      <li><b>Жауап.</b> Ең жоғары ұпай алған үзіндіден сұраққа сай сөйлем алынды. Мәтін өзгертілмейді — ЖИ ойдан дерек құрастырмайды.</li></ol></details>`;
    if (r.kind === 'empty') return `<div class="msg bot"><p>Сұрағыңды толығырақ жазшы. Мысалы: «Қазақ хандығы қашан құрылды?»</p></div>`;
    if (r.kind === 'unknown') return `<div class="msg bot unknown"><p>${ic('book')} Бұл сұраққа атластағы деректерден сенімді жауап таппадым. Тарихи дерекке сүйенбей, ойдан жауап құрастырмаймын.</p>${r.missing?.length ? `<p class="hint">Атлас мәтіндерінде ${r.missing.map(w => '«' + esc(w) + '»').join(', ')} деген сөз кездеспейді. Мүмкін, бұл тақырып атлас аясынан тыс.</p>` : ''}<p class="hint">Сұрақты басқаша қойып көр немесе тұлғаның есімін, оқиғаның атауын қос.</p>${why}</div>`;
    const quote = r.quote.length ? `<blockquote>${r.quote.map(s => highlight(s, r.matched, esc)).join(' ')}</blockquote>` : '';
    const source = r.doc ? `<div class="ask-source"><a href="${esc(r.doc.href)}">${ic('book')} ${esc(r.doc.title)}</a>${r.doc.source ? `<a href="${esc(r.doc.source.url)}" target="_blank" rel="noopener noreferrer">${ic('external')} ${esc(r.doc.source.label)}</a>` : ''}</div>` : '';
    return `<div class="msg bot"><p class="lead">${esc(r.lead)}</p>${quote}${r.quote.length ? `<span class="conf conf-${r.confidence}">${confLabel[r.confidence]}</span>` : ''}${source}${r.quote.length ? why : ''}</div>`;
  }

  function personaHtml(p, ctx) {
    const {esc, ic} = ctx;
    if (!p) return `<div class="ask-persona library"><span class="ask-avatar seal">${ic('book')}</span><div><h2>Атлас кітапханашысы</h2><p>Кез келген тақырып бойынша сұрақ қой: хандық, күй, сәулет, тұлғалар.</p></div></div>`;
    return `<div class="ask-persona"><span class="ask-avatar">${atlas.imageOrSeal(p, ctx, true)}</span><div><h2>${esc(p.name)}</h2><p>${esc(p.role)} · ${esc(p.period)}</p><a class="text-link" href="#person/${p.id}">${ic('people')} Өмірбаянын ашу</a></div></div>`;
  }

  function render(id, ctx) {
    if (id !== 'library') return window.TARIH_INTERVIEW.render(atlas.byId.get(id) || atlas.byId.get('abai'), ctx);
    const {esc, ic, crumbs, state, save} = ctx;
    const person = atlas.byId.get(id) || null;
    currentPerson=person?.id||null;
    const logKey=language()+'/'+(currentPerson||'library');
    if(!logsByLanguage.has(logKey))logsByLanguage.set(logKey,[]);
    const log=logsByLanguage.get(logKey);
    const main = document.getElementById('main');
    const options = atlas.eras.map((era, e) => `<optgroup label="${esc(era.short)}">${atlas.people.filter(p => p.era === e).map(p => `<option value="${p.id}" ${p.id === currentPerson ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>`).join('');
    const suggestions = person ? ['Сен кімсің?', 'Қай кезеңде өмір сүрдің?', ...(suggestionsFor[person.id] || [])] : librarySuggestions;
    main.innerHTML = `<div class="shell inner ask-page">${crumbs([['Атлас деректерінен іздеу']])}
      <h1 class="page-title">Атлас деректерінен іздеу</h1>
      <p class="ask-intro">Кітапханашы сұрағыңа қатысты сөйлемдерді атластан іздеп, дереккөзімен бірге көрсетеді. Тұлғаның атынан жаңа жауап алу үшін <a class="text-link" href="#ask/abai">ЖИ сұхбатына өт</a>.</p>
      <div class="ask-layout"><aside class="ask-side">
        <label class="ask-pick"><span>Сұхбаттас</span><select id="ask-person"><option value="">Атлас кітапханашысы</option>${options}</select></label>
        <div class="ask-quick">${featured.map(fid => { const p = atlas.byId.get(fid); return p ? `<a href="#ask/${fid}" class="${fid === currentPerson ? 'on' : ''}" title="${esc(p.name)}">${atlas.imageOrSeal(p, ctx)}</a>` : ''; }).join('')}</div>
        <div class="ask-safe">${ic('check')}<p>Жауаптар тек атластағы сабақтар мен өмірбаяндардан алынады. Сөйлемдер өзгертілмейді, сондықтан әр деректі дереккөзімен тексере аласың.</p></div>
      </aside>
      <section class="ask-chat" aria-label="Сұхбат">${personaHtml(person, ctx)}
        <div class="ask-log" id="ask-log" aria-live="polite">${person ? `<div class="msg bot"><p class="lead">Сәлем! Мен — ${esc(person.name)}. Маған сұрақ қой. Атластағы тексерілген деректерге сүйеніп жауап беремін.</p></div>` : `<div class="msg bot"><p class="lead">Сәлем! Мен атлас кітапханашысымын. Сұрағыңа сабақтар мен өмірбаяндардан жауап іздеймін.</p></div>`}${log.join('')}</div>
        <div class="ask-suggest">${suggestions.map(s => `<button type="button" class="chip" data-q="${esc(ui(s))}">${esc(ui(s))}</button>`).join('')}</div>
        <form class="ask-form" id="ask-form"><input id="ask-input" autocomplete="off" maxlength="200" placeholder="${person ? 'Мысалы: Сен қандай іспен белгілісің?' : 'Мысалы: Қазақ хандығы қашан құрылды?'}" aria-label="Сұрағың"><button class="btn" type="submit">${ic('right')} Сұрау</button></form>
      </section></div></div>`;
    const logEl = document.getElementById('ask-log');
    const input = document.getElementById('ask-input');
    logEl.scrollTop = logEl.scrollHeight;
    document.getElementById('ask-person').onchange = e => { location.hash = e.target.value ? '#ask/' + e.target.value : '#ask/library'; };
    function submit(text) {
      const question = text.trim();
      if (!question) return;
      const r = ask(question, currentPerson);
      let reward = '';
      if (r.kind === 'answer' && currentPerson) {
        state.askedPeople = Array.isArray(state.askedPeople) ? state.askedPeople : [];
        if (!state.askedPeople.includes(currentPerson)) {
          state.askedPeople.push(currentPerson);
          window.SANA_COINS?.earn('game', 'ask');
          save();
          reward = `<div class="msg reward">${ic('box')} ${pick('Жаңа тұлғамен алғашқы сұхбат үшін +5 Сана-коин.', 'За первый разговор с новой личностью +5 Сана-коинов.', 'First talk with a new figure: +5 Sana-coins.')}</div>`;
        }
      }
      const entry = `<div class="msg user">${esc(question)}</div>` + botMessage(r, ctx) + reward;
      log.push(entry);
      logEl.insertAdjacentHTML('beforeend', entry);
      logEl.scrollTop = logEl.scrollHeight;
      input.value = '';
    }
    document.getElementById('ask-form').onsubmit = e => { e.preventDefault(); submit(input.value); input.focus(); };
    main.querySelectorAll('[data-q]').forEach(b => b.onclick = () => submit(b.dataset.q));
    return person ? person.name + ' · Сұхбат' : 'Атлас деректерінен іздеу';
  }

  function homeLink({ic}) {
    return `<a href="#ask" class="lab-strip ask-strip"><span class="lab-strip-icon">${ic('spark')}</span><span><strong>Тұлғамен сұхбат</strong>
      <small>Тұлғаны таңдап, өз сұрағыңды қой. ЖИ жауапты сол тұлғаның атынан құрастырады.</small></span>
      <span class="lab-strip-action">Сұхбатты бастау ${ic('right')}</span></a>`;
  }

  window.TARIH_ASK = {render, homeLink, ask, tokenize, stem, get passages(){return engine().passages;}, CONFIG};
})();
