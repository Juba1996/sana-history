# Д/з от учителя — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** учитель задаёт классу д/з (1–3 урока + 5–20 вопросов ЕНТ, срок), ученики выполняют его на сайте, результат приходит учителю.

**Architecture:** задания хранятся на сервере в `hw:<CODE>` (`server/classes.mjs`), результаты — в записи ученика. Чистые функции (выбор вопросов, статус, отчёт учителю) — в `homework-core.js`. Ученик видит задание через `homework.js` (карточка и `#homework/<id>`), учитель — в кабинете класса (`class.js`).

**Tech Stack:** vanilla JS, Cloudflare Worker + KV, `node:test`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-19-teacher-homework-design.md`

## Global Constraints

- Задание: `{id (16 hex), lessons: [1..3 id], questions: [5..20 id], due: 'YYYY-MM-DD', created}`; не больше 30 на класс; срок — от сегодня до +60 дней по UTC+5 (`SANA_COIN_RULES.dayKey`).
- Id вопроса: `^(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3}$`; id урока — из `server/course-ids.mjs`.
- Результат ученика: `homework: {<id>: {first, t, score, total, wrong: [id], lessons: [id]}}`; `first` не меняется.
- «После срока»: `first` позже конца дня `due` по UTC+5.
- Ученик пишет только в свою запись своим токеном; задания создаёт и удаляет только владелец класса.
- Локально: кэш заданий `sana-auth-class-hw` (приватный), ответы `sana-class-homework-v1`, очередь отправки `sana-auth-class-hw-pending` (приватная).
- Монеты: всё задание выполнено → `earn('homework', сегодня)`; новых правил монет нет.
- Карточка: ближайшее по сроку невыполненное задание, не старше 30 дней после срока; иначе д/з от сайта.
- Защищённые файлы не меняются; `class.js`, `homework.js`, `homework-core.js`, `server/classes.mjs` можно менять. Тексты на трёх языках.

## Review Focus

1. **Ученик не в классе** — карточка и `#homework` работают как в 2а. Тест в задаче 3.
2. **Отправка не дошла** (нет сети, 503) — результат уходит при следующем показе, учитель его видит. Тест в задаче 3.
3. **Учитель удалил задание**, у ученика оно в кэше — карточка его больше не показывает после обновления списка, отправка 404 не ломает страницу. Тест в задаче 3.
4. **Чужой токен или чужой класс** — сервер отвечает 403/404, ничего не пишет. Тест в задаче 1.
5. **Уроки сделаны раньше, чем вопросы** (или наоборот) — статус учителя честный: «вопросы сделаны, уроки нет» / «сделал». Тест в задачах 2 и 4.

---

### Task 1: Сервер — задания и результаты

**Files:**
- Modify: `server/classes.mjs`
- Test: `tests/classes.test.mjs`

**Interfaces:**
- Produces (HTTP):
  - `POST /api/class/<CODE>/homework` (учитель) `{lessons, questions, due}` → 201 `{homework}`; 400 `invalid_request`; 409 `too_many_homework`.
  - `DELETE /api/class/<CODE>/homework/<id>` (учитель) → 200.
  - `GET /api/class/<CODE>` (учитель) → плюс `homework: [...]` новые сверху; у каждого ученика `homework: {...}`.
  - `POST /api/class/<CODE>/me` → плюс `homework: [...]`, `mine: {...}`.
  - `POST /api/class/<CODE>/homework/<id>/result` `{studentId, token, result: {score, total, wrong, lessons}}` → 200; 403 `not_member`; 404 нет задания; 400 — `total` ≠ числу вопросов, `score` вне `0..total`, `wrong`/`lessons` не из задания.
  - Удаление класса удаляет `hw:<CODE>`.
- Produces (export): `cleanHomework(body, today) → assignment | null`, `cleanHomeworkResult(result, assignment) → {score,total,wrong,lessons} | null`.

- [ ] **Шаг 1: Падающие тесты** в `tests/classes.test.mjs`:
  - `a teacher sets homework; it is validated` — 201 и запись в списке; 400 для: 0 или 4 урока, неизвестный урок, 4 или 21 вопрос, повтор вопроса, `mars-1`, срок вчера, срок +61 день; чужой учитель → 404; без входа → 401; 31-е задание → 409.
  - `students see homework and send their own result` — `/me` отдаёт `homework` и `mine`; результат с чужим токеном → 403; с неизвестным id задания → 404; `total` не равен числу вопросов → 400; `wrong` с вопросом не из задания → 400; верный → 200, у учителя `students[0].homework[id].score`; повторная отправка меняет `lessons` и `t`, но не `first`.
  - `deleting homework or the class removes it` — после DELETE задания его нет в `/me`; после удаления класса ключа `hw:<CODE>` нет.
