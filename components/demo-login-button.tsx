"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DemoLoginButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function enterDemo() {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      if (res.ok) {
        router.push("/book");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={enterDemo}
      disabled={loading}
      className="w-full rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-accent-foreground shadow-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50"
    >
      {loading ? "Открываем демо-кабинет..." : "Попробовать живое демо (без Telegram) →"}
    </button>
  );
}
