# Class battle, part 2: the live battle — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A teacher runs a Kahoot-like battle in class: the board shows the question, class members answer from their phones at the same time, the server times and scores every answer, a top-5 after each question and a podium at the end.

**Architecture:** The rules of the live game are pure functions in `battle-core.js` (`SANA_BATTLE_CORE.live`), shared by the server, the browser test's fake server and the unit tests. A Durable Object `ClassBattle` (one per class, WebSocket hibernation) is a thin shell over them: it keeps the state in its storage, sends each socket its own view, times questions with an alarm. `server/classes.mjs` checks who connects (teacher by Google session, student by a one-time ticket). `battle-live.js` draws the board (`#classbattle/host/<CODE>`) and the phone (`#classbattle/live/<CODE>`).

**Tech Stack:** vanilla JS, Cloudflare Worker + Durable Objects (WebSocket hibernation, alarms) + KV, node:test, Playwright (`page.routeWebSocket`), qrcode-generator 2.0.4 (MIT, vendored).

**Spec:** docs/superpowers/specs/2026-12-20-class-battle-design.md (part А)

## Global Constraints

- Questions: 5, 10 or 15 distinct UNT ids `^(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3}$`, each with `order` a permutation of 0..3; the right position is `order.indexOf(0)`. The teacher's browser picks them (`pick`), the server checks them.
- 20 seconds a question by the server clock; an answer is accepted up to 1 s after the deadline (network); the alarm reveals at deadline + 1 s.
- Points for a right answer: `round(1000 × (1 − t/20/2))`, t = seconds from showing to answering, capped at 20 → 1000…500. Wrong or none: 0. Tie: less total time of right answers is higher.
- The right position is never in a message before the reveal.
- Only the class's teacher (Google session, `cls.owner === user.sub`, same origin) hosts; a student connects only with a one-time ticket (32 random bytes, 60 s) got by `POST /api/class/<C>/battle/ticket` with `{studentId, token}`; tokens never go in a socket address.
- At most 80 players; a kicked student cannot come back to this battle (stays in the class).
- The next question is opened by the teacher; the teacher can also reveal early.
- One hour without activity, or «Аяқтау», ends the battle and clears the DO storage. A finished battle (final) is kept in KV `battle:<C>`, last 20.
- Wrong answers go to `sana-ent-mistakes` at each reveal (right ones removed); coins `SANA_COINS.earn('game', 'battle-live')` once per round at the final.
- Texts in kk/ru/en; colours and shapes ▲◆●■ as in the daily battle; nothing in protected files except script/style tags in index.html.
- `wrangler.jsonc`: binding `BATTLES` → `ClassBattle` at the top level and in `env.site`; migration `{tag: "v2", new_sqlite_classes: ["ClassBattle"]}`.

## Review Focus

- A phone that sleeps mid-question and comes back: it gets a new ticket, reconnects, keeps its score and its answer to the current question.
- The same student in two tabs: the older socket is closed (4002), only one answer per question.
- The teacher's tab closed and reopened: the board shows the current phase; the game went on.
- A student whose saved class is another class opens the QR link: sees the join form for this class.
- The battle is not open yet when a student comes: «мұғалім әлі ашқан жоқ», the phone retries every 5 s by itself.

---

### Task 1: the live rules in battle-core.js

**Files:** Modify `battle-core.js`, `tests/battle-core.test.mjs`.

**Interfaces — produces `SANA_BATTLE_CORE.live` and `SANA_BATTLE_CORE.validQuestions`:**
- `validQuestions(qs) -> boolean` — the rules above (sizes 5/10/15, ids, unique, permutations).
- `live.create(code) -> state` `{code, phase: 'lobby', round: 0, k: -1, questions: [], shown: 0, deadline: 0, players: [], kicked: []}`.
- `live.join(s, {id, name}) -> 'ok'|'kicked'|'full'` — an existing id keeps its score (name updated); new players `{id, name, score: 0, time: 0, answers: []}`.
- `live.start(s, questions, now) -> boolean` — only in lobby/final with valid questions; resets every player's score/time/answers, `round++`, opens question 0.
- `live.answer(s, id, {k, choice}, now) -> 'ok'|'closed'|'stale'|'answered'|'unknown'|'late'|'invalid'`; stores `answers[k] = {choice, ms, points}`, right adds points and `ms` to `score`/`time`.
- `live.points(ms) -> number`; `live.allAnswered(s) -> boolean`.
- `live.reveal(s)` — phase reveal; players without an answer get `{choice: -1, ms: 20000, points: 0}`.
- `live.next(s, now)` — next question, or phase final after the last.
- `live.kick(s, id)`; `live.table(s) -> [{id, name, score, right, sec, place}]` (via `rank`, `sec` = time of right answers in seconds); `live.hardest(s) -> [{id, wrong, n}]` (wrong·2 > n among players with an answer).
- `live.view(s, who, now) -> message` with `who = {role: 'host'} | {role: 'player', id}`:
  `{type: 'state', phase, round, k, total, players, answered, q: {id, order} | null, left}`;
  reveal adds `right, counts[4], top` (5 rows); final adds `top` (3 rows) and, for the host, `rows` and `hardest`;
  the host always gets `list: [{id, name, score}]`; a player gets `me: {name, score, right, place, of, choice, points}`.

