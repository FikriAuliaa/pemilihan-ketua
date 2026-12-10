"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import type { Countdown } from "./useCountdown";

function format(ms: number) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function DebateTimer({ timer, presets }: { timer: Countdown; presets: number[] }) {
  const seconds = Math.ceil(timer.remainingMs / 1000);
  const finished = timer.remainingMs === 0;
  // Merah saat 15 detik terakhir dan ketika waktu habis.
  const critical = finished || seconds <= 15;

  return (
    <div className="flex h-full flex-wrap items-center justify-between gap-4 rounded-lg border border-outline-variant bg-surface-low p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex shrink-0 flex-col">
          <span
            className={`tabular font-mono text-[30px] font-bold leading-[34px] tracking-tight md:text-[44px] md:leading-[48px] ${
              critical ? "text-error" : "text-on-surface"
            }`}
          >
            {format(timer.remainingMs)}
          </span>
          {finished && <span className="text-xs font-semibold text-error">Waktu habis</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Preset durasi">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => timer.reset(p)}
              aria-pressed={timer.duration === p}
              className={`tabular min-h-11 min-w-11 rounded-sm px-2 font-mono text-[13px] font-semibold transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                timer.duration === p
                  ? "bg-primary text-white"
                  : "border border-outline-variant bg-white text-on-surface-variant hover:text-primary"
              }`}
            >
              {p}d
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={timer.toggle}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface-low px-6 text-sm font-semibold text-primary transition-colors duration-[120ms] hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {timer.running ? (
            <Pause className="size-[18px]" aria-hidden />
          ) : (
            <Play className="size-[18px]" aria-hidden />
          )}
          {timer.running ? "Jeda Timer" : "Mulai Timer"}
        </button>
        <button
          type="button"
          onClick={() => timer.reset()}
          aria-label="Reset timer bicara"
          className="inline-flex size-11 items-center justify-center rounded-md border border-outline-variant bg-white text-on-surface transition-colors duration-[120ms] hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <RotateCcw className="size-[18px]" aria-hidden />
        </button>
      </div>
    </div>
  );
}
