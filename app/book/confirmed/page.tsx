import Link from "next/link";
import { AppHeader } from "@/components/app-header";

export default async function BookConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ matched?: string }>;
}) {
  const { matched } = await searchParams;
  const isMatched = matched === "true";

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="book" />

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <main className="flex w-full max-w-md flex-col items-center gap-6 rounded-2xl bg-surface p-7 text-center shadow-[var(--shadow-card)] sm:p-8">
          <div
            className={`flex size-14 items-center justify-center rounded-2xl ${
              isMatched
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-900"
                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-900"
            }`}
          >
            {isMatched ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 12.5l4.2 4.2L19 7"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
                <path d="M12 8v4l2.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </div>

          <div className="space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                isMatched
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${isMatched ? "bg-emerald-500" : "bg-amber-500"}`}
              />
              {isMatched ? "Пара найдена" : "В очереди на матчинг"}
            </span>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {isMatched ? "Слот подтверждён — пара уже ждёт" : "Слот забронирован"}
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              {isMatched
                ? "Мы пришлём напоминание и ссылку на видеокомнату в Telegram за 5 минут до начала сессии."
                : "Как только второй участник забронирует это же время, бот мгновенно пришлёт ссылку в Telegram."}
            </p>
          </div>

          <div className="flex w-full items-center justify-center gap-3 rounded-xl bg-surface-tint/70 px-4 py-3 text-xs font-medium text-foreground">
            <span className="rounded-lg bg-surface px-2.5 py-1 shadow-[var(--shadow-slot)]">Вы</span>
            <span className="text-muted">↔</span>
            <span className="rounded-lg bg-surface px-2.5 py-1 shadow-[var(--shadow-slot)]">
              {isMatched ? "Напарник подтверждён" : "Подбираем пару…"}
            </span>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:flex-row">
            <Link
              href="/my"
              className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              Мои сессии
            </Link>
            <Link
              href="/book"
              className="flex-1 rounded-xl bg-surface-tint px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-tint/80"
            >
              Ещё слот
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
