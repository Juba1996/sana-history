# Ежедневное д/з от сайта — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** каждый день у ученика есть задание «Бүгінгі тапсырма»: новый урок и 5 вопросов повтора (сначала свои ошибки). За задание и за исправленные ошибки начисляются Сана-коины.

**Architecture:**
- Состав задания считает чистая функция в `homework-core.js`. Это классический скрипт с `globalThis`, как `coin-rules.js`, поэтому его можно тестировать в node.
- Тетрадь ошибок уроков — `mistakes.js`, ошибки туда записывает `lesson-review.js`.
- Страница и карточка — `homework.js`.
- Монеты начисляются через новые причины `homework` и `mistake` в `coin-rules.js`. Сервер использует те же правила без изменений в `server/coins.mjs`.

**Tech Stack:** vanilla JS, `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-daily-homework-design.md`

## Global Constraints

- Монеты: `homework` 15 — один раз, ref только сегодняшний `dayKey`; `mistake` 3 — одна и та же ошибка не чаще раза в день, не больше 15 монет в день с ошибок. Обе причины входят в дневной лимит 100.
- Ключи ошибок: `lesson:<lessonId>:main`, `lesson:<lessonId>:practice`, `ent:<id вопроса ЕНТ>`. Id вопроса ЕНТ имеет вид `<era>-<n>`, где era ∈ `ancient, medieval, khanate, colonial, soviet, independent`.
- Хранилища:
  - `sana-mistakes-v1` — `{ключ: время добавления}`;
  - `sana-homework-v1` — задание дня;
  - оба синхронизируются, то есть **не** приватные;
  - ошибки ЕНТ остаются в `sana-ent-mistakes`, это `{id: count}`.
- День — `SANA_COIN_RULES.dayKey(Date.now())`, полночь по UTC+5.
- Соответствие разделов эпохам ЕНТ:
  - ancient → ancient;
  - turkic и medieval → medieval;
  - khanate-era → khanate;
  - imperial → colonial;
  - modern → soviet;
  - republic → independent.
- Если пройденных уроков нет — эпоха ancient.
- В повторе только вопросы с выбором ответа. У вопроса урока это `question/options/correct/explanation`, у вопроса ЕНТ — `q/a/x`, правильный ответ `a[0]`, при показе варианты перемешиваются.
- Защищённые файлы не меняются. Разрешено менять `app.js`, `index.html`, `play.js`. `lesson-review.js` не защищён.
- Тексты на трёх языках, новые блоки помечены `data-i18n-skip`. Коммиты и выкладка — как в плане монет.

## Review Focus

1. **Страницу открыли снова в тот же день** — вопросы и уже данные ответы те же, монеты за д/з второй раз не начисляются. Тест в задаче 2 и задаче 3.
2. **Сохранённая ошибка ссылается на урок или вопрос, которого больше нет** — её пропускают, задание собирается. Тест в задаче 2.
3. **Следующий урок закрыт для гостя** (вне демо-уроков) — шаг 1 не блокирует задание: он считается пропущенным, и ученик видит, что урок откроется после входа. Тест в задаче 3.
4. **Ошибка исправлена в д/з** — она убирается из своей тетради (уроков или ЕНТ) и не появляется в задании завтра. Тест в задаче 2 и задаче 3.
5. **Полночь** — задание, начатое до полуночи по Казахстану, после полуночи заменяется новым, а прошлое закрытое не начисляет монеты задним числом. Тест в задаче 1 и задаче 2.

---

### Task 1: Монеты за д/з и за исправленные ошибки

**Files:**
- Modify: `coin-rules.js`
- Test: `tests/coin-rules.test.mjs`, `tests/coins.test.mjs`

**Interfaces:**
- Produces: в `RULES` добавить `homework: 15`, `mistake: 3`, `mistakeDailyMax: 15`. `earn(wallet, {reason, ref}, ctx)` принимает:
  - `reason: 'homework'` — `ref === dayKey(now)`, иначе `unknown_ref`; повтор в тот же день — `already_claimed`;
  - `reason: 'mistake'` — ref по регулярке `^(lesson:[\w-]+:(main|practice)|ent:(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3})$`; для `lesson:` id урока должен быть в `ctx.lessonIds`, иначе `unknown_ref`.
- Кошелёк получает поля `lastHomework: ''`, `mistakesToday: []`, `mistakeCoinsToday: 0`. Последние два обнуляются при смене дня, как `earnedToday`. Ошибка из `mistakesToday` → `already_claimed`. Начисление за ошибку — `min(3, 15 − mistakeCoinsToday, остаток дневного лимита)`.

- [ ] **Шаг 1: Падающие тесты** в `tests/coin-rules.test.mjs`:
  - `homework gives 15 once a day and only for today` — ref сегодня → 15; повтор → `already_claimed`; ref вчера → `unknown_ref`; на следующий день новый ref → снова 15.
  - `a fixed mistake gives 3, once a day, at most 15 a day` — 6 разных ключей → `[3,3,3,3,3,0]`; тот же ключ повторно в тот же день → `already_claimed`; на следующий день тот же ключ → 3.
  - `mistake keys must look right` — `lesson:nope:main` → `unknown_ref`; `lesson:stone-botai:activity` → `unknown_ref`; `ent:mars-1` → `unknown_ref`; `ent:soviet-12` → ok.
  - `homework and mistakes share the daily cap of 100` — 9 уроков (90) → homework даёт 10, `capped: true`.
  - В `tests/coins.test.mjs`: `the server takes homework and mistake claims` — earn homework со ссылкой на сегодня → 200, added 15.
