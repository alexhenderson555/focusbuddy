import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdmin, isBotLinked } from "@/lib/auth";
import { SlotPicker } from "@/components/slot-picker";
import { AppHeader } from "@/components/app-header";

export default async function BookPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="book" showAdmin={isAdmin(user)} />

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <main className="flex w-full max-w-lg flex-col gap-5">
          <div className="flex flex-col gap-1.5 text-center sm:text-left">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Забронировать сессию
            </h1>
            <p className="text-sm text-muted">
              50 минут тихого коворкинга 1-на-1. Ссылка на Jitsi придёт в Telegram за 5 минут до старта.
            </p>
          </div>

          {!isBotLinked(user) ? (
            <div className="rounded-2xl bg-surface p-6 text-center shadow-[var(--shadow-card)]">
              <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                Сначала подключи Telegram-бота на{" "}
                <Link href="/" className="underline">
                  главной странице
                </Link>
              </p>
            </div>
          ) : (
            <SlotPicker />
          )}
        </main>
      </div>
    </div>
  );
}
