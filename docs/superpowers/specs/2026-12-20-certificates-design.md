# Certificates for passed levels (SANA Плюс) — design

## Why
Plus promised «certificates for completed levels». A student wants something to show; a teacher or a school wants to
check that it is real. The owner approved: numbered certificates with an open check page.

## What people see
- **#certs «Сертификаттар»** (menu): every level of both tracks («Қазақстан тарихы» 9 levels, «Дәстүр мен мәдениет» 14) and
  one per whole track. Passed → «Алу» (or «Ашу» once issued); not passed → grey.
- **First certificate**: the student types their name once (Google names are often Latin or a nickname). It never changes after.
- **#cert/<CODE>** — the certificate itself, printable (A4 landscape, «Басып шығару / PDF»): name, level and track,
  date, number like SANA-7K3F-92QD, the check link; and at the top «✓ Тексерілді» from the server. Opens for anyone, no sign-in.
  A wrong number says it was not found.
- Footer line: «SANA History платформасының сертификаты. Мемлекеттік құжат емес.»
- **Without Plus**: a sample certificate and a link to #plus. Certificates already issued stay when Plus ends.
- A check form on #certs: type a number → its page.

## Rules (builder's calls, marked)
- The server issues only if: signed in, Plus active, the level is passed in the account's saved progress
  (`progress:<sub>` → `tarih-atlas-v1` → passedUnits, counted in track order as the site does). *(my call: coin records
  started recently, so older students have none)*
- The page saves progress to the account right before asking, so a level just passed counts.
- One certificate per level per student; asking again returns the same one.
- Name: 2–60 characters, letters (any alphabet), spaces, hyphen, apostrophe, dot. *(my call)*
- Number: SANA-XXXX-XXXX from 31 letters and digits without look-alikes. *(my call)*
- Stored in KV: `cert:<CODE>` {code, sub, name, ref, at} (public part: all but sub) and `certs:<sub>` {name, list}.
- Level names are shown from the site's course data, in the page language.

## Not now
Changing the name (admin), revoking, certificates for ЕНТ results, a real PDF file, QR code.

## Approaches
1. **Numbered certificates checked on the server, printed from the page (chosen).**
2. A picture only, no check — simpler, but a school cannot trust it.
3. A PDF file made on the server — heavier (a PDF library in the worker), not needed: the browser prints to PDF.
