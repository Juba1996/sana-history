# Монеты учителя и ИИ-помощники — план работ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Проверенный учитель тратит 200 недельных монет на три ИИ-помощника по тексту нашего урока: ҚМЖ, упрощённый текст, 10 вопросов.

**Architecture:** Общий `teacher-ai-core.js` (кошелёк учителя, цены, проверка ответов ИИ). Сервер: отметка учителя в `server/users.mjs`,
кошелёк в том же `CoinVault` (экземпляр `teacher:<sub>`), обработчик `server/teacher-ai.mjs` (Gemini через функции из `server/gemini.mjs`).
Страница `teacher-ai.js` (`#teacher-ai`), кнопка у админа в `admin.js`.

**Tech Stack:** обычный JS, Cloudflare Worker + Durable Object + KV, Gemini Interactions API, `node --test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-20-teacher-ai-design.md`

## Global Constraints

- Цены: ҚМЖ 20, упрощённый текст 10, вопросы 15; 200 монет в неделю (с понедельника, UTC+5), без накопления.
- В запрос к ИИ — только наш текст урока и наши правила; от учителя — только `tool`, `lesson`, `language` (kk|ru), `id`.
- Монеты возвращаются при любой ошибке после списания; один `id` списывается один раз.
- Ключ ИИ только в секрете `GEMINI_API_KEY`; без него `configured:false`, кнопки выключены.
- Ответ ИИ показывается только как текст (через `textContent`/экранирование).
- Отметку учителя ставит только админ (`ADMIN_EMAILS`).
- Тексты страницы kk/ru/en.

## Review Focus

1. Ответ ИИ в обёртке ```json … ``` или с лишним текстом вокруг → разбирается; мусор → возврат монет, понятное сообщение.
2. Неделя сменилась между списанием и возвратом → баланс не больше 200.
3. Учитель снят с отметки, а страница открыта → запрос отказан 403, монеты не списаны.
4. Двойное нажатие → кнопки выключены на время запроса; повтор того же `id` сервер не списывает.
5. Телефон 390 px: страница без горизонтальной прокрутки; длинный план переносится.

---

### Task 1: общее ядро и тексты уроков для сервера

**Files:** Create `teacher-ai-core.js`, `tests/teacher-ai-core.test.mjs`; Modify `scripts/build.mjs` (пишет `server/lesson-text.mjs`), `.gitignore`? (нет — файл коммитится, как `course-ids.mjs`).

