# Презентации для учителя — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** учитель выбирает 1–3 урока и язык; сайт показывает слайды во весь экран и отдаёт тот же набор файлом PowerPoint.

**Architecture:** `slides-core.js` — чистая функция: уроки (уже переведённые) → список слайдов. `slides.js` — маршрут `#slides/<ids>/<lang>`, сбор данных (урок, «Терең», портреты), показ. `slides-pptx.js` — из того же списка собирает .pptx через PptxGenJS, который лежит в `vendor/` и подгружается только при скачивании. Блок учителя — в `class.js`, кнопка на уроке — в `app.js`.

**Tech Stack:** vanilla JS, PptxGenJS 4.0.1 (MIT, `dist/pptxgen.bundle.js`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-teacher-slides-design.md`

## Global Constraints

- Только наш материал: тексты уроков и «Терең» с сайта, `assets/*.webp`, портреты. Карт нет. Нового текста нет (кроме надписей слайдов).
- Доступ: `window.SANA_AUTH.user` есть (вошёл через Google). Гостю — «Кіріңіз» с кнопкой входа (`SANA_AUTH.signIn`).
- Язык показа в адресе: `#slides/<id>[,<id>,<id>]/<kk|ru|en>`. Если он не равен языку сайта — `SANA_I18N.setLang(lang)` (переводы уроков работают только на текущем языке сайта; см. Ruling в ledger).
- Слайд с текстом: до 4 пунктов и до 60 слов; полный текст — в заметках (`notes`).
- «Терең» (`deep/<id>.json`, разделы `kk|ru.sections[{h,p[]}]`, `terms[[t,d]]`, `people[]`, `sources[{label,url}]`) берётся для kk и ru, если урок есть в `deep/index.json`. Для en и без «Терең» — абзацы урока; слайдов «Тұлғалар», «Терминдер» и источников «Терең» нет.
- Вопрос и ответ — разные слайды; ответ всегда сразу после вопроса.
- `vendor/pptxgen.bundle.js` не загружается, пока не нажата кнопка скачивания. Картинки в файл — JPEG.
- Надписи сайта и слайдов — на трёх языках. Защищённые файлы не трогать (`style.css` и др.); новые стили — `slides.css`.
- Компьютерная и телефонная версии остального сайта не меняются.

## Review Focus

1. **Длинный урок** (абзац с одним предложением на 70+ слов, раздел «Терең» с 6 абзацами) — текст не вылезает за слайд ни на показе, ни в файле. Тест в задачах 1 и 2.
2. **Урок без `practice`, без «Терең», без портретов** — показ собирается без пустых слайдов. Тест в задаче 1.
3. **Неизвестный id в адресе** (`#slides/nope/kk`) или пустой список — понятное сообщение, без ошибки страницы. Тест в задаче 2.
4. **Нет связи при скачивании** (картинка или библиотека не загрузились) — сообщение «не удалось», кнопка снова работает. Тест в задаче 3.
5. **Выход из показа** во время полного экрана и переход по сайту — обработчики клавиш не остаются (стрелки на других страницах не листают). Тест в задаче 2.

---

### Task 1: Сборка слайдов (`slides-core.js`)

**Files:**
- Create: `slides-core.js`
- Modify: `index.html` (подключить после `homework-core.js`)
- Test: `tests/slides-core.test.mjs`

**Interfaces:**
- Produces: `window.SANA_SLIDES_CORE = {build, bullets, label}`.
  - `build(items, lang) → Slide[]`; `items[i] = {lesson, art, deep, people}`: `lesson` — урок уже на нужном языке (`id,title,period,summary,paragraphs[],question,options[],correct,explanation,practice?,source?`); `art` — путь картинки; `deep` — `{sections:[{h,p[]}], terms:[[t,d]], sources:[{label,url}]}` или `null`; `people` — `[{name, image}]`.
  - `Slide = {kind:'title'|'hook'|'text'|'people'|'terms'|'question'|'answer'|'sources', lesson:id, title, sub?, bullets?:string[], image?, people?, terms?, options?, correct?, explanation?, sources?, notes?}`.
  - `bullets(paragraphs: string[], maxWords=60, maxBullets=4) → string[]` — первое предложение каждого абзаца, затем следующие предложения по порядку, пока не кончится лимит; предложение длиннее лимита обрезается по словам с «…».
  - `label(key, lang) → string` — надписи: `hook` «Сабақ сұрағы / Вопрос урока / Lesson question», `people` «Тұлғалар / Личности / People», `terms` «Терминдер / Термины / Key terms», `question` «Сыныпқа сұрақ / Вопрос классу / Question for the class», `practice` «Жаттығу сұрағы / Тренировочный вопрос / Practice question», `answer` «Жауап / Ответ / Answer», `sources` «Дереккөздер / Источники / Sources».

- [ ] **Шаг 1: Падающие тесты** (vm-загрузка файла, как в `tests/homework.test.mjs`):
  - `a lesson with Терең gives title, hook, one slide per section, people, terms, question, answer, practice, answer, sources` — порядок `kind` точно такой; у text-слайда `title` = `h` раздела; `notes` = все абзацы раздела через пустую строку.
  - `without Терең every paragraph is a slide titled "<title> · n/N"`.
  - `every text slide has at most 4 bullets and 60 words` — на синтетическом абзаце из одного предложения в 90 слов: один пункт, 60 слов, оканчивается на «…».
  - `no practice, no people, no terms → those slides are left out`.
  - `in English Терең is not used` — `build([...], 'en')` с переданным `deep` даёт текст из абзацев и без people/terms.
  - `the answer slide names the right option and the explanation`.
  - `two lessons follow each other` — слайды второго урока идут после `sources` первого.
- [ ] **Шаг 2:** `node --test tests/slides-core.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Slides: build the slides of a lesson».

### Task 2: Показ на сайте, блок учителя, кнопка на уроке

**Files:**
- Create: `slides.js`, `slides.css`
- Modify: `index.html` (`slides.js` после `homework.js`, `slides.css` перед `mobile.css`), `class.js` (блок «Презентация» на странице «Менің сыныптарым»), `app.js` (кнопка на странице урока)
- Test: `tests/slides-ui.test.mjs`

**Interfaces:**
- Consumes: `SANA_SLIDES_CORE.build/label` (задача 1).
- Produces: `window.SANA_SLIDES = {gather(ids, lang) → Promise<Slide[]>, href(ids, lang) → string}`; маршрут `TARIH_PLAY.register('slides', {nav:'path', render})`; на показе кнопка `#slides-download` (обработчик — в задаче 3, до неё кнопка скрыта, если нет `window.SANA_SLIDES_PPTX`).

- [ ] **Шаг 1: Падающие тесты** (вошедший пользователь: `/api/auth/me` → `{enabled:true, user:{name, email, picture:'', profile:true}}`):
  - `the show has the lesson's slides and moves with the keys` — `#slides/saka-issyk/kk`: `.slide-count` «1 / N», где N = длина `SANA_SLIDES.gather(['saka-issyk'],'kk')`; ArrowRight → «2 / N»; ArrowLeft → «1 / N»; клик по правой половине → вперёд.
  - `the answer comes on the next press` — на слайде `question` текста объяснения нет на экране; следующий слайд `answer` его показывает.
  - `nothing sticks out of a slide` — для всех уроков курса (`TARIH_COURSE.units`) в kk, ru, en: у каждого слайда `.slide` нет элемента, выходящего за его рамки (`scrollHeight <= clientHeight + 1` у `.slide-body`), при окне 1280×720 и 390×844.
  - `an unknown lesson says so` — `#slides/nope/kk`: текст «Сабақ табылмады», ошибок страницы нет.
  - `a guest is asked to sign in` — гость на `#slides/saka-issyk/kk` видит кнопку входа и не видит слайдов.
  - `leaving the show stops the keys` — с показа перейти на `#home`, нажать ArrowRight: `location.hash` остаётся `#home`, ошибок нет.
  - `the teacher block opens the show` — на `#class` (список классов) выбрать урок `saka-issyk` и язык `ru`, нажать «Көрсету»: адрес `#slides/saka-issyk/ru`, язык сайта `ru`.
  - `a lesson page has the button only for a signed-in user` — `#lesson/saka-issyk`: ссылка `a[href^="#slides/saka-issyk/"]` есть у вошедшего, нет у гостя.
- [ ] **Шаг 2:** `npm run build && node --test tests/slides-ui.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать. Слайд — блок 16:9, вписан в окно (`min(100vw, 100vh*16/9)`), тёмный фон и золотой акцент; полноэкранный режим — `requestFullscreen` по кнопке; свайп влево/вправо на телефоне. Портреты: `TARIH_ATLAS.byId.get(id).name` и `TARIH_PORTRAITS_EARLY|MODERN[id].art` → `assets/<art>.webp`; без портрета человек не попадает на слайд. Картинка урока: `assets/<TARIH_COURSE.lessonLocation.get(id).unit.art>.webp`.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Slides: the show, the teacher block and the lesson button».

### Task 3: Файл PowerPoint

**Files:**
- Create: `slides-pptx.js`, `vendor/pptxgen.bundle.js` (из пакета `pptxgenjs@4.0.1`, файл `dist/pptxgen.bundle.js`, с его лицензией `vendor/pptxgenjs-LICENSE.txt`)
- Modify: `index.html` (`slides-pptx.js` после `slides.js`), `scripts/build.mjs` (копировать `vendor/`)
- Test: `tests/slides-pptx.test.mjs`

**Interfaces:**
- Consumes: `Slide[]` (задача 1), `SANA_SLIDES.gather` (задача 2).
- Produces: `window.SANA_SLIDES_PPTX = {save(slides, fileName) → Promise<void>}`; кнопка `#slides-download` на показе и «PowerPoint жүктеу» в блоке учителя.

- [ ] **Шаг 1: Падающие тесты** (скачивание через Playwright `page.waitForEvent('download')`, разбор zip — маленький читатель zip на `zlib.inflateRawSync` в тесте):
  - `the file has the same slides as the show, with notes` — `SANA-<название>.pptx`; число `ppt/slides/slide*.xml` = N показа; в `slide1.xml` есть название урока; в `ppt/notesSlides/` есть текст первого абзаца раздела «Терең».
  - `pictures go in as JPEG` — в `ppt/media/` есть файлы, все `.jpg`/`.jpeg`, нет `.webp`.
  - `the library loads only on download` — на `#home` и на показе до нажатия нет запроса к `vendor/pptxgen.bundle.js`.
  - `a failed download says so and the button works again` — `vendor/pptxgen.bundle.js` отвечает 500: сообщение «Файл жасалмады», кнопка снова активна; со вторым ответом 200 файл скачивается.
  - `text fits in the file` — у каждой текстовой рамки на текстовых слайдах размер шрифта выбран так, что 60 слов в 4 пунктах помещаются: проверить, что `sz` в xml текстовых слайдов ≥ 1800 (18 pt) и рамка не больше слайда (`a:ext cx ≤ 12192000`, `cy ≤ 6858000`).
- [ ] **Шаг 2:** `npm run build && node --test tests/slides-pptx.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать. Макет 16:9 (`LAYOUT_WIDE`), те же цвета; `slide.addNotes(notes)`; ответ — отдельный слайд; WebP → JPEG через `canvas.toDataURL('image/jpeg', 0.85)`.
- [ ] **Шаг 4:** `npm test` → всё проходит. Плюс один раз вручную: открыть скачанный файл `python-pptx` в scratch — открывается без ошибок, слайдов N.
- [ ] **Шаг 5:** Коммит «Slides: download as PowerPoint».

### Task 4: Проверка и выкладка

- [ ] **Шаг 1:** Независимая проверка всей ветки, исправления с тестами, `npm test`.
- [ ] **Шаг 2:** Выложить.
- [ ] **Шаг 3:** На живом сайте: `#slides/saka-issyk/kk` у гостя просит вход, ошибок нет; снимки показа (локально, вошедший) — пользователю; файл .pptx — пользователю.
