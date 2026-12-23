# Open lessons, and a plan that stays on its way

**Why.** A level was locked on the learning path, yet its lessons opened from the library; with all four read, the page said «4/4» and «locked» together. A look at the other track changed the lesson on the home page and in the plan. The home page sent a guest to a mock test that is closed before registration.

**What.**
- Every lesson of every level opens from the learning path (for a guest: the demo lessons, the rest asks to register).
- The level check needs the lessons of its own level only. It gives the mark «passed» and the certificate; it no longer opens anything. Levels can be passed in any order, also on the server for certificates.
- The plan goes by the course: the first level not passed yet, from the start of the history track. Reading or opening anything else does not move it. On the page of another level the student can say «lead the plan from here»; the levels before it come after the last one. When a track is finished the other one goes on.
- A guest sees «register» on the home page in place of the mock test.

**Approaches.** Real locks everywhere (library, teacher's homework) — a class studies the topic its teacher gives, so no. Following the last lesson read — the plan would jump again. Chosen: open lessons, a fixed route, one button to change it.

**Files.** `route.js` sets `unitState`, `currentIndex`, `mainTrack` of `TARIH_COURSE` and finishes the page that `journey.js` draws (`curriculum.js` and `journey.js` are original files and stay). The choice is `start: {track, unit}` in the saved progress; `lastTrack` is only read once, for students who were really on the culture track.
