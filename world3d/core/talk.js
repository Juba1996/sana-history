'use strict';
/* SANA 3D · talk — townspeople you can talk to. Each city has 7–8 residents who speak in the first person
   about their work and their time (only facts that the place cards already give), ask the learner one
   question, and point to the place card and the atlas lesson. Press E (or tap) near a resident marked
   with a speech bubble.
   def: {id, poi, spot?, at?, look?, role?, work?, name, who, say: {kk: [..], ru: [..], en: [..]},
         q?: {kk: [question, [right, wrong, wrong], explanation], ru: [..], en: [..]}, lesson?} */
(() => {
  const S = window.SANA3D;
  const L3 = (kk, ru, en) => ({kk, ru, en});

  S.talkData = {
    turkestan: [
      {id: 'tk-merchant', poi: 'bazaar', spot: 'merchant', look: 'merchant', lesson: 'silk-road',
        name: L3('Саудагер Әбдірахман', 'Купец Абдурахман', 'Abdurakhman the merchant'),
        who: L3('Бұхарадан келген мата саудагері', 'торговец тканями из Бухары', 'a cloth trader from Bukhara'),
        say: {
          kk: ['Ассалаумағалейкум, жолаушы! Мына маталарға қара: Сыр бойы егістігінің мақтасы, жібек, боялған шұға.', 'Дала елі мұнда малын айдап келеді. Кейде бір қойға бірнеше кесек мата беремін — сауда көбіне айырбаспен жүреді.', 'Осыдан жүз жылдай бұрын Рузбихан қазақтар Сыр бойындағы қалаларға мата мен киім алуға келеді деп жазған. Бүгін де солай.'],
          ru: ['Ассаляму алейкум, путник! Посмотри на эти ткани: хлопок с полей Сырдарьи, шёлк, крашеное сукно.', 'Степняки приезжают сюда со скотом. Бывает, за одну овцу я отдаю несколько отрезов ткани — торгуем чаще обменом.', 'Ещё лет сто назад Рузбихан писал, что казахи ездят в города Сырдарьи за тканями и одеждой. Так и сейчас.'],
          en: ['Peace be upon you, traveller! Look at this cloth: cotton from the Syr Darya fields, silk, dyed woollens.', 'The steppe people come here with their flocks. Sometimes I give several lengths of cloth for one sheep — we mostly trade by barter.', 'About a hundred years ago Ruzbihan wrote that the Kazakhs come to the Syr Darya towns for cloth and clothing. It is still so today.']},
        q: {
          kk: ['Сенің ойыңша, көшпенділер Сыр бойындағы қалалардан көбіне не сатып алған?', ['Мата мен киім', 'Кеме мен ескек', 'Үндістан күріші'], 'Көшпенділер мал мен жүн сатып, мата, киім, ыдыс және астық алған. Қала мен дала бір-біріне керек болған.'],
          ru: ['Как ты думаешь, что чаще всего покупали кочевники в городах Сырдарьи?', ['Ткани и одежду', 'Корабли и вёсла', 'Индийский рис'], 'Кочевники продавали скот и шерсть, а покупали ткани, одежду, посуду и зерно. Город и степь нуждались друг в друге.'],
          en: ['What do you think nomads bought most often in the Syr Darya towns?', ['Cloth and clothing', 'Ships and oars', 'Rice from India'], 'Nomads sold livestock and wool and bought cloth, clothing, pottery and grain. Town and steppe needed each other.']}},
      {id: 'tk-guard', poi: 'citadel', spot: 'guard', look: 'guard', lesson: 'khanate',
        name: L3('Сақшы Есен', 'Стражник Есен', 'Esen the guard'),
        who: L3('арк қақпасының күзетшісі', 'страж ворот цитадели', 'guard of the citadel gate'),
        say: {
          kk: ['Тоқта! Ә, қонақсың ба… Өте бер, бірақ есіңде болсын: түнде қақпа жабылады.', 'Тәуекел ханның оңтүстікке жорықтарын өз көзіммен көрдім. 1598 жылдан бері Түркістан қазақ хандарының қолында.', 'Қазір мұнда Есім хан билік құрады. Қалаға елшілер келеді, ал хандар Ясауи кесенесіне тағзым етеді.'],
          ru: ['Стой! А, ты гость… Проходи, но помни: на ночь ворота запирают.', 'Я своими глазами видел походы Тауекель-хана на юг. С 1598 года Туркестан в руках казахских ханов.', 'Теперь здесь правит Есим-хан. В город приезжают послы, а ханы приходят поклониться мавзолею Ясави.'],
          en: ['Halt! Ah, you are a guest… Go ahead, but remember: the gates are locked at night.', 'I saw Tauekel Khan\'s campaigns to the south with my own eyes. Since 1598 Turkestan has been in the hands of the Kazakh khans.', 'Now Esim Khan rules here. Envoys come to the city, and the khans come to pay their respects at the mausoleum of Yasawi.']},
        q: {
          kk: ['Түркістан қай жылдан бастап қазақ хандарына қарады?', ['1598', '1219', '1465'], 'Тәуекел ханның жорықтарынан кейін, 1598 жылы. 1465 жыл — Қазақ хандығының құрылуы, 1219 жыл — Отырардың қоршалуы.'],
          ru: ['С какого года Туркестан принадлежит казахским ханам?', ['1598', '1219', '1465'], 'После походов Тауекель-хана, в 1598 г. 1465 г. — образование Казахского ханства, 1219 г. — осада Отрара.'],
          en: ['Since which year has Turkestan belonged to the Kazakh khans?', ['1598', '1219', '1465'], 'After Tauekel Khan\'s campaigns, in 1598. 1465 is the founding of the Kazakh Khanate; 1219 is the siege of Otrar.']}},
      {id: 'tk-smith', poi: 'smithy', spot: 'smith',
        name: L3('Темір ұста', 'Кузнец Темир', 'Temir the smith'),
        who: L3('қалалық ұста', 'городской кузнец', 'the town blacksmith'),
        say: {
          kk: ['Абайла, ұшқын шашырайды! Ошаққа жақын кел — көріктің отты қалай үрлейтінін көріп тұрсың ба?', 'Темірді қызарғанша қыздырып, төске салып балғамен соғамын. Пышақ, орақ, таға, ауыздық, жебе ұшын жасаймын.', 'Далада «шебердің қолы алтын» дейді. Ұстасыз диқан да, жауынгер де күн көре алмайды.'],
          ru: ['Осторожно, искры! Подойди к горну — видишь, как мехи раздувают огонь?', 'Железо я раскаляю докрасна и кую молотом на наковальне. Делаю ножи, серпы, подковы, удила, наконечники стрел.', 'В степи говорят: «у мастера золотые руки». Без кузнеца не обойтись ни пахарю, ни воину.'],
          en: ['Careful, sparks! Come to the forge — see how the bellows blow up the fire?', 'I heat the iron red-hot and hammer it on the anvil. I make knives, sickles, horseshoes, bits and arrowheads.', 'In the steppe they say: “a master has golden hands”. Neither farmer nor warrior can do without a smith.']},
        q: {
          kk: ['Мына заттардың қайсысын ұста жасайды?', ['Кетпен', 'Астық сақтайтын хұм', 'Алаша'], 'Кетпен — егістік пен арыққа керек темір құрал. Хұмды құмырашы жасайды, ал алашаны тоқымашылар тоқиды.'],
          ru: ['Что из этого делает кузнец?', ['Кетмень', 'Хум для зерна', 'Алашу'], 'Кетмень — железная мотыга для полей и арыков. Хум лепит гончар, а алашу ткут ткачихи.'],
          en: ['Which of these does a smith make?', ['A ketmen hoe', 'A khum jar for grain', 'An alasha rug'], 'A ketmen is an iron hoe for fields and canals. A potter makes the khum, and weavers make the alasha.']}},
      {id: 'tk-potter', poi: 'pottery', spot: 'potter',
        name: L3('Құмырашы Нұрлан', 'Гончар Нурлан', 'Nurlan the potter'),
        who: L3('шеберхана иесі', 'хозяин гончарной мастерской', 'master of the pottery workshop'),
        say: {
          kk: ['Балшықты аяқпен илеймін, ыдысты шеңберде жасап, күнге кептіремін.', 'Қабырға жанындағы хұмды көрдің бе? Кейбірі адамның бойындай болады: оған астық пен су сақтайды.', 'Кәрі шеберлер айтады: Ясауи кесенесінің кірпіші Сауранда күйдірілген. Жақсы кірпіш те, жақсы ыдыс та — пештің арқасы.'],
          ru: ['Глину я мну ногами, потом формую сосуд на круге и сушу на солнце.', 'Видишь хум у стены? Бывают ростом с человека: в них хранят зерно и воду.', 'Старые мастера говорят, что кирпич для мавзолея Ясави обжигали в Сауране. И кирпич, и посуда — всё решает печь.'],
          en: ['I knead the clay with my feet, shape the vessel on the wheel and dry it in the sun.', 'See the khum by the wall? Some are as tall as a man: grain and water are kept in them.', 'The old masters say the bricks for the mausoleum of Yasawi were fired in Sauran. Brick or pottery, the kiln decides everything.']},
        q: {
          kk: ['Сатып алушылар қандай сырлы ыдысты ерекше бағалаған?', ['Көгілдір және жасыл', 'Күйедей қара', 'Сырсыз ыдысты ғана'], 'Көгілдір және жасыл сырлы ыдыстар ерекше бағаланған. Ондайларды археологтар Түркістаннан, Сауран мен Отырардан табады.'],
          ru: ['Какую глазурь особенно ценили покупатели?', ['Бирюзовую и зелёную', 'Чёрную, как сажа', 'Только посуду без глазури'], 'Особенно ценились сосуды с бирюзовой и зелёной глазурью. Их находят археологи в Туркестане, Сауране и Отраре.'],
          en: ['Which glaze did buyers value most?', ['Turquoise and green', 'Soot black', 'Only unglazed pots'], 'Vessels with turquoise and green glaze were valued most. Archaeologists find them in Turkestan, Sauran and Otrar.']}},
      {id: 'tk-weaver', poi: 'weaving', spot: 'weaver', look: 'woman',
        name: L3('Тоқымашы Гүлжан', 'Ткачиха Гульжан', 'Gulzhan the weaver'),
        who: L3('алаша тоқитын шебер', 'мастерица, ткущая алашу', 'a master weaver of alasha'),
        say: {
          kk: ['Мақта жібі өз егістігімізден, жүн — дала қойларынан. Біреуінен мата, екіншісінен алаша мен кілем тоқимыз.', 'Біздің өрмек жерде көлденең тұрады. Жолақтар ұзын әрі енсіз шығады, кейін оларды бір-біріне тігеміз.', 'Алашаны киіз үйге де, қаладағы үйге де төсейді — ол далаға да, қалаға да керек.'],
          ru: ['Хлопковая нить — с наших полей, шерсть — от степных овец. Из одного ткём ткань, из другого — алашу и ковры.', 'Наш станок стоит горизонтально. Полосы выходят длинные и узкие, потом мы сшиваем их вместе.', 'Алашу стелют и в юрте, и в городском доме — она нужна и степи, и городу.'],
          en: ['The cotton thread comes from our fields, the wool from steppe sheep. From one we weave cloth, from the other alasha and carpets.', 'Our loom lies flat on the ground. The strips come out long and narrow, and then we sew them together.', 'Alasha is spread in a yurt and in a town house alike — both the steppe and the town need it.']},
        q: {
          kk: ['Алаша деген не?', ['Тоқылған жолақ кілем', 'Киіз қалпақ', 'Мыс қазан'], 'Алаша — тоқылған жолақ кілем. Оны ұзын жолақтармен тоқып, кейін тігеді.'],
          ru: ['Что такое алаша?', ['Тканый полосатый ковёр', 'Войлочная шапка', 'Медный котёл'], 'Алаша — тканый полосатый ковёр. Её ткут длинными полосами и потом сшивают.'],
          en: ['What is an alasha?', ['A woven striped rug', 'A felt hat', 'A copper cauldron'], 'An alasha is a woven striped rug. It is woven in long strips that are then sewn together.']}},
      {id: 'tk-farmer', poi: 'fields', spot: 'farmer',
        name: L3('Диқан Ораз', 'Земледелец Ораз', 'Oraz the farmer'),
        who: L3('оазистің егіншісі', 'земледелец из оазиса', 'a farmer of the oasis'),
        say: {
          kk: ['Суымыз Қаратау тауынан келеді — арықпен, кей жерде жерасты кәрізімен.', 'Мен бидай, тары, арпа егемін, ал көршім — мақта мен қауын. Сусыз мұнда ештеңе өспейді.', 'Суды кезекпен бөлеміз. Кезегінен бұрын арықты ашқан адаммен мираб сөйлеседі.'],
          ru: ['Вода к нам приходит с гор Каратау — по арыкам, а кое-где и по подземным кяризам.', 'Я сею пшеницу, просо и ячмень, а сосед — хлопок и дыни. Без воды здесь ничего не вырастет.', 'Воду делим по очереди. Кто откроет арык не в свой черёд — с тем будет говорить мираб.'],
          en: ['Our water comes down from the Karatau mountains — along canals, and in places through underground karez.', 'I sow wheat, millet and barley; my neighbour grows cotton and melons. Without water nothing grows here.', 'We share the water in turns. Whoever opens the canal out of turn will have to answer to the mirab.']},
        q: {
          kk: ['Арықтағы судың кезегін кім қадағалаған?', ['Мираб', 'Керуенбасы', 'Құсбегі'], 'Мираб арық суын егістіктерге кезекпен бөлген. Керуенбасы керуен бастаған.'],
          ru: ['Кто следил за очерёдностью воды в арыках?', ['Мираб', 'Караванбаши', 'Сокольничий'], 'Мираб распределял воду арыков между полями по очереди. Караванбаши водил караваны.'],
          en: ['Who made sure the canal water was shared in turn?', ['The mirab', 'The caravan-bashi', 'The falconer'], 'The mirab shared the canal water between the fields in turn. The caravan-bashi led caravans.']}},
      {id: 'tk-pilgrim', poi: 'mausoleum', at: [7, 46], look: 'woman', lesson: 'yasawi',
        name: L3('Зиярат етуші Ақбала', 'Паломница Акбала', 'Akbala the pilgrim'),
        who: L3('алыс ауылдан келген', 'пришла из дальнего аула', 'has come from a distant aul'),
        say: {
          kk: ['Мұнда он екі күн жүріп келдік. Түркістанға үш рет зиярат ету қажылықпен тең дейді.', 'Қожа Ахмет Ясауи өлеңдерін түркі тілінде жазған, сондықтан оның хикметтерін қарапайым малшы да түсінеді.', 'Ішінде, Қазандық залында, үлкен қола тайқазан тұр. Мейрамдарда одан зиярат етушілерге су таратады.'],
          ru: ['Мы шли сюда двенадцать дней. Говорят, трижды побывать в Туркестане — почти то же, что совершить хадж.', 'Ходжа Ахмед Ясави писал стихи на тюркском языке, поэтому его хикметы понятны даже простому пастуху.', 'Внутри, в зале Казандык, стоит огромный бронзовый тайказан. По праздникам из него раздают воду паломникам.'],
          en: ['We walked here for twelve days. They say that visiting Turkestan three times is almost the same as making the hajj.', 'Khoja Ahmed Yasawi wrote his poems in Turkic, so even a simple shepherd understands his hikmets.', 'Inside, in the Kazandyk hall, stands a huge bronze taikazan. On holidays water from it is given to pilgrims.']},
        q: {
          kk: ['Қазіргі кесенені 1389 жылы кімнің бұйрығымен сала бастады?', ['Әмір Темірдің', 'Есім ханның', 'Шыңғыс ханның'], 'Құрылысты Әмір Темір бастатқан, оны ирандық шебер Қожа Хұсайын Шырази басқарған. 1405 жылы Темір қайтыс болған соң жұмыс тоқтаған.'],
          ru: ['По чьему приказу в 1389 г. начали строить нынешний мавзолей?', ['Тимура', 'Есим-хана', 'Чингисхана'], 'Стройку начали по приказу Тимура, руководил ею мастер Ходжа Хусейн Ширази. После смерти Тимура в 1405 г. работы остановились.'],
          en: ['On whose orders did building of the present mausoleum begin in 1389?', ['Timur', 'Esim Khan', 'Genghis Khan'], 'Timur ordered it, and the Iranian master Khoja Husayn Shirazi led the work. It stopped after Timur died in 1405.']}},
      {id: 'tk-nomad', poi: 'orda', at: [-14, -2], look: 'nomad', lesson: 'khanate',
        name: L3('Жігіт Бекболат', 'Джигит Бекболат', 'Bekbolat the horseman'),
        who: L3('хан ордасының жасағы', 'воин ханской ставки', 'a warrior of the khan\'s camp'),
        say: {
          kk: ['Ақ үйлерді көрдің бе? Бұл — ханның ордасы. Ақ үйді ақ киізбен жауып, өрнекті баулармен байлайды.', 'Жылдың көп бөлігінде хан көшіп жүреді, ал Түркістанда елшілерді қабылдап, маңызды істерді шешеді.', 'Атым желіде тұр. Біздің халық «Ат — ер қанаты» дейді.'],
          ru: ['Видишь белые юрты? Это ставка хана. Белую юрту покрывают белым войлоком и обвязывают узорными лентами.', 'Большую часть года хан кочует, а здесь, в Туркестане, принимает послов и решает важные дела.', 'Мой конь стоит у коновязи. У нас говорят: «Конь — крылья джигита».'],
          en: ['See the white yurts? This is the khan\'s camp. A white yurt is covered with white felt and tied with patterned bands.', 'For most of the year the khan moves with the herds, but here in Turkestan he receives envoys and decides important matters.', 'My horse is at the tethering line. Our people say: “The horse is a man\'s wings.”']},
        q: {
          kk: ['Ханның ақ үйін немен жапқан?', ['Ақ киізбен', 'Балшық сылақпен', 'Күйдірілген кірпішпен'], 'Ақ үйді ақ киізбен жауып, өрнекті баулармен байлаған. Ордада ат байлайтын желі мен күзет болған.'],
          ru: ['Чем покрывали белую юрту хана?', ['Белым войлоком', 'Глиняной штукатуркой', 'Обожжённым кирпичом'], 'Белую юрту покрывали белым войлоком и обвязывали узорными лентами. У ставки были коновязь и охрана.'],
          en: ['What was the khan\'s white yurt covered with?', ['White felt', 'Clay plaster', 'Fired brick'], 'The white yurt was covered with white felt and tied with patterned bands. The camp had a tethering line and guards.']}}
    ],

    otrar: [
      {id: 'ot-guard', poi: 'gate', spot: 'guard', look: 'guard', lesson: 'otrar',
        name: L3('Сақшы Құтлық', 'Стражник Кутлук', 'Kutluk the guard'),
        who: L3('шахристан қақпасының күзетшісі', 'страж ворот шахристана', 'guard of the shahristan gate'),
        say: {
          kk: ['Тезірек өт, жолаушы. Күн батқанда қақпа жабылады — Қайыр ханның бұйрығы.', 'Мұнараларды көрдің бе? Жау қақпаға жақындаса, оны бүйірінен атқылау үшін олар қабырғадан шығыңқы салынған.', 'Солтүстіктен үлкен әскер келе жатыр дейді. Қабырғамыздың қалыңдығы бірнеше метр… бірақ бәрібір көңілім алаң.'],
          ru: ['Проходи быстрее, путник. С заходом солнца ворота закроют — приказ Кайыр-хана.', 'Видишь башни? Они выступают из стены, чтобы стрелять по врагу сбоку, если он подойдёт к воротам.', 'Говорят, с севера идёт огромное войско. Стены у нас толщиной в несколько метров… но мне всё равно неспокойно.'],
          en: ['Hurry through, traveller. At sunset the gates close — by order of Kayir Khan.', 'See the towers? They stand out from the wall so we can shoot at an enemy from the side when he reaches the gate.', 'They say a huge army is coming from the north. Our walls are several metres thick… but I am still uneasy.']},
        q: {
          kk: ['Мұнаралар неге қабырғадан шығыңқы салынған?', ['Жауды бүйірінен атқылау үшін', 'Әдемі көріну үшін', 'Ішінде астық сақтау үшін'], 'Шығыңқы мұнарадан қорғаушылар қабырға түбіндегі жауды көріп, оны бүйірінен атқылаған.'],
          ru: ['Зачем башни выступали из стены?', ['Чтобы обстреливать врага сбоку', 'Для красоты', 'Чтобы хранить в них зерно'], 'Из выступающей башни защитники видели врага у подножия стены и стреляли по нему сбоку.'],
          en: ['Why did the towers stand out from the wall?', ['To shoot at the enemy from the side', 'For beauty', 'To store grain inside'], 'From a projecting tower the defenders could see an enemy at the foot of the wall and shoot at him from the side.']}},
      {id: 'ot-keeper', poi: 'caravanserai', spot: 'trader', look: 'town', lesson: 'otrar',
        name: L3('Сарайшы Мақсұт', 'Смотритель Максут', 'Maksut the innkeeper'),
        who: L3('керуен-сарай иесі', 'хозяин караван-сарая', 'keeper of the caravanserai'),
        say: {
          kk: ['Былтыр мұнда Шыңғыс ханның жерінен келген үлкен керуен түсті — саудагерлер, түйелер, түйдек-түйдек тауар.', 'Қайыр хан саудагерлерді тыңшы деп жариялады. Бәрін өлтіріп, тауарын тартып алды. Тек бір түйекеш аман қалыпты.', 'Хорезмшах Мұхаммед Шыңғыс ханның елшісін де өлтіруге бұйырды. Енді қалаға соның өтеуі келе жатыр… Сарайым бос тұр.'],
          ru: ['В прошлом году здесь остановился большой караван из земель Чингисхана — купцы, верблюды, тюки с товарами.', 'Кайыр-хан объявил купцов шпионами. Их казнили, а товары забрали. Говорят, спасся лишь один погонщик верблюдов.', 'Хорезмшах Мухаммед приказал убить и посла Чингисхана. Теперь к городу идёт расплата… Двор мой пуст.'],
          en: ['Last year a great caravan from the lands of Genghis Khan stopped here — merchants, camels, bales of goods.', 'Kayir Khan declared the merchants spies. They were put to death and their goods seized. They say only one camel driver escaped.', 'Khwarazmshah Muhammad even had Genghis Khan\'s envoy killed. Now the reckoning is coming to the city… My yard stands empty.']},
        q: {
          kk: ['Жувайнидің айтуынша, 1218 жылғы керуенде қанша саудагер болған?', ['450', '45', '4500'], 'Жувайни 450 мұсылман саудагер туралы жазады. Олардың өлімі моңғолдардың Орта Азияға жорығына сылтау болды.'],
          ru: ['Сколько купцов было в караване 1218 г., по словам Джувейни?', ['450', '45', '4500'], 'Джувейни пишет о 450 купцах-мусульманах. Их гибель стала поводом для похода монголов на Среднюю Азию.'],
          en: ['How many merchants were in the caravan of 1218, according to Juvaini?', ['450', '45', '4,500'], 'Juvaini writes of 450 Muslim merchants. Their deaths became the pretext for the Mongol campaign into Central Asia.']}},
      {id: 'ot-scholar', poi: 'library', spot: 'sitter', look: 'town',
        name: L3('Кітапханашы Мансұр', 'Хранитель книг Мансур', 'Mansur, keeper of the books'),
        who: L3('қолжазбалар сақтаушысы', 'хранитель рукописей', 'keeper of the manuscripts'),
        say: {
          kk: ['Ақырын, мұнда кітап оқиды. Бұл сөрелер талай ғалымды көрген.', 'Ұлы Әбу Насыр әл-Фараби осында, Отырар оазисінде, Фараб өңірінде туған. Ол философия, логика және музыка туралы жазған.', 'Шығыста оны «Екінші ұстаз» деп атайды. Жау қабырғаға жақындаса, бұл кітаптарды кім құтқарады?'],
          ru: ['Тише, здесь читают. Эти полки помнят многих учёных.', 'Великий Абу Наср аль-Фараби родился здесь, в Отрарском оазисе, в области Фараб. Он писал о философии, логике и музыке.', 'На Востоке его зовут «Вторым учителем». Если враг подойдёт к стенам, кто спасёт эти книги?'],
          en: ['Quiet, people are reading here. These shelves remember many scholars.', 'The great Abu Nasr al-Farabi was born here, in the Otrar oasis, in the district of Farab. He wrote on philosophy, logic and music.', 'In the East they call him “the Second Teacher”. If the enemy reaches the walls, who will save these books?']},
        q: {
          kk: ['Әл-Фарабиді «Екінші ұстаз» деп атаған. Ал «Бірінші ұстаз» кім?', ['Аристотель', 'Ибн Сина', 'Шыңғыс хан'], 'Бірінші ұстаз — ежелгі грек философы Аристотель. Әл-Фарабиге 160-тан астам еңбек телінеді.'],
          ru: ['Аль-Фараби называли «Вторым учителем». А кто был «Первым»?', ['Аристотель', 'Ибн Сина', 'Чингисхан'], 'Первым учителем считали древнегреческого философа Аристотеля. Аль-Фараби приписывают более 160 трудов.'],
          en: ['Al-Farabi was called “the Second Teacher”. Who was “the First”?', ['Aristotle', 'Ibn Sina', 'Genghis Khan'], 'The First Teacher was the ancient Greek philosopher Aristotle. More than 160 works are attributed to al-Farabi.']}},
      {id: 'ot-merchant', poi: 'bazaar', spot: 'merchant', look: 'merchant', lesson: 'silk-road',
        name: L3('Саудагер Сабыр', 'Купец Сабир', 'Sabir the merchant'),
        who: L3('Жібек жолының саудагері', 'купец Шёлкового пути', 'a Silk Road merchant'),
        say: {
          kk: ['Кел, кел! Отырар шеберлерінің сырлы табақтары, мақта маталар, кептірілген жемістер, ұсталарымыздың пышақтары.', 'Мұнда кім сауда жасамайды: Қытайдан, Мәуереннахрдан, Хорезмнен, Дешті Қыпшақтан келген саудагерлер.', 'Отырар Арыс Сырдарияға құятын жерде тұр. Керуен жолы біз арқылы өтеді… тек соғыс оны жауып тастамаса екен.'],
          ru: ['Подходи! Поливные блюда отрарских мастеров, хлопковые ткани, сухофрукты, ножи наших кузнецов.', 'Кто здесь только не торгует: купцы из Китая, Мавераннахра, Хорезма, из степей Дешт-и-Кипчака.', 'Отрар стоит там, где Арысь впадает в Сырдарью. Через нас идёт караванная дорога… лишь бы война её не перекрыла.'],
          en: ['Come and see! Glazed dishes by Otrar masters, cotton cloth, dried fruit, knives by our smiths.', 'Everyone trades here: merchants from China, Mawarannahr, Khwarazm and the Dasht-i Kipchak steppe.', 'Otrar stands where the Arys flows into the Syr Darya. The caravan road runs through us… if only the war does not cut it.']},
        q: {
          kk: ['Отырар қай жерде тұрған?', ['Арыс Сырдарияға құятын жерде', 'Каспий теңізінің жағасында', 'Балқаш көлінің маңында'], 'Арыс пен Сырдарияның суы оазисті асыраған, ал Сырдарияны бойлап Жібек жолының бір тармағы өткен.'],
          ru: ['Где стоял Отрар?', ['Там, где Арысь впадает в Сырдарью', 'На берегу Каспийского моря', 'У озера Балхаш'], 'Воды Арыси и Сырдарьи кормили оазис, а вдоль Сырдарьи шла ветвь Шёлкового пути.'],
          en: ['Where did Otrar stand?', ['Where the Arys flows into the Syr Darya', 'On the shore of the Caspian Sea', 'By Lake Balkhash'], 'The waters of the Arys and the Syr Darya fed the oasis, and a branch of the Silk Road ran along the Syr Darya.']}},
      {id: 'ot-potter', poi: 'potters', spot: 'potter', lesson: 'otrar',
        name: L3('Құмырашы Әли', 'Гончар Али', 'Ali the potter'),
        who: L3('шеберханасы қала шетінде', 'мастерская на окраине', 'his workshop is at the edge of town'),
        say: {
          kk: ['Табақтарым сары, жасыл, ақ түсті. Алдымен шеңбер, сосын кептіру, сыр жағу — және пешке.', 'Пеш неге қала шетінде дейсің бе? Түтіні көп, өрт те оңай шығады. Тар көшелерде оған болмайды.', 'Бүгін табақтан гөрі хұмды көбірек жасап жатырмын: жұрт астық пен су жинап жатыр. Бәрі қоршауды күтеді.'],
          ru: ['Мои блюда — жёлтые, зелёные, белые. Сначала круг, потом сушка, глазурь — и в печь.', 'Почему печь на окраине? От неё много дыма, и легко случается пожар. В тесных кварталах так нельзя.', 'Сегодня я делаю больше хумов, чем блюд: люди запасают зерно и воду. Все ждут осады.'],
          en: ['My dishes are yellow, green and white. First the wheel, then drying, glazing — and into the kiln.', 'Why is the kiln at the edge of town? It makes a lot of smoke, and fires start easily. You cannot have that in crowded streets.', 'Today I make more khums than dishes: people are storing grain and water. Everyone is waiting for the siege.']},
        q: {
          kk: ['Құмыра пештерін неге қала шетіне салған?', ['Түтін мен өрт қаупінен', 'Онда жылы болған', 'Көшпенділердің салты солай болған'], 'Пештер түтіндеп, өрт шығаруы мүмкін еді, сондықтан оларды тығыз орамдардан алыс салған.'],
          ru: ['Почему гончарные печи ставили на окраине?', ['Из-за дыма и опасности пожара', 'Там было теплее', 'Так велел обычай кочевников'], 'Печи дымили и могли вызвать пожар, поэтому их ставили подальше от тесных кварталов.'],
          en: ['Why were the potters\' kilns built at the edge of town?', ['Because of smoke and the danger of fire', 'It was warmer there', 'It was a nomad custom'], 'Kilns smoked and could start fires, so they were kept away from the crowded quarters.']}},
      {id: 'ot-woman', poi: 'house', spot: 'resident', look: 'woman', lesson: 'otrar',
        name: L3('Үй иесі Айгерім', 'Хозяйка Айгерим', 'Aigerim, mistress of the house'),
        who: L3('қала тұрғыны', 'горожанка', 'a townswoman'),
        say: {
          kk: ['Ауламызға кір, қонақ. Нан тандырдан жаңа ғана шықты — ыстық.', 'Қыста суфада ұйықтаймыз — бұл жылы балшық сәки. Ал ташнаудың үстінде жуынамыз: су едендегі ағарға кетеді.', 'Үйіміз ескі үйлердің орнында тұр. Отырар ғасырлар бойы өз үйіндісінің үстіне салынған — сондықтан қала төбеге көтерілген.'],
          ru: ['Заходи во двор, гость. Хлеб только что из тандыра — горячий.', 'Зимой мы спим на суфе — тёплой глиняной лежанке. А умываемся над ташнау: вода уходит в слив в полу.', 'Наш дом стоит на развалинах старых домов. Отрар веками отстраивался сам на себе — поэтому город поднялся холмом.'],
          en: ['Come into the yard, guest. The bread has just come out of the tandyr — it is hot.', 'In winter we sleep on the sufa, a warm clay bench. And we wash over the tashnau: the water runs away into a drain in the floor.', 'Our house stands on the ruins of older houses. Otrar was rebuilt on top of itself for centuries — that is why the city rose into a mound.']},
        q: {
          kk: ['Ташнау деген не?', ['Жуынуға арналған едендегі ағар', 'Нан пісіретін пеш', 'Жылы сәки'], 'Нан пісіретін пеш — тандыр, жылы сәки — суфа. Ташнау Отырардан да, Тараздан да табылған.'],
          ru: ['Что такое ташнау?', ['Водосток в полу для умывания', 'Печь для хлеба', 'Тёплая лежанка'], 'Печь для хлеба — тандыр, тёплая лежанка — суфа. Ташнау нашли и в Отраре, и в Таразе.'],
          en: ['What is a tashnau?', ['A floor drain for washing', 'A bread oven', 'A warm bench'], 'The bread oven is the tandyr and the warm bench is the sufa. Tashnau drains were found both in Otrar and in Taraz.']}},
      {id: 'ot-farmer', poi: 'arys', at: [10, -8], look: 'worker', role: 'work', work: 'hoe',
        name: L3('Диқан Төлеу', 'Земледелец Тулеу', 'Tuleu the farmer'),
        who: L3('Арыс бойының егіншісі', 'земледелец с берегов Арыси', 'a farmer from the banks of the Arys'),
        say: {
          kk: ['Күз — егін жиналды: бидай, арпа, тары. Мақта әлі кебуде.', 'Өзеннен ұзын каналдар мен арықтар тартамыз, ал мираб судың кезекпен бөлінуін қадағалайды.', 'Ұлым өзеннің арғы бетінен бөгде аттыларды көріпті. Қоршау басталса, егістік иесіз қалады…'],
          ru: ['Осень — урожай уже собран: пшеница, ячмень, просо. Хлопок ещё сушится.', 'От реки мы ведём длинные каналы и арыки, а мираб следит, чтобы воду делили по очереди.', 'Сын говорит, за рекой видели чужих всадников. Если начнётся осада, поля останутся без хозяев…'],
          en: ['It is autumn — the harvest is in: wheat, barley, millet. The cotton is still drying.', 'We dig long canals and ditches from the river, and the mirab makes sure the water is shared in turn.', 'My son says strange horsemen were seen across the river. If the siege begins, the fields will be left without owners…']},
        q: {
          kk: ['Отырар оазисінің егіншілері не өсірген?', ['Бидай, арпа, тары және мақта', 'Тек күріш', 'Шай мен кофе'], 'Бақша дақылдарын да өсірген. Отырар маңында ежелгі суару жүйелерінің іздері сақталған.'],
          ru: ['Что выращивали земледельцы Отрарского оазиса?', ['Пшеницу, ячмень, просо и хлопок', 'Только рис', 'Чай и кофе'], 'Ещё выращивали бахчевые. Вокруг Отрара сохранились следы древних оросительных систем.'],
          en: ['What did the farmers of the Otrar oasis grow?', ['Wheat, barley, millet and cotton', 'Only rice', 'Tea and coffee'], 'They also grew melons. Traces of ancient irrigation systems survive around Otrar.']}}
    ],

    sauran: [
      {id: 'sa-guard', poi: 'walls', spot: 'guard', look: 'guard', lesson: 'steppe-cities',
        name: L3('Сақшы Жәнібек', 'Стражник Жанибек', 'Zhanibek the guard'),
        who: L3('қамал қақпасының күзетшісі', 'страж крепостных ворот', 'guard of the fortress gate'),
        say: {
          kk: ['Сауранға қош келдің! Сен бірінен соң бірі тұрған қос қабырғадан өттің.', 'Қабырғалар пахсадан — нығыздалған балшықтан — және кесек кірпіштен қаланған, ал мұнаралар оларды бекітеді.', 'X ғасырда-ақ әл-Мақдиси Сауранды жеті қабырға қоршап тұр деп жазған. Мен жетеуін санай алмадым, бірақ екеуі де жетеді!'],
          ru: ['Добро пожаловать в Сауран! Ты прошёл через двойные стены — одну за другой.', 'Стены сложены из пахсы — утрамбованной глины — и сырцового кирпича, а башни их укрепляют.', 'Ещё в X веке аль-Мукаддаси писал, что Сауран окружён семью стенами. Семи я не насчитал, но и двух хватает!'],
          en: ['Welcome to Sauran! You have passed through the double walls, one behind the other.', 'The walls are built of pakhsa — rammed clay — and mud brick, and towers make them stronger.', 'Back in the 10th century al-Maqdisi wrote that Sauran was ringed by seven walls. I have never counted seven, but two are enough!']},
        q: {
          kk: ['X ғасырда Сауранды алғаш сипаттаған кім?', ['Әл-Мақдиси', 'Жувайни', 'Әмір Темір'], 'Араб географы әл-Мақдиси Сауранды жеті қабырғамен қоршалған үлкен қала деп сипаттаған.'],
          ru: ['Кто в X веке первым описал Сауран?', ['Аль-Мукаддаси', 'Джувейни', 'Тимур'], 'Арабский географ аль-Мукаддаси назвал Сауран большим городом, окружённым семью стенами.'],
          en: ['Who first described Sauran in the 10th century?', ['Al-Maqdisi', 'Juvaini', 'Timur'], 'The Arab geographer al-Maqdisi called Sauran a large city ringed by seven walls.']}},
      {id: 'sa-karez', poi: 'karez', at: [6, 4], look: 'worker', role: 'work', work: 'hoe',
        name: L3('Кәрізші Мұрат', 'Мастер кяриза Мурат', 'Murat the karez-digger'),
        who: L3('жерасты су жолының шебері', 'мастер подземного водовода', 'master of the underground channel'),
        say: {
          kk: ['Шұңқырлар тізбегін көрдің бе? Олардың астында су ағады — бұл кәріз, жерасты су жолы.', 'Тау етегінде жерасты суына дейін құдық қазамыз да, қалаға қарай еңіс жерасты жолын тартамыз. Мына құдықтар арқылы топырақ шығарып, ауа жібереміз.', 'Маңайда өзен жоқ, сондықтан кәрізді үнемі тазалап тұру керек. Тоқтасақ — қала сусыз қалады.'],
          ru: ['Видишь цепочку ям? Под ними течёт вода — это кяриз, подземный водовод.', 'У подножия гор мы роем колодец до грунтовых вод и ведём к городу наклонную галерею. Через эти колодцы выносим грунт и подаём воздух.', 'Реки рядом нет, поэтому кяриз нужно постоянно чистить. Перестанем — и город останется без воды.'],
          en: ['See the chain of pits? Water flows beneath them — this is a karez, an underground channel.', 'At the foot of the mountains we dig a well down to groundwater and lead a sloping tunnel to the town. Through these shafts we carry out soil and let in air.', 'There is no river nearby, so the karez must be cleaned all the time. If we stop, the town is left without water.']},
        q: {
          kk: ['Кәрізді бойлай тік құдықтарды не үшін қазған?', ['Топырақ шығарып, ауа жіберу үшін', 'Балық аулау үшін', 'Қазына жасыру үшін'], 'Жоғарыдан кәріз шұңқырлар тізбегі сияқты көрінеді. Иранда мұндай жүйені «канат» дейді.'],
          ru: ['Зачем вдоль кяриза копали вертикальные колодцы?', ['Выносить грунт и подавать воздух', 'Ловить рыбу', 'Прятать сокровища'], 'Сверху кяриз выглядит как цепочка ям. В Иране такие системы называют «канат».'],
          en: ['Why were vertical shafts dug along a karez?', ['To carry out soil and let in air', 'To catch fish', 'To hide treasure'], 'From above a karez looks like a chain of pits. In Iran such systems are called qanats.']}},
      {id: 'sa-student', poi: 'registan', spot: 'sitter', look: 'town', lesson: 'steppe-cities',
        name: L3('Шәкірт Ахмет', 'Шакирт Ахмет', 'Ahmet the student'),
        who: L3('медресе шәкірті', 'ученик медресе', 'a madrasa student'),
        say: {
          kk: ['Медреседе оқығаныма үшінші жыл. Аула жанындағы шағын бөлмеде — хұжырада тұрамын.', 'Пештаққа қара — кіреберістің үстіндегі биік күмбезді қақпа. Қарсы бетте екінші медресе тұр, Бұхара мен Самарқандтағыдай.', 'Біз араб тілін, дін ілімін және құқықты оқимыз. Оқу бірнеше жылға созылады.'],
          ru: ['Я учусь в медресе уже третий год. Живу в худжре — маленькой келье у двора.', 'Посмотри на пештак — высокий арочный портал над входом. Напротив стоит второе медресе, как в Бухаре и Самарканде.', 'Мы изучаем арабский язык, богословие и право. Учёба длится несколько лет.'],
          en: ['This is my third year at the madrasa. I live in a hujra, a small cell off the courtyard.', 'Look at the peshtak, the tall arched portal over the entrance. Opposite stands a second madrasa, just as in Bukhara and Samarkand.', 'We study Arabic, theology and law. The course lasts several years.']},
        q: {
          kk: ['Хұжыра деген не?', ['Медресе шәкіртінің бөлмесі', 'Биік күмбезді қақпа', 'Мешіт ауласындағы хауыз'], 'Биік қақпа — пештақ, ал дәрет алатын су қоймасы — хауыз.'],
          ru: ['Что такое худжра?', ['Келья ученика медресе', 'Высокий арочный портал', 'Водоём во дворе мечети'], 'Высокий портал — пештак, а водоём для омовения — хауз.'],
          en: ['What is a hujra?', ['A madrasa student\'s cell', 'A tall arched portal', 'A pool in a mosque courtyard'], 'The tall portal is the peshtak, and the pool for ablutions is the hauz.']}},
      {id: 'sa-trader', poi: 'bazaar', spot: 'merchant', look: 'nomad', lesson: 'khanate',
        name: L3('Малшы Сәрсен', 'Скотовод Сарсен', 'Sarsen the herder'),
        who: L3('даладан мал айдап келген', 'пригнал скот из степи', 'has driven his herd in from the steppe'),
        say: {
          kk: ['Қойларымды сатуға айдап келдім. Қайтарда астық, мата, ыдыс аламын — далада оларды жасай алмайсың.', 'Хандарымыз бұл қалалар үшін Мәуереннахрды билеген Шайбанилермен ұзақ күресті. Сыр бойы қалаларынсыз далаға қиын.', 'Қасым хан тұсында хандығымыз күшейді, оның ықпалы мұнда, Сыр бойында да сезіледі.'],
          ru: ['Пригнал овец на продажу. Обратно повезу зерно, ткани и посуду — в степи их не сделаешь.', 'Наши ханы долго боролись за эти города с Шейбанидами, правившими Мавераннахром. Без городов Сырдарьи степи трудно.', 'При Касым-хане наше ханство окрепло, и его влияние чувствуется и здесь, на Сырдарье.'],
          en: ['I have driven my sheep here to sell. On the way back I will take grain, cloth and pottery — you cannot make those in the steppe.', 'Our khans fought the Shaybanids, the rulers of Mawarannahr, for these towns for a long time. The steppe finds life hard without the Syr Darya towns.', 'Under Kasym Khan our khanate grew strong, and its power is felt here on the Syr Darya too.']},
        q: {
          kk: ['XVI ғасырда қазақ хандары Сыр бойы қалалары үшін кіммен күрескен?', ['Шайбанилермен', 'Шыңғыс ханмен', 'Римдіктермен'], 'Сыр бойы қалалары Қазақ хандығының құрамына XVI ғасырдың соңында ғана біржола енді.'],
          ru: ['С кем казахские ханы в XVI в. боролись за города Сырдарьи?', ['С Шейбанидами', 'С Чингисханом', 'С римлянами'], 'Только в конце XVI в. города Сырдарьи окончательно вошли в состав Казахского ханства.'],
          en: ['Whom did the Kazakh khans fight for the Syr Darya towns in the 16th century?', ['The Shaybanids', 'Genghis Khan', 'The Romans'], 'Only at the end of the 16th century did the Syr Darya towns finally become part of the Kazakh Khanate.']}},
      {id: 'sa-traveller', poi: 'minarets', at: [-8, 10], look: 'merchant',
        name: L3('Жиһанкез Хасан', 'Путешественник Хасан', 'Hasan the traveller'),
        who: L3('Гераттан келген жолаушы', 'странник из Герата', 'a traveller from Herat'),
        say: {
          kk: ['Сауранның мұнаралары туралы Гератта-ақ естіп, өз көзіммен көруге келдім.', 'Олар бір-бірімен аркамен жалғасқан дейді: бір мұнараны тербетсең, екіншісі де теңселеді екен!', 'Жерлесім Уасифи де осында болып, бұл аңызды жазып алған. Рас па, өтірік пе — өзің шеш.'],
          ru: ['Я слышал о минаретах Саурана ещё в Герате и пришёл посмотреть на них сам.', 'Говорят, они соединены аркой: раскачаешь один минарет — начинает качаться и другой!', 'Мой земляк Васифи тоже побывал здесь и записал это предание. Правда ли это — решай сам.'],
          en: ['I heard of the minarets of Sauran back in Herat and came to see them myself.', 'They say the two are joined by an arch: rock one minaret and the other starts to sway too!', 'My countryman Vasifi also came here and wrote this legend down. Whether it is true — you decide.']},
        q: {
          kk: ['Аңыз бойынша Сауран мұнараларының қандай ғажабы болған?', ['Біреуін тербетсең, екіншісі де теңселген', 'Түнде жарқырап тұрған', 'Желде ән салған'], 'Мұны XVI ғасырдың басындағы жазушы Зайнуддин Уасифи жазып қалдырған. Бұл мұнаралардың қалдықтары әлі нақты анықталмаған.'],
          ru: ['Что, по преданию, было чудесного в минаретах Саурана?', ['Раскачаешь один — качается и другой', 'Ночью они светились', 'На ветру они пели'], 'Так рассказывает писатель начала XVI в. Зайнутдин Васифи. Остатки этих минаретов пока точно не определены.'],
          en: ['According to the legend, what was wondrous about the minarets of Sauran?', ['Rock one and the other sways too', 'They glowed at night', 'They sang in the wind'], 'So writes Zayn ad-Din Vasifi, an author of the early 16th century. The remains of these minarets have not yet been identified for certain.']}},
      {id: 'sa-aul', poi: 'steppe', spot: 'sitter', look: 'woman', lesson: 'steppe-cities',
        name: L3('Күлпаш апа', 'Апа Кульпаш', 'Kulpash apa'),
        who: L3('ауылдың үлкен анасы', 'хозяйка аула', 'the eldest woman of the aul'),
        say: {
          kk: ['Жазда Сарыарқаның жайлауларында көшіп жүреміз, ал қысқа қарай Сыр бойы мен Қаратау етегіне келеміз.', 'Киіз үйді бір сағатқа жетпей жығып, қайта тігеміз. Мен мұны санап болмайтындай көп рет істедім.', 'Қыстау — желден қорғалған жер, мал қысты сонда өткізеді. Ал қалаға астық пен мата алуға барамыз.'],
          ru: ['Летом мы кочуем по пастбищам Сарыарки, а к зиме приходим к Сырдарье и предгорьям Каратау.', 'Юрту разбираем и ставим меньше чем за час. Я делала это столько раз, что и не сосчитать.', 'Зимовка — место, защищённое от ветра: там скот переживает холода. А в город мы ездим за зерном и тканями.'],
          en: ['In summer we move across the pastures of Saryarka, and towards winter we come to the Syr Darya and the foothills of Karatau.', 'We take down and put up the yurt in less than an hour. I have done it more times than I can count.', 'A winter camp is a place sheltered from the wind, where the herds live through the cold. And we go to town for grain and cloth.']},
        q: {
          kk: ['Көшпелі қазақтар қысты әдетте қайда өткізген?', ['Сыр бойы мен Қаратау етегіндегі қыстауларда', 'Сарыарқаның жайлауларында', 'Қаладағы кірпіш үйлерде'], 'Жазда Сарыарқада көшіп, қыста Сыр бойы мен Қаратауға келген, сондықтан қалалар ауылдарға жақын болған.'],
          ru: ['Где кочевники-казахи обычно проводили зиму?', ['На зимовках у Сырдарьи и Каратау', 'На летних пастбищах Сарыарки', 'В кирпичных домах в городе'], 'Летом кочевали по Сарыарке, зимой приходили к Сырдарье и Каратау — поэтому города были близки к аулам.'],
          en: ['Where did Kazakh nomads usually spend the winter?', ['In winter camps by the Syr Darya and Karatau', 'On the summer pastures of Saryarka', 'In brick houses in town'], 'They roamed Saryarka in summer and came to the Syr Darya and Karatau in winter, so the towns were close to the auls.']}},
      {id: 'sa-caravan', poi: 'caravanserai', spot: 'trader', look: 'nomad', lesson: 'silk-road',
        name: L3('Керуенбасы Дәулет', 'Караванбаши Даулет', 'Daulet the caravan-bashi'),
        who: L3('керуен жетекшісі', 'предводитель каравана', 'leader of the caravan'),
        say: {
          kk: ['Түркістанға, одан әрі Бұхараға бара жатырмыз. Керуен бір күнде 30–40 шақырымдай жүреді.', 'Әр түйе 150–200 келі жүк көтереді. Оларды күт — түйесіз керуен жоқ.', 'Керуенбасы жолды, әр құдық пен әр қонақты білуі керек. Қателессең — далада сусыз қаласың.'],
          ru: ['Мы идём в Туркестан, а оттуда в Бухару. За день караван проходит километров тридцать-сорок.', 'Каждый верблюд несёт 150–200 кг груза. Береги их — без верблюда нет каравана.', 'Караванбаши должен знать дорогу, каждый колодец и каждую стоянку. Ошибёшься — останешься в степи без воды.'],
          en: ['We are heading to Turkestan, and from there to Bukhara. A caravan covers some 30–40 km a day.', 'Each camel carries 150–200 kg of goods. Look after them — no camels, no caravan.', 'A caravan-bashi must know the road, every well and every stopping place. One mistake and you are left in the steppe without water.']},
        q: {
          kk: ['Бір түйе қанша жүк көтерген?', ['150–200 кг', '10–20 кг', 'Бір тоннадай'], 'Ал керуен бір күнде 30–40 шақырымдай жол жүрген.'],
          ru: ['Сколько груза нёс один верблюд?', ['150–200 кг', '10–20 кг', 'Около тонны'], 'А караван проходил за день около 30–40 км.'],
          en: ['How much could one camel carry?', ['150–200 kg', '10–20 kg', 'About a tonne'], 'And a caravan covered about 30–40 km a day.']}}
    ]
  };

  const STR = {
    kk: {talk: 'сөйлесу', resident: 'Тұрғын', asks: 'Тұрғын сұрайды', yes: 'Дұрыс айтасың!', no: 'Жоқ, олай емес. Тағы ойланып көр.', more: 'Толығырақ', lesson: 'Атластағы сабақ', met: 'Жаңа таныс', people: 'Сұхбат', ctrl: 'Зерттеу · сөйлесу'},
    ru: {talk: 'поговорить', resident: 'Житель', asks: 'Житель спрашивает', yes: 'Верно говоришь!', no: 'Нет, не так. Подумай ещё.', more: 'Подробнее', lesson: 'Урок в атласе', met: 'Новое знакомство', people: 'Беседы', ctrl: 'Изучить · поговорить'},
    en: {talk: 'talk', resident: 'Resident', asks: 'The resident asks', yes: 'That\'s right!', no: 'No, not quite. Think again.', more: 'Learn more', lesson: 'Atlas lesson', met: 'New acquaintance', people: 'Talks', ctrl: 'Explore · talk'}
  };
  const LESSONS = {
    yasawi: L3('Түркістанның күмбезі', 'Купол Туркестана', 'The dome of Turkestan'),
    khanate: L3('Қазақ хандығының құрылуы', 'Образование Казахского ханства', 'The founding of the Kazakh Khanate'),
    'silk-road': L3('Жібек жолының тораптары', 'Узлы Шёлкового пути', 'Crossroads of the Silk Road'),
    otrar: L3('Отырардың тұрғын орамдары', 'Жилые кварталы Отрара', 'The residential quarters of Otrar'),
    'steppe-cities': L3('Қасым хан және Сыр бойындағы қалалар', 'Касым-хан и города Сырдарьи', 'Kasym Khan and the Syr Darya cities')
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
  /* a stable option order per resident, so the right answer is not always first */
  const order = (id, n) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const o = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };

  /* ---------- placement (before the Life crowd is built) ---------- */
  S.placeTalkers = function (data, spots, C) {
    /* residents speak about their own year: only in the city's main one */
    const defs = S.era && !S.era.def ? [] : S.talkData[data.id] || [], used = new Set(), out = [];
    const taken = (x, z) => out.some(t => Math.hypot(t.x - x, t.z - z) < 2);
    for (const def of defs) {
      const poi = data.pois.find(p => p.id === def.poi); if (!poi) continue;
      let t = null;
      if (def.spot && spots[def.spot]) {
        let bd = 45;
        for (const s of spots[def.spot]) { const d = Math.hypot(s.x - poi.x, s.z - poi.z); if (d < bd && !used.has(s) && !C.solidAt(s.x, C.terrainAt(s.x, s.z) + 1, s.z, .15)) { bd = d; t = s; } }
        if (t) { used.add(t); out.push({def, x: t.x, z: t.z, ry: t.ry || 0, match: true}); continue; }
      }
      /* free ground near the anchor, spiralling outwards */
      const ax = poi.x + (def.at ? def.at[0] : 0), az = poi.z + (def.at ? def.at[1] : 0);
      let spot = null;
      for (let r = 0; r < 30 && !spot; r += 1.5) for (let i = 0; i < (r ? 12 : 1); i++) {
        const a = i / 12 * Math.PI * 2, x = ax + Math.sin(a) * r, z = az + Math.cos(a) * r, gy = C.terrainAt(x, z);
        if (!C.solidAt(x, gy + 1, z, .7) && !C.solidAt(x, gy + .45, z, .7) && !taken(x, z)) { spot = [x, z]; break; }
      }
      if (!spot) continue;
      out.push({def, x: spot[0], z: spot[1], ry: Math.atan2(poi.x - spot[0], poi.z - spot[1]) + Math.PI, match: false});
    }
    spots.talkers = out;
    return out;
  };

  /* ---------- UI: markers, prompt, conversation panel ---------- */
  S.talkUI = function (ui) {
    const $ = s => document.querySelector(s), T = THREE;
    const people = ui.life.people.filter(p => p.talk), v = new T.Vector3();
    const s = k => (STR[ui.lang] || STR.kk)[k];
    const box = $('#labels');
    people.forEach(p => {
      const el = document.createElement('div'); el.className = 'tlk';
      el.innerHTML = '<span class="tlk-b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg></span><span class="tlk-n"></span>';
      box.appendChild(el); p.tlk = {el, name: el.querySelector('.tlk-n')};
    });
    const talked = () => (ui.store.talk = ui.store.talk || {});
    const api = {
      people,
      lang() {
        people.forEach(p => { p.tlk.name.textContent = ui.L(p.talk.name); });
        document.querySelectorAll('[data-t="ctrlAct"]').forEach(el => el.textContent = s('ctrl'));
        if (ui.state.near && ui.state.near.talk) api.prompt(ui.state.near);
      },
      /* the resident in reach and roughly in front of the player, if any */
      nearest() {
        if (ui.player.flying) return null;
        const P = ui.player.pos, fx = -Math.sin(ui.player.yaw), fz = -Math.cos(ui.player.yaw);
        let best = null, bd = 1e9;
        for (const p of people) {
          if (p.hidden) continue;
          const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); if (d > 3.6 || Math.abs(p.y - P.y) > 2.5) continue;
          const facing = d < 1.6 ? 1 : (dx * fx + dz * fz) / d; if (facing < .25) continue;
          const sc = d - facing; if (sc < bd) { bd = sc; best = p; }
        }
        return best;
      },
      prompt(p) {
        $('#promptName').textContent = ui.L(p.talk.name);
        $('#prompt .p-v').textContent = s('talk');
        $('#prompt').classList.toggle('done', !!talked()[p.talk.id + ':q'] || (!p.talk.q && !!talked()[p.talk.id]));
        $('#prompt').classList.add('talk');
        const ta = $('#tAct span'); if (ta) ta.textContent = s('talk');
      },
      unprompt() { $('#prompt').classList.remove('talk'); $('#prompt .p-v').textContent = ui.t('explore'); const ta = $('#tAct span'); if (ta) ta.textContent = ui.t('explore'); },
      draw() {
        const cam = ui.engine.camera, W = innerWidth, H = innerHeight, P = ui.player.pos, hide = ui.state.panel || ui.state.map;
        for (const p of people) {
          const o = p.tlk, d = Math.hypot(p.x - P.x, p.z - P.z);
          if (hide || p.hidden || d > 38) { if (o.vis) { o.el.style.opacity = 0; o.vis = false; } continue; }
          v.set(p.x, p.y + (p.role === 'sit' ? 1.75 : 2.25), p.z).project(cam);
          if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { if (o.vis) { o.el.style.opacity = 0; o.vis = false; } continue; }
          o.vis = true; o.el.style.opacity = Math.max(.35, Math.min(1, 1.25 - d / 38));
          o.el.style.transform = `translate(${((v.x * .5 + .5) * W).toFixed(1)}px,${((-v.y * .5 + .5) * H).toFixed(1)}px) translate(-50%,-100%)`;
          o.el.classList.toggle('near', p === ui.state.near); o.el.classList.toggle('named', d < 14); o.el.classList.toggle('done', !!talked()[p.talk.id]);
        }
      },
      open(p) {
        ui.state.panel = p; p.talking = true; ui.player.enabled = false; ui.player.unlock(); $('#pause').hidden = true;
        if (!talked()[p.talk.id]) { talked()[p.talk.id] = 1; ui.save(); ui.audio.chime('discover'); ui.toast(`${s('met')}: ${ui.L(p.talk.name)}`); }
        api.fill(p);
        const el = $('#panel'); el.hidden = false; el.classList.add('talking'); requestAnimationFrame(() => el.classList.add('on'));
        $('#pClose').focus({preventScroll: true});
      },
      close(p) { p.talking = false; $('#panel').classList.remove('talking'); },
      fill(p) {
        const d = p.talk, l = ui.lang, lines = d.say[l] || d.say.ru, q = d.q && (d.q[l] || d.q.ru), done = !!talked()[d.id + ':q'];
        const poi = ui.data.pois.find(x => x.id === d.poi), n = Object.keys(talked()).filter(k => !k.includes(':')).length;
        const ord = q ? order(d.id, q[1].length) : [];
        const robe = hex(p.robe), hat = hex(p.hatCol), skin = hex(p.skin);
        const hatPath = {turban: '<ellipse cx="32" cy="17" rx="13" ry="8"/>', skullcap: '<path d="M22 19h20v-5H22z"/>', kalpak: '<path d="M19 22h26l-6-16h-14z"/>', borik: '<path d="M19 22h26v-8a13 9 0 0 0-26 0z"/>', kimeshek: '<path d="M17 46V25a15 15 0 0 1 30 0v21z"/>', helmet: '<path d="M20 22h24a12 15 0 0 0-24 0zM31 2h2v6h-2z"/>'}[p.hat] || '';
        const back = p.hat === 'kimeshek', hatG = `<g fill="${hat}">${hatPath}</g>`; /* a kimeshek frames the face, other hats sit on top */
        const ava = `<svg viewBox="0 0 64 64" aria-hidden="true">${back ? hatG : ''}<path d="M10 64c2-16 10-24 22-24s20 8 22 24z" fill="${robe}"/><circle cx="32" cy="27" r="10" fill="${skin}"/>${back ? '' : hatG}</svg>`;
        $('#pBody').innerHTML = `
          <div class="t-head"><span class="t-ava">${ava}</span><div><span class="badge talk">${esc(s('resident'))} · ${n}/${people.length}</span><h2 id="pTitle">${esc(ui.L(d.name))}</h2><p class="t-who">${esc(ui.L(d.who))} · ${esc(ui.L(ui.data.era))}</p></div></div>
          <div class="t-say">${lines.map((x, i) => `<p style="animation-delay:${(i * .55).toFixed(2)}s">${esc(x)}</p>`).join('')}</div>
          ${q ? `<section class="t-q" style="animation-delay:${(lines.length * .55).toFixed(2)}s"><h3>${esc(s('asks'))}</h3><p class="q">${esc(q[0])}</p><div class="opts">${ord.map(i => `<button data-opt="${i}" ${done ? 'disabled' : ''} class="${done && i === 0 ? 'ok' : ''}">${esc(q[1][i])}</button>`).join('')}</div><p class="t-reply" ${done ? '' : 'hidden'}>${done ? `<b>${esc(s('yes'))}</b> ${esc(q[2])}` : ''}</p></section>` : ''}
          <div class="p-links">${poi ? `<button class="t-more" id="tMore">${esc(s('more'))}: «${esc(ui.L(poi.title))}» →</button>` : ''}${d.lesson && LESSONS[d.lesson] ? `<a href="../#lesson/${d.lesson}" target="_top">${esc(s('lesson'))}: «${esc(ui.L(LESSONS[d.lesson]))}»</a>` : ''}</div>`;
        $('#pBody').scrollTop = 0; $('#panel').setAttribute('aria-labelledby', 'pTitle');
        const more = $('#tMore'); if (more) more.onclick = () => { api.close(p); ui.state.panel = null; ui.openPanel(poi); };
        $('#pBody').querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
          const i = +b.dataset.opt, rep = $('#pBody .t-reply');
          if (i === 0) {
            talked()[d.id + ':q'] = 1; ui.save(); ui.audio.chime('learn');
            $('#pBody').querySelectorAll('[data-opt]').forEach(x => { x.disabled = true; if (+x.dataset.opt === 0) x.classList.add('ok'); });
            rep.innerHTML = `<b>${esc(s('yes'))}</b> ${esc(q[2])}`;
          } else { b.classList.add('no'); b.disabled = true; ui.audio.chime('wrong'); rep.innerHTML = `<b>${esc(s('no'))}</b>`; }
          rep.hidden = false;
        });
      }
    };
    return api;
  };
})();