- [ ] **Шаг 2:** `node --test tests/coin-rules.test.mjs tests/coins.test.mjs` → FAIL, причина `unknown_reason`.
- [ ] **Шаг 3:** Реализовать по Interfaces в `coin-rules.js`.
- [ ] **Шаг 4:** `npm test` → все тесты проходят.
- [ ] **Шаг 5:** Коммит «Homework: coins for daily homework and fixed mistakes».

### Task 2: Тетрадь ошибок и сборка задания

**Files:**
- Create: `mistakes.js`, `homework-core.js`
- Modify: `lesson-review.js`, `index.html` (подключить `mistakes.js` перед `lesson-review.js`, `homework-core.js` после `coin-rules.js`)
- Test: `tests/homework.test.mjs`

**Interfaces:**
- Produces `window.SANA_MISTAKES`:
  - `add(key)` — время ставится, только если ключа ещё нет;
  - `remove(key)` — для `ent:<id>` удаляет id из `sana-ent-mistakes`, иначе — из `sana-mistakes-v1`;
  - `lessonKeys(): string[]` — от старых к новым.
- `lesson-review.js` в ветке неправильного ответа зовёт `SANA_MISTAKES?.add('lesson:' + item.lesson.id + ':' + item.which)`, если `item.which` равен `main` или `practice`.
- Produces `globalThis.SANA_HOMEWORK_CORE.build(input) → Homework`:
  - `input = {day, nextLessonId: string|null, lessonLocked: boolean, completed: string[], unitOfLesson: (id) => unitId|null, lessonMistakes: string[], entMistakes: string[], lessons: Map<id, lesson>, entQuestions: {id, era}[]}`
  - `Homework = {day, lesson: string|null, items: [{key, kind: 'lesson'|'ent', ref, which?}], answers: {}, paid: false}`
  - Правила:
    - `lesson = lessonLocked ? null : nextLessonId`;
    - `items` — ровно 5, если источников хватает. Сначала ошибки уроков, у которых есть урок с вопросом с вариантами (`which: 'main'` → сам урок, `'practice'` → `lesson.practice` с `options`). Потом ошибки ЕНТ, id которых есть в банке. Всё по порядку от старых, всего не больше 5.
    - Остаток добирается вопросами ЕНТ эпох пройденных уроков (по таблице), без повторов. Порядок — перемешивание детерминированным генератором с зерном `day`.
    - `key` у ошибки — её ключ тетради. У вопроса добора — `ent:<id>`, такой вопрос не считается ошибкой.
  - `SANA_HOMEWORK_CORE.UNIT_ERA` — таблица соответствия разделов эпохам из «Global Constraints».
  - `SANA_HOMEWORK_CORE.status(hw, completed) → {lessonDone, questionsDone, done}`: `lessonDone = !hw.lesson || completed.includes(hw.lesson)`; `questionsDone` — ответы на все `items`.

- [ ] **Шаг 1: Падающие тесты** `tests/homework.test.mjs`. Импорт `../homework-core.js`, данные ЕНТ — через vm из `ent-data.js`, уроки — как в `scripts/build.mjs`.
  - `mistakes come first, oldest first, at most five` — 3 ошибки уроков и 4 ошибки ЕНТ → `items` = 3 урока, затем 2 ЕНТ, в порядке добавления.
  - `the rest are questions from the eras of finished lessons` — `completed: ['stone-botai']` и ошибок нет → 5 вопросов с `era === 'ancient'`, без повторов.
  - `a new student gets ancient questions`.
  - `the same day gives the same homework, another day a different one` — два вызова с одинаковым input → `deepEqual`; с другим `day` → другой порядок.
  - `stale mistakes are skipped` — `lesson:gone:main`, `ent:ancient-999`, `lesson:<урок без practice>:practice` → их нет в `items`, всего всё равно 5.
  - `a locked or missing next lesson is not a step` — `lessonLocked: true` → `lesson === null`; `status(...).lessonDone === true`.
  - `status follows lessons finished anywhere` — `hw.lesson = 'saka-issyk'`, `completed` содержит его → `lessonDone`.
  - `mistakes notebook` (в браузере не нужен — `mistakes.js` проверяется через vm с поддельным `localStorage`): `add` дважды → один ключ со временем первого `add`; `remove('ent:ancient-3')` удаляет из `sana-ent-mistakes`.
- [ ] **Шаг 2:** `node --test tests/homework.test.mjs` → FAIL, файла нет.
- [ ] **Шаг 3:** Реализовать `homework-core.js`, `mistakes.js`, запись в `lesson-review.js`, подключение в `index.html`.
- [ ] **Шаг 4:** `npm test` → все тесты проходят, включая `preservation`.
- [ ] **Шаг 5:** Коммит «Homework: mistakes notebook and daily homework builder».

