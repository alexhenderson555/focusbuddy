import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, slotBookings } from "@/db/schema";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { JoinCallButton } from "@/components/join-call-button";
import { PollingRefresh } from "@/components/polling-refresh";
import { SessionWorkspace } from "@/components/session-workspace";
import { AppHeader } from "@/components/app-header";
import { JOIN_WINDOW_EARLY_MINUTES } from "@/lib/config";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const { id } = await params;
  const [session] = await db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
  if (!session) notFound();

  const [ownBooking] = await db
    .select()
    .from(slotBookings)
    .where(and(eq(slotBookings.sessionId, session.id), eq(slotBookings.userId, user.id)))
    .limit(1);
  if (!ownBooking) notFound();

  const timeLabel = session.slotStartAt.toLocaleString("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const isOpen = canJoinYet(session.slotStartAt);

  return (
    <div className="flex flex-1 flex-col">
      <AppHeader active="session" showAdmin={isAdmin(user)} />

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
        <main className="flex w-full max-w-md flex-col items-center gap-6 rounded-2xl bg-surface p-7 text-center shadow-[var(--shadow-card)] sm:p-8">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
              isOpen
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                isOpen ? "animate-pulse bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {isOpen ? "Комната открыта · можно входить" : `Откроется за ${JOIN_WINDOW_EARLY_MINUTES} мин до старта`}
          </span>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {timeLabel} <span className="text-base font-normal text-muted">МСК</span>
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              {session.durationMinutes} минут тихого коворкинга 1-на-1 на видео
            </p>
          </div>

          <div className="grid w-full grid-cols-3 gap-2 rounded-xl bg-surface-tint/70 p-3 text-left">
            <div>
              <span className="font-mono text-[10px] font-semibold text-muted">01 · 2 МИН</span>
              <p className="mt-0.5 text-xs font-medium text-foreground">Озвучь цель</p>
            </div>
            <div>
              <span className="font-mono text-[10px] font-semibold text-muted">02 · 45 МИН</span>
              <p className="mt-0.5 text-xs font-medium text-foreground">Тихий фокус</p>
            </div>
            <div>
              <span className="font-mono text-[10px] font-semibold text-muted">03 · 3 МИН</span>
              <p className="mt-0.5 text-xs font-medium text-foreground">Подведи итог</p>
            </div>
          </div>

          <SessionWorkspace durationMinutes={session.durationMinutes} />

          {isOpen ? (
            <JoinCallButton sessionId={session.id} />
          ) : (
            <div className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--border-ring)] px-4 py-4">
              <p className="text-xs leading-relaxed text-muted">
                Страница обновится автоматически, как только откроется окно входа.
              </p>
              <PollingRefresh intervalSeconds={20} />
            </div>
          )}

          <Link href="/my" className="text-xs font-medium text-muted hover:text-foreground">
            ← Вернуться к моим сессиям
          </Link>
        </main>
      </div>
    </div>
  );
}

function canJoinYet(slotStartAt: Date): boolean {
  const earliestJoin = slotStartAt.getTime() - JOIN_WINDOW_EARLY_MINUTES * 60_000;
  return Date.now() >= earliestJoin;
}
