# Plus-ending reminder and certificate name fix — design (small)

## Why
Plus is paid by hand: nobody reminds the student, and the owner cannot see who is about to run out.
A typo in a certificate name could not be corrected.

## Reminder
- Last 7 days of Plus: a strip under the header «SANA Плюс жақында аяқталады: <date>» with «Ұзарту» → #plus.
  For 7 days after the end: «SANA Плюс аяқталды: <date>». Closing it hides it for that end date and that stage only.
- `/api/auth/me` gets `plusEnded` (ms, only within 7 days after the end; 0 when the admin switched Plus off or the user is blocked).
- #plus shows how to pay also in the last 7 days (before, it was hidden while Plus was on); months are added after the current end.
- #admin: a box listing whose Plus ends within 7 days or ended in the last 7 (name, email, date).

## Certificate name
- #admin row button «Сертификат аты» → `GET/POST /api/admin/users/<id>/cert-name`; same name rules; changes the name on every
  issued certificate, numbers stay. No certificates → says so.
- Deleting a user also deletes their certificates (they show a name publicly).

## Not now
Email or push reminders: the site has no way to send them.