### Task 3: Карточка на главной и страница `#homework`

**Files:**
- Create: `homework.js`, `homework.css`
- Modify: `app.js` (контейнер карточки в `home()`), `index.html`
- Test: `tests/homework-ui.test.mjs` — сервер над `dist/` и проверки по образцу `tests/coins-ui.test.mjs`

**Interfaces:**
- Consumes: задачи 1–2, `SANA_COINS.earn`, `SANA_ENT_DATA.QUESTIONS`, `TARIH_COURSE`, `SANA_ACCESS.allowed('lesson', id)`, `SANA_I18N.lesson(l)` для текста вопросов уроков.
- Produces:
  - `window.SANA_HOMEWORK = {today(state, nextLesson) → Homework, mountCard(box, ctx, nextLesson)}`.
    - `today` читает `sana-homework-v1`. Если `day` совпадает с сегодняшним, возвращает сохранённое. Иначе собирает новое через `build` и сохраняет.
  - Страница `#homework` через `TARIH_PLAY.register('homework', {nav: 'home', render})`:
    - шаг 1 — карточка урока со ссылкой `#lesson/<id>` и отметкой «сделано»;
    - шаг 2 — вопросы по одному: варианты, кнопка «Тексеру», затем правильный ответ и объяснение, кнопка «Келесі».
    - Ответ записывается в `hw.answers[key] = true|false` и сохраняется.
    - Правильный ответ на ошибку (`key` из тетради): `SANA_MISTAKES.remove(key)` и `SANA_COINS.earn('mistake', key)`.
    - Неправильный ответ на вопрос добора ЕНТ: `SANA_MISTAKES`-аналог для ЕНТ — `sana-ent-mistakes[id] += 1`.
  - Начисление: когда `status(...).done` и `!hw.paid` — `SANA_COINS.earn('homework', hw.day)`, затем `hw.paid = true`. Проверяется при показе карточки и после каждого ответа. Ответ `null` от `earn` не ставит `paid`, повтор будет при следующем показе.
  - `app.js home()`: в начале `.home-learn` вставить `<div id="homework-card" data-i18n-skip></div>` и после рендера вызвать `SANA_HOMEWORK?.mountCard(el('homework-card'), context(), next)`, где `next` — уже вычисленный следующий урок.
  - Карточка показывает:
    - «Бүгінгі тапсырма», два шага с отметками и кнопку «Бастау» / «Жалғастыру»;
    - если всё сделано — «Бүгін орындалды · +15 Сана-коин»;
    - если урок закрыт для гостя — строку «Келесі сабақ тіркелгеннен кейін ашылады», шаг 1 не нужен.

- [ ] **Шаг 1: Падающие тесты** `tests/homework-ui.test.mjs` (гость, `/api/auth/me` → `{enabled: true, user: null}`):
  - `the homework card is on the home page` — `#homework-card` содержит «Бүгінгі тапсырма» и ссылку `#homework`.
  - `answering five questions and finishing the lesson pays 15 once` — до загрузки `tarih-atlas-v1` с `completed: ['saka-issyk']` (тогда следующий урок — `usun-kangju`); пройти `usun-kangju` правильными ответами `0` и `1`; на `#homework` ответить на 5 вопросов, выбирая первую кнопку; баланс содержит 10 + 15. Перезагрузка страницы → баланс тот же, вопросы и ответы сохранились.
  - `a fixed mistake leaves the notebook and pays 3` — до загрузки `sana-mistakes-v1` = `{'lesson:saka-issyk:main': 1}`; на `#homework` первый вопрос — этот; правильный ответ (вариант с `data-correct` в тестовой разметке недоступен — правильный индекс берётся из `window.TARIH_CATEGORIES` через `page.evaluate`) → ключ исчез из `sana-mistakes-v1`, баланс +3.
  - `a wrong lesson answer is remembered` — на `#lesson/saka-issyk` выбрать неправильный ответ `0`, проверить → в `sana-mistakes-v1` есть `lesson:saka-issyk:main`.
  - `a locked next lesson does not block the homework` — `completed` = все 5 демо-уроков истории, у гостя следующий урок закрыт → карточка показывает строку про вход, после 5 ответов задание выполнено.
- [ ] **Шаг 2:** `npm run build && node --test tests/homework-ui.test.mjs` → FAIL, нет `#homework-card`.
- [ ] **Шаг 3:** Реализовать `homework.js`, `homework.css`, вставку в `app.js`, подключение в `index.html` (`homework.js` после `play.js`).
- [ ] **Шаг 4:** `npm test` → все тесты проходят.
- [ ] **Шаг 5:** Коммит «Homework: home card and the #homework page».

### Task 4: Выкладка и проверка

- [ ] **Шаг 1:** Независимая проверка всей ветки, исправления, `npm test`.
- [ ] **Шаг 2:** Выложить командой из плана монет.
- [ ] **Шаг 3:** Playwright на живом сайте:
  - на главной есть «Бүгінгі тапсырма»;
  - `#homework` открывается с 5 вопросами;
  - нет ошибок страницы.
