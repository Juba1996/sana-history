# The new home page

Approved by the owner on a mockup (phone: newcomer, student, teacher; computer: student). Only the home page takes the new look;
the other pages stay as they are. Nothing leaves the site: what was on the old home page moves to the section it belongs to.

## Who sees what (home.js, `SANA_HOME.view(state)`)
- **teacher**: signed in, `role: 'teacher'` from `/api/auth/me` (the questionnaire's answer, or a teacher confirmed by the owner).
- **student**: signed in with any other role, or joined a class by code, or a guest who has finished a lesson.
- **newcomer**: a guest who has finished nothing. With a «Кіру» button in the header while something is still locked.
- Until `/api/auth/me` answers, the last answer kept in `sana-auth-home` (never synced) is used, so the page does not jump.

## Blocks
- Student: greeting over the painted night; the next lesson with the chapter's thread of stars (or the chapter's check, or repeat);
  the class battle strip; «Бүгінгі тапсырма» (homework.js); ЕНТ (last mock test, weakest period, today's step of the Plus plan);
  four picture tiles; «Күн тұлғасы».
- Newcomer: «Қазақстан тарихы», the first lesson, tiles, «Күн тұлғасы», «Мұғалімсіз бе?».
- Teacher: the newest homework of the classes with how many have done it, three actions, the classes, tiles. The data comes from
  `/api/class` (the four newest classes) and stays in memory only.
- Phone order: today, ЕНТ, paint band, tiles, riddle. Computer: three cards in a row, then four tiles.
- Phone length: about three screens or less for every role (it was 6.7).

## Where the old blocks went
| Old block | Now |
|---|---|
| Atlas sections, maps, 100 people | `#library` (new page; `#home/catalog` leads there), with timeline, videos, comics, AI chat |
| Games grid | `#games`, plus «Тұлғаны таны», «Дала әуендері» and the practice page |
| Levels, diary | `#path` (the diary under the levels) |
| Practice and ЕНТ strips | menu «Оқу», the ЕНТ card |
| 3D banner | the 3D tile |
| Two-minute tour | the menu, beside the guide |

## Look
Cormorant Garamond 600 (headings) and Manrope (text), kept in `assets/fonts` (OFL). Night navy #0f1e31, cream paper #fbf3e0,
blue paper #234685, gold #e4b64c, red star #c43a2c. The pictures `assets/home-*.webp` are the site's own pictures redrawn with
paint strokes. Phones get the copies in `assets/sm`.
