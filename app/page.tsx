import Link from "next/link";
import { getCurrentUser, isAdmin, isBotLinked } from "@/lib/auth";
import { TelegramLoginButton } from "@/components/telegram-login-button";
import { DemoLoginButton } from "@/components/demo-login-button";
import { HowItWorks } from "@/components/how-it-works";
import { AppHeader } from "@/components/app-header";

export default async function Home() {
  const user = await getCurrentUser();
  const botUsername = process.env.TELEGRAM_BOT_USERNAME ?? "";
  const appBaseUrl = process.env.APP_BASE_URL ?? "";

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="home" showNav={Boolean(user)} showAdmin={Boolean(user && isAdmin(user))} />

      <div className="flex flex-1 flex-col items-center justify-center px-5 py-12">
        <main className="flex w-full max-w-md flex-col items-center gap-7 text-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-muted shadow-[var(--shadow-slot)]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Тихий видео-коворкинг · 50 минут
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Работайте рядом, молча
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              Забронируй слот, мы подберём напарника — озвучиваете цель за 2 минуты и спокойно
              закрываете задачи на видео.
            </p>
          </div>

          {!user ? (
            <div className="flex w-full flex-col items-center gap-5">
              <HowItWorks />
              <div className="flex w-full flex-col items-center gap-3">
                <DemoLoginButton />
                {botUsername && botUsername !== "focusbuddy_bot" && (
                  <TelegramLoginButton
                    botUsername={botUsername}
                    authUrl={`${appBaseUrl}/api/auth/telegram/callback`}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-5 rounded-2xl bg-surface p-6 shadow-[var(--shadow-card)]">
              <div className="flex flex-col items-center gap-1">
                <p className="text-base font-semibold text-foreground">
                  Привет, {user.telegramFirstName ?? user.telegramUsername ?? "незнакомец"}
                </p>
                {isBotLinked(user) ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Telegram-бот подключён
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    Подключи бота для уведомлений
                  </span>
                )}
              </div>

              {isBotLinked(user) ? (
                <div className="flex w-full flex-col gap-2.5">
                  <Link
                    href="/book"
                    className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-90"
                  >
                    Забронировать слот →
                  </Link>
                  <Link
                    href="/my"
                    className="w-full rounded-xl bg-surface-tint px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-tint/80"
                  >
                    Мои сессии
                  </Link>
                </div>
              ) : (
                <a
                  href={`https://t.me/${botUsername}?start=1`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-90"
                >
                  Открыть Telegram-бота ↗
                </a>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
