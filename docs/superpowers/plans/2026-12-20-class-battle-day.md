# Class battle, part 1: the daily battle — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A teacher sets a «Күн сайысы» (5/10/15 UNT questions from chosen eras, due today or tomorrow); class members play it once on their phone, 20 s a question; the server scores it; everyone in the class sees the table.

**Architecture:** `battle-core.js` (no network, shared by browser, server and tests) picks questions and option orders, scores answers and ranks players. `server/classes.mjs` stores battles in KV `daybattle:<CODE>` and each student's answers in their own `member:` record. `battle.js` draws the teacher section on the class page, the student banner, the play screen `#battle/day/<id>` and the table.

**Tech Stack:** vanilla JS, Cloudflare Worker + KV, node:test, Playwright.

**Spec:** docs/superpowers/specs/2026-12-20-class-battle-design.md (part Б; the live part А gets its own plan after this one ships)

## Global Constraints

- Questions only from `SANA_ENT_DATA.QUESTIONS` (4 options, right answer `a[0]`), ids `^(ancient|medieval|khanate|colonial|soviet|independent)-\d{1,3}$`.
- Counts 5, 10 or 15; due = today or tomorrow, Kazakhstan day (`SANA_COIN_RULES.dayKey`); at most 30 battles a class.
- 20 seconds a question; each `sec` 0–20; a student answers a battle once.
- Rank: more right first, then less total time (`sec` of all answers), then name.
- Wrong answers go to `sana-ent-mistakes` (`{id: count}`), right ones are removed from it.
- Coins: `SANA_COINS.earn('game', 'battle-day')`; add `'battle-day'` and `'battle-live'` to `GAMES` in coin-rules.js.
- Texts in kk/ru/en; nothing in protected files (only index.html is protected; it may change for script/style tags).

## Review Focus

- A student who opens the battle after its due day: sees the table, cannot play.
- A student who closes the tab mid-battle: on return the battle starts again from question 1 (nothing was sent), the timer is fresh — accepted.
- Two tabs sending answers at once: the second gets 409, the first result stays.
- The teacher deletes a battle a student is playing: the send gets 404, the student sees «сайыс өшірілді».
- A class with 0 students: the teacher sees an empty table, no errors.

---

### Task 1: battle-core.js

**Files:** Create `battle-core.js`, `tests/battle-core.test.mjs`; modify `coin-rules.js`, `tests/coin-rules.test.mjs`.

**Interfaces — produces `globalThis.SANA_BATTLE_CORE`:**
- `pick({eras: string[], count: number, bank: {id, era}[], rand}) -> {id, order: number[4]}[]` — distinct ids from the chosen eras (all eras when `eras` is empty), `order` a permutation of 0..3 (position k shows option `order[k]`); fewer than `count` when the eras hold fewer.
- `rightAt(order) -> number` — the position of option 0.
- `score(questions, answers: {choice, sec}[]) -> {score, total, sec, wrong: id[]}` or `null` when the answers are not one per question, `choice` not an integer −1..3 (−1 = no answer), `sec` not a number 0..20.
- `rank(rows: {name, score, sec}[]) -> rows sorted, each with `place`` (equal score and sec share a place).
- `hardest(questions, results: {wrong: id[]}[], players) -> {id, wrong}[]` — questions that fewer than half answered right, most wrong first.
- `ERAS` — the six era ids.

- [ ] Tests: pick (distinct, eras respected, permutation, count capped), rightAt, score (right/wrong/no answer, rejects 9 answers for 10 questions, sec 21, choice 4), rank (ties by sec, shared place), hardest; coin-rules accepts `game:battle-day`.
- [ ] Run → FAIL; implement; run → PASS; commit.

### Task 2: server

**Files:** Modify `server/classes.mjs`, `tests/classes.test.mjs`.

**Interfaces:**
- Teacher `POST /api/class/<C>/daybattle` `{questions: [{id, order}], due}` → 201 `{daybattle: {id, questions, due, created}}`; checks: 5/10/15 distinct valid ids, each order a permutation of 0..3, due today or tomorrow; 409 over 30.
- Teacher `DELETE /api/class/<C>/daybattle/<id>`.
- Teacher `GET /api/class/<C>` adds `daybattles` (newest first); `publicMember` adds `battles`.
- Student `me` adds `daybattles` and `battles` (own results).
- Student `POST /api/class/<C>/daybattle/<id>/answers` `{studentId, token, answers}` → `{result: {score, total, sec, wrong}}`; 409 if already answered; 410 after the due day; 404 unknown; 400 invalid (via `SANA_BATTLE_CORE.score`). Stored in `member.battles[id] = {score, total, sec, wrong, t}`.
- Student `POST /api/class/<C>/daybattle/<id>/table` `{studentId, token}` → `{rows: [{name, score, total, sec, place, me}]}` from `rank`; only players who answered.
- Class deletion also deletes `daybattle:<C>`.

- [ ] Tests: teacher-only create/delete; invalid bodies 400; student plays once (second 409); late 410; scores computed by the server (a body claiming score is ignored); table ranks and marks `me`; another class's token 403.
- [ ] Run → FAIL; implement; run → PASS; commit.

### Task 3: browser

**Files:** Create `battle.js`, `battle.css`, `tests/battle-ui.test.mjs`; modify `class.js` (export `member`, `api`; class view adds `SANA_BATTLE.teacherSection`; `me` keeps `daybattles`/`battles` in its cache), `homework.js` (home card shows `SANA_BATTLE.banner()`), `index.html` (scripts after class.js: `battle-core.js`, `battle.js`; style `battle.css`).

**Interfaces:** `window.SANA_BATTLE = {teacherSection(c, students, list), bindTeacher(out, code), banner(), open: route}`; route `#battle/day/<id>` registered with `P.register('battle', …)`.

- Teacher section «Күн сайысы»: era checkboxes (none = all), count 5/10/15, due today/tomorrow, button «Сайысты бастау»; list of battles: due, played n/N, table (place, name, right, time), hardest questions with the right answer, delete button.
- Student banner (home card and the class panel on #ent): for each open battle not yet played «Күн сайысы · 10 сұрақ · бүгін 23:59 дейін» + «Ойнау»; a played one shows «Орның: 3 / 18» + «Кесте».
- Play screen: «Сұрақ 3 / 10», 20-second bar, the question and 4 buttons ▲◆●■ in the battle's order, the text in the site language; no answer at 0 → choice −1. After the last: sending…, then result (right n/N, place) and the table; coins; mistakes.
- Errors: offline → «Нәтиже жіберілмеді» + «Қайталау» (answers kept in memory for the retry); 409 → the table; 404 → «сайыс өшірілді»; 410 → «мерзімі өтті» + table.

- [ ] Playwright tests (API mocked with `page.route`, the mock uses battle-core to score): teacher creates a battle (request body checked); student banner → play 10 questions (clicks + one timeout) → result and table; wrong ids land in `sana-ent-mistakes`; the coin request `game/battle-day`; a played battle shows the place; late battle shows the table only; phone 390×844 nothing sticks out.
- [ ] Run → FAIL; implement; run → PASS; full `npm test`; commit; push; live check.
