# Сана-коины и новая система наград — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Цель:** ученик зарабатывает Сана-коины учёбой, монеты вошедшего хранятся и считаются на сервере, гость копит их в браузере и один раз переносит при входе, мастерская заменяется магазином.

**Архитектура:**
- Все правила (сколько дать, лимиты, перенос, покупка) — чистые функции в одном файле `coin-rules.js`. Его выполняют и браузер (гость), и сервер, поэтому правила не расходятся.
- Сервер хранит кошелёк каждого пользователя в отдельном Durable Object `CoinVault` (SQLite-класс, API `ctx.storage.get/put`). Запросы одного пользователя выполняются по очереди.
- Клиент `coins.js` — единая точка: если пользователь вошёл, ходит на `/api/coins/*`, иначе ведёт кошелёк в `localStorage['sana-coins-v1']` по тем же правилам.
- Защищённые файлы не меняются. Начисления встраиваются в разрешённые файлы: `app.js` (`save()`), `play.js` (`addMats`, `mountDaily`, токены), `ask.js`, `interview.js`.

**Технологии:** vanilla JS (классические скрипты с `defer`), Cloudflare Workers + Durable Objects, `node:test`, Playwright (уже установлен, тест пропускается, если его нет).

**Спецификация:** `docs/superpowers/specs/2026-12-19-coins-rewards-design.md`

## Общие ограничения

- Числа из спецификации: урок 10, деңгей сынағы 30, игра 5 (не больше 20 монет в день с игр), бонус серии 50 за каждые полные 7 дней «Күн тұлғасы», дневной лимит 100 (бонус серии сверх лимита), перенос при входе — не больше 500, один раз на аккаунт.
- Уровень: `Math.floor(xp / 50) + 1`. Ұпай считается как сейчас: `completed*10 + passedUnits*20`.
- День — по времени Казахстана, UTC+5: `dayKey(now) = new Date(now + 5*3600e3).toISOString().slice(0,10)`.
- Ценность материалов (как в мастерской): wood 1, supplies 2, linen 3, leather 4, iron 6, yew 9, steel 12, silk 18, livestock 36. Рецепты: case {leather:2, wood:1}, box {wood:2, iron:1}, tapestry {silk:1, linen:1, yew:1}, caravan {livestock:1, supplies:2, steel:1, leather:2}.
- Цены магазина: карточки 60 / 100 / 150 по редкости, вещи питомца 80–200, рамка 100, титул 50.
- Игры, за которые дают монеты: `daily, quest, legend, duel, costume, ask, interview`.
- Файлы из `preservation/original-files.json` не меняются. Из них разрешено менять только `index.html, app.js, interview.js, practice.js, play.js, ask.js, atlas.js, map-archive.js, timeline.js, ask-eval.js`. Значит, `rewards.js`, `journey.js`, `quest.js`, `legend.js`, `duel.js`, `costume.js`, `rewards.css` не трогаем.
- Монеты никогда не попадают в общую синхронизацию прогресса: ключ `sana-coins-v1` — приватный и в `auth.js`, и в `server/accounts.mjs`.
- Никаких знаний за монеты: ни один урок, тест или Терең не проверяет баланс.
- Все новые надписи на трёх языках через `tr(kk, ru, en)` или `pick(...)`, как в соседнем коде. Новые блоки помечены `data-i18n-skip`.
- Никаких почт и ключей в репозитории.
- Коммиты заканчиваются строками `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` и `Claude-Session: https://claude.ai/code/session_01VTqYHLSZyVaRNuz3eyfBH7`.
- Выкладка (по постоянной просьбе пользователя): `git -c push.negotiate=true push -q origin HEAD:claude/defense-prep HEAD:feature/multilingual-learning HEAD:main`.

## Review Focus

1. **Двойной клик «Купить»** — монеты списываются один раз (одноразовый номер покупки). Тест в задаче 1 и 2.
2. **Синхронизация прогресса пытается записать `sana-coins-v1`** — сервер отклоняет весь кусок (400), баланс не меняется. Тест в задаче 2.
3. **Граница дня** — в 19:30 UTC в Казахстане уже следующий день, лимит обнулился. Тест в задаче 1.
4. **Поддельный перенос** — огромные, отрицательные, дробные, нечисловые значения материалов и монет: в аккаунт приходит не больше 500, мусор считается как 0. Тест в задаче 1.
5. **Сервер недоступен у вошедшего** — урок всё равно засчитывается, страница не ломается, монеты просто не начисляются. Тест в задаче 3.

