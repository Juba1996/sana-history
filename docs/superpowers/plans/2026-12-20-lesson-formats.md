# Урок как книга, карточки и игра — план

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** На странице урока переключатель «Мәтін · Кітап · Карточкалар · Ойын»: урок по страницам, карточки с фактами «Терең» (незнакомые термины — в тетрадь ошибок и в д/з) и короткая игра по теме.

**Architecture:** Чистое ядро `lesson-formats-core.js` (`window.SANA_FORMATS_CORE`) превращает урок и файл «Терең» в страницы, карточки и раунды игры. `lesson-formats.js` (`window.SANA_FORMATS`) рисует переключатель и три вида на странице урока; `app.js` вызывает его из `lesson()` и снимает его при уходе. Д/з и правила монет учатся новому ключу ошибки `term:<lessonId>:<n>` и двум новым играм.

**Tech Stack:** vanilla JS (classic `defer` scripts), node:test + vm для ядра, Playwright (`require('playwright')`) против `dist/` для страниц.

**Spec:** `docs/superpowers/specs/2026-12-20-lesson-formats-design.md`

## Global Constraints

- Переключатель: **Мәтін · Кітап · Карточкалар · Ойын** (ru: Текст · Книга · Карточки · Игра; en: Text · Book · Cards · Game). Адреса: `#lesson/<id>` (Мәтін), `#lesson/<id>/book`, `/cards`, `/game`.
- Кітап — у всех уроков, три языка. Карточкалар и Ойын — только уроки из `deep/index.json`, только kk и ru; в en и у уроков без «Терең» этих кнопок нет, а `/cards` и `/game` открывают Мәтін.
- Только наш материал (тексты уроков, `deep/<id>.json`, наши картинки и портреты). Нового текста про историю нет. Без ИИ.
- Карточки: термин (все термины), дата (до 5), «Шатастырма!» (3 из `traps`). Подписи: «Білемін» / «Білмеймін», итог «Білдің: 9 / 14», кнопки «Қайтадан», «Ойынға өту».
- Ойын: «Ретімен қой» (4 события) и «Сәйкестендір» (4 термина); итог «Дұрыс: 6 / 8» (или «/ 4» без первого раунда), «Қайтадан ойнау».
- Монеты: колода до конца — `earn('game','cards')`, игра до конца — `earn('game','topic')`; это обычные игровые 5 монет (лимит игр 20 и общий 100 в день).
- Ключ ошибки термина: `term:<lessonId>:<n>` (n — номер термина в `terms`, kk и ru совпадают). Вопрос в д/з: kk `«<термин>» деген не?`, ru `Что такое «<термин>»?`; в en такие записи пропускаются.
- Гость: «Кітап» в «Терең» показывает только то, что даёт `deep.js` гостю (первый раздел, 2 абзаца); «Карточкалар» и «Ойын» — призыв зарегистрироваться (кнопка → `SANA_ONBOARD.openAuth(true)`).
- Телефон 390 px: ничего не вылезает вбок, кнопки ≥ 44 px, `#tabbar` не закрывает кнопки; текст карточки помещается без прокрутки. Страница книги может расти вниз.
- Клавиши (только пока открыт вид, без Alt/Ctrl/Meta, не в полях ввода): книга ←/→; карточки пробел — перевернуть (кроме фокуса на кнопке или ссылке), ← — «Білмеймін», → — «Білемін». При уходе со страницы обработчики снимаются.
- Защищённые файлы (`preservation/original-files.json`) не трогаем; `app.js`, `index.html` можно; `deep.js`, `homework*.js`, `coin-rules.js`, `mistakes.js` не защищены.

## Review Focus

