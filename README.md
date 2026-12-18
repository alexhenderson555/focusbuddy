# Focus Buddy

[FocusBuddy](https://focus.alhe.me) · [Демо](https://alexeyfeskov.cv/#work/focusbuddy)

Виртуальный коворкинг: бронируешь слот, тебя матчат с незнакомцем, работаете рядом на видео молча (аналог Focusmate, для RU-аудитории).

Стек: Next.js (App Router) + Postgres/Drizzle, Telegram (авторизация + уведомления), редирект на Jitsi Meet для звонков, ЮKassa под фичефлагом (выключена на старте — см. `DEPOSITS_ENABLED`).

## Настройка

1. Скопируй `.env.example` в `.env` и сгенерируй секреты:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # SESSION_JWT_SECRET
   node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"  # TELEGRAM_WEBHOOK_SECRET
   ```
2. Создай бота через [@BotFather](https://t.me/BotFather): `/newbot`, впиши `TELEGRAM_BOT_TOKEN` и `TELEGRAM_BOT_USERNAME`.
3. **Важно:** Telegram Login Widget работает только с доменом, привязанным к боту через `/setdomain` в BotFather — `localhost` не подходит. Для локальной разработки авторизации либо прокинь домен через туннель (ngrok/cloudflared) и укажи его в `/setdomain` и `APP_BASE_URL`, либо тестируй остальной функционал без реального логина (можно вставить тестового пользователя напрямую в БД).
4. После деплоя пропиши вебхук бота (замени токен и домен):
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -d "url=https://your-domain/api/telegram/webhook" \
     -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```

## Локальная разработка

```bash
docker compose up -d        # только Postgres
npm run db:migrate
npm run dev                 # веб на localhost:3000
npm run cron:dev            # sweep-джобы (матчинг/напоминания/расчёт), отдельным терминалом
npm test                    # юнит-тесты на чистую логику (auth, слоты, IP-аллоулист)
```

## Деплой (VPS, Docker Compose)

VPS уже держит один общий Caddy для нескольких проектов — свой Caddy сюда не добавляем, `web` слушает только `127.0.0.1:${WEB_PORT:-3010}`, наружу торчит через site-блок в существующем Caddyfile:

```
https://focusbuddy.example.ru {
    reverse_proxy 127.0.0.1:3010
}
```

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml run --rm cron npm run db:migrate
```

## Структура

- `db/schema.ts` — схема Drizzle
- `lib/matching.ts` — FIFO-матчинг слотов (`FOR UPDATE SKIP LOCKED`)
- `lib/yookassa.ts`, `lib/payments.ts`, `app/api/webhooks/yookassa/` — платежи (за флагом `DEPOSITS_ENABLED`)
- `lib/sweep.ts`, `lib/settlement.ts`, `cron/index.ts` — фоновые джобы (матчинг-бэкстоп, авто-рефанд неспарованных, напоминания, расчёт явки/неявки)
- `app/admin/` — минимальный вид для споров (доступ по `ADMIN_TELEGRAM_USER_IDS`)
