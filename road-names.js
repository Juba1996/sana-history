'use strict';
/* Short names of the lessons for the signs on the road (road.js): Kazakh, Russian, English. The full title is what a screen reader hears. */
window.SANA_ROAD_NAMES = {
  'stone-botai': ['Ботай', 'Ботай', 'Botai'], 'bronze-steppe': ['Қола дәуірі', 'Бронзовый век', 'Bronze Age'], 'saka-issyk': ['Есік қорғаны', 'Иссыкский курган', 'Issyk burial mound'], 'usun-kangju': ['Үйсін мен қаңлы', 'Усуни и кангюи', 'Wusun and Kangju'],
  'first-khaganate': ['Түркі қағанаты', 'Тюркский каганат', 'Turkic Khaganate'], 'zhetysu-khaganates': ['Түргеш пен қарлұқ', 'Тюргеши и карлуки', 'Türgesh and Karluks'], 'silk-road': ['Жібек жолы', 'Шёлковый путь', 'Silk Road'], 'oghuz-kimak': ['Оғыз бен қимақ', 'Огузы и кимаки', 'Oghuz and Kimaks'],
  'karakhan-cities': ['Қарахан қалалары', 'Города Караханидов', 'Karakhanid cities'], 'mongol-ulus': ['Отырар және ұлыстар', 'Отрар и улусы', 'Otrar and the uluses'], 'golden-horde': ['Алтын Орда', 'Золотая Орда', 'Golden Horde'], 'ak-orda': ['Ақ Орда', 'Ак Орда', 'Ak Orda'],
  khanate: ['Хандықтың құрылуы', 'Рождение ханства', 'The Khanate begins'], 'steppe-cities': ['Қасым хан', 'Касым-хан', 'Kasym Khan'], 'steppe-law': ['Жеті жарғы', 'Жеты жаргы', 'Zheti Zhargy'], 'dzungar-diplomacy': ['Жоңғар шапқыншылығы', 'Джунгарские войны', 'Dzungar wars'],
  'imperial-charters': ['Округтік басқару', 'Окружное управление', 'District rule'], 'kenesary-movement': ['Кенесары', 'Кенесары', 'Kenesary'], 'revolt-1916': ['1916 жыл', '1916 год', 'The year 1916'], 'alash-autonomy': ['Алаш', 'Алаш', 'Alash'],
  'famine-repression': ['Ашаршылық жылдары', 'Годы голода', 'Years of famine'], 'wartime-homefront': ['Майдан мен тыл', 'Фронт и тыл', 'Front and home front'], 'virgin-lands': ['Тың игеру', 'Целина', 'Virgin Lands'], jeltoqsan: ['Желтоқсан', 'Желтоксан', 'Jeltoqsan'],
  independence: ['Тәуелсіздік', 'Независимость', 'Independence'], 'semey-closure': ['Семей полигоны', 'Семипалатинск', 'Semey test site'], 'national-currency': ['Теңге', 'Тенге', 'Tenge'], 'capital-relocation': ['Астана', 'Астана', 'Astana'],
  'tamgaly-landscape': ['Таңбалы', 'Тамгалы', 'Tamgaly'], 'orkhon-witness': ['Орхон жазуы', 'Орхонские надписи', 'Orkhon inscriptions'], 'otrar-water': ['Отырар суы', 'Вода Отрара', 'Water for Otrar'], 'dulati-chronicle': ['Дулати жылнамасы', 'Хроника Дулати', 'Dulati’s chronicle'],
  'karkaraly-petition': ['Қоянды талабы', 'Петиция из Коянды', 'Koyandy petition'], 'akmol-archive': ['Ақмол лагері', 'Лагерь в Акмоле', 'Akmol camp'], 'baikonur-orbits': ['Байқоңыр', 'Байконур', 'Baikonur'], 'aral-from-space': ['Арал теңізі', 'Аральское море', 'Aral Sea'],
  konakasy: ['Қонақасы', 'Конакасы', 'Konakasy'], bata: ['Бата', 'Бата', 'Bata'], tusaukeser: ['Тұсаукесер', 'Тусау кесу', 'Tusau kesu'],
  nauryz: ['Наурыз', 'Наурыз', 'Nauryz'], betashar: ['Беташар', 'Беташар', 'Betashar'], 'first-kumys': ['Алғашқы қымыз', 'Первый кумыс', 'First kumys'],
  rider: ['Салт атты', 'Всадник', 'The rider'], saukele: ['Сәукеле', 'Саукеле', 'Saukele'], yurt: ['Киіз үй', 'Юрта', 'The yurt'],
  dombra: ['Домбыра', 'Домбра', 'Dombra'], aitys: ['Айтыс', 'Айтыс', 'Aitys'], orteke: ['Ортеке', 'Ортеке', 'Orteke'],
  baige: ['Бәйге', 'Байга', 'Baige'], asyk: ['Асық ату', 'Асыки', 'Asyk'], kures: ['Қазақ күресі', 'Казахская борьба', 'Kazakh wrestling'],
  greetings: ['Сәлемдесу', 'Приветствия', 'Greetings'], proverbs: ['Мақал-мәтел', 'Пословицы', 'Proverbs'], script: ['Әліппе', 'Букварь', 'The primer'],
  abylai: ['Абылай хан', 'Абылай-хан', 'Abylai Khan'], abai: ['Абай', 'Абай', 'Abai'], shokan: ['Шоқан', 'Чокан', 'Shokan'],
  yasawi: ['Түркістан', 'Туркестан', 'Turkistan'], akyrtas: ['Ақыртас', 'Акыртас', 'Akyrtas'], otrar: ['Отырар', 'Отрар', 'Otrar'],
  suyinshi: ['Сүйінші', 'Суюнши', 'Suyinshi'], erulik: ['Ерулік', 'Ерулик', 'Erulik'], zhumbak: ['Жұмбақ', 'Загадки', 'Riddles'], 'kinship-words': ['Туыстық атаулар', 'Слова родства', 'Kinship words'],
  syrmak: ['Сырмақ', 'Сырмак', 'Syrmak'], 'silver-jewelry': ['Күміс әшекей', 'Серебро', 'Silver jewellery'], 'aisha-bibi': ['Айша бибі', 'Айша-биби', 'Aisha Bibi'], sauran: ['Сауран', 'Сауран', 'Sauran'],
  altynsarin: ['Алтынсарин', 'Алтынсарин', 'Altynsarin'], dina: ['Дина', 'Дина', 'Dina'], 'kobyz-sybyzgy': ['Қобыз бен сыбызғы', 'Кобыз и сыбызгы', 'Kobyz and sybyzgy'], zhetigen: ['Жетіген', 'Жетыген', 'Zhetigen'],
  togyzqumalaq: ['Тоғызқұмалақ', 'Тогызкумалак', 'Togyzqumalaq'], 'tenge-ilu': ['Теңге ілу', 'Тенге илу', 'Tenge ilu']
};
