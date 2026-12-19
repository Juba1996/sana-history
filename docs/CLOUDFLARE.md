# Подключение существующего Cloudflare Worker

Worker: `sana-history`. Адрес аккаунта: `ironman010112212.workers.dev`. Не создавайте новый Worker или Pages-проект для замены этого адреса.

Для ручного развёртывания проверьте аккаунт командой `npx wrangler whoami`. Автоматические сборки запускает Cloudflare Workers Builds.

## Ресурсы

1. Создайте R2-бакет `sana-history-comics` в том же аккаунте. Привязка `COMICS` уже объявлена в `wrangler.jsonc`.
2. Задайте `COMICS_ADMIN_TOKEN` через `npx wrangler secret put COMICS_ADMIN_TOKEN`. Используйте случайный секрет не короче 32 символов. Он даёт право публиковать комиксы; не добавляйте его в Git, публичный JavaScript или URL.
3. Для онлайн-интервью задайте `GEMINI_API_KEY` через `npx wrangler secret put GEMINI_API_KEY`. При необходимости задайте совместимую модель в `GEMINI_MODEL`.
4. В конфигурации предусмотрены ограничители `AI_RATE_LIMITER` и `ADMIN_RATE_LIMITER`. Идентификаторы пространства 720201/720202 следует проверить на отсутствие конфликта с другими приложениями аккаунта. Ограничители Cloudflare приблизительные и действуют отдельно в каждой локации; это не абсолютный месячный предел расходов.
5. Список зарегистрированных пользователей (`#admin`) видят только адреса из секрета `ADMIN_EMAILS` (через запятую). Задайте его в панели Cloudflare: Worker `sana-history` → Settings → Variables and Secrets → тип Secret, или `npx wrangler secret put ADMIN_EMAILS --env site`. Не записывайте адреса в Git: репозиторий публичный. Важно: нужен блок Variables and Secrets самого Worker (окно «Add environment variable», галочки Production и Secret), а не блок Build → Variables and secrets — тот виден только при сборке. Проверка: `/api/auth/me` под своим входом показывает `"adminList": "set"` и `"admin": true`.
6. Проверьте `npm test` и `npm run check:deploy`.

## Связь с GitHub

В настройках Builds существующий Worker `sana-history` подключён к приватному репозиторию `Juba1996/sana-history`. Публикация запускается при отправке изменений в `feature/multilingual-learning`. В `main` и теге `original-2026-12-02` сохранена исходная версия.

Для существующего Worker выберите корень `/` и команду сборки `npm run build`. Если хранилище R2 ещё не подключено, используйте команду публикации `npx wrangler deploy --env site`. Этот профиль публикует игры, языки и библиотеку со статусами ожидаемых выпусков по прежнему адресу. Редактор показывает, что загрузка файлов ожидает настройки хранилища.

После подключения бакета и секрета редактора измените команду публикации на `npx wrangler deploy --env=""`. Полная конфигурация подключает R2 к тому же Worker.

Не меняйте имя Worker или поддомен аккаунта. Маршруты с `#timeline` и другие прежние ссылки остаются в приложении.

## Проверка после публикации

- Оригинальные уроки, атлас, игры, музыка и прогресс работают.
- Переключение языка сохраняет открытый раздел.
- `GET /api/ai/status` сообщает реальную доступность Gemini; ключи не возвращаются.
- Владелец входит через `#comics-admin`, загружает тестовый выпуск, проверяет его и публикует. В приватном окне выпуск виден без входа владельца.
- Изменение или публикация без входа отклоняется.

Документация: [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/), [R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

## Google sign-in and progress sync

`server/accounts.mjs` signs visitors in with Google and keeps their progress in KV. It stays off (no button, `/api/auth/me` reports `enabled:false`) until both are configured:

1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID → Web application.
   - Authorized JavaScript origins: `https://sana-history.ironman010112212.workers.dev`
   - Authorized redirect URIs: `https://sana-history.ironman010112212.workers.dev/auth-callback.html`
   - The OAuth consent screen needs the scopes `openid`, `email`, `profile`; publish it (or add testers) so students can sign in.
2. Cloudflare → Storage & databases → KV → create a namespace (for example `sana-history-accounts`).
3. In `wrangler.jsonc` under `env.site` add `"vars": {"GOOGLE_CLIENT_ID": "<client id>"}` and
   `"kv_namespaces": [{"binding": "ACCOUNTS", "id": "<namespace id>"}]`. The client ID is public; no secret is needed.

Sessions are random IDs in KV (30 days) behind an HttpOnly cookie; Google tokens are verified against Google's keys and never stored. Synced data is every `sana-*`/`tarih-*` localStorage entry except the Gemini key.

## Сана-коины

Монеты вошедших пользователей хранятся в Durable Object `CoinVault` (привязка `COINS` в `wrangler.jsonc`). Он создаётся сам при выкладке, ничего настраивать в панели Cloudflare не нужно. Проверка после выкладки: `/api/coins` без входа отвечает `{"error":"signed_out"}`. Если выкладка падает с ошибкой про Durable Objects или адрес отвечает `not_configured`, сообщите разработчику: запасной вариант — хранить монеты в KV `ACCOUNTS`.