1. **Жеңіл/Терең переключили, когда открыт Кітап** — книга перестраивается на другой текст, без двойного текста на странице. Тест в задаче 3.
2. **Сайт на английском, открыт `#lesson/<id>/cards`** — без ошибки показывается Мәтін, кнопок карточек и игры нет. Тест в задаче 4.
3. **Файл «Терең» не загрузился** — в Карточкалар и Ойын сообщение «жүктелмеді», ошибки страницы нет. Тест в задаче 4.
4. **Гость на демо-уроке открыл ссылку `/cards`** — призыв зарегистрироваться, ни одного термина на странице. Тест в задаче 4.
5. **Запись `term:…` в тетради без сохранённых терминов или от урока, которого больше нет** — д/з её пропускает, ошибки нет. Тест в задаче 2.

---

### Task 1: Ядро — страницы, карточки, даты, раунды игры

**Files:**
- Create: `lesson-formats-core.js`
- Modify: `index.html` (скрипт сразу после `slides-core.js`)
- Test: `tests/lesson-formats-core.test.mjs` (тот же приём, что `tests/slides-core.test.mjs`: файл в vm, результат через `plain()`)

**Interfaces:**
- Produces `window.SANA_FORMATS_CORE`:
  - `years(y: string) -> [from:number, to:number] | null` — только простые даты: год, `б.з.б. год`, диапазон `A–B` (тире – или -), с ` ж.`/` жж.` или без, и `NNNN-жж.` (десятилетие → `[N, N+9]`). б.з.б. — отрицательные годы. Всё прочее (века, `шамасы`, `немесе`, `басы`, `соңы`, `кейін`, `мың.`, скобки) → `null`.
  - `ruDate(y: string) -> string | null` — для простых дат: `б.з.б. 530` → `530 до н. э.`, ` ж.` → ` г.`, ` жж.` → ` гг.`, `1990-жж.` → `1990-е гг.`, голый год без изменений; иначе `null`.
  - `pages({lesson, entry, lang, deep, full, people}) -> Page[]` — `lesson` уже переведён (`title, period, paragraphs[]`); `entry` — файл «Терең» или `null`; `deep` — режим Терең; `people` — `[{id, name, image, stem?}]` из `entry.people` с портретом. `Page = {kind:'cover', title, sub} | {kind:'page', h: string|'', p: string[], person: {name,image}|null}`. Терең (`deep && entry && lang!=='en'`): страница на раздел; при `full=false` — одна страница: первый раздел, 2 абзаца. Иначе абзацы урока: в страницу 1–2 абзаца, второй добавляется, если вместе ≤ 160 слов. Портрет — на первой странице, где встречается основа имени (имя без двух последних букв, ≥ 4 букв, без регистра), каждый человек один раз.
  - `cards(entry, lang) -> Card[]` — `Card = {kind:'term'|'date'|'trap', front, back, n?}`; термины по порядку с `n`; даты: kk — первые 5 записей `timeline`, ru — первые 5 с `ruDate` (front = ruDate); путаницы: front = `Шатастырма!`/`Не перепутай!`, back = предложение.
  - `orderRound(timeline, lang, rand) -> [{text, y}] | null` — 4 записи с `years`, отрезки попарно не пересекаются, выдача по возрастанию; `null`, если 4 не набрать.
  - `matchRound(terms, rand) -> [[term, definition]] ` — 4 пары (все, если терминов 4).
  - `termQuestion(terms, n, lang, rand) -> {text, options:[{text, i}], correct:0} | null` — вариант `i:0` верный, плюс 2 других объяснения этого же урока, порядок перемешан; `null`, если `terms[n]` нет.
  - `shuffle(list, rand)`.

- [ ] **Step 1: Write the failing tests** (`tests/lesson-formats-core.test.mjs`)

