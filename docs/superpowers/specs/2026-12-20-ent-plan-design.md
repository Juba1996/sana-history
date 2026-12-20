# Personal ЕНТ plan (SANA Плюс) — design

## Why
The paid «Плюс» needs a reason to pay. The owner chose a personal plan for the «History of Kazakhstan» block of the
ЕНТ that adapts every week (variant А): a student sees what to do today and watches the score grow.

## What the student sees — page «ҰБТ жоспары» (#ent-plan)
- **Without Plus** (or signed out): what the plan is, a sample day, a link to #plus. Mock tests and everything else stay free.
- **Start**: exam date (from 7 days to a year ahead) and 20 / 40 / 60 minutes a day → «Жоспарды бастау».
- **First the diagnostic**: if there is no mock test in the last 7 days, today's only task is the mock test (#ent/test).
- **A study day** (days 1–6 of each plan week) is given to one period (era) and has three steps, each ticked:
  1. a lesson of that era — the «Терең» version when there is one («Оқыдым» to tick it);
  2. questions of that era in the page — own mistakes first (5 / 10 / 15 by the minutes);
  3. dates of that era, least known first (5 / 5 / 10).
- **Day 7**: the weekly mock test. Each new plan week is planned again from the newest results.
- **Always on the page**: days left to the exam; mock scores since the start, one bar per test;
  six era bars, green ≥ 75 %, yellow ≥ 50 %, red below; this week's days with their eras.

## How it adapts (builder's calls, marked)
- Accuracy per era = (right + 1) / (asked + 2) over the last 3 mock tests plus the plan's own answers of the last 14 days. *(my call)*
- Need per era = (1 − accuracy + 0.1) × the era's share of the real test (2, 3, 5, 4, 4, 2 of 20). The six study days go
  to eras by largest remainder of need; weakest first in the week; one era at most 3 days. *(my call)*
- A week's schedule is stored when the week starts and does not move inside the week. *(my call)*
- Answers in the plan feed the same mistakes notebook and the same dates memory as the ЕНТ mode.
- Missed days are not carried over: each calendar day shows its own tasks. *(my call)*
- Plan data lives in localStorage `sana-ent-plan-v1`, so it follows the account like other progress.
- The Plus check is in the page (SANA_AUTH.user.plus): the material itself is free anyway. *(my call)*

## Not now
Changing the plan by hand, reminders, a plan for the teacher's class, more questions in the bank (158 now — they repeat).

## Approaches
1. **Weekly adaptive plan over the existing ЕНТ bank, dates and «Терең» lessons (chosen).**
2. A fixed calendar by exam date — simpler, the same for everyone; rejected by the owner.
3. An AI-written plan — costs per student and is hard to check; not needed for this.
