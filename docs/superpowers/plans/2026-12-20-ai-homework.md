# AI-question homework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A checked teacher sets the AI's «10 жаңа сұрақ» (after removing or fixing some) to a class as homework.

**Architecture:** The homework record carries the teacher's questions (`custom`, `lang`); homework-core.js gets a
key per question kind; homework.js asks custom questions; class.js reports them; teacher-ai.js gets the «Сыныпқа беру» form.

**Tech Stack:** vanilla JS (defer scripts), Cloudflare Worker + KV, node:test, Playwright.

**Spec:** docs/superpowers/specs/2026-12-20-ai-homework-design.md

## Global Constraints
- Every text from the teacher or AI is shown through `esc()`.
- Texts in kk/ru/en via `pick`.
- Protected files (preservation/original-files.json) untouched.

## Review Focus
- An unchecked teacher posting `custom` → 403, nothing stored.
- HTML in a teacher's question shows as text on the student page.
- A result for custom homework with wrong ids outside `questions` → refused (existing cleanHomeworkResult).
- Unticking below 5 → the form refuses before sending.
- Old ЕНТ homework keeps working (keys `ent:`).

### Task 1: Server — custom questions in homework
**Files:** server/classes.mjs, tests/classes.test.mjs
- Test: `cleanHomework` accepts `{lessons, custom (5–10 valid), lang:'kk', due}` → record with `questions` t1..tN,
  `custom` cleaned, `lang`; refuses 4 or 11 questions, answer 4, two equal options, 401-char question, lang 'en',
  both `questions` and `custom` given.
- Test: POST /api/class/CODE/homework with `custom` from a teacher not checked → 403 `not_teacher`; checked → 201;
  a student result `{score, total, wrong:['t2']}` is accepted.
- Implement: `cleanCustom(list)`; `cleanHomework(body, now)` branches; route reads up to 24 KiB and calls `isTeacher`.

### Task 2: Student and teacher pages — custom questions
**Files:** homework-core.js, homework.js, class.js, tests/homework.test.mjs, tests/class-homework-ui.test.mjs
- Test (core): `teacherItems(hw)` for custom gives `{key:'ai:t1', kind:'custom', ref:'t1', q}`; `teacherStatus` counts `ai:` answers.
- Test (UI): a student opens custom homework, sees the teacher's question (an `<img onerror>` in it stays text),
  answers all, the result POST has `total`, `wrong` ids `t…`; the teacher's report lists the missed custom question text
  and «ИИ сұрақтары».
- Implement: `keyOf(hw, id)`; homework.js `question()` for `custom` (seeded option order, `from` «Мұғалім»),
  line 156 count by key; class.js missed lookup in `hw.custom`, the tag.

### Task 3: «Сыныпқа беру» on #teacher-ai
**Files:** teacher-ai.js, teacher-ai.css, tests/teacher-ai-ui.test.mjs
- Test: on a quiz result `.tai-assign` opens `.tai-hw`; classes from GET /api/class; untick one, fix question 1 text
  and its right option via `.tai-fix`; submit → POST /api/class/CODE/homework body has 9 custom, fixed text, `lang`, `lessons:[lesson]`;
  success line names the class; unticking to 4 shows a message and sends nothing; no classes → link to #class.
- Implement the form; edits live in the open form only.

### Task 4: Check and ship
`npm test`, `node locales/inventory.mjs --check`, `npx wrangler deploy --dry-run`, phone screenshots, push to main, live check.