```js
test('simple dates become year spans', () => {
  assert.deepEqual(C.years('1242'), [1242, 1242]);
  assert.deepEqual(C.years('б.з.б. 530'), [-530, -530]);
  assert.deepEqual(C.years('1931–1933 жж.'), [1931, 1933]);
  assert.deepEqual(C.years('1990-жж.'), [1990, 1999]);
  for (const y of ['XIV ғ. басы', '870 шамасы', '1518 немесе 1523', 'б.з.б. II мың.', '1465 (хижра 870)', '1242 ж. кейін']) assert.equal(C.years(y), null, y);
});
test('russian dates', () => {
  assert.equal(C.ruDate('б.з.б. 530'), '530 до н. э.');
  assert.equal(C.ruDate('1242 ж.'), '1242 г.');
  assert.equal(C.ruDate('1931–1933 жж.'), '1931–1933 гг.');
  assert.equal(C.ruDate('1990-жж.'), '1990-е гг.');
  assert.equal(C.ruDate('XV ғ.'), null);
});
test('the order round never holds overlapping dates', () => {
  // every deep/*.json: null or 4 items, increasing, spans not overlapping
  // famine-repression (1931–1933, 1932, 1933) never puts 1932 with 1931–1933
  // revolt-1916 → null
});
test('light book: one or two paragraphs a page', () => { /* paragraphs of 50,50,200,30 words → pages [2,1,1]; cover first */ });
test('deep book: a page a section, a guest gets the first two paragraphs', () => { /* saka-issyk kk: sections.length pages + cover; full=false → 1 page, 2 p */ });
test('a portrait stands on the page that first names the person', () => { /* name 'Тұрар Рысқұлов', text 'Рысқұловтың…' → that page has person; once only */ });
test('cards: terms with numbers, up to five dates, three traps', () => { /* saka-issyk kk and ru; ru date fronts all from ruDate */ });
test('a term question has the right answer and two others', () => { /* options.length 3, one with i 0 equal to terms[n][1], text kk «Оба» деген не? / ru Что такое «…»? ; n out of range → null */ });
test('the match round has four pairs from the lesson', () => {});
```

- [ ] **Step 2:** `npm run build >/dev/null && node --test tests/lesson-formats-core.test.mjs` — Expected: FAIL (`SANA_FORMATS_CORE` не определён).
- [ ] **Step 3:** Реализовать `lesson-formats-core.js` по Interfaces; добавить в `index.html` после `slides-core.js`.
- [ ] **Step 4:** Тот же запуск — Expected: PASS. Записать в ledger, у скольких уроков `orderRound` не `null`.
- [ ] **Step 5:** Commit «Lesson formats: the core».

### Task 2: Монеты, тетрадь и д/з для терминов

**Files:**
- Modify: `coin-rules.js`, `mistakes.js`, `homework-core.js`, `homework.js`
- Test: `tests/coin-rules.test.mjs`, `tests/homework.test.mjs`, `tests/homework-ui.test.mjs`

**Interfaces:**
- Consumes: `SANA_FORMATS_CORE.termQuestion`, `shuffle`.
- Produces:
  - `GAMES` содержит `'cards'` и `'topic'`; `MISTAKE` принимает `term:<lessonId>:<0-99>`, `known()` проверяет урок.
  - Хранилище терминов `sana-term-cache` (localStorage): `{[lessonId]: {kk: [[t,d]], ru: [[t,d]]}}`; функция `SANA_MISTAKES.addTerm(lessonId, n, entry)` в `mistakes.js` пишет ключ и кэш.
  - `homework-core.build({..., termReady = () => false})` — ключ `term:` идёт в items как `{key, kind:'term', ref: lessonId, n}` в общей очереди своих ошибок, только если `termReady(key)`.
  - `homework.js`: `termReady` = язык не en, урок есть в курсе, в кэше есть `terms[n]`; `question()` для `kind:'term'` → `termQuestion(cache[ref][lang], n, lang, seeded(day+key))` + `from` (название урока), `link: '#lesson/<id>/cards'`; `isMistake` истинно и для `term`.

