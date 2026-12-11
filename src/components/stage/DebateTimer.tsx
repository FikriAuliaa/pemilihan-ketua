"use client";

import { Maximize2, Minimize2, Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Countdown } from "./useCountdown";

function format(ms: number) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function DebateTimer({
  timer,
  presets,
  questionCode,
  questionText,
}: {
  timer: Countdown;
  presets: number[];
  questionCode?: string | null;
  questionText?: string | null;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(document.fullscreenElement === boxRef.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleBoxFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement === boxRef.current) {
        await document.exitFullscreen();
      } else if (boxRef.current) {
        await boxRef.current.requestFullscreen();
      }
    } catch {
      // Browser atau iframe dapat menolak fullscreen jika tidak dipicu gestur langsung.
    }
  }, []);

  const seconds = Math.ceil(timer.remainingMs / 1000);
  const finished = timer.remainingMs === 0;
  // Merah saat 15 detik terakhir dan ketika waktu habis.
  const critical = finished || seconds <= 15;

  return (
    <div
      ref={boxRef}
      className={`flex h-full flex-wrap items-center justify-between gap-4 rounded-lg border border-outline-variant p-4 sm:p-6 ${
        isFullscreen
          ? "fixed inset-0 z-50 flex-col justify-center gap-8 rounded-none border-0 bg-navy px-6 py-10 text-white"
          : "bg-surface-low"
      }`}
    >
      {isFullscreen && questionCode && (
        <div className="flex max-w-4xl flex-col items-center gap-2 text-center">
          <span className="rounded-full bg-white/10 px-4 py-1 font-mono text-sm font-semibold tracking-wider text-aqua">
            {questionCode}
          </span>
          {questionText && (
            <p className="line-clamp-2 font-display text-xl font-bold text-white/90 sm:text-2xl">
              {questionText}
            </p>
          )}
        </div>
      )}

      <div
        className={`flex flex-wrap items-center gap-4 ${
          isFullscreen ? "flex-col justify-center gap-6" : ""
        }`}
      >
        <div className={`flex shrink-0 flex-col ${isFullscreen ? "items-center" : ""}`}>
          <span
            className={`tabular font-mono font-bold tracking-tight ${
              isFullscreen
                ? "text-[clamp(5.5rem,20vw,16rem)] leading-none"
                : "text-[30px] leading-[34px] md:text-[44px] md:leading-[48px]"
            } ${
              critical
                ? "text-error"
                : isFullscreen
                  ? "text-white"
                  : "text-on-surface"
            }`}
          >
            {format(timer.remainingMs)}
          </span>
          {finished && (
            <span
              className={`font-semibold text-error ${
                isFullscreen ? "mt-3 text-xl uppercase tracking-wider" : "text-xs"
              }`}
            >
              Waktu habis
            </span>
          )}
        </div>

        <div
          className="flex flex-wrap items-center justify-center gap-1"
          role="group"
          aria-label="Preset durasi"
        >
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => timer.reset(p)}
              aria-pressed={timer.duration === p}
              className={`tabular min-h-11 min-w-11 rounded-sm px-2 font-mono text-[13px] font-semibold transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                timer.duration === p
                  ? "bg-primary text-white"
                  : isFullscreen
                    ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                    : "border border-outline-variant bg-white text-on-surface-variant hover:text-primary"
              }`}
            >
              {p}d
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={timer.toggle}
          className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-6 text-sm font-semibold transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isFullscreen
              ? "bg-primary text-white hover:bg-primary-container"
              : "border border-outline-variant bg-surface-low text-primary hover:bg-surface-container"
          }`}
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
          title="Reset timer bicara"
          className={`inline-flex size-11 items-center justify-center rounded-md transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isFullscreen
              ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
              : "border border-outline-variant bg-white text-on-surface hover:bg-surface-container"
          }`}
        >
          <RotateCcw className="size-[18px]" aria-hidden />
        </button>

        <button
          type="button"
          onClick={toggleBoxFullscreen}
          aria-label={isFullscreen ? "Keluar layar penuh timer" : "Layar penuh timer"}
          title={isFullscreen ? "Keluar layar penuh timer" : "Layar penuh timer"}
          className={`inline-flex size-11 items-center justify-center rounded-md transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isFullscreen
              ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
              : "border border-outline-variant bg-white text-on-surface hover:bg-surface-container"
          }`}
        >
          {isFullscreen ? (
            <Minimize2 className="size-[18px]" aria-hidden />
          ) : (
            <Maximize2 className="size-[18px]" aria-hidden />
          )}
        </button>
      </div>
    </div>
  );
}