---

### Задача 1: Правила монет и список товаров

**Файлы:**
- Создать: `coin-rules.js`, `shop-catalog.js`
- Тест: `tests/coin-rules.test.mjs`

**Interfaces:**
- Produces (`coin-rules.js` — классический скрипт, кладёт объект в `globalThis.SANA_COIN_RULES`; на сервере подключается как `import '../coin-rules.js'`):
  - `RULES = {lesson:10, unit:30, game:5, gameDailyMax:20, dailyCap:100, streakBonus:50, streakEvery:7, welcomeCap:500, logSize:20}`
  - `GAMES: string[]`, `MATERIAL_VALUE`, `RECIPE_COST` — значения из «Общих ограничений»
  - `dayKey(now: number): string`
  - `level(xp: number): number`
  - `emptyWallet(): Wallet`, где `Wallet = {balance, day, earnedToday, gamesToday, claimed:{lesson:string[], unit:string[]}, dailyDays:string[], owned:string[], purchases:string[], log:{at,reason,ref,amount}[], welcomed:boolean}`
  - `earn(wallet, {reason, ref}, {now, lessonIds:Set, unitIds:Set}) → {ok:true, wallet, added, bonus, capped} | {ok:false, error}`; `error ∈ 'unknown_reason' | 'unknown_ref' | 'already_claimed'`. При смене дня `earnedToday` и `gamesToday` обнуляются. Если до лимита осталось меньше награды, начисляется остаток (`capped:true`), урок всё равно отмечается полученным. `daily` засчитывается не больше раза в день (повтор → `already_claimed`). Серия считается по `dailyDays` (хранить последние 60 дней). Бонус начисляется, когда серия кратна 7, и не входит в `earnedToday`.
  - `buy(wallet, {item, id}, {catalog}) → {ok:true, wallet, repeat:boolean} | {ok:false, error}`; `error ∈ 'unknown_item' | 'owned' | 'not_enough' | 'invalid_request'`. Повтор того же `id` → `ok:true, repeat:true` без списания.
  - `legacyValue({coins, mats, crafted, owned}, {catalog}) → number` — сумма: монеты гостя + материалы по ценности + сделанные вещи по стоимости рецепта + купленные гостем товары по цене. Нечисловое, отрицательное, дробное → 0 (дробное округляется вниз), неизвестные ключи игнорируются.
  - `welcome(wallet, legacy, {catalog}) → {ok:true, wallet, added} | {ok:false, error:'already_welcomed'}`; `added = min(legacyValue, 500)`; купленные гостем товары, которые есть в каталоге, добавляются в `owned`.
  - `view(wallet, now) → {balance, today:{earned, cap, games, gamesCap}, streak, owned, log, welcomed}` — с учётом смены дня.
  - Все функции не меняют входной `wallet`, а возвращают новый.
- Produces (`shop-catalog.js` → `globalThis.SANA_SHOP_CATALOG`): массив `{id, kind:'card'|'pet'|'frame'|'title', price, name:{kk,ru,en}, person?}`. Состав (моё решение в пределах спецификации):
  - 8 карточек личностей из атласа, которых нет среди карточек за уроки (`abylai, abai, shokan, altynsarin, dina` — они уже открываются уроками): `tomiris` 150, `kultegin` 150, `farabi` 150, `kerey` 100, `zhanibek` 100, `kenesary` 100, `tole` 60, `kazybek` 60. Перед записью проверь, что у каждой есть портрет в атласе; если нет — замени на соседнюю по эпохе.
  - Питомец: `pet-tumar` (тұмар) 80, `pet-zhabu` (жабу, попона) 120, `pet-kora` (қора, домик) 150, `pet-er` (ер-тұрман, седло) 200.
  - Рамки по 100: `frame-gold-oyu`, `frame-silver`, `frame-sky`. Титулы по 50: `title-shezhireshi`, `title-zhyrau`, `title-batyr`, `title-dana`.

