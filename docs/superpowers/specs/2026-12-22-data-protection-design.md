# Data protection of students — design

## Why
The site keeps names, emails, class results of children and never says so. Schools and parents need: what, why, where, who sees it, how to delete.
Not legal advice: the texts have to be checked by a lawyer. Open issue the page cannot fix: storage is outside Kazakhstan (Cloudflare).
The owner decided (22.12.2026) to leave the Gemini chat as it is; the page says openly that questions go to Google.

## Parts
1. **#privacy** (kk/ru/en, open to everyone): what is kept and for how long, who receives it, children, rights, who is responsible.
   Signed in: «Деректерімді жүктеу» (JSON) and «Аккаунтты өшіру». **#privacy/parent**: a consent sheet for a parent, printable (A4 portrait).
2. **Consent** once per account, before the questionnaire and before progress is saved: «18 толды» or «толған жоқ — ата-анам келісті».
   `user.consent = {v, by: 'self'|'parent', at}`. No consent → `/api/auth/me` says `consent: false`, `PUT /api/progress` answers 403 `consent_required`.
   Declining: a new account is erased, an old one is signed out. Existing users are asked once.
   Joining a class by code (no account): a required tick; `member.consent` keeps the time.
3. **Erasing** removes everything: progress, certificates, AI counters, both coin wallets, the teacher's classes with their students' results, the
   record, the sessions. The same function serves the admin's delete. The browser copy is cleared too.
4. **Less data**: region and «how did you hear» are no longer asked or accepted. Old answers stay until the admin presses the button on #admin
   (so the owner can download the CSV first): `DELETE /api/admin/old-answers`.
5. **Responsible person and contact** are typed on #admin (`settings:privacy`), never in the repository.

## API (server/privacy.mjs)
GET /api/privacy → {operator, contact} · POST /api/admin/privacy {operator, contact} · POST /api/account/consent {by} ·
GET /api/account/data · DELETE /api/account · DELETE /api/admin/old-answers → {done, left}
