# An honest level check

**Why.** The check asked the same four tasks a student had just done in the lessons, and let them try every option until one was right. Everybody passed, so a passed level (and its certificate) said nothing.

**What.** `#checkpoint/<track>/<unit>`:
- up to ten questions from every lesson of the level: its main question, its practice (often not seen in the lesson) and its activity; questions and options in a new order each time;
- one attempt per question, nothing is said until the end; a closed page goes on from the same question, so leaving is not a second chance;
- 70% to pass (7 of 10, 6 of 8, 5 of 6);
- not passed: the score, which lessons to repeat and the passage for each mistake, without the right answers; try again at any time;
- passed: the next level opens, mistakes come with the answers and why;
- a wrong main or practice question goes to the mistakes notebook, so the plan for the day asks it again.

Levels passed before stay passed. Lessons are unchanged: there one learns, with hints and retries.

**Approaches.** Counting first attempts in the old check — still the same four known questions. ЕНТ questions — not all of them are taught in the lessons of the level. Chosen: all tasks of the level's own lessons.

**Files.** `check-core.js` (pure: the set, the pass mark), `check.js` (the page), `check.css`; `lesson-review.js` gives the review of mistakes. `journey.js` is an original file and stays; its `checkpoint` is no longer called.
