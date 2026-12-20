# Homework with the teacher's AI questions — design

## Why
A checked teacher already makes «10 жаңа сұрақ» with the AI helper (#teacher-ai), but can only copy or print them.
The owner wants the teacher to set them to a class as homework: students answer on the site, the result goes to the
teacher by itself, exactly like homework with ЕНТ questions today.

## What the teacher sees (approved: variant Б — remove and fix)
- Under a «10 жаңа сұрақ» result on #teacher-ai: a button **«Сыныпқа беру»**.
- It opens a form in the result: the teacher's class (select), the due date (default today + 7, from today to +60),
  and the questions, all ticked. A question can be unticked (at least 5 stay) or fixed with **«Түзету»**:
  question text, the four options, which option is right, the explanation.
- «Тапсырма беру» sends it. The form stays open so the same set can go to another class too.
- No class yet → a line «Алдымен сынып ашыңыз» with a link to #class.
- Giving to a class costs no teacher coins (the coins were spent making the questions).

## What the student sees
The usual homework from the teacher (homework.js, `#homework/<id>`): the lesson, then the questions, one by one,
in the language the teacher made them in (kk or ru). The source line says «Мұғалім» instead of «ҰБТ».
The result goes to the teacher; 15 Sana-coins as today. AI questions do not go into the student's ЕНТ mistake notebook.

## What the teacher gets back
The same homework report in the class: who did it, scores, late marks. «Жиі қате жіберілген сұрақтар» shows the
text of the teacher's question and its right option. The item is marked «ИИ сұрақтары».

## Data and rules (builder's calls, marked)
- Homework record gains `custom: [{q, options[4], answer 0–3, explain}]` and `lang: 'kk'|'ru'`;
  `questions` becomes `['t1', …, 'tN']`, the ids of those custom questions. Older records are unchanged.
- Server (server/classes.mjs `cleanHomework`): with `custom`, 5–10 questions, question 1–400 characters,
  options 1–200 and all different, explanation 0–600; control characters removed, spaces folded, text trimmed.
  `lessons` 1–3 as today. *(my call)*
- Only a checked teacher (`isTeacher`, server/users.mjs) may send `custom` questions — otherwise 403 `not_teacher`.
  Free text to children stays with teachers the admin has checked. *(my call)*
- Grading stays in the student's browser, as for ЕНТ questions; the right answer travels with the homework,
  as the ЕНТ bank already does. *(my call — same trust as today)*
- Student answers are kept under keys `ai:<id>` (ЕНТ ones stay `ent:<id>`).

## Not now
Mixing ЕНТ and AI questions in one homework; saving the teacher's fixes back into the saved AI result;
questions in all three languages.

## Approaches considered
1. **Questions stored in the homework record (chosen).** One KV write, students already load the homework list.
2. A separate «question sets» store referenced by id — more moving parts, nothing gained at this size.
3. Sending the questions to students through the AI result id — the AI results live only in the teacher's browser.
