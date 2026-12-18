import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

interface AppHeaderProps {
  active?: "home" | "book" | "my" | "session" | "admin";
  showNav?: boolean;
  showAdmin?: boolean;
}

export function AppHeader({ active, showNav = true, showAdmin = false }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 w-full border-b border-[var(--border-ring)] bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-foreground">
          <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-accent-foreground shadow-xs">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="6" cy="8" r="3.6" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="10.4" cy="8" r="3.6" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.55" />
              <circle cx="8.2" cy="8" r="1.2" fill="#d97736" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight">Focus Buddy</span>
        </Link>

        {showNav && (
          <nav className="flex items-center gap-1 text-sm" aria-label="Навигация">
            <Link
              href="/book"
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                active === "book"
                  ? "bg-surface text-foreground shadow-[var(--shadow-slot)]"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Слоты
            </Link>
            <Link
              href="/my"
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                active === "my" || active === "session"
                  ? "bg-surface text-foreground shadow-[var(--shadow-slot)]"
                  : "text-muted hover:text-foreground"
              }`}
            >
              Мои сессии
            </Link>
            {showAdmin && (
              <Link
                href="/admin"
                className={`hidden rounded-lg px-3 py-1.5 font-medium transition-colors sm:inline-flex ${
                  active === "admin"
                    ? "bg-surface text-foreground shadow-[var(--shadow-slot)]"
                    : "text-muted hover:text-foreground"
                }`}
              >
                Админка
              </Link>
            )}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full bg-surface-tint px-2.5 py-1 text-[11px] font-medium tabular-nums text-muted sm:inline-flex">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            50 мин · МСК
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
