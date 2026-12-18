"use client";

import { useEffect, useState } from "react";

interface GoalItem {
  id: number;
  text: string;
  done: boolean;
}

export function SessionWorkspace({ durationMinutes }: { durationMinutes: number }) {
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const [running, setRunning] = useState(false);
  const [goals, setGoals] = useState<GoalItem[]>([
    { id: 1, text: "Закрыть главную задачу без переключений", done: false },
    { id: 2, text: "Подвести короткий итог в конце сессии", done: false },
  ]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  function addGoal(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setGoals((prev) => [...prev, { id: Date.now(), text, done: false }]);
    setDraft("");
  }

  return (
    <div className="flex w-full flex-col gap-4 rounded-xl border border-[var(--border-ring)] bg-background/70 p-4 text-left">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
            Таймер сессии
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
            {mins}:{secs}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground"
          >
            {running ? "Пауза" : "Старт"}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(durationMinutes * 60);
            }}
            className="rounded-lg bg-surface-tint px-2.5 py-1.5 text-xs font-medium text-muted hover:text-foreground"
          >
            Сброс
          </button>
        </div>
      </div>

      <div className="border-t border-[var(--border-ring)] pt-3">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
          Цели на 50 минут
        </span>
        <ul className="mt-2 flex flex-col gap-1.5">
          {goals.map((g) => (
            <li key={g.id}>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={g.done}
                  onChange={() =>
                    setGoals((prev) =>
                      prev.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x))
                    )
                  }
                  className="size-3.5 rounded accent-emerald-600"
                />
                <span className={g.done ? "text-muted line-through" : ""}>{g.text}</span>
              </label>
            </li>
          ))}
        </ul>
        <form onSubmit={addGoal} className="mt-2.5 flex gap-1.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Добавить цель на сессию…"
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-ring)] bg-surface px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted"
          />
          <button
            type="submit"
            className="rounded-lg bg-surface-tint px-2.5 py-1.5 text-xs font-medium text-foreground"
          >
            +
          </button>
        </form>
      </div>
    </div>
  );
}