- [ ] Tests: validQuestions; join (kicked/full/rejoin keeps score); start resets; answer (points at 0 s = 1000, 20 s = 500; second answer 'answered'; old k 'stale'; after deadline+1 s 'late'; lobby 'closed'); reveal fills −1 and counts; next → final; table ties by time; hardest; **view never has `right` during a question**, host list, player `me`.
- [ ] Run → FAIL; implement; run → PASS; commit.

### Task 2: the server

**Files:** Create `server/battle-live.mjs`, `tests/battle-live.test.mjs`; modify `server/classes.mjs`, `server/worker.mjs` (export `ClassBattle`), `wrangler.jsonc`, `tests/classes.test.mjs` if needed.

**Interfaces:**
- `class ClassBattle {constructor(ctx, env)}` with `fetch` (internal `https://battle/…`): `POST /ticket {code, id, name}` → `{ticket}` (404 `no_battle` when no lobby, 403 `kicked`); `GET /status` → `{phase|null}`; `GET /connect?code=&host=1` or `?code=&ticket=` → 101 with a socket.
  Testable pieces: `admit(params, now) -> {who} | {error, status}`, `accept(ws, who)`, `webSocketMessage(ws, text)`, `webSocketClose(ws)`, `alarm()`. All of them run one at a time (a queue, as in `CoinVault`).
- Host messages `{t: 'start', questions}`, `{t: 'next'}` (question → reveal, reveal → next/final), `{t: 'kick', id}`, `{t: 'end'}`; player `{t: 'answer', k, choice}`; `'ping'` is answered `'pong'` by the auto-response. Messages over 4096 chars are ignored.
- To each socket after a change: `live.view(...)`; `{type: 'ended'}` then close 1000; kicked → `{type: 'kicked'}`, close 4001; replaced → close 4002.
- On entering final: KV `battle:<C>` += `{id, t, total, players, rows: [{name, score, right}], hardest}` (last 20).
- `classes.mjs`: student `POST /api/class/<C>/battle/ticket`; `GET /api/class/<C>/battle/live` (426 without `Upgrade: websocket`, 403 when the Origin is not the site, ticket → student, else the teacher check → host); `me` adds `live: boolean` (DO status; false when the binding is missing or fails); teacher `GET` adds `livebattles` (newest first); class delete removes `battle:<C>`. 503 `not_configured` without `env.BATTLES`.

- [ ] Tests (fake storage/sockets/KV): host start → players get the question without `right`; answer twice → one; all answered → reveal; alarm after the deadline → reveal; ticket one-time and 60 s; kicked cannot get a ticket; reconnect keeps score; end clears storage and closes sockets; final writes `battle:<C>`; Worker: ticket needs the member token; host needs the owner and same origin; non-upgrade 426; `me.live`.
- [ ] Run → FAIL; implement; run → PASS; `npx wrangler deploy --dry-run` passes; commit.

### Task 3: the browser

**Files:** Create `battle-live.js`, `vendor/qrcode-generator.js`, `vendor/qrcode-generator-LICENSE.txt`, `tests/battle-live-ui.test.mjs`; modify `battle.js` (routes `host`/`live`, the live banner, the teacher block «Тірі сайыс» with history), `battle.css`, `class.js` (keep `live` from `me`; pass `data.livebattles`), `index.html` (script `battle-live.js`).

**Interfaces:** `window.SANA_BATTLE_LIVE = {host(code, box) -> dispose, play(code, box) -> dispose}`.

- Board: settings (eras, 5/10/15) + big code + QR (`location.origin + '/#classbattle/live/<C>'`, the QR script loaded only here) + players with × + «Бастау»; question: text, 4 coloured options, timer, «жауап берді n / N», «Жауапты көрсету»; reveal: counts, the right option, `x`, top-5, «Келесі» / «Нәтиже»; final: podium, table, hardest with the lesson link, «Тағы бір», «Аяқтау».
- Phone: join form when not in this class; waiting (retry the ticket every 5 s when `no_battle`); question text + 4 buttons → «Жауап қабылданды»; reveal «Дұрыс! +870» / «Қате» + the right answer, place; final: place of N, points, right count, link to the UNT notebook; reconnect after 1.5 s on an unexpected close; kicked/ended messages.
- [ ] Playwright with `page.routeWebSocket` (the fake server uses `SANA_BATTLE_CORE.live`): board lobby → start sends 10 valid questions → question shows, no answer marked → reveal shows counts and top → final podium; phone: answer → «қабылданды» → reveal «Дұрыс» with points → mistakes notebook updated → final with coins `battle-live`; not a member → join form; `no_battle` → waiting; phone 390×844 nothing sticks out.
- [ ] Run → FAIL; implement; run → PASS; full `npm test`; commit.

### Task 4: a real run and the deploy

- [ ] `wrangler dev` locally (if it starts offline): teacher socket + two student sockets through the real Worker and Durable Object, one round to the final.
- [ ] Push; live check: `/api/class/XXXXXX/battle/live` answers 404/426 as expected, the site has no console errors; screenshots; report.
