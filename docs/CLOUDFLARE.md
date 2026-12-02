# Подключение существующего Cloudflare Worker

Worker: `sana-history`. Адрес аккаунта: `ironman010112212.workers.dev`. Не создавайте новый Worker или Pages-проект для замены этого адреса.

Текущая итерация не меняет опубликованный сайт. Перед первым новым развёртыванием убедитесь, что Wrangler вошёл именно в исходный Cloudflare-аккаунт (`npx wrangler whoami`).

## Ресурсы

1. Создайте R2-бакет `sana-history-comics` в том же аккаунте. Привязка `COMICS` уже объявлена в `wrangler.jsonc`.
2. Задайте `COMICS_ADMIN_TOKEN` через `npx wrangler secret put COMICS_ADMIN_TOKEN`. Используйте случайный секрет не короче 32 символов. Он даёт право публиковать комиксы; не добавляйте его в Git, публичный JavaScript или URL.
3. Для онлайн-интервью задайте `GEMINI_API_KEY` через `npx wrangler secret put GEMINI_API_KEY`. При необходимости задайте совместимую модель в `GEMINI_MODEL`.
4. В конфигурации предусмотрены ограничители `AI_RATE_LIMITER` и `ADMIN_RATE_LIMITER`. Идентификаторы пространства 720201/720202 следует проверить на отсутствие конфликта с другими приложениями аккаунта. Ограничители Cloudflare приблизительные и действуют отдельно в каждой локации; это не абсолютный месячный предел расходов.
5. Проверьте `npm test` и `npm run check:deploy`.

## Связь с GitHub

В Cloudflare Dashboard откройте **существующий** Worker `sana-history` → Settings → Builds → Connect. Подключите приватный репозиторий `mcjuba1996-sudo/sana-history`. Включайте автоматический деплой только для согласованной рабочей версии: `main` пока хранит исходный сайт без новой сборочной конфигурации, расширения находятся в `feature/multilingual-learning`.

Команда сборки: `npm ci && npm run build`. Команда развёртывания: `npx wrangler deploy`. Корень проекта: `/`.

Не меняйте имя Worker или поддомен аккаунта. Маршруты с `#timeline` и другие прежние ссылки остаются в приложении.

## Проверка после публикации

- Оригинальные уроки, атлас, игры, музыка и прогресс работают.
- Переключение языка сохраняет открытый раздел.
- `GET /api/ai/status` сообщает реальную доступность Gemini; ключи не возвращаются.
- Владелец входит через `#comics-admin`, загружает тестовый выпуск, проверяет его и публикует. В приватном окне выпуск виден без входа владельца.
- Изменение или публикация без входа отклоняется.

Документация: [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/), [R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).
