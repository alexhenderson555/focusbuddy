"use client";

import { useState } from "react";

export function JoinCallButton({ sessionId }: { sessionId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(joinErrorMessage(data?.error));
        setPending(false);
        return;
      }
      window.location.href = data.roomUrl;
    } catch {
      setError("Не получилось зайти в звонок, попробуй ещё раз");
      setPending(false);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <button
        onClick={handleClick}
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-semibold text-accent-foreground shadow-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
      >
        <span className="size-2 rounded-full bg-emerald-400" />
        {pending ? "Открываем комнату..." : "Войти в видеокомнату →"}
      </button>
      {error && (
        <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>
      )}
    </div>
  );
}

function joinErrorMessage(code: string | undefined): string {
  switch (code) {
    case "too_early":
      return "Ещё рано — ссылка откроется незадолго до начала";
    case "too_late":
      return "Время сессии уже прошло";
    default:
      return "Не получилось зайти в звонок, попробуй ещё раз";
  }
}