- [ ] **Step 1: Failing tests**
  - coin-rules: `earn(w,{reason:'game',ref:'cards'})` и `'topic'` дают 5; `earn(w,{reason:'mistake',ref:'term:saka-issyk:2'})` даёт 3; `term:nope:2` → `unknown_ref`; `term:saka-issyk:x` → `unknown_ref`.
  - homework-core: `build` с `lessonMistakes:['term:saka-issyk:1','lesson:…:main']` и `termReady: k => k==='term:saka-issyk:1'` → оба в items, term первым по порядку тетради; с `termReady: () => false` — term пропущен.
  - homework-ui (Playwright, как существующие): в тетради `term:saka-issyk:1` + кэш → страница д/з показывает `«…» деген не?` с 3 вариантами; верный ответ убирает ключ из `sana-mistakes-v1`; ключ `term:nope:1` и ключ без кэша — д/з открывается без ошибки и без этих вопросов.
- [ ] **Step 2:** `npm run build >/dev/null && node --test tests/coin-rules.test.mjs tests/homework.test.mjs tests/homework-ui.test.mjs` — Expected: новые тесты FAIL.
- [ ] **Step 3:** Реализовать по Interfaces (`server/coins.mjs` берёт правила из `coin-rules.js`, отдельно не меняется).
- [ ] **Step 4:** Тот же запуск — PASS.
- [ ] **Step 5:** Commit «Lesson formats: unknown terms go to the notebook and the homework».

### Task 3: Переключатель и книга

**Files:**
- Create: `lesson-formats.js`, `lesson-formats.css`
- Modify: `app.js` (`lesson()` и `render()`), `index.html` (`lesson-formats.js` перед `app.js`, css перед `mobile.css`), `deep.js` (после смены режима — событие `sana:deepmode`)
- Test: `tests/lesson-formats-ui.test.mjs`

**Interfaces:**
- Consumes: `SANA_FORMATS_CORE.pages`, `SANA_DEEP.has/mode`, файл «Терең» через `fetch('deep/<id>.json')`, `TARIH_MEMORY_PEOPLE`, `SANA_ACCESS.full()`.
- Produces: `window.SANA_FORMATS = {mount({lesson, image, stage}) -> dispose()}`. В `lesson()` после `.read-meta` — `<div id="formats-slot" data-i18n-skip></div>`, после `#reading-text` — `<div id="formats-view" data-i18n-skip></div>`; в `render()` для урока: `dispose = window.SANA_FORMATS?.mount({lesson: l (переведённый), image: <картинка урока>, stage}) || (() => {})`. Вид не Мәтін → у `.lesson-page` класс `is-format` и `data-format`; CSS прячет текст урока, `.deep-body`, источники, рассказ, особые блоки и `#quiz`, оставляя заголовок, лид, `#formats-slot`, `#deep-slot` (переключатель Жеңіл/Терең) и `#formats-view`.

- [ ] **Step 1: Failing tests** (Playwright, `{enabled:false}` для полного доступа, viewport 1280×720 и 390×844)
  - `the switcher has four buttons on a deep lesson and two in English` (saka-issyk kk → 4; en → Мәтін и Кітап).
  - `the book turns pages with the buttons and the keys` — `#lesson/saka-issyk/book`: обложка, `→` и «Келесі бет» листают, счётчик `2 / N`, на последней странице кнопка «Сабақ сұрақтарына өту» ведёт на `#lesson/saka-issyk` и `#quiz` виден.
  - `switching Жеңіл and Терең rebuilds the book` (Review Focus 1): в Терең число страниц = разделы + 1; после клика «Жеңіл» — страницы из абзацев, `#reading-text` и `.deep-body` скрыты, текст урока на странице один раз.
  - `a portrait stands beside the page that names the person` (урок с людьми в «Терең»).
  - `nothing sticks out of a book page` — все 74 урока × kk/ru/en в Жеңіл и 36 в Терең, ширина 390: `scrollWidth <= clientWidth` у страницы и документа, кнопки листания не под `#tabbar`.
  - `leaving the book stops the keys` — после `#home` стрелка не меняет hash и нет ошибок.