**Produces (`globalThis.SANA_TEACHER_AI`, frozen):**
- `TOOLS = {plan: 20, simple: 10, quiz: 15}`, `WEEKLY = 200`, `LANGS = ['kk','ru']`.
- `weekKey(now)` → дата понедельника `YYYY-MM-DD` по времени Казахстана.
- `current(wallet, now)` → `{week, balance, done:[]}`; новая неделя → `balance: 200`.
- `spend(wallet, {tool, id}, now)` → `{ok, wallet}` | `{ok:false, error: 'invalid_request'|'duplicate'|'not_enough'}`.
- `refund(wallet, {tool, id}, now)` → `{ok, wallet}`; только для `id` из `done`, баланс не выше 200; `id` убирается из `done`.
- `parse(text)` → объект из ответа ИИ (снимает ```json-обёртку, берёт от первой `{` до последней `}`) или `null`.
- `clean.plan(o)` → `{goals[1-6], criteria[1-8], stages[{name, minutes 1-45, teacher, students}] 3-8, questions[2-10], homework}` | `null`;
  `clean.simple(o)` → `{title, paragraphs[2-12], words[{word, meaning}] 0-12}` | `null`; `clean.quiz(o)` → `{questions: 10 × {q, options[4], answer 0-3, explain}}` | `null`.
  Строки обрезаются (trim), пустые → `null`; строка длиннее 1200 знаков → `null`; лишние поля отбрасываются.
- `server/lesson-text.mjs`: `export const lessonText = {id: {title, summary, paragraphs}}` для всех уроков курса.

- [ ] Тесты: неделя (вс 23:59 и пн 00:00 по UTC+5), новая неделя → 200 без накопления, списание/нехватка/повтор, возврат (с переходом недели — не выше 200; чужой id — отказ),
  `parse` с обёрткой и мусором, `clean.*` на хороших и плохих данных (9 вопросов, 3 варианта, answer 4, HTML в строке остаётся строкой), `lessonText` содержит `saukele` с абзацами.
- [ ] RED → реализация → GREEN → commit.

### Task 2: сервер

**Files:** Create `server/teacher-ai.mjs`, `tests/teacher-ai.test.mjs`; Modify `server/users.mjs` (отметка), `server/coins.mjs` (действия `teacher/view|spend|refund`, ключ `teacher`), `server/gemini.mjs` (экспорт `ENDPOINT`, `modelName`, `responseText`, `configured`), `server/worker.mjs` (маршрут `/api/teacher-ai`).

**Interfaces:**
- `POST /api/admin/users/<id>/teacher {verified: boolean}` → `{ok, teacher}`; админ (и для себя). Список: поле `teacher: boolean`.
- `GET /api/teacher-ai` → `{verified, configured, balance, week, costs}` (401 без входа).
- `POST /api/teacher-ai {tool, lesson, language, id}` → `{tool, lesson, language, result, balance}`; ошибки: 401 signed_out, 403 forbidden (чужой сайт) / not_teacher,
  400 invalid_request, 503 not_configured, 429 rate_limited, 409 not_enough|duplicate, 502 provider_unavailable|bad_answer (монеты возвращены), 504 request_timeout.
- `createTeacherAiHandler({fetchImpl, timeoutMs})` для тестов; `handleTeacherAi` по умолчанию.

- [ ] Тесты (поддельные KV, DO, Gemini): отметка ставится/снимается только админом и видна в списке; 401/403/400/503; успех → результат по схеме, баланс 180,
  в запрос ушёл текст урока и нет полей от клиента кроме разрешённых; плохой ответ ИИ → 502 и баланс 200; ошибка сети → баланс 200; повтор `id` → 409 без второго вызова ИИ; 11 ҚМЖ подряд → 409 not_enough на 11-м.
- [ ] RED → реализация → GREEN → commit.

### Task 3: страница учителя и кнопка админа

**Files:** Create `teacher-ai.js`, `teacher-ai.css`, `tests/teacher-ai-ui.test.mjs`; Modify `index.html`, `admin.js`, `class.js` (кнопка «ИИ көмекші» в кабинете), `app.js` (пункт меню).

**DOM:** `.tai-page`, `.tai-wallet`, `.tai-note` (нет ключа / не учитель / не вошёл), `#tai-lesson` (select), `#tai-lang`, `button[data-tool]` (с ценой), `.tai-result` (`.tai-ai-mark`, `.tai-copy`, `.tai-print`), `.tai-status`, `.tai-recent`; у админа `button[data-do="teacher"]`.
Последние 10 результатов — `localStorage['sana-teacher-ai-v1']`.

- [ ] Тесты (Playwright, API подменён): без ключа — кнопки выключены и надпись; не учитель — объяснение; учитель → ҚМЖ: план показан, пометка ИИ, баланс 180, результат в «Соңғылар»;
  ответ с `<img onerror>` в тексте показан как текст; ошибка 502 → сообщение «монеталар қайтарылды»; телефон 390 без прокрутки; у админа кнопка «Мұғалім ✓» шлёт `{verified:true}`.
- [ ] RED → реализация → GREEN → commit.

### Task 4: полная проверка и выкладка

- [ ] `npm test`, `node locales/inventory.mjs --check`, `npx wrangler deploy --dry-run`; скриншоты; самопроверка; push; проверка живого сайта (`/api/teacher-ai` → 401, страница без ошибок); отчёт с инструкцией по ключу.
