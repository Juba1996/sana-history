# Lessons in order, and a plan that stays on its way

**Why.** A level was locked on the learning path, yet its lessons opened from the library. A look at the other track changed the lesson on the home page and in the plan. The home page sent a guest to a mock test that is closed before registration.

**What.**
- In each track only the next lesson is open; the ones already done stay open for review. After the four lessons of a level comes its check, and a passed check opens the next level.
- A closed lesson is closed everywhere: a link to it (library, figures, ЕНТ answers, games) has a lock, and its address shows which lesson comes first, with a button to it.
- Open out of order: a lesson of the teacher's homework (while it is in the class list), today's lesson of the personal ЕНТ plan, everything for a teacher. The yurt lesson is open to a guest: the demo promises it.
- What was done or passed before stays so. A certificate needs its own level passed only.
- The plan for the day goes by the main track (history at first). Looking at another page does not move it; on the page of the other track the student can move the plan there. A finished track gives way to the other.
- A guest sees «register» on the home page in place of the mock test.

**Approaches.** All lessons open (made first, on the same day) — the owner wants the order kept. Locks on the learning path only — they could be walked around. Chosen: one rule, `TARIH_COURSE.lessonOpen`, asked by the page, the links and the path.

The rule guides students; it is not protection: the texts are public files.

**Files.** `route.js` holds the rule and finishes the page that `journey.js` draws (`curriculum.js` and `journey.js` are original files and stay); `access.js` marks the links; `app.js` shows the closed page. The choice of the track is `start: {track}` in the saved progress; `lastTrack` is only read once, for students who were really on the culture track.
