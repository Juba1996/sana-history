# Телефонная версия — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** на телефоне (≤650 точек) — нижняя панель с пятью вкладками и лист «Мәзір», компактная шапка, кнопки от 44 точек; компьютер без изменений.

**Architecture:** разметка панели и листа строится в `app.js` рядом с `header()` и обновляется вместе с ним; весь телефонный вид — в новом `mobile.css`, подключённом последним, внутри `@media (max-width: 650px)`. Подсказки первого входа (`onboarding.js`) на телефоне берут цели из панели.

**Tech Stack:** vanilla JS/CSS, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-mobile-layout-design.md`

## Global Constraints

- Телефон — `max-width: 650px`. Вне этой ширины `#tabbar` и `#menu-sheet` не видны (`display: none`), верхнее меню как было.
- Вкладки (`#tabbar a[data-tab]`): `home` → `#home`; `learn` → `#path/<preferredTrack>`; `games` → `#games`; `homework` → `#homework` или `#homework/<id>` активного задания учителя; `menu` — кнопка, открывает `#menu-sheet`.
- Лист «Мәзір»: уровень и монеты, язык (`select` с kk/ru/en, меняет язык через `SANA_I18N.setLang`), все пункты `navGroups()` (включая подпункты), личные ссылки из меню пользователя, блок входа. Закрывается кнопкой ×, Esc, переходом по ссылке.
- Отступ снизу у страницы под панель + `env(safe-area-inset-bottom)`.
- Кнопки 44 точки: `.hw-option, .btn, .outline-btn, .quiet-btn, .nav-item, #tabbar a, #tabbar button, .menu-sheet a, .menu-sheet button`, фильтры таймлайна, карточки «Тұлғаны таны», варианты ответов урока (`#quiz label`), поля форм.
- Защищённые файлы не меняются: `style.css` и прочие перекрываются из `mobile.css`. `app.js`, `index.html` менять можно; `onboarding.js`, `homework.js` не защищены.
- Тексты на трёх языках.

## Review Focus

1. **Кнопка внизу страницы** («Тексеру», «Келесі», «Жалғастыру» в уроке) не закрыта панелью, когда страница пролистана до конца. Тест в задаче 2.
2. **Смена языка из листа** — подписи панели и листа меняются, страница перерисована, лист закрыт. Тест в задаче 1.
3. **Поворот/изменение ширины** с телефона на компьютер — панель исчезает, верхнее меню на месте. Тест в задаче 1.
4. **Подсказки первого входа на телефоне** показывают на видимые элементы, а не на скрытое меню. Тест в задаче 2.
5. **Открытые выпадающие меню / лист** не остаются висеть после перехода по ссылке. Тест в задаче 1.

---

### Task 1: Нижняя панель и лист «Мәзір»

**Files:**
- Create: `mobile.css`
- Modify: `app.js` (функции `tabbar()` и `menuSheet()` рядом с `header()`), `index.html` (подключить `mobile.css` последним из стилей)
- Test: `tests/mobile-ui.test.mjs`

**Interfaces:**
- Produces: `#tabbar` (`nav`, внутри `a[data-tab]` × 4 и `button[data-tab="menu"]`), `#menu-sheet` (`[role=dialog]`, `hidden` по умолчанию), `window.SANA_NAV.sheet(open: boolean)`.

- [ ] **Шаг 1: Падающие тесты** (iPhone 13):
  - `a phone has the bottom bar and no sideways menu` — `#tabbar` видим, 5 вкладок; `#mast .nav` не видим; `scrollWidth === clientWidth`.
  - `the active tab follows the page` — на `#games` у вкладки `games` есть `aria-current="page"`; на `#lesson/saka-issyk` — у `learn`.
  - `the homework tab opens the teacher's homework when there is one` — у ученика класса с заданием ссылка вкладки `#homework/<id>`.
  - `the menu sheet has every section, the language and sign-in` — после нажатия «Мәзір» в листе есть ссылки `#people`, `#maps`, `#timeline`, `#worlds`, `#ask`, `#ent`, `#practice`, `#collection`, `#shop`, `#class` и `select` языка; переход по `#maps` закрывает лист.
  - `the language changes from the sheet` — выбрать `ru` → подпись вкладки `home` «Главная», лист закрыт.
  - `a computer keeps the top menu` — 1280×900: `#tabbar` не видим, `#mast .nav` видим; при смене ширины 390 → 1280 на одной странице то же.
- [ ] **Шаг 2:** `npm run build && node --test tests/mobile-ui.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Phone: bottom bar and the menu sheet».

### Task 2: Компактная шапка, кнопки 44 точки, подсказки

**Files:**
- Modify: `mobile.css`, `onboarding.js`
- Test: `tests/mobile-ui.test.mjs`

**Interfaces:**
- Consumes: задача 1 (`#tabbar [data-tab]`).

- [ ] **Шаг 1: Падающие тесты:**
  - `every page fits and its buttons are big enough` — для 360×640, 390×844, 768×1024 и страниц `home, lesson/saka-issyk, homework, shop, ent, class, collection, maps, path/history, section/history, people/all, game, practice, about, ask, timeline, videos, comics, games, checkpoint/history/ancient`: нет прокрутки вбок; на телефонных размерах все видимые элементы из списка Global Constraints имеют высоту ≥ 44 (допуск 0.5).
  - `the header is one thin line on a phone` — высота `#mast` ≤ 64.
  - `the panel never covers the last button` — на `#homework` после прокрутки до конца нижний край `#hw-check` выше верхнего края `#tabbar`.
  - `the first-visit guide points at the bottom bar on a phone` — запустить `SANA_ONBOARD.tour()`; цель первого шага — видимый элемент внутри `#tabbar`.
- [ ] **Шаг 2:** `npm run build && node --test tests/mobile-ui.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Phone: thin header, 44-point buttons, the guide on the bottom bar».

### Task 3: Проверка и выкладка

- [ ] **Шаг 1:** Независимая проверка всей ветки, исправления с тестами, `npm test`.
- [ ] **Шаг 2:** Выложить.
- [ ] **Шаг 3:** На живом сайте в размере iPhone: панель есть, лист открывается, ошибок страницы нет; снимки главной, урока и листа — пользователю.
