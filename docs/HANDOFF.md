# SANA History — notes for picking the work back up

Read this first in a new session. The project is a hackathon entry; the defense is on 12 December 2026.

## Where things live
- Site: https://sana-history.ironman010112212.workers.dev/ (Cloudflare Workers, built from Git).
- Cloudflare builds the **`feature/multilingual-learning`** branch (`npm run build`, then
  `npx wrangler deploy --env site`). Keep `main`, `claude/defense-prep` and
  `feature/multilingual-learning` identical: push one commit to all three.
- Check a deploy: `gh api repos/Juba1996/sana-history/commits/<sha>/check-runs`
  ("Workers Builds: sana-history" and "verify" must succeed).
- Before pushing: `npm test` (runs the build). If a locale catalogue changed, run
  `node locales/inventory.mjs` to refresh `locales/coverage.json`.
  `tests/preservation.test.mjs` guards the original files: new behaviour goes into new files.

## What is on the site
- Three languages (kk/ru/en): `i18n.js`, `locales/`. Extra rows: `locales/worlds.js`.
- Lessons, maps, AI interview with the user's own Gemini key (stored only in the browser, never synced).
- 3D cities including Sauran; comics kept in the browser (IndexedDB).
- Videos (`videos.js`, `assets/video/`): Tomiris, Kerey & Zhanibek, Kenesary, with ru/en copies
  that switch with the language. How they were made: `tools/video-translate/`.
- About page extras (`about-extra.js`): target audience, survey results (54 students, 10–11 December 2026,
  link to the Google Form), "how the project lives", and `TEAM`: Шәкен Санжар (founder, captain, lead speaker),
  Мейрамбек Зере (creative strategist, co-speaker), Қайрлы Жубаныш (academic mentor), Тулемисова Айдана
  (co-founder, creative strategist), Сакіш Әлихан (technical lead, lead developer).
- UNT mode `#ent` (`ent.js`, `ent-data.js`, `ent.css`, nav item «ҰБТ»): a 20-question mock test of the
  compulsory History of Kazakhstan block with a review of mistakes and results by period, and a trainer
  for 55 key dates. 157 questions written by the team (not official НЦТ tasks): 48 original ones plus 109 added on 11 December 2026,
  which the academic mentor should still check (list: docs/ent-bank-review.md). Results in localStorage
  `sana-ent-results` / `sana-ent-dates`, synced with Google sign-in.
- Mistake reviews: in the UNT test each mistake shows the correct answer, why, related dates, all options
  compared, a link to the lesson or person and an AI explanation (`explain.js`, the student's own Gemini key);
  «redo the mistakes» and a mistakes notebook (`sana-ent-mistakes`). End-of-lesson tasks and level tests get a
  review on each wrong answer and a list of mistakes on the finish screen (`lesson-review.js`, hooked from
  `app.js`; `journey.js` is untouched).
- Teacher and student mode (`class.js`, `server/classes.mjs`, tests in `tests/classes.test.mjs`): a teacher signs
  in with Google, creates a class and gets a 6-character code (`#class`, `#class/CODE`); students join on the UNT
  page with the code and a name, no account needed. Mock-test results go to the teacher: per-student results,
  the class by period, the questions most often answered wrongly. KV keys `class:`, `teacher:`, `member:`.
- Videos page ends with a «more on the way» card.
- Plans page `#pricing` (`pricing.js`): Student free (UNT mode included); Plus 990 ₸/month (soon);
  UNT tutoring centre 500 ₸ per student a month (pilot free); School 1 000 ₸ per student per year
  (pilot free); Museum & tourism by agreement.
- Business model: UNT tutoring centres are the first paying segment (History of Kazakhstan is compulsory
  for 210k+ applicants a year; centres decide fast; results measurable). Negotiations with one centre
  are under way; the goal is a letter of intent and a one-month free pilot with before/after scores.
  Requests go to a Google Form (`LEAD_FORM_URL`). Paid plans are not switched on.
- Google sign-in and progress sync: `auth.js`, `auth-callback.html`, `server/accounts.mjs`
  (KV binding `ACCOUNTS`, var `GOOGLE_CLIENT_ID` in `wrangler.jsonc` env `site`). Setup notes in
  `docs/CLOUDFLARE.md`. Works on the live site.

## Open items before the defense
2. Slide on market and business model (numbers from official statistics) and a 3–4 minute talk.
3. Collect a few pilot requests through the form.
4. On the demo laptop: add the Gemini key, sign in with Google, keep a recorded demo video as backup.

## Self-assessment against the jury criteria (10 December)
Problem & solution 5, Business model & market 3, Product 5, Track & social impact 5,
Team & presentation 2–3. About 20/25; the team list and the market slide are the biggest gains.