- [ ] **Шаг 1: Написать падающие тесты** в `tests/coin-rules.test.mjs` (импорт `../coin-rules.js` и `../shop-catalog.js`, затем `globalThis.SANA_COIN_RULES`):
  - `lesson gives 10 once` — earn lesson `stone-botai` → added 10, balance 10; повтор → `already_claimed`.
  - `unknown reason or ref is refused` — reason `gift` → `unknown_reason`; lesson `nope` → `unknown_ref`; game `chess` → `unknown_ref`.
  - `daily cap is 100 and the last award is cut to what is left` — 9 уроков (90) + деңгей 30 → added 10, capped true, balance 100; следующий урок → added 0.
  - `games give at most 20 a day` — 5 разных игр подряд: added 5,5,5,5,0.
  - `daily figure counts once a day and every 7th day in a row adds 50 over the cap` — 7 дней подряд `game daily`: на 7-й день bonus 50; в 7-й день при уже набранных 100 bonus всё равно 50; пропуск дня обнуляет серию.
  - `the day turns at midnight in Kazakhstan` — `dayKey(Date.UTC(2026,11,19,18,59))` = `2026-12-19`, `dayKey(Date.UTC(2026,11,19,19,0))` = `2026-12-20`; после смены дня лимит снова 100.
  - `buy spends once even when the same purchase repeats` — balance 300, buy `pet-kora` id `p1` → balance 150; снова `p1` → repeat true, balance 150; другой id на ту же вещь → `owned`; дорогая вещь без денег → `not_enough`; `nope` → `unknown_item`.
  - `welcome moves at most 500 once and ignores junk` — legacy `{coins: 40, mats: {wood: 3, livestock: 2, gold: 99, silk: -5, iron: 1.7, linen: '7'}, crafted: {case: 1}, owned: ['title-batyr', 'nope']}` → `added === 180` (40 + wood 3 + livestock 72 + iron 1×6 + case 9 + title 50; gold, silk, linen и nope дают 0), `owned` содержит `title-batyr` и не содержит `nope`. Legacy `{mats: {livestock: 1e9}}` → `added === 500`. Второй welcome → `already_welcomed`.
  - `rules never change the wallet passed in` — `Object.freeze` глубоко на входном кошельке, earn/buy/welcome не бросают.
  - `catalog ids are unique and prices follow the spec` — карточки ∈ {60,100,150}, питомец 80–200, рамка 100, титул 50, у каждого `name.kk/ru/en`.
  - `level grows every 50 points` — level(0)=1, level(49)=1, level(50)=2, level(260)=6.

- [ ] **Шаг 2: Запустить и увидеть падение**
  Run: `node --test tests/coin-rules.test.mjs`
  Expected: FAIL — `Cannot find module '../coin-rules.js'`.

- [ ] **Шаг 3: Написать `coin-rules.js` и `shop-catalog.js`** по Interfaces. Оба — IIFE со `'use strict'`, без `export`, присваивают в `globalThis`. Никаких обращений к `window`, `document`, `localStorage`.

- [ ] **Шаг 4: Тесты проходят**
  Run: `node --test tests/coin-rules.test.mjs` → PASS; `npm test` → все прошли.

- [ ] **Шаг 5: Коммит** `coin-rules.js shop-catalog.js tests/coin-rules.test.mjs` — «Coins: shared rules and shop catalog».

### Задача 2: Сервер — кошелёк в Durable Object и адреса `/api/coins`

**Файлы:**
- Создать: `server/coins.mjs`, `tests/coins.test.mjs`
- Изменить: `server/worker.mjs`, `server/accounts.mjs` (`PRIVATE_KEYS`), `auth.js` (`PRIVATE`), `scripts/build.mjs`, `.gitignore`, `wrangler.jsonc`, `docs/CLOUDFLARE.md`

