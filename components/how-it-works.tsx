const STEPS = [
  {
    num: "01",
    title: "Бронируешь слот",
    body: "Выбираешь удобное время — каждая сессия длится ровно 50 минут.",
  },
  {
    num: "02",
    title: "Находим напарника",
    body: "Система детерминированно подбирает пару на тот же слот и присылает ссылку в Telegram.",
  },
  {
    num: "03",
    title: "Работаете рядом",
    body: "2 минуты на цель, 45 минут тихой работы с камерой, 3 минуты на итог.",
  },
];

export function HowItWorks() {
  return (
    <ol className="flex w-full flex-col gap-2.5 text-left">
      {STEPS.map((step) => (
        <li
          key={step.num}
          className="flex items-start gap-3.5 rounded-xl bg-surface p-4 shadow-[var(--shadow-card)]"
        >
          <span className="mt-0.5 flex h-6 min-w-7 items-center justify-center rounded-md bg-surface-tint font-mono text-[11px] font-semibold tracking-tight text-foreground">
            {step.num}
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">{step.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