- [ ] **Шаг 2:** `node --test tests/classes.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать в `server/classes.mjs`; `dayKey` взять из `import '../coin-rules.js'`, уроки — из `./course-ids.mjs`.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Teacher homework: server».

### Task 2: Чистые функции — вопросы, статус, отчёт

**Files:**
- Modify: `homework-core.js`
- Test: `tests/homework.test.mjs`

**Interfaces:**
- Produces в `SANA_HOMEWORK_CORE`:
  - `pickQuestions({lessons, count, unitOfLesson, entQuestions, rand}) → string[]` — эпохи уроков по `UNIT_ERA`; если ни одной — все эпохи; без повторов; `rand` — функция `() => [0,1)`.
  - `teacherItems(assignment) → [{key: 'ent:'+id, kind: 'ent', ref: id}]`.
  - `teacherStatus(assignment, answers, completed) → {lessonsDone, questionsDone, done, score, wrong}` — `score` — число ответов `true`, `wrong` — id вопросов с `false`.
  - `dueEnd(due) → ms` — конец дня срока по UTC+5.
  - `report(assignment, students) → {rows: [{id, name, state: 'done'|'questions'|'none', score, total, late}], done, missed: [{id, n}]}` — `state` по `mine.lessons` против `assignment.lessons`; `missed` — до 5, по убыванию.

- [ ] **Шаг 1: Падающие тесты** в `tests/homework.test.mjs`:
  - `teacher questions come from the eras of the chosen lessons` — уроки из `imperial` → все вопросы `colonial`, ровно `count`, без повторов; только культурный урок → вопросы из любых эпох.
  - `teacher status needs every lesson and every answer` — ответы есть, урок нет → `questionsDone && !done`; всё есть → `done`, `score`, `wrong`.
  - `the report shows who did it, late or not, and the most missed questions` — три ученика: сдал вовремя / сдал после срока / только вопросы / не начал → нужные `state` и `late`; `missed[0]` — самый частый.
  - `the due day ends at Kazakhstan midnight` — `dueEnd('2026-12-25') === Date.UTC(2026, 11, 24, 19)`.
- [ ] **Шаг 2:** `node --test tests/homework.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Teacher homework: questions, status and report».

### Task 3: Ученик — карточка, страница, отправка

**Files:**
- Modify: `class.js` (список заданий и очередь отправки), `homework.js` (карточка и `#homework/<id>`), `homework.css`
- Test: `tests/class-homework-ui.test.mjs`

**Interfaces:**
- Consumes: задачи 1–2.
- Produces:
  - `SANA_CLASS.homework() → {list, mine} | null` (кэш), `SANA_CLASS.refreshHomework() → Promise` (POST `/me`, обновляет кэш, событие `sana:classhomework`), `SANA_CLASS.sendHomework(id, result)` (очередь + отправка; 404 и 400 выбрасывают из очереди, 403 — как у результатов ЕНТ).
  - `homework.js`: если есть активное задание учителя — карточка «Мұғалімнің тапсырмасы · <дата> дейін» со ссылкой `#homework/<id>`; страница `#homework/<id>` — уроки и вопросы. Вопросы рисует тот же код, что в 2а (вынести в общую функцию). Отправка — когда отвечены все вопросы и ещё раз, когда пройдены все уроки (помнить, что отправлено, в `sana-class-homework-v1[id].sent`). Монеты — через уже готовый `pay`, флаг `paid` в той же записи.

- [ ] **Шаг 1: Падающие тесты** (Playwright, ученик с `sana-auth-class`, API класса подменено):
  - `a class student sees the teacher's homework instead of the site's` — карточка содержит «Мұғалімнің тапсырмасы» и ссылку `#homework/<id>`.
  - `answering sends the result to the teacher and pays 15` — уроки задания уже пройдены; 5 ответов → один POST `/homework/<id>/result` с `total: 5`, `lessons` = уроки задания; баланс 15; карточка после этого показывает д/з от сайта.
  - `a failed send is sent again later` — первый POST → 503, после перезагрузки POST уходит снова и успешно.
  - `homework removed by the teacher disappears` — `/me` больше не отдаёт задание → карточка показывает д/з от сайта; страница `#homework/<id>` без задания пишет «Тапсырма табылмады» и не падает.
  - `a student outside a class still gets the site homework` — без `sana-auth-class` карточка «Бүгінгі тапсырма», запросов к `/api/class` нет.
- [ ] **Шаг 2:** `npm run build && node --test tests/class-homework-ui.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать.
- [ ] **Шаг 4:** `npm test` → всё проходит, включая `homework-ui`.
- [ ] **Шаг 5:** Коммит «Teacher homework: the student's card and page».

### Task 4: Учитель — задать д/з и отчёт

**Files:**
- Modify: `class.js`, `class.css`
- Test: `tests/class-homework-ui.test.mjs`

**Interfaces:**
- Consumes: задачи 1–2 (`pickQuestions`, `report`).
- Produces: в `classView` блок `.cls-hw`: форма `.cls-hw-new` (три выбора урока `select[name=lesson]`, первый обязателен; `select[name=count]` 5/10/20; `input[type=date][name=due]`, по умолчанию +7 дней) и список заданий `.cls-hw-item` с отчётом и кнопкой `data-class-act="delete-hw"`.

- [ ] **Шаг 1: Падающие тесты:**
  - `a teacher sets homework from the class page` — выбрать урок, 10 вопросов, отправить → POST с `lessons: [id]`, 10 вопросами, `due`; список обновился.
  - `the teacher sees who did the homework` — отчёт: «1/3», строка «кеш тапсырды» у опоздавшего, самый частый неверный вопрос с правильным ответом.
  - `the teacher deletes homework` — после подтверждения DELETE `/homework/<id>`.
- [ ] **Шаг 2:** `npm run build && node --test tests/class-homework-ui.test.mjs` → FAIL.
- [ ] **Шаг 3:** Реализовать.
- [ ] **Шаг 4:** `npm test` → всё проходит.
- [ ] **Шаг 5:** Коммит «Teacher homework: setting it and the report».

### Task 5: Проверка и выкладка

- [ ] **Шаг 1:** Независимая проверка всей ветки, исправления с тестами, `npm test`.
- [ ] **Шаг 2:** Выложить командой из плана монет.
- [ ] **Шаг 3:** На живом сайте: главная и `#class` открываются без ошибок; `/api/class/AAAAAA/homework/x/result` без тела → 4xx, не 5xx.
