"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

export function TimerDisplay({
  gameEndsAt,
  compact = false,
}: {
  gameEndsAt: string | null;
  compact?: boolean;
}) {
  const [remainingSec, setRemainingSec] = useState<number | null>(null);

  useEffect(() => {
    if (!gameEndsAt) {
      setRemainingSec(null);
      return;
    }

    function update() {
      const diff = Math.max(
        0,
        Math.floor((new Date(gameEndsAt!).getTime() - Date.now()) / 1000)
      );
      setRemainingSec(diff);
    }

    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [gameEndsAt]);

  if (remainingSec === null) return null;

  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const isUrgent = remainingSec <= 600; // last 10 mins

  return (
    <div
      data-testid="room-timer"
      className={`inline-flex items-center gap-1.5 rounded-xl border font-mono font-bold tabular-nums shadow-sm ${
        compact ? "px-2.5 py-1.5 text-sm" : "px-3.5 py-2 text-lg"
      } ${
        isUrgent
          ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
          : "border-zinc-700 bg-zinc-900 text-zinc-100"
      }`}
    >
      <Clock className={compact ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4 shrink-0"} aria-hidden="true" />
      <span>
        {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </span>
    </div>
  );
}
