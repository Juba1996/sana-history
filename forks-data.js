'use strict';

// Each scene has two viewpoints, three decisions and one sourced historical ending.
// The people in the dialogue are composite roles. Their proposed decisions are fictional.
(() => {
  const entries = [];
  function scene(lesson, date, art, lines) {
    const text = lines.trim().split('\n').map(line => line.trim().split('|'));
    if (text.length !== 13 || text.some(row => row.length !== 3 || row.some(s => !s.trim()))) {
      throw new Error('Invalid trilingual history scene: ' + lesson);
    }
    const [title, setting, roleA, voiceA, roleB, voiceB, a, effectA, b, effectB, c, effectC, history] = text;
    entries.push({ lesson, date, art, title, setting, roles: [[roleA,voiceA],[roleB,voiceB]],
      choices: [[a,effectA],[b,effectB],[c,effectC]], history });
  }
  scene('first-khaganate','552','era-turkic', `
Жаңа қағанаттың алғашқы кеңесі|Первый совет нового каганата|The new khaganate’s first council
Бумын қағанның билігі енді орнады. Алыстағы қауымдармен байланысты қалай сақтайсыз?|Бумын стал каганом. Как поддерживать связь с отдалёнными общинами?|Bumin has become khagan. How will you keep distant communities in contact?
Елші|Посланник|Envoy
Алыс ауылдың уәдесін ордаға қалай жеткіземін?|Как передать ставке обещание далёкого аула?|How can I convey a distant settlement’s promise to the court?
Жылқышы|Табунщик|Horse herder
Хабаршылар менің жылқыларымды ауыстырып мінсе, үйіріме не болады?|Что станет с табуном, если гонцам понадобятся сменные кони?|What will happen to my herd if messengers need remounts?
Кезектесіп ат беруді ұсыну|Предложить выделять коней по очереди|Offer remounts in rotation
Жүк бірнеше ауылға бөлінер еді, бірақ кезек жайында келісу қажет.|Расходы разделили бы несколько аулов, если бы согласовали очередь.|Several settlements could share the cost if they agreed on a rota.
Өкілдерді бір жерге шақыру|Созвать представителей в ставку|Call representatives to court
Уәде куәгерлер алдында берілер еді; жолға шыққан өкілдер ұзақ бөгелер еді.|Обещания прозвучали бы при свидетелях, но дорога надолго отвлекла бы представителей.|Witnesses could hear the pledges, but the delegates would spend considerable time travelling.
Елшілерді қауымдарға жіберу|Отправить посланников в общины|Send envoys to the communities
Жергілікті тілектер тыңдалар еді, ал ортақ жауап кешігіп жетуі мүмкін.|Местные пожелания услышали бы на месте, но общий ответ пришёл бы позже.|Local wishes could be heard directly, though a collective reply might arrive later.
552 жылы Бумын қаған түрік қағанатын құрды. Кейін шығыс және батыс бөліктері бөлініп, Суяб батыстағы маңызды орталық болды.|В 552 году Бумын основал Тюркский каганат. Позднее он разделился на восточную и западную части. Суяб стал важным центром западной части.|Bumin founded the Turkic Khaganate in 552. It later split into eastern and western realms. Suyab became an important western centre.
`);
  scene('orkhon-witness','732','era-turkic', `
Тасқа түсетін сөз|Слова для памятника|Words for a monument
Күлтегінге ескерткіш қойылмақ. Кейінгі ұрпаққа нені қалдыруды ұсынар едіңіз?|Готовится памятник Кюль-тегину. Что предложить сохранить для потомков?|A memorial to Kül Tegin is being prepared. What should it preserve?
Жазушы|Писец|Scribe
Тастағы орын шектеулі. Қай сөзге орын беремін?|Места на камне немного. Каким словам его отдать?|Space on stone is limited. Which words deserve it?
Жиынға келген адам|Участник собрания|Assembly visitor
Менің қауымым бұл оқиғаны қалай еске алады?|Как событие будут помнить в моей общине?|How will my community remember the event?
Жорықтардың ретін жазу|Перечислить походы по порядку|Set out the sequence of campaigns
Оқырман оқиғаларды ретімен көрер еді, бірақ қарапайым адамдардың даусы аз естілер еді.|Читатель увидел бы последовательность событий, но почти не услышал бы простых людей.|Readers might reconstruct the sequence, with little sense of ordinary people’s experience.
Куәгерлердің әртүрлі сөзін қосу|Включить свидетельства разных участников|Include several eyewitness accounts
Әртүрлі естелік сақталар еді. Қайшылықтарды түсіндіруге қосымша орын керек.|Сохранились бы разные воспоминания. Их расхождения потребовали бы пояснений.|Different memories might survive, though their disagreements would need explanation.
Ұрпаққа өсиет қалдыру|Оставить наставление потомкам|Address future generations
Мәтін билеушінің мұратын жеткізер еді, ал кейінгі оқырман оны оқиға сипатынан ажыратуы керек.|Текст передал бы идеал правителя. Позднему читателю пришлось бы отличать его от описания событий.|The ruler’s ideals might be clear, but later readers would need to distinguish them from accounts of events.
732 жылы орнатылған Күлтегін ескерткішінің жазуы билік пен елдің өткені туралы нақты саяси көзқарасты жеткізді.|Надпись на памятнике Кюль-тегину, установленном в 732 году, сохранила определённый политический взгляд на власть и прошлое народа.|The inscription on Kül Tegin’s memorial, erected in 732, preserved a particular political view of rulership and the people’s past.
`);
  scene('karakhan-cities','XI','era-medieval', `
Сөздікті қалай құрастырамыз?|Как составить словарь?|How should a dictionary be compiled?
Түркі сөздерін жинаушыға бір ұғымның бірнеше атауы кезікті. Жазбаға қайсын енгізесіз?|Собиратель тюркской лексики слышит несколько названий одного предмета. Что записать?|A collector of Turkic words hears several names for one object. Which should be recorded?
Тілші|Составитель словаря|Lexicographer
Басқа өңірдің оқырманы айырманы түсіне ме?|Поймёт ли разницу читатель из другого края?|Will a reader from another region understand the difference?
Саудагер|Купец|Merchant
Базарда тауарды қате атап қоймауым керек.|На рынке мне нужно правильно назвать товар.|At market I need the right word for my goods.
Әр атаудың айтылған жерін көрсету|Указать место употребления каждого варианта|Record where each variant is used
Оқырман аймақтық айырманы байқар еді, бірақ жинау жұмысы ұзаруы мүмкін.|Стали бы видны региональные различия, но сбор материала занял бы больше времени.|Regional differences might become visible, at the cost of a longer survey.
Мағынасын мақалмен ашу|Раскрыть значение через пословицу|Explain a meaning through a proverb
Сөз қолданысы есте қалар еді; астарлы мағынаға түсінік қажет.|Употребление запомнилось бы, хотя образный смысл пришлось бы пояснить.|Usage might be memorable, although the figurative meaning would need explanation.
Базарда жиі естілетін атауды таңдау|Выбрать самое частое рыночное название|Choose the common market term
Сауда кезінде сөздік ыңғайлы болар еді, бірақ сирек атаулар жазылмай қалуы мүмкін.|Словарём было бы удобно пользоваться на рынке, но редкие варианты могли исчезнуть из записи.|The dictionary might work well at market while omitting less common terms.
XI ғасырда Махмұд Қашқари түркі жұрттарының сөздерін салыстырып, сөздігіне мысалдар мен мақалдар енгізді.|В XI веке Махмуд Кашгари сопоставил лексику тюркских народов и включил в словарь примеры и пословицы.|In the eleventh century Mahmud al-Kashgari compared Turkic vocabularies and included examples and proverbs in his dictionary.
`);
  scene('mongol-ulus','1218','era-medieval', `
Отырардағы керуен|Караван в Отраре|The caravan at Otrar
Отырарға келген керуенге күдік туды. Хабар астанаға жеткенше қала кеңесі не ұсынсын?|Прибывший в Отрар караван вызвал подозрения. Что посоветовать городу, пока весть идёт ко двору?|A caravan arriving in Otrar has fallen under suspicion. What should the city advise while news travels to court?
Керуен аудармашысы|Переводчик каравана|Caravan interpreter
Саудагерлердің сөзін қалай анық жеткіземін?|Как точно передать объяснение купцов?|How can I convey the merchants’ account accurately?
Қала хатшысы|Городской писец|City scribe
Шешімге кім жауап беретінін жазуым керек.|Мне надо записать, кто отвечает за решение.|I need to record who takes responsibility for the decision.
Жүкті куәгерлермен түгендеу|Составить опись груза при свидетелях|Inventory the cargo with witnesses
Тізім тексеруге негіз берер еді, бірақ күдіктің саяси себебін жоймауы мүмкін.|Опись дала бы предмет для проверки, но могла не устранить политические подозрения.|An inventory could support an inquiry without resolving political mistrust.
Астанаға жедел елші жіберу|Послать гонца ко двору|Send a messenger to court
Шешім жоғары билікке өтер еді. Күткен күндер керуеннің шығынын арттыруы мүмкін.|Решение перешло бы к верховной власти. Ожидание могло увеличить убытки каравана.|Authority might shift to the court, while delay could raise the caravan’s losses.
Екі жақтың өкілдерін тыңдау|Выслушать представителей обеих сторон|Hear representatives from both sides
Қате аударма анықталуы мүмкін, бірақ тараптардың келісетініне кепіл жоқ.|Можно было бы обнаружить ошибку перевода, хотя согласие сторон не гарантировано.|A mistranslation might come to light, with no guarantee of agreement.
1218 жылы Отырарда керуен адамдары өлтірілді. Хорезм мен Шыңғыс хан арасындағы қатынас шиеленісіп, 1219 жылы жорық басталды.|В 1218 году людей из каравана убили в Отраре. Конфликт Хорезма с Чингисханом обострился, и в 1219 году начался поход.|Members of the caravan were killed at Otrar in 1218. Relations between Khwarazm and Chinggis Khan deteriorated, and the campaign began in 1219.
`);
  scene('ak-orda','XIV–XV','era-medieval', `
Сығанақтың қақпасы|Ворота Сыгнака|The gates of Syganak
Сыр бойындағы қалаға малшылар мен керуендер қатар келді. Қаланың қай қажеттілігіне алдымен қаражат бөлесіз?|К городу на Сырдарье одновременно подошли скотоводы и караваны. Какую городскую нужду оплатить первой?|Herders and caravans have reached a Syr Darya city together. Which civic need should receive funds first?
Базар өкілі|Представитель рынка|Market representative
Тауар кезекте тұрып бүлінбеуі керек.|Товар может испортиться в очереди.|Goods may spoil in the queue.
Су бөлуші|Распорядитель воды|Water steward
Жолаушылар да, егіс те су күтеді.|Воды ждут и путники, и поля.|Travellers and fields both need water.
Айырбас алаңын кеңейту|Расширить торговую площадку|Expand the trading space
Сауда жылдамырақ өтер еді, бірақ ауызсу тапшылығы сақталуы мүмкін.|Торговля пошла бы быстрее, но нехватка питьевой воды могла сохраниться.|Trade could move faster, though drinking-water shortages might persist.
Арықты жөндеу|Починить канал|Repair an irrigation channel
Егістік пен қалаға су жақсырақ жетер еді, бірақ жөндеуге жұмыс қолы керек.|Вода лучше доходила бы до полей и города, но ремонт потребовал бы рабочих рук.|Fields and townspeople might get more water, but repairs would demand labour.
Керуен аялдайтын орынды жабдықтау|Оборудовать караванную стоянку|Improve the caravan stop
Жүк пен малға орын табылар еді. Егіншілердің су мәселесі кейінге қалар еді.|Появилось бы место для вьюков и скота. Вопрос воды для земледельцев остался бы на потом.|Loads and animals could be accommodated while farmers’ irrigation needs waited.
Сығанақ Ақ Орданың саяси орталықтарының бірі болды. Оның Сыр бойындағы орны сауда мен дала жолдарын байланыстыруға мүмкіндік берді.|Сыгнак был одним из политических центров Ак Орды. Положение на Сырдарье связывало город с торговлей и степными путями.|Syganak was a political centre of the Aq Orda. Its location on the Syr Darya linked trade to routes across the steppe.
`);
  scene('khanate','XV','era-khanate', `
Көштің бағыты|Маршрут перекочёвки|A route for the migration
Керей мен Жәнібекке ерген қауым жаңа қоныс іздейді. Көш жолға шықпай тұрып қандай ұсыныс айтасыз?|Общины, следующие за Кереем и Жанибеком, ищут новое место. Что предложить перед перекочёвкой?|Communities following Kerey and Zhanibek seek new land. What will you propose before they move?
Көш жетекшісі|Старший кочевья|Migration leader
Елді бірге жеткізуге не көмектеседі?|Что поможет довести общину в полном составе?|What would help the whole community arrive together?
Елші|Посланница|Envoy
Қабылдаушы тараптың шартын білуім керек.|Мне нужно узнать условия принимающей стороны.|I need to learn the host’s terms.
Алдымен жайылым туралы келісу|Заранее согласовать пастбища|Agree on grazing rights first
Көш малын қайда апарарын білер еді, алайда келіссөз жолға шығуды кешіктіруі мүмкін.|Люди знали бы, куда вести стада, но переговоры могли бы задержать отправление.|Families could plan where to graze their herds, though negotiations might delay departure.
Жолды шағын топпен барлау|Отправить небольшую группу разведать путь|Send a small party to survey the route
Суат пен өткел туралы нақты хабар келер еді. Күткен жұрт ескі қоныста ұзағырақ қалар еді.|Появились бы сведения о воде и переправах. Основное кочевье осталось бы на старом месте дольше.|The party could locate water and crossings, while the rest would wait longer at the old camp.
Көшті бірнеше кезекке бөлу|Разделить переход на несколько очередей|Move in successive groups
Бір суатқа түсетін салмақ азаяр еді, бірақ бөлінген отбасыларды қайта табу қиындауы мүмкін.|Нагрузка на водопои снизилась бы, но разделённым семьям могло быть труднее встретиться.|Water points might face less pressure, though separated families could struggle to reunite.
Есенбұға Керей мен Жәнібек бастаған жұртты Батыс Жетісуға қабылдады. Шу мен Талас маңында жаңа саяси бірлестік біртіндеп қалыптасты.|Есен-Буга принял сторонников Керея и Жанибека в Западном Жетысу. В районе Шу и Таласа постепенно сложилось новое политическое объединение.|Esen Buqa received the followers of Kerey and Zhanibek in western Zhetysu. A new political community gradually formed around the Shu and Talas.
`);
  scene('steppe-law','XVII–XVIII','era-khanate', `
Билер кеңесіндегі дау|Спор на совете биев|A dispute before the biys
Екі ауыл бір жайылымды пайдалану жөнінде келісе алмады. Кеңеске қандай шешім ұсынасыз?|Два аула не могут договориться о пользовании пастбищем. Какое решение предложить совету?|Two settlements disagree over access to pasture. What settlement will you propose to the council?
Би|Бий|Biy
Екі жақ та қандай уәжді мойындайды?|Какой довод признают обе стороны?|What reasoning would both sides recognise?
Мал иесі|Скотовод|Herd owner
Биылғы келісім келесі қуаңшылықта жарай ма?|Поможет ли нынешнее соглашение в следующую засуху?|Would this arrangement hold in the next drought?
Маусым сайын кезектесу|Чередовать пользование по сезонам|Alternate use by season
Кезек дауды азайтуы мүмкін. Жауын аз жылы шөп мөлшері екі жаққа тең түспес еді.|Очерёдность могла бы уменьшить споры, хотя засуха распределила бы корм неравномерно.|Rotation might reduce disputes, but drought could leave unequal forage.
Алдымен бұрынғы куәларды тыңдау|Сначала выслушать свидетелей прежнего порядка|Hear witnesses to earlier arrangements
Бұрынғы келісім анықталуы мүмкін, бірақ естеліктер бір-біріне қайшы келуі ықтимал.|Старый порядок мог бы проясниться, хотя воспоминания могли разойтись.|Past practice might become clearer, though memories could conflict.
Бір жазға сынақ келісімін жасау|Заключить пробное соглашение на одно лето|Try an agreement for one summer
Жұрт нәтижені көріп өзгеріс ұсынар еді. Келесі маусымда қайта келісуге тура келуі мүмкін.|Стороны смогли бы оценить результат, но к следующему сезону понадобились бы новые переговоры.|Both sides could assess the result, although talks might have to resume next season.
Тәуке хан дәуірімен «Жеті жарғы» дәстүрі байланыстырылады. Билер әдет құқығына сүйеніп, қауымдардың дауларын қарады.|Традицию «Жеті жарғы» связывают с эпохой Тауке-хана. Бии разбирали споры общин, опираясь на обычное право.|The tradition of Zheti Zhargy is associated with Tauke Khan. Biys drew on customary law to hear disputes between communities.
`);
  scene('dzungar-diplomacy','1723','era-khanate', `
Көш жолындағы көмек|Помощь в пути|Aid on the migration road
Жоңғар шапқыншылығынан ауылдар қоныс аударуда. Жолай аз ғана азық пен көлік табылды. Алдымен не істейсіз?|Аулы покидают кочевья из-за джунгарского вторжения. В пути нашлось немного продовольствия и транспорта. С чего начать?|Settlements are fleeing the Dzungar invasion. Limited food and transport are available. What should be done first?
Көшке жауапты адам|Организатор перехода|Journey organiser
Ең баяу жүргендер көштен қалып қоймасын.|Важно, чтобы самые медленные не отстали.|The slowest travellers must not be left behind.
Қабылдаушы ауыл өкілі|Представитель принимающего аула|Host community representative
Келгендер мен өз ауылымды қалай асыраймын?|Как прокормить и прибывших, и своих соседей?|How can we feed both the arrivals and our neighbours?
Көлікті жүре алмайтындарға беру|Отдать транспорт тем, кому трудно идти|Reserve transport for those unable to walk
Жол ауыртпалығы жеңілдер еді, бірақ жүкке орын аз қалар еді.|Людям стало бы легче добраться, но для поклажи осталось бы меньше места.|More people might complete the journey, with less room left for supplies.
Азықты жол бойына бөліп қою|Распределить запасы по остановкам|Distribute supplies among stopping places
Аялдамаларда азық табылар еді, бірақ жол өзгерсе, қор қолжетімсіз болуы мүмкін.|На привалах появилась бы еда, но при смене маршрута часть запасов могла стать недоступной.|Food might be ready at each stop, unless travellers had to change routes.
Көрші ауылдармен қыстауды келісу|Договориться с соседями о зимовке|Arrange winter shelter with neighbouring settlements
Қауіпсіз қоныс табылуы мүмкін, бірақ оған дейінгі жолға азық бәрібір керек.|Можно было бы найти зимнее убежище, но продовольствие для перехода всё равно требовалось бы.|A winter refuge might be secured, while food would still be needed en route.
1723 жылдан басталған босқыншылық «Ақтабан шұбырынды» деген атпен ел жадында қалды. Жұрт малынан, қонысынан және күнкөріс көзінен айырылды.|Массовое бегство, начавшееся в 1723 году, сохранилось в памяти как «Ақтабан шұбырынды». Люди лишались стад, кочевий и средств к жизни.|The displacement beginning in 1723 entered collective memory as Aqtāban Shūbyryndy. Communities lost herds, homes and livelihoods.
`);
  scene('imperial-charters','1822','era-imperial', `
Жаңа округтің шекарасы|Граница нового округа|The new district boundary
Округтік тәртіп енгізілуде. Қағаздағы шекара маусымдық көшу жолын кесіп өтеді. Қандай дәлел келтіресіз?|Вводится окружное управление. Проведённая на бумаге граница пересекает сезонный маршрут. Какие сведения представить?|District administration is being introduced. A boundary on paper crosses a seasonal migration route. What evidence will you present?
Ауыл өкілі|Представитель аула|Settlement delegate
Мал жазда суатқа жете ме?|Дойдёт ли скот летом до водопоя?|Will the herds reach water in summer?
Аудармашы|Переводчик|Interpreter
Қоныс атаулары құжатта дәл берілуі керек.|Названия стоянок нужно точно передать в документе.|Camp names must be recorded accurately.
Көш жолының сызбасын беру|Представить схему маршрута|Submit a sketch of the route
Бөлінген жол көрінер еді, бірақ сызба ауылдардың келісімін өздігінен білдірмейді.|Пересечение стало бы наглядным, но схема сама по себе не выражала бы согласия аулов.|The crossing might be visible, though the sketch alone would not show community consent.
Екі ауылдың ортақ өтінішін жазу|Подготовить совместное прошение двух аулов|Prepare a joint petition
Ортақ мүдде анық айтылар еді. Қол жинау уақыт алар еді.|Общий интерес был бы изложен яснее. Сбор подписей занял бы время.|A shared interest could be stated clearly, but gathering endorsements would take time.
Жазғы өткелге рұқсат сұрау|Просить разрешение на летний проход|Request permission for a summer crossing
Бір маусымға жол ашылуы мүмкін, ал ұзақ мерзімді шекара дауы сақталар еді.|Проход могли бы открыть на один сезон, оставив вопрос о границе нерешённым.|A crossing might open for one season while the longer boundary dispute remained.
1822 жылғы жарғы Орта жүзде хандық билікті округтік басқарумен алмастырды. Ауыл, болыс және округ басқару сатыларына айналды.|Устав 1822 года заменил ханскую власть в Среднем жузе окружным управлением. Аул, волость и округ стали ступенями администрации.|The 1822 charter replaced khanly rule in the Middle Zhuz with district administration, organised into settlements, volosts and districts.
`);
  scene('karkaraly-petition','1905','era-imperial', `
Қояндыдағы петиция|Петиция в Коянды|The petition at Koyandy
Жәрмеңкеде билікке өтініш дайындалуда. Әртүрлі ауылдың сөзін бір құжатқа қалай жинайсыз?|На ярмарке готовят обращение к властям. Как собрать голоса разных аулов в один документ?|A petition to the authorities is being drafted at the fair. How will you bring different settlements into one document?
Өтініш жазушы|Составитель прошения|Petition drafter
Талаптарды түсінікті әрі қысқа беруім керек.|Требования нужно сформулировать ясно и кратко.|I must set out the demands clearly and briefly.
Жәрмеңкеге келген мұғалім|Учитель на ярмарке|Teacher at the fair
Мектеп пен тіл туралы сөз жоғалмасын.|Важно сохранить требования о школе и языке.|The demands about schools and language should remain visible.
Жер дауын алдымен баяндау|Начать с земельного вопроса|Lead with land grievances
Жайылымнан айырылғандардың уәжі айқын болар еді, бірақ өзге талаптар көлеңкеде қалуы мүмкін.|Земельные потери были бы заметнее, но другие требования могли отойти на второй план.|Land losses might gain prominence, while other demands could receive less attention.
Тақырыптарға бөлу|Разделить текст по темам|Organise the document by subject
Оқырман тіл мен жер мәселесін оңай табар еді; байланысты себептер бөлек көрінуі мүмкін.|Разделы помогли бы найти требования о языке и земле, хотя связи между ними могли ослабнуть.|Readers could find the language and land demands quickly, though the links between them might become less clear.
Ауыл куәліктерін қосу|Приложить свидетельства аулов|Attach community statements
Жеке тәжірибе сақталар еді, бірақ құжатты жеткізу және көшіру қиындауы мүмкін.|Сохранился бы местный опыт, но копировать и передавать обращение стало бы труднее.|Local experience might survive in the record, while copying and carrying it would take more work.
1905 жылы Қоянды жәрмеңкесінде дайындалған Қарқаралы петициясында жер, тіл, білім және діни өмір жөніндегі талаптар айтылды.|Каркаралинская петиция, составленная в 1905 году на Кояндинской ярмарке, выразила требования о земле, языке, образовании и религиозной жизни.|The 1905 Karkaraly petition, prepared at the Koyandy fair, set out demands concerning land, language, education and religious life.
`);
  scene('revolt-1916','1916','era-imperial', `
Тізім жарияланған күн|В день объявления списков|The day the lists were announced
Маусым жарлығы тыл жұмысына адам алу туралы хабар әкелді. Ауылда жас мөлшері қате жазылғандар бар. Алғашқы қадамыңыз қандай?|Июньский указ объявил набор на тыловые работы. У некоторых жителей в списках неверно указан возраст. С чего начать?|The June decree orders recruitment for rear labour. Some ages in the village lists are wrong. Where will you begin?
Ауыл хатшысы|Аульный писарь|Village clerk
Әр түзетуді қандай дерекпен негіздеймін?|Каким свидетельством подкрепить исправления?|What evidence could support corrections?
Отбасы өкілі|Представитель семьи|Family representative
Шаруашылықта жұмыс істейтін кім қалады?|Кто останется вести хозяйство?|Who will remain to keep the household going?
Тізімді куәлармен тексеру|Сверить списки при свидетелях|Check the lists with witnesses
Кей қате түзетілуі мүмкін, бірақ құжаты жоқ адамның жасын растау қиын.|Некоторые ошибки удалось бы исправить, но возраст людей без документов подтвердить трудно.|Some errors might be corrected, though ages without documents would remain hard to establish.
Кейінге қалдыру туралы өтініш беру|Подать прошение об отсрочке|Petition for a delay
Отбасыларға егін мен малды реттеуге уақыт берілуі мүмкін; өтініш қабылданбауы да ықтимал.|Семьи могли бы получить время для хозяйственных дел, но прошение могли отклонить.|Families might gain time for crops and livestock, although the petition could be refused.
Қалғандарға ортақ көмек ұйымдастыру|Организовать взаимопомощь оставшимся|Organise help for those remaining
Жұмыс бөлісу кей отбасының тұрмысын жеңілдетер еді, бірақ тізім мәселесі шешілмей қалар еді.|Распределение работ поддержало бы часть семей, оставив вопрос о списках открытым.|Sharing work might support some families while leaving the lists unresolved.
1916 жылғы 25 маусым жарлығы тыл жұмысына адам алуды көздеді. Жер мен басқаруға қатысты бұрынғы қайшылықтар шиеленісіп, көтеріліс өрістеді.|Указ от 25 июня 1916 года предусматривал набор на тыловые работы. Он обострил накопившиеся противоречия из-за земли и управления, и восстание расширилось.|The decree of 25 June 1916 ordered recruitment for rear labour. It intensified longstanding disputes over land and government as the uprising spread.
`);
  scene('alash-autonomy','1917','era-imperial', `
Съезд мінберінде|На съезде|At the congress
1917 жылғы желтоқсан. Делегаттар ұлттық кеңестің құрылысын талқылайды. Қай жұмысты бірінші қоясыз?|Декабрь 1917 года. Делегаты обсуждают устройство национального совета. Какое дело поставить первым?|December 1917. Delegates debate how a national council should work. What should come first?
Съезд делегаты|Делегат съезда|Congress delegate
Алыс аймақтардың пікірі қалай естіледі?|Как будут услышаны отдалённые области?|How will distant districts make themselves heard?
Газет тілшісі|Газетная корреспондентка|Newspaper correspondent
Оқырмандар шешімнің мәнін білуі керек.|Читателям нужно понять смысл решения.|Readers need to understand the decision.
Өңірлерден өкіл сайлау|Избрать представителей областей|Elect regional delegates
Кеңесте жергілікті мүдде көрінер еді, бірақ бар өңірдің өкілін күту уақыт алар еді.|Местные интересы получили бы голос, однако ожидание представителей заняло бы время.|Local interests might gain a voice, but waiting for representatives could slow decisions.
Бағдарламаны баспасөзде түсіндіру|Объяснить программу в печати|Explain the programme in print
Шешім көбірек оқырманға жетер еді, бірақ газеті жетпейтін ауылдар шет қалар еді.|Программа дошла бы до читателей, однако аулы без газет остались бы в стороне.|The programme might reach more readers, while communities without newspapers would be left out.
Жергілікті басқаруға уақытша нұсқау беру|Предложить временные правила местного управления|Offer provisional local rules
Өңірлер ісін тез бастар еді, бірақ уақытша тәртіп кейін қайта қарауды қажет етуі мүмкін.|Регионы смогли бы начать работу быстрее, но временные правила пришлось бы пересматривать.|Districts might start work sooner, though provisional rules might need revision.
1917 жылғы желтоқсанда съезд Алашорда ұлттық кеңесін сайлады. Оны басқаруға Әлихан Бөкейхан сайланды.|В декабре 1917 года съезд избрал национальный совет Алашорда. Его председателем стал Алихан Букейхан.|In December 1917 the congress elected the Alash Orda national council, with Alikhan Bukeikhan as its chair.
`);
  scene('famine-repression','1930–1933','era-soviet', `
Аштық туралы хабар|Весть о голоде|Reporting famine
Малынан айырылған отбасыларға тамақ жетпейді. Жол бойындағы көмек орнына қай ақпаратты алдымен жеткізесіз?|Семьям, потерявшим скот, не хватает еды. Что сообщить в пункт помощи первым?|Families who have lost their livestock lack food. What should be reported first to a relief point?
Медицина қызметкері|Медработница|Health worker
Кімге шұғыл көмек қажет екенін анықтауым керек.|Мне надо определить, кому помощь нужна немедленно.|I need to identify people who need immediate care.
Ауылдан келген хабаршы|Вестник из аула|Village messenger
Көмек шалғай қонысқа да жетсін.|Помощь должна дойти и до дальних стоянок.|Relief must reach remote settlements too.
Аса әлсіз отбасыларды атау|Перечислить семьи в критическом состоянии|Identify households in immediate danger
Жедел көмек дәлірек бөлінуі мүмкін, бірақ әлі тіркелмегендер есепке ілінбес еді.|Срочная помощь могла бы стать точнее, но незарегистрированные семьи могли выпасть из списков.|Immediate relief might be better targeted, though unregistered families could be missed.
Азық жеткізетін жолдарды белгілеу|Обозначить пути доставки пищи|Map routes for food deliveries
Көмек тасу жеңілдер еді, бірақ азық қоры жеткіліксіз болса, жолдың өзі мәселені шешпейді.|Доставка могла бы упроститься, но наличие маршрута не восполнило бы нехватку продовольствия.|Transport might improve, though a route alone could not replace missing supplies.
Жеткендер мен кеткендерді бөлек тіркеу|Отдельно записать прибывших и ушедших|Record arrivals and departures separately
Көшкен адамдардың ізі сақталар еді, бірақ есеп жүргізу азық беруді алмастырмайды.|Сохранились бы сведения о перемещениях, хотя учёт сам по себе не накормил бы людей.|Movements might be documented more accurately, but records alone would not feed anyone.
Күштеп ұжымдастыру мен мал шығыны шаруашылықты күйретті. Ашаршылық жаппай өлімге және мәжбүрлі көші-қонға әкелді.|Принудительная коллективизация и потеря скота разрушили хозяйства. Голод привёл к массовой гибели людей и вынужденной миграции.|Forced collectivisation and the loss of livestock devastated livelihoods. The famine caused mass deaths and forced migration.
`);
  scene('wartime-homefront','1941–1945','era-soviet', `
Көшірілген зауыт|Эвакуированный завод|An evacuated factory
Қазақстанға зауыт жабдығы тиелген вагондар келді. Шеберхананы қайта ашу үшін жұмысты неден бастайсыз?|В Казахстан прибыли вагоны с заводским оборудованием. С чего начать восстановление цеха?|Wagons carrying factory equipment have arrived in Kazakhstan. Where will you begin reopening the workshop?
Шебер|Мастер цеха|Workshop foreperson
Қай станокты кім басқара алатынын білуім керек.|Нужно узнать, кто умеет работать на каждом станке.|I need to know who can operate each machine.
Жергілікті тұрғын|Местный житель|Local resident
Келген отбасыларға баспана қажет.|Прибывшим семьям нужно жильё.|Arriving families need shelter.
Жабдық пен мамандарды сәйкестендіру|Сопоставить станки и квалификацию рабочих|Match equipment to workers’ skills
Алғашқы желі тезірек іске қосылар еді, бірақ баспана тапшылығы жұмысқа кедергі келтіруі мүмкін.|Первая линия могла бы заработать раньше, но нехватка жилья мешала бы рабочим.|A first line might restart sooner, although poor accommodation could disrupt the workforce.
Баспана мен асхананы даярлау|Подготовить жильё и столовую|Prepare shelter and a canteen
Отбасылар орнығар еді, алайда станок орнату кейінге шегерілуі мүмкін.|Семьи смогли бы обустроиться, хотя монтаж станков мог задержаться.|Families might settle more readily, while installation could be delayed.
Жергілікті шәкірттерді оқыту|Начать обучение местных учеников|Train local apprentices
Ұзақ мерзімде маман көбейер еді. Бастапқыда тәжірибелі жұмысшылар оқытуға уақыт жұмсар еді.|Со временем появилось бы больше специалистов. Сначала опытным рабочим пришлось бы отвлекаться на обучение.|More skilled workers might become available later, while instructors would initially lose production time.
Соғыс кезінде Қазақстанға кәсіпорындар мен жұмысшылар көшірілді. Өндірісті қайта бастау үшін жабдық, мамандар мен жергілікті инфрақұрылым қатар қажет болды.|В годы войны в Казахстан эвакуировали предприятия и рабочих. Возобновление производства требовало и оборудования, и специалистов, и местной инфраструктуры.|Enterprises and workers were evacuated to Kazakhstan during the war. Restarting production required machinery, trained staff and local infrastructure.
`);
  scene('virgin-lands','1954','era-soviet', `
Алғашқы егіс|Первая посевная|The first sowing
Тың игеру басталғанда жаңа совхозға егіс жоспары келді. Желге ашық алқап бар. Қандай ұсыныс бересіз?|В начале освоения целины совхоз получил план посева. Часть полей открыта ветрам. Что предложить?|A state farm receives its planting target at the start of the Virgin Lands campaign. Some fields are exposed to wind. What will you propose?
Агроном|Агроном|Agronomist
Топырақ пен егін көлемін бірге есептеуім керек.|Мне надо учитывать и почву, и площадь посева.|I need to consider both soil and acreage.
Малшы|Животновод|Livestock keeper
Жыртылған жерде мал жаю мүмкін болмай қалады.|На распаханном участке уже нельзя пасти скот.|Once ploughed, a field is no longer pasture.
Алдымен шағын телімді сынау|Начать с опытного участка|Start with a trial plot
Топырақ туралы мәлімет жиналар еді, бірақ алғашқы жылы астық алаңы шағын болар еді.|Появились бы данные о почве, но в первый год посевная площадь была бы меньше.|A trial might reveal soil conditions at the cost of a smaller first-year crop area.
Желден қорғайтын жолақ қалдыру|Оставить защитные полосы|Leave strips for wind protection
Құнарлы қабаттың ұшуы азаюы мүмкін. Қорғанысқа бөлінген жерге астық егілмейді.|Выдувание почвы могло бы ослабнуть. На выделенных полосах зерна не посеяли бы.|Topsoil loss might decrease, although the strips would not carry grain.
Жайылымға бөлек жер белгілеу|Выделить отдельную землю под выпас|Set land aside for grazing
Мал азығының бір көзі сақталар еді. Дәнді дақылға арналған жоспарды қайта есептеу қажет.|Сохранилась бы часть кормовой базы, но зерновой план пришлось бы пересчитать.|Part of the fodder base might survive, requiring a revised grain target.
1954 жылдан тың жерлер кеңінен жыртылды. Астық өндірісі өсті, ал кей алқаптарда жел эрозиясы мен жайылымның қысқаруы байқалды.|С 1954 года началась масштабная распашка целины. Производство зерна выросло, а в ряде районов проявились ветровая эрозия и сокращение пастбищ.|Large-scale ploughing began in 1954. Grain production increased, while some areas experienced wind erosion and shrinking pasture.
`);
  scene('baikonur-orbits','1957','era-soviet', `
Орбитадан жеткен белгі|Сигнал с орбиты|A signal from orbit
Алғашқы жасанды серіктің сигналын тыңдауға дайындалып жатырсыз. Қысқа қабылдау уақытын қалай пайдаланасыз?|Вы готовитесь принять сигнал первого искусственного спутника. Как использовать короткое время приёма?|You are preparing to receive the first artificial satellite’s signal. How will you use the short reception window?
Радиобақылаушы|Радионаблюдатель|Radio observer
Қабылдау уақытын дәл жазуым керек.|Важно точно отметить время приёма.|I need an accurate reception time.
Мектеп үйірмесінің жетекшісі|Руководитель школьного кружка|School club leader
Балалар бақылауды қайталай алатындай болсын.|Я хочу, чтобы ученики могли повторить наблюдение.|I want the pupils to be able to repeat the observation.
Уақыт пен орынды тіркеу|Записать время и место|Log the time and place
Кейін екі бақылауды салыстыруға болар еді, бірақ сигналдың өзі сақталмас еді.|Два наблюдения можно было бы сравнить позднее, хотя сам звук не сохранился бы.|Later observers might compare two logs, although the sound itself would be lost.
Дыбысты жазып алу|Записать звук|Record the sound
Басқалар белгіні тыңдай алар еді. Уақыт дерегінсіз жазбаның ғылыми құны төмендер еді.|Другие смогли бы услышать сигнал. Без отметки времени научная ценность записи снизилась бы.|Others might hear the signal, though without a timestamp its scientific value would fall.
Басқа бекетпен бақылауды салыстыру|Сравнить приём с другой станцией|Compare reception with another station
Тәуелсіз растау мүмкін болар еді, бірақ бекеттердің сағаттарын сәйкестендіру қажет.|Появилась бы независимая проверка, если удалось бы согласовать часы станций.|Independent confirmation might be possible if the stations’ clocks were aligned.
1957 жылғы 4 қазанда Байқоңырдан алғашқы жасанды Жер серігі ұшырылды. Оның бортындағы радиотаратқыштар сигнал жіберді.|4 октября 1957 года с Байконура запустили первый искусственный спутник Земли. Его бортовые радиопередатчики посылали сигналы.|On 4 October 1957 the first artificial Earth satellite launched from Baikonur. Its onboard radio transmitters sent signals.
`);
  scene('jeltoqsan','1986','era-soviet', `
Алматы алаңындағы куәлік|Свидетельство с площади в Алма-Ате|Witnessing the square in Almaty
Желтоқсан. Басшылықтың ауысуына байланысты алаңға жастар шықты. Оқиға туралы қай деректі сақтайсыз?|Декабрь. После смены руководства молодёжь вышла на площадь. Какое свидетельство о событиях сохранить?|December. Young people have gathered in the square after a change of leadership. What evidence will you preserve?
Оқиға куәгері|Очевидица|Eyewitness
Өзім көргенді естіген сөзден қалай ажыратамын?|Как отделить увиденное мной от пересказов?|How can I distinguish what I saw from what I heard?
Студент|Студент|Student
Адамның атын жариялау оның қауіпсіздігіне әсер етуі мүмкін.|Публикация имени может повлиять на безопасность человека.|Naming someone could affect their safety.
Көргенімді уақыт ретімен жазу|Записать увиденное по времени|Record what I saw in time order
Жеке куәлік сақталар еді. Көрмеген бөлігін басқа дерекпен толықтыру керек.|Сохранилось бы личное свидетельство. Невидимые наблюдателю эпизоды потребовали бы других источников.|A firsthand record could survive, while events outside the observer’s view would require other sources.
Есімдерді жарияламай әңгіме жинау|Собрать рассказы без публикации имён|Collect accounts without publishing names
Қауіп азаюы мүмкін, бірақ кейін куәлікті тексеру қиындайды.|Риск для собеседников мог бы снизиться, но проверять рассказы позднее было бы труднее.|Risk to witnesses might fall, but later verification could be harder.
Ресми хабарды куәлікпен қатар сақтау|Сохранить официальное сообщение рядом с показанием|Keep the official report beside a witness account
Кейін сөз қолданысы мен айырмашылықты салыстыруға болар еді, бірақ бір құжат та толық көрініс бермейді.|Позднее можно было бы сопоставить формулировки и расхождения, хотя ни один документ не дал бы полной картины.|Later readers could compare wording and disagreement, although neither document would give a complete picture.
1986 жылғы желтоқсанда Қонаевтың орнына Колбиннің тағайындалуы наразылық туғызды. Алматыдағы шеруді күшпен таратып, қатысушыларды жазалады.|В декабре 1986 года назначение Колбина вместо Кунаева вызвало протест. Демонстрацию в Алма-Ате разогнали силой, участников подвергли преследованиям.|In December 1986 Kolbin’s appointment in place of Kunaev prompted protests. The Almaty demonstration was forcibly dispersed and participants faced reprisals.
`);
  scene('semey-closure','1989–1991','era-modern', `
Полигонды жабу талабы|Требование закрыть полигон|Calling for the test site to close
Семей маңындағы тұрғындар сынақтар туралы жұртқа хабарламақ. Қай жұмысты алдымен қолға аласыз?|Жители окрестностей Семипалатинска хотят привлечь внимание к испытаниям. С чего начать?|People living near Semipalatinsk want to draw attention to the tests. Where will you begin?
Ауыл дәрігері|Сельский врач|Village doctor
Жеке медициналық деректі кімнің келісімімен беремін?|Чьё согласие нужно для передачи медицинских сведений?|Whose consent do I need before sharing medical information?
Қоғамдық жиын ұйымдастырушысы|Организатор общественной встречи|Public meeting organiser
Тұрғындардың сөзі алыстағы тыңдарманға жетуі керек.|Голос жителей должен дойти до слушателей за пределами региона.|Local voices need to reach audiences beyond the region.
Тұрғындардың келісімімен естелік жинау|Собрать воспоминания с согласия жителей|Collect memories with residents’ consent
Күнделікті өмірге әсері айқынырақ көрінер еді. Аурудың нақты себебін анықтауға басқа зерттеу қажет.|Стал бы виднее повседневный опыт. Причины заболеваний потребовали бы отдельного исследования.|Daily experience might become clearer, while causes of disease would require separate investigation.
Ғалымдармен ашық кездесу өткізу|Провести открытую встречу с учёными|Hold an open meeting with researchers
Тұрғындар сұрақ қоя алар еді, бірақ қолда бар өлшеулер барлық сұрақты қамтымауы мүмкін.|Жители смогли бы задать вопросы, хотя имеющиеся измерения могли не дать всех ответов.|Residents could question researchers, though available measurements might not answer everything.
Шетелдік қозғалыстармен хат алмасу|Связаться с зарубежными движениями|Correspond with movements abroad
Үндеу кеңірек таралуы мүмкін. Аудармаларда жергілікті талаптың мағынасы сақталуы керек.|Обращение могло получить более широкую поддержку. Перевод потребовал бы точной передачи местных требований.|The appeal might gain wider support, provided the translations preserved local demands.
1989 жылы «Невада–Семей» қозғалысы пайда болды. Семей ядролық сынақ полигоны 1991 жылғы 29 тамызда жабылды.|В 1989 году возникло движение «Невада — Семипалатинск». Семипалатинский ядерный полигон закрыли 29 августа 1991 года.|The Nevada–Semipalatinsk movement emerged in 1989. The Semipalatinsk nuclear test site closed on 29 August 1991.
`);
  scene('national-currency','1993','era-modern', `
Айырбас күні|В день обмена|Currency exchange day
Ұлттық валюта енгізілгелі отыр. Айырбас пунктіне алғаш келген тұрғындарға қандай көмек ұсынасыз?|Ожидается введение национальной валюты. Как помочь первым посетителям обменного пункта?|A national currency is about to be introduced. How will you help the first visitors to an exchange point?
Кассир|Кассир|Cashier
Адам ақшасын өзі қайта санай алсын.|Человек должен иметь возможность проверить расчёт.|Visitors should be able to check the calculation themselves.
Ауылға қатынайтын жүргізуші|Водитель сельского маршрута|Rural route driver
Шалғай ауылдың адамдары пунктке уақытында жете ала ма?|Успеют ли жители дальнего аула в пункт обмена?|Will residents of distant settlements reach the counter in time?
Есеп мысалдарын ілу|Разместить примеры пересчёта|Display worked conversions
Соманы тексеру жеңілдер еді. Әлі пунктке жетпегендер бұл кестені көрмейді.|Посетителям стало бы легче проверить сумму, но до далёких аулов эта таблица не дошла бы.|Visitors might verify sums more easily, but the chart would not reach people still far away.
Ауылдарға жүру кестесін тарату|Разослать расписание поездок по аулам|Distribute transport timetables
Келу уақытын жоспарлау жеңілдер еді, алайда көлігі жоқ жерге бөлек көмек керек.|Людям стало бы легче спланировать поездку, но местам без транспорта понадобилась бы отдельная помощь.|People could better plan travel, though settlements without transport would still need help.
Базарда жаңа бағаларды түсіндіру|Объяснить новые ценники на рынке|Explain the new price labels at market
Сатып алушылар соманы салыстыра алар еді, бірақ бағаның өзгерісін айырбас бағамымен шатастырмау қажет.|Покупатели могли бы сравнивать суммы, хотя изменение цен важно отличать от пересчёта валюты.|Shoppers might compare amounts while learning to distinguish price changes from currency conversion.
1993 жылғы 15 қарашада теңге айналымға енгізілді. Алғашқы айырбас бағамы бір теңгеге 500 рубль болды.|15 ноября 1993 года тенге ввели в обращение. При первоначальном обмене один тенге равнялся 500 рублям.|The tenge entered circulation on 15 November 1993. The initial conversion was 500 roubles to one tenge.
`);
  scene('aral-from-space','2005','era-modern', `
Солтүстік Аралдың суы|Вода Северного Арала|Water for the North Aral
Солтүстік Аралдағы суды ұстап қалу жобасы талқылануда. Оның нәтижесін бағалау үшін нені бақылайсыз?|Обсуждается проект удержания воды в Северном Арале. За чем следить, чтобы оценить результат?|A project aims to retain water in the North Aral. What will you monitor to judge its effects?
Балықшы|Рыбак|Fisher
Балықтың қайтуы отбасымның кәсібіне әсер етеді.|Возвращение рыбы важно для моего семейного промысла.|The return of fish matters to my family’s livelihood.
Су зерттеушісі|Гидролог|Hydrologist
Су көлемі мен тұздылықты бөлек өлшеу керек.|Объём воды и солёность нужно измерять отдельно.|Water volume and salinity need separate measurements.
Жағалау сызығын жыл сайын салыстыру|Ежегодно сравнивать береговую линию|Compare the shoreline each year
Ауданның өзгерісі көрінер еді, бірақ сурет судың тұздылығын тікелей көрсетпейді.|Изменение площади стало бы заметным, но снимок не измеряет солёность напрямую.|Changes in surface area could be seen, though images would not directly measure salinity.
Балық аулау күнделігін жүргізу|Вести журнал уловов|Keep a catch diary
Кәсіптің өзгерісі байқалар еді. Аулауға кеткен уақытты да жазбаса, салыстыру дәл болмас еді.|Стало бы видно, как меняется промысел. Для сравнения нужно учитывать и затраченное время.|Changes in catches might become visible, but comparison would also require a record of fishing effort.
Өзен ағыны мен тұздылықты бірге өлшеу|Сопоставлять речной сток и солёность|Track river flow alongside salinity
Су алмасуын жақсырақ түсінуге болар еді, бірақ өлшеулерді ұзақ жалғастыру керек.|Водообмен удалось бы понять лучше, но измерения пришлось бы вести длительно.|Water exchange might be understood better, provided the measurements continued over time.
2005 жылы Көкарал бөгеті аяқталды. Ол Солтүстік Аралда суды ұстап қалуға көмектесті. Солтүстіктегі өзгерістер бүкіл теңіздің қалпына келгенін білдірмейді.|В 2005 году достроили Кокаральскую плотину. Она помогла удерживать воду в Северном Арале. Изменения в северной части не означают восстановления всего моря.|The Kok-Aral dam was completed in 2005. It helped retain water in the North Aral. Changes in the north did not amount to recovery of the entire sea.
`);
  window.SANA_FORKS_SCENES = Object.freeze(entries);
})();
