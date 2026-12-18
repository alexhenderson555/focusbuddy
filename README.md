# FocusBuddy

Пользователь выбирает 50 минут для совместной работы. Сервис находит напарника на то же время, напоминает о встрече в Telegram и открывает видеокомнату Jitsi.

[Сайт](https://focus.alhe.me/) · [Демо без регистрации](https://alexeyfeskov.cv/#work/focusbuddy) · [Подбор пары](lib/matching.ts) · [Тесты](tests/)

<img src="https://alexeyfeskov.cv/images/shots/focusbuddy-03-book-slot-picker.webp" width="820" alt="Выбор времени сессии FocusBuddy">

## Как устроена запись

1. Next.js принимает заявку на время и сохраняет её в PostgreSQL. [Схема данных](db/schema.ts) описывает пользователей, бронирования и сессии.
2. Обработчик подбирает пару в порядке очереди. Блокировка строк позволяет нескольким обработчикам работать с разными заявками.
3. [Фоновый процесс](cron/index.ts) проверяет оставшиеся заявки и отправляет напоминания. Для созвона используется Jitsi.

Для локального запуска нужны Node.js, Docker и собственные настройки Telegram. В `.env` укажите адрес локальной базы в `DATABASE_URL`, адрес приложения в `APP_BASE_URL` и отключите депозиты через `DEPOSITS_ENABLED=false`.

## Настройка

1. Скопируйте `.env.example` в `.env` и сгенерируйте секреты:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"  # SESSION_JWT_SECRET
   node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"  # TELEGRAM_WEBHOOK_SECRET
   ```
2. Создайте бота через [@BotFather](https://t.me/BotFather): `/newbot`, введите `TELEGRAM_BOT_TOKEN` и `TELEGRAM_BOT_USERNAME`.
3. **Важно:** Telegram Login Widget работает только с доменом, привязанным к боту через `/setdomain` в BotFather — `localhost` не подходит. Для локальной разработки авторизации либо подключите домен через туннель (ngrok/cloudflared) и укажите его в `/setdomain` и `APP_BASE_URL`, либо тестируйте остальной функционал без реального логина (можно вставить тестового пользователя напрямую в БД).
4. После деплоя укажите вебхук бота (замените токен и домен):
   ```bash
   curl -X POST "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -d "url=https://your-domain/api/telegram/webhook" \
     -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>"
   ```

## Локальная разработка

```bash
npm ci
docker compose up -d        # PostgreSQL
npm run db:migrate
npm run dev                 # веб на localhost:3000
npm run cron:dev            # sweep-джобы (матчинг/напоминания/расчёт), отдельным терминалом
npm test                    # юнит-тесты на чистую логику (auth, слоты, IP-аллоулист)
```

## Структура

- `db/schema.ts` — схема Drizzle
- `lib/matching.ts` — FIFO-матчинг слотов (`FOR UPDATE SKIP LOCKED`)
- `lib/yookassa.ts`, `lib/payments.ts`, `app/api/webhooks/yookassa/` — платежи (за флагом `DEPOSITS_ENABLED`)
- `lib/sweep.ts`, `lib/settlement.ts`, `cron/index.ts` — фоновые джобы (матчинг-бэкстоп, авто-рефанд неспарованных, напоминания, расчёт явки/неявки)
- `app/admin/` — минимальный вид для споров (доступ по `ADMIN_TELEGRAM_USER_IDS`)
