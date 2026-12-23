# The plan for the day follows the student's goal

**Why.** Registration asks what the site is needed for, but the plan gave everybody five ЕНТ questions, a fifth-grader too.

**What.** The third step of the plan depends on the goal:
- goal ЕНТ: five ЕНТ questions, as before;
- any other goal, or none (a guest, a student by a class code): a short review, three questions from three different finished lessons. No finished lessons, no step.

A wrong answer in the review goes to the notebook of mistakes; a right one pays nothing by itself. ЕНТ mistakes stay out of the plan of a student with another goal: they wait on the ЕНТ page. The personal ЕНТ plan (SANA Плюс) leads the day whatever the goal is.

The goal can be changed under the plan (`#homework`): ЕНТ, school lessons, interest. Today's plan is built again at once: what was answered and the lesson that was done stay; a plan already paid stays as it is until tomorrow. On the home page the ЕНТ card is for the goal ЕНТ; others see their review instead.

**Server.** `/api/auth/me` gives `goal`; `PATCH /api/profile {goal}` changes it alone (the rest of the questionnaire stays). The browser keeps the last known goal in `sana-auth-home`, so the plan does not jump while sign-in is being checked or offline.

**Approaches.** Guess the goal by grade — no, the student has said it. A setting kept only in the browser — no, two devices would disagree. The questionnaire's answer, changeable — chosen.
