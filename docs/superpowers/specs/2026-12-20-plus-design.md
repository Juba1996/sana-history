# SANA Плюс (manual payment) — design

## Why
The owner wants the first paid plan, «Плюс», 990 ₸ a month, as shown on «Тарифтер». There is no ИП/ТОО or payment
provider yet, so payment is manual: a parent pays by transfer, the admin switches Plus on. Everything free stays free.
A finding drives the first perk: once the site's Gemini key is added, AI interviews with historical figures would be
free for every visitor at the owner's cost; with Plus they are a paid perk with a daily cap.

## What people see
- **#admin**: per user a «Плюс» choice — +1, +3 or +12 months (added after the current end date if Plus is active),
  or switch off. The row shows «Плюс · <date> дейін». Above the table: «Плюс: қалай төлеу керек» — a text the admin
  writes (number for the transfer, what to write in the comment), saved on the server, not in code.
- **#plus** page: what Plus gives now (AI interviews on the site's key, 30 answers a day; the «Плюс» badge), what is
  coming (ЕНТ plan, certificates — marked «жақында»), the price, the status: signed out → sign in; active → «Плюс <date>
  дейін»; not active → the admin's payment text and «write this email in the payment comment: <their email>».
- **Menu**: a «Плюс» badge by the name when active; a link «SANA Плюс».
- **«Тарифтер»**: the Plus card says «Қазір қолжетімді» and links to #plus; its items say honestly what works now.
- **AI interview**: with an own key — as today, free. With the site key — only for Plus (signed in, active), at most
  30 answers per Kazakhstan day; others see «Сайт кілтімен сұхбат — Плюс жазылушыларына» with a link to #plus.

## Rules (builder's calls, marked)
- Plus end date kept on the user record (`plus`, ms); months are calendar months. *(my call)*
- Admin may set Plus for anyone, admins included. *(my call)*
- Payment text up to 1500 characters, plain text, shown escaped; KV key `settings:plus`. *(my call)*
- Daily cap counted in KV `aiq:<sub>:<day>`, counted after a successful answer (a burst may pass a little over). *(my call)*
- The interview rate limit becomes per account (was per IP). *(my call)*
- A blocked user has no Plus.

## Not now
Automatic payment, school/family Plus, ЕНТ plan, certificates, reminders before Plus ends.

## Approaches
1. **Date on the user record, admin sets it (chosen)** — fits the manual payment, a provider can later set the same date.
2. Coins bought with money — mixes the play economy with money; rejected.
3. Plus codes the admin generates and the parent enters — more steps for the parent, no gain without a payment provider.