- [ ] **Step 2:** `npm run build >/dev/null && node --test tests/lesson-formats-ui.test.mjs` — Expected: FAIL.
- [ ] **Step 3:** Реализовать: переключатель (кнопки-ссылки на адреса), книгу, событие `sana:deepmode` в `deep.js` (книга слушает и перестраивается), снятие слушателей в `dispose`.
- [ ] **Step 4:** Тот же запуск — PASS; `node --test tests/deep-ui.test.mjs tests/mobile-ui.test.mjs` — PASS.
- [ ] **Step 5:** Commit «Lesson formats: the switcher and the book».

### Task 4: Карточки и игра

**Files:**
- Modify: `lesson-formats.js`, `lesson-formats.css`
- Test: `tests/lesson-formats-ui.test.mjs`

**Interfaces:**
- Consumes: `SANA_FORMATS_CORE.cards/orderRound/matchRound/shuffle`, `SANA_MISTAKES.addTerm`, `SANA_COINS.earn('game','cards'|'topic')`.
- Produces: виды `cards` и `game` в `SANA_FORMATS.mount`. Карточка — `<button class="fact-card">` с `aria-pressed` (перевёрнута). «Ретімен қой» — список с кнопками ↑↓ у каждого события (перетаскивания нет — *решение*: кнопки работают и мышью, и пальцем), «Тексеру» подсвечивает места и показывает даты. «Сәйкестендір» — нажать термин, потом объяснение; ошибка подсвечивается, пара засчитывается только с первой попытки.

- [ ] **Step 1: Failing tests**
  - `a card turns over and «Білмеймін» brings it back` — пробел переворачивает; `←` кладёт карточку в конец (общее число показов +1); итог «Білдің: X / N».
  - `an unknown term goes to the notebook` — «Білмеймін» на термине 0 → `sana-mistakes-v1` имеет `term:saka-issyk:0`, `sana-term-cache.saka-issyk.kk[0]` есть.
  - `finishing the deck and the game pays the game coins` — перехват `**/api/coins/earn` видит `{reason:'game', ref:'cards'}` и `{reason:'game', ref:'topic'}` (или гостевой кошелёк растёт на 5 при `{enabled:false}` — как в существующих тестах монет).
  - `the game: order then match, with a score` — saka-issyk ru: «Тексеру» без перестановки даёт счёт по местам; итог «Верно: x / 8»; у revolt-1916 только «Сәйкестендір» и «/ 4».
  - `card text fits` — все 36 уроков × kk/ru, 1280×720 и 390×844, обе стороны каждой карточки: `scrollHeight <= clientHeight`, `scrollWidth <= clientWidth`.
  - Review Focus 2: en + `#lesson/saka-issyk/cards` → виден `#reading-text`, нет `.fact-card`, нет ошибок.
  - Review Focus 3: `deep/saka-issyk.json` → 500: в `/cards` и `/game` сообщение (kk «Карточкалар жүктелмеді…»), ошибок страницы нет.
  - Review Focus 4: гость (`{enabled:true,user:null}`) на `#lesson/saka-issyk/cards` и `/game` → кнопка регистрации, на странице нет текста ни одного термина урока.
  - `leaving the cards stops the keys`.
- [ ] **Step 2:** `npm run build >/dev/null && node --test tests/lesson-formats-ui.test.mjs` — Expected: новые FAIL.
- [ ] **Step 3:** Реализовать по Interfaces.
- [ ] **Step 4:** Тот же запуск — PASS, затем `npm test` — PASS.
- [ ] **Step 5:** Commit «Lesson formats: fact cards and the topic game».

### Task 5: Проверка и выкладка

- [ ] `npm test` — все тесты проходят.
- [ ] Итоговая проверка всей ветки свежим проверяющим (opus) с Review Focus; важные находки — тест RED→GREEN, затем `npm test`.
- [ ] Push в main (выкладка), через 2 минуты на живом сайте: гость на `#lesson/saka-issyk/book` и `/cards` без ошибок страницы, телефон 390 px без прокрутки вбок.
- [ ] Скриншоты книги, карточки и игры пользователю; отчёт по-русски с «Решениями» и «Мелочами на потом».