**Interfaces:**
- Consumes: всё из задачи 1; `currentUser(request, env)`, `json`, `fail`, `sameOrigin`, `readJson` из `server/accounts.mjs`.
- Produces:
  - `scripts/build.mjs` пишет `server/course-ids.mjs`: `export const lessonIds = [...]; export const unitIds = [...];` — ключи `TARIH_COURSE.lessonLocation` и `TARIH_COURSE.units[].id`. Для этого в vm выполняются по порядку `lessons.js, early.js, late.js, culture.js, new-sections.js, activity-bank.js, history-sources.js, curriculum.js` (проверено: 74 урока, 21 раздел). Файл добавить в `.gitignore` рядом с `server/history-data.mjs`.
  - `export class CoinVault { constructor(ctx, env); async fetch(request) }` — хранит один ключ `wallet` в `ctx.storage`. Принимает внутренние запросы `GET /view`, `POST /earn`, `POST /buy`, `POST /welcome` с JSON-телом и возвращает JSON. Вся логика — вызовы правил из задачи 1.
  - `export async function handleCoins(request, env) → Response | null`. Адреса:
    - `GET /api/coins` → `view`
    - `POST /api/coins/earn {reason, ref}` → `{added, bonus, capped, ...view}`
    - `POST /api/coins/buy {item, id}` → `{repeat, ...view}`; `id` — 8–64 символа `[\w-]`
    - `POST /api/coins/welcome {coins, mats, crafted, owned}` → `{added, ...view}`
    - Порядок проверок: путь не наш → `null`; нет `env.COINS` → 503 `not_configured`; не GET и чужой origin → 403; нет пользователя → 401 `signed_out`; лимит частоты `env.AI_RATE_LIMITER.limit({key:'coins:'+user.sub})` → 429; тело больше 4 КБ → 400. Ошибки правил: `unknown_*`/`invalid_request` → 400; `already_claimed`, `owned`, `not_enough`, `already_welcomed` → 409.
    - Кошелёк адресуется `env.COINS.idFromName(user.sub)`.
  - `server/worker.mjs`: `export {CoinVault} from './coins.mjs';` и маршрут для `/api/coins` и `/api/coins/*` перед общим 404.
  - `wrangler.jsonc`: в корне и в `env.site` — `"durable_objects": {"bindings": [{"name": "COINS", "class_name": "CoinVault"}]}`; в корне — `"migrations": [{"tag": "v1", "new_sqlite_classes": ["CoinVault"]}]`.
  - Приватный ключ: регулярки становятся `/^sana-(gemini-key|sync-|auth-|coins-)/` в обоих файлах.
  - Заблокированный пользователь: блокировка уже завершает его сессии, поэтому он получает 401. Отдельной проверки не нужно — только тест.

- [ ] **Шаг 1: Написать падающие тесты** в `tests/coins.test.mjs`. Вход — как в `tests/accounts.test.mjs` (свой Google-токен и `MemoryKV`). `env.COINS` — подделка: `idFromName: n => n`, `get: id => ({fetch: r => vaults.get(id).fetch(r)})`, где `vaults` — `Map` из `new CoinVault({storage: memoryStorage()}, env)`. Тесты:
  - `without the vault binding the coins API says not configured` → 503.
  - `signed out gets 401, foreign origin gets 403`.
  - `a signed-in student earns 10 for a lesson once` → 200 added 10; повтор → 409 `already_claimed`; `GET /api/coins` → balance 10.
  - `two students have separate wallets`.
  - `double purchase with the same id charges once` — после начислений два параллельных `buy` с одним `id` через `Promise.all` → balance уменьшился один раз.
  - `welcome is accepted once and capped at 500` → второй раз 409.
  - `the browser never uploads the guest wallet` — прочитать `auth.js`, взять регулярку `PRIVATE`: она совпадает с `sana-coins-v1`.
  - `progress sync cannot carry coins` — `PUT /api/progress` с ключом `sana-coins-v1` → 400; баланс в `GET /api/coins` не изменился.
  - `a blocked user cannot earn` — после блокировки через `/api/admin/users/<id>/block` (как в `tests/users.test.mjs`) запрос `earn` → 401.
  - `course ids are generated for the server` — `import('../server/course-ids.mjs')`: `lessonIds` содержит `stone-botai`, `unitIds` содержит `ancient`, длины 74 и 21.

- [ ] **Шаг 2: Запустить и увидеть падение**
  Run: `npm run build && node --test tests/coins.test.mjs`
  Expected: FAIL — нет `server/coins.mjs`.

- [ ] **Шаг 3: Реализовать** `server/coins.mjs`, маршрут и экспорт в `worker.mjs`, генерацию `server/course-ids.mjs` в `build.mjs`, `.gitignore`, регулярки приватных ключей, `wrangler.jsonc`.

- [ ] **Шаг 4: Тесты и проверка сборки Cloudflare**
  Run: `npm test` → все прошли.
  Run: `npx wrangler deploy --dry-run --env site --outdir /tmp/claude-0/s/830256683382/scratchpad/wr` → без ошибок, в выводе есть привязка `COINS` (Durable Object `CoinVault`).

