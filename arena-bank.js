'use strict';

// The original Kazakh questions and their answer keys live in the atlas lessons.
// These concise versions keep the same order of answers for each language.
(() => {
  const translations = {
    'stone-botai': [
      ['Какая находка указывает на использование кобыльего молока в Ботае?', 'Остатки жира в стенках керамического сосуда', 'Острое лезвие каменного орудия', 'Углубление в полу жилища', 'Анализ жиров, впитавшихся в керамику, помог определить содержимое сосудов.'],
      ['Which find supports the use of mare’s milk at Botai?', 'Fat residues absorbed by pottery', 'The sharp edge of a stone tool', 'A pit in a house floor', 'The fats absorbed by the pottery provided evidence about what its vessels contained.']],
    'bronze-steppe': [
      ['Откуда происходит название Бегазы-Дандыбаевской культуры?', 'От имён двух правителей', 'От названия бронзового сплава', 'От названий мест археологических раскопок', 'Археологи назвали культуру по памятникам Бегазы и Дандыбай.'],
      ['How did the Begazy-Dandybai culture get its name?', 'From two rulers', 'From a bronze alloy', 'From the places where sites were excavated', 'Archaeologists named the culture after the sites of Begazy and Dandybai.']],
    'saka-issyk': [
      ['Зачем археологи отмечали положение золотых украшений в захоронении?', 'Чтобы установить современный адрес кургана', 'Чтобы восстановить узор и расположение украшений на одежде', 'Чтобы прочесть имя погребённого', 'Ткань не сохранилась, а расположение украшений помогло восстановить облик одежды.'],
      ['Why record the positions of gold ornaments inside a burial?', 'To find the mound’s modern address', 'To reconstruct how the garments were decorated', 'To spell out the buried person’s name', 'The ornaments retained clues about clothing even after its fabric had disappeared.']],
    'usun-kangju': [
      ['Какая пара регионов верно соответствует усуням и кангюям?', 'Усуни — Жетысу, кангюи — бассейн Сырдарьи', 'Усуни — Поволжье, кангюи — Алтай', 'Усуни — Мангистау, кангюи — бассейн Ишима', 'Письменные и археологические источники связывают усуней с Жетысу, а кангюев с Сырдарьёй.'],
      ['Which regions are associated with the Wusun and the Kangju?', 'Wusun in Zhetysu, Kangju around the Syr Darya', 'Wusun on the Volga, Kangju in the Altai', 'Wusun in Mangystau, Kangju on the Ishim', 'Written and archaeological evidence links the Wusun with Zhetysu and the Kangju with the Syr Darya.']],
    'first-khaganate': [
      ['Центром какого государства стал Суяб после 603 года?', 'Усуньского объединения', 'Западно-Тюркского каганата', 'Золотой Орды', 'После разделения каганата Суяб стал центром его западной части в Жетысу.'],
      ['After 603, Suyab became a political centre of which state?', 'The Wusun union', 'The Western Turkic Khaganate', 'The Golden Horde', 'After the division, Suyab became a centre of the western khaganate in Zhetysu.']],
    'zhetysu-khaganates': [
      ['Какую роль города Жетысу играли для тюргешей и карлуков?', 'Связывали торговые пути, пашни и пастбища', 'Служили исключительно религиозными школами', 'Жили обособленно от окрестных селений', 'Города зависели от земледелия, скотоводства и путей сообщения.'],
      ['How did the towns of Zhetysu serve both the Türgesh and the Karluks?', 'They linked trade routes, farmland and pastures', 'They were used only for religious education', 'They had no ties with nearby settlements', 'Town life relied on agriculture, herding and transport together.']],
    'silk-road': [
      ['Как изобразить Шёлковый путь на карте?', 'Одной прямой между столицами', 'Кругом вокруг одного города', 'Сетью дорог между городами, переправами и перевалами', 'Караваны ходили по нескольким ветвям. Их значение менялось вместе с природными и политическими условиями.'],
      ['How should a map show the Silk Road?', 'As one straight line between capitals', 'As a circle around one city', 'As a network linking towns, river crossings and mountain passes', 'Caravans used several branches whose importance shifted with environmental and political conditions.']],
    'oghuz-kimak': [
      ['Где на карте искать Жанкент?', 'В верховьях Иртыша', 'В низовьях Сырдарьи', 'У истоков Чу и Или', 'Центр огузских правителей Жанкент располагался в низовьях Сырдарьи.'],
      ['Where would you look for Jankent on a map?', 'On the upper Irtysh', 'On the lower Syr Darya', 'At the headwaters of the Shu and Ili', 'Jankent, a seat of the Oghuz rulers, lay on the lower Syr Darya.']],
    'karakhan-cities': [
      ['Какой труд описывает региональные различия тюркской лексики XI века?', '«Диван лугат ат-турк» Махмуда Кашгари', '«Кутадгу билиг» Юсуфа Баласагуни', 'Путевой дневник Шокана Уалиханова', 'Кашгари сравнивал слова тюркских народов и записывал примеры и пословицы.'],
      ['Which work records regional differences in eleventh-century Turkic vocabulary?', 'Mahmud al-Kashgari’s Dīwān Lughāt al-Turk', 'Yusuf Balasaguni’s Kutadgu Bilig', 'Shoqan Walikhanov’s travel journal', 'Kashgari compared words across Turkic communities and recorded examples and proverbs.']],
    'mongol-ulus': [
      ['Что означало слово «улус» в эпоху Чингисхана?', 'Рыночный сбор', 'Крепостные ворота', 'Население и земли, выделенные члену династии', 'Улус включал людей и территорию, переданные в управление определённому правителю.'],
      ['What did ulus mean in the time of Genghis Khan?', 'A market levy', 'A fortress gate', 'People and land assigned to a member of the dynasty', 'An ulus comprised the population and territory assigned to a particular ruler.']],
    'golden-horde': [
      ['Как различить Сарайчик и Сарай на карте?', 'По первому слогу названия', 'По рекам и географическому положению', 'По общей дате основания', 'Сарай находился на Волге, а Сарайчик — на Яике.'],
      ['How can you distinguish Saraychik from Saray on a map?', 'By the first syllable of their names', 'By their rivers and locations', 'By a shared foundation date', 'Saray lay on the Volga, whereas Saraychik stood on the Ural (Zhaiyq).']],
    'ak-orda': [
      ['Чем Сыгнак был важен правителям Ак Орды?', 'Это был политический центр на стыке степных путей и хозяйства Присырдарьинья', 'Он стоял в верховьях Иртыша', 'Он жил исключительно морской торговлей', 'Положение города способствовало управлению, обмену и контролю над дорогами.'],
      ['Why did Sighnaq matter to the rulers of the White Horde?', 'It linked steppe routes and the Syr Darya economy as a political centre', 'It stood on the upper Irtysh', 'It depended entirely on maritime trade', 'Its location helped rulers govern, organise exchange and oversee routes.']],
    khanate: [
      ['Какое решение Есен-Буги способствовало образованию нового ханства?', 'Отправить султанов западнее Волги', 'Дать Керею и Жанибеку земли в Западном Жетысу', 'Объявить столицами все города Сырдарьи', 'На землях у Чу и Таласа султаны смогли объединить своих сторонников.'],
      ['Which decision by Esen Buqa helped the new khanate form?', 'Sending the sultans west of the Volga', 'Granting Kerey and Zhanibek land in western Zhetysu', 'Declaring every Syr Darya town a capital', 'Near the Shu and Talas rivers the two sultans were able to bring their followers together.']],
    'steppe-cities': [
      ['Какие возможности давали ханству города на Сырдарье?', 'Укреплять связи между пастбищами, земледелием и торговлей', 'Немедленно прекратить скотоводство', 'Разорвать связи с удалёнными от реки районами', 'В городах встречались земледельцы, ремесленники, караванщики и скотоводы.'],
      ['What did the Syr Darya towns allow the khanate to do?', 'Strengthen links between pastures, farming and trade', 'End livestock herding at once', 'Cut contact with places away from the river', 'The towns brought together farmers, artisans, caravan traders and herders.']],
    'steppe-law': [
      ['Почему совет биев был важен при Тауке-хане?', 'Он повсеместно прекратил сезонные кочёвки', 'Он занимался только рыночными ценами', 'Он помогал общинам согласовывать решения по общим вопросам', 'Бии знали обычное право и представляли доводы общин. Согласие повышало авторитет решений.'],
      ['Why was the council of biys important under Tauke Khan?', 'It ended all seasonal migrations', 'It only set market prices', 'It helped communities agree on shared concerns', 'Biys knew customary law and represented communities’ arguments, giving agreed decisions authority.']],
    'dzungar-diplomacy': [
      ['Какой опыт прежде всего отражает выражение «Ақтабан шұбырынды»?', 'Строительство первых городов', 'Массовое бегство населения вследствие вторжения', 'Переезд всех жузов в новую столицу за один день', 'Память о бедствии связана с утратой поселений, стад и средств к жизни.'],
      ['Which experience is chiefly recalled by the expression Aqt​aban shubyryndy?', 'Building the first towns', 'Mass displacement during an invasion', 'All three zhuzes moving to a capital on one day', 'Collective memory links the displacement with the loss of homes, herds and livelihoods.']],
    'imperial-charters': [
      ['Что изменил устав 1822 года в Среднем жузе?', 'Ввёл окружную систему управления', 'Выпустил независимую валюту', 'Создал правительство Алашорды', 'Устав заменил ханскую власть имперской системой аулов, волостей и округов.'],
      ['What did the 1822 charter introduce in the Middle Zhuz?', 'District administration', 'An independent national currency', 'The Alash Orda government', 'The charter replaced khanate rule with an imperial administration of villages, volosts and districts.']],
    'kenesary-movement': [
      ['Какова была одна из политических целей Кенесары?', 'Разделить все округа на новые волости', 'Закрыть все пути кочевий', 'Восстановить ханскую власть и сохранить самостоятельность', 'Движение сочетало сопротивление окружной системе с требованием восстановить ханскую власть.'],
      ['What was one of Kenesary’s political goals?', 'Dividing all districts into new volosts', 'Closing every migration route', 'Restoring khanate authority and preserving political autonomy', 'The movement opposed colonial district rule and sought to restore the khan’s authority.']],
    'revolt-1916': [
      ['Какое решение непосредственно вызвало протесты 1916 года?', 'Введение национальной валюты', 'Указ о привлечении мужчин к тыловым работам', 'Создание национального совета в Оренбурге', 'Указ от 25 июня обострил накопившиеся земельные и хозяйственные противоречия.'],
      ['Which decision directly triggered the 1916 protests?', 'Introducing a national currency', 'The decree recruiting men for rear-area labour', 'Creating a national council in Orenburg', 'The decree of 25 June aggravated existing tensions over land and livelihoods.']],
    'alash-autonomy': [
      ['Что представляла собой Алашорда?', 'Национальный совет, избранный съездом', 'Типографию одной газеты', 'Губернию царской империи', 'В декабре 1917 года делегаты избрали национальный совет во главе с Алиханом Бокейханом.'],
      ['What was Alash Orda?', 'A national council elected by a congress', 'A newspaper printing house', 'An imperial province', 'In December 1917 delegates elected the national council with Alikhan Bokeikhan as its head.']],
    'famine-repression': [
      ['Почему принудительная коллективизация так тяжело ударила по хозяйствам скотоводов?', 'Все сёла переселили к железной дороге', 'Скот давал пищу, служил транспортом и средством обмена', 'Скот использовали только для внешней торговли', 'Утрата стада лишала семью пропитания, мобильности и доступа к обмену.'],
      ['Why did forced collectivisation hit herding households so hard?', 'Every village was moved to a railway', 'Livestock provided food, transport and a means of exchange', 'Livestock served foreign trade alone', 'Losing a herd reduced a family’s food supply, mobility and ability to obtain other goods.']],
    'wartime-homefront': [
      ['Что требовалось для запуска эвакуированного завода?', 'Оборудование, специалисты, помещения, энергия и организация труда', 'Только смена названия', 'Отправка всех местных работников на фронт', 'Производство возобновлялось, когда цеха, люди и оборудование начинали работать вместе.'],
      ['What did a relocated factory need to restart production?', 'Equipment, specialists, premises, power and organisation', 'Only a new name', 'Every local worker sent to the front', 'Production could resume when workshops, people and machinery functioned together.']],
    'virgin-lands': [
      ['Какова была исходная хозяйственная цель кампании 1954 года?', 'Увеличить городское жилищное строительство', 'Освоить новые пашни и нарастить производство зерна', 'Перевести все совхозы исключительно на скотоводство', 'Освоение целины прежде всего должно было сократить дефицит зерна.'],
      ['What was the initial economic aim of the 1954 campaign?', 'Expanding urban housing', 'Bringing new land under cultivation to raise grain output', 'Turning every state farm over to livestock alone', 'The Virgin Lands campaign aimed first to reduce grain shortages.']],
    jeltoqsan: [
      ['Какое решение стало непосредственным поводом для выступления молодёжи Алматы?', 'Смена партийного руководителя республики по решению центра', 'Прибытие первых целинников', 'Указ о введении тенге', 'Назначение Колбина вместо Кунаева поставило вопрос об участии местного населения в выборе руководителя.'],
      ['What immediately prompted young people to gather in Almaty?', 'The central authorities’ replacement of the republic’s party leader', 'The arrival of the first Virgin Lands workers', 'A decree introducing the tenge', 'Kolbin’s appointment in place of Kunaev raised the issue of local influence over leadership choices.']],
    independence: [
      ['Что закрепил документ от 16 декабря 1991 года?', 'Государственную независимость Казахстана', 'Введение тенге', 'Избрание Казахстана в Совет Безопасности ООН', 'Конституционный закон закрепил статус независимого государства. Тенге ввели в 1993 году.'],
      ['What did the document of 16 December 1991 establish?', 'Kazakhstan’s state independence', 'The introduction of the tenge', 'Election to the UN Security Council', 'The constitutional law established Kazakhstan as an independent state. The tenge followed in 1993.']],
    'semey-closure': [
      ['Почему в названии движения «Невада — Семей» упомянуты два места?', 'Оба полигона находились в одном городе', 'Они выражали общую позицию противников испытаний в двух странах', 'Полигон планировали перенести из Семея в Неваду', 'Движение связало протест в Казахстане с антиядерными инициативами за рубежом.'],
      ['Why does the name Nevada–Semey refer to two places?', 'Both test sites were in one city', 'It expressed a common cause among people opposing tests in two countries', 'There was a plan to move the test site to Nevada', 'The movement linked protest in Kazakhstan with opposition to nuclear tests abroad.']],
    'national-currency': [
      ['Сколько тенге давали за 1 000 рублей при обмене в 1993 году?', 'Один тенге', 'Пятьсот тенге', 'Два тенге', 'Курс составлял пятьсот рублей за тенге. Тысяча рублей равнялась двум тенге.'],
      ['Under the 1993 exchange rule, how many tenge did 1,000 rubles buy?', 'One tenge', 'Five hundred tenge', 'Two tenge', 'At 500 rubles per tenge, 1,000 rubles bought two tenge.']],
    'capital-relocation': [
      ['Как называлась новая столица Казахстана в декабре 1997 года?', 'Акмола', 'Астана', 'Целиноград', 'В декабре 1997 года столичный статус получила Акмола. Город переименовали в Астану в мае 1998 года.'],
      ['What was the new capital of Kazakhstan called in December 1997?', 'Akmola', 'Astana', 'Tselinograd', 'Akmola became the capital in December 1997. It was renamed Astana in May 1998.']]
  };
  const original = new Map(window.TARIH_COURSE.tracks[0].units.flatMap(unit => unit.lessons.map(lesson => [lesson.id, lesson])));
  function question(id) {
    const source = original.get(id);
    const lang = window.SANA_I18N?.lang || 'kk';
    const row = translations[id]?.[lang === 'en' ? 1 : 0];
    if (lang === 'kk' || !row) return {id, text:source.question, options:source.options, correct:source.correct, explanation:source.explanation};
    return {id, text:row[0], options:row.slice(1,4), correct:source.correct, explanation:row[4]};
  }
  const topics = window.TARIH_COURSE.tracks[0].units.map(unit => ({
    id:unit.id, art:unit.art, lessons:unit.lessons.map(lesson => lesson.id).filter(id => Object.hasOwn(translations,id))
  })).filter(unit => unit.lessons.length >= 3);
  window.SANA_ARENA_BANK = {question, topics};
})();