- [ ] **Шаг 5: `docs/CLOUDFLARE.md`** — короткий абзац: монеты хранятся в Durable Object `CoinVault`, создаётся сам при выкладке; если выкладка падает с ошибкой про Durable Objects на тарифе, это нужно сообщить разработчику (запасной вариант — хранение в KV).

- [ ] **Шаг 6: Коммит** — «Coins: server wallet in a Durable Object, /api/coins».

### Задача 3: Клиент — кошелёк, начисления, перенос при входе

**Файлы:**
- Создать: `coins.js`, `tests/coins-ui.test.mjs`
- Изменить: `index.html` (подключить `coin-rules.js`, `shop-catalog.js`, `coins.js` перед `app.js`, с `defer`), `app.js`, `play.js`, `ask.js`, `interview.js`

**Interfaces:**
- Consumes: задачи 1 и 2; `window.SANA_AUTH.user`, событие `sana:authchange`; `window.TARIH_COURSE`.
- Produces: `window.SANA_COINS`:
  - `view() → {balance, today, streak, owned, log, welcomed, signedIn}` — последнее известное состояние, синхронно
  - `earn(reason, ref) → Promise<{added, bonus, capped} | null>` — `null` при любой ошибке сети или сервера, без исключений
  - `buy(item) → Promise<{ok, error?}>` — сам создаёт одноразовый `id` (`crypto.randomUUID()`), повтор при сетевой ошибке шлёт тот же `id`
  - `level(xp) → number`
  - событие `sana:coinschange` после любого изменения
  - Гость: кошелёк в `localStorage['sana-coins-v1']`, правила те же, `lessonIds/unitIds` берутся из `window.TARIH_COURSE`.
  - При `sana:authchange` с пользователем: если гостевой кошелёк не пуст или в `localStorage['tarih-atlas-v1']` есть ненулевые `mats` или `crafted`, шлёт `welcome` с `{coins, owned}` гостевого кошелька и `{mats, crafted}` из `localStorage['tarih-atlas-v1']`. После ответа 200 или 409 очищает гостевой кошелёк и отправляет событие `sana:coinswelcomed`.
- Встраивание:
  - `app.js`: в начале запоминает множества уже пройденных уроков и сданных разделов. В `save()` для каждого нового урока зовёт `SANA_COINS.earn('lesson', id)`, для нового раздела — `earn('unit', id)`. Обработчик `sana:coinswelcomed` обнуляет `state.mats`, очищает `state.crafted` и вызывает `save()`. В шапке `#user-level` показывает «N-деңгей · X ұпай · Y монета» (через `tr`). В блоке наград урока (строка со «Былғары ×2 · Ағаш ×1») вместо материалов — «+10 Сана-коин». В меню пользователя при гостевом балансе больше 0 показывается строка: при входе монеты переносятся в аккаунт один раз, не больше 500.
  - `play.js`: `addMats(state, bag)` больше не добавляет материалы, а зовёт `SANA_COINS.earn('game', route)`, где `route` — первая часть `location.hash`, если она есть в `GAMES`; возвращает текст «+5 Сана-коин». `mountDaily` вместо `addMats` зовёт `earn('game', 'daily')` и показывает бонус серии, если он пришёл. В `mountTokens` убрать кнопки «Сыйға беру» и «Токен қабылдау» и их панели; токены остаются списком карточек.
  - `ask.js:304` и `interview.js:341`: вместо `+1 linen` — `SANA_COINS.earn('game', 'ask')` и `earn('game', 'interview')`.

- [ ] **Шаг 1: Написать падающий браузерный тест** `tests/coins-ui.test.mjs` (по образцу `tests/deep-ui.test.mjs`: свой http-сервер над `dist/`, тест пропускается без Playwright; для `/api/*` сервер отвечает `{enabled:false}` на `/api/auth/me` и 404 на остальное):
  - `a guest earns coins for a finished lesson and sees them in the header` — открыть `#lesson/stone-botai`, ответить на вопросы викторины правильно (ответы взять из данных урока через `page.evaluate` над `window.TARIH_CATEGORIES`), затем `#user-level` содержит «10».
  - `a server error while signed in does not break the lesson` — `/api/auth/me` отдаёт пользователя, `/api/coins/*` отвечает 500: урок засчитывается, на странице нет ошибок в консоли.
  - `games give coins instead of materials` — на `#duel` выполнить `TARIH_PLAY.addMats(s = {mats: {}}, {steel: 1})` через `page.evaluate`, дождаться `sana:coinschange`: `s.mats.steel` не появился, `SANA_COINS.view().balance === 5`.

- [ ] **Шаг 2: Запустить и увидеть падение**
  Run: `npm run build && node --test tests/coins-ui.test.mjs`
  Expected: FAIL — `#user-level` не содержит монет.

- [ ] **Шаг 3: Реализовать** `coins.js` и встраивание по Interfaces.

- [ ] **Шаг 4: Тесты проходят**
  Run: `npm test` → все прошли, включая `tests/preservation.test.mjs`.

- [ ] **Шаг 5: Коммит** — «Coins: client wallet, earning from lessons and games, one-time move on sign-in».

### Задача 4: Магазин и украшения

**Файлы:**
- Создать: `shop.js`, `shop.css`
- Изменить: `index.html` (подключить), `app.js` (маршрут, меню, украшения)
- Тест: дописать в `tests/coins-ui.test.mjs`

**Interfaces:**
- Consumes: `SANA_COINS`, `SANA_SHOP_CATALOG`, `window.TARIH_ATLAS` (портреты для карточек).
- Produces:
  - `window.renderShop(root, ctx) → dispose` — страница `#shop`: баланс и лимит на сегодня, четыре раздела (карточки, питомец, рамки, титулы), у каждого товара название на текущем языке, цена и кнопка «Сатып алу» или отметка «Сенде бар». Пока идёт покупка, кнопка неактивна.
  - `app.js`:
    - маршрут `shop` → `renderShop`; маршрут `workshop` → `location.replace('#shop')`;
    - в меню пользователя «Шеберханаға өту» заменяется на «Дүкен» (`tr('Дүкен','Магазин','Shop')`) со ссылкой `#shop`;
    - после `renderRewards(..., 'collection', ...)` купленные карточки дописываются в коллекцию отдельным блоком «Сатып алынған карталар», а на `.rw-pet-art` накладываются купленные вещи питомца (простые SVG из `shop.js`, `pointer-events: none`);
    - выбранная рамка — класс на `.user-emblem`, выбранный титул — под именем в шапке. Выбор хранится в `state.look = {frame, title}`: это не монеты, поэтому может синхронизироваться.

- [ ] **Шаг 1: Дописать падающие тесты** в `tests/coins-ui.test.mjs`:
  - `the workshop address opens the shop` — `#workshop` → адрес становится `#shop`, на странице есть раздел карточек.
  - `buying with enough coins marks the item as owned; a double click charges once` — до загрузки страницы положить в `localStorage['sana-coins-v1']` пустой кошелёк (`SANA_COIN_RULES.emptyWallet()`) с `balance: 300`; двойной клик по `pet-kora` → баланс 150, у товара отметка «Сенде бар».
  - `not enough coins keeps the button disabled with the price shown`.
  - `a bought pet item appears on the pet in the collection`.

- [ ] **Шаг 2: Запустить и увидеть падение**
  Run: `npm run build && node --test tests/coins-ui.test.mjs`
  Expected: FAIL — нет `#shop`.

- [ ] **Шаг 3: Реализовать** `shop.js`, `shop.css` и изменения в `app.js`. Стиль — переменные и отступы соседнего `rewards.css` (сам файл не менять). Сетка карточек перестраивается на узком экране в одну колонку.

- [ ] **Шаг 4: Тесты проходят**
  Run: `npm test` → все прошли.

- [ ] **Шаг 5: Коммит** — «Coins: shop page, bought cards, pet items, frames and titles».

### Задача 5: Выкладка и проверка на живом сайте

- [ ] **Шаг 1: Выложить** командой из «Общих ограничений».
- [ ] **Шаг 2: Подождать выкладку и проверить**
  Run: `curl -s https://sana-history.ironman010112212.workers.dev/api/coins`
  Expected: `{"error":"signed_out"}` с кодом 401. Это значит, что привязка `COINS` работает.
  Если ответ `not_configured` (503) или старая версия держится дольше 5 минут, Durable Object не создан. Тогда запиши Ruling и сообщи пользователю. Запасной путь — `CoinVault` поверх KV `ACCOUNTS` с ключом `wallet:<sub>`, это отдельная задача после согласия пользователя.
- [ ] **Шаг 3: Проверить страницу** — Playwright на живом сайте: `#shop` открывается, `#workshop` ведёт в магазин, в шапке видны уровень и монеты.
