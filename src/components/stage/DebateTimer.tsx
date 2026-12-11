"use client";

import { Maximize2, Minimize2 } from "lucide-react";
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
  questionCode,
  questionText,
}: {
  timer: Countdown;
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
      className={`flex h-full items-center justify-between gap-4 rounded-lg border border-outline-variant p-4 sm:p-6 ${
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

      <div className={`flex flex-col ${isFullscreen ? "items-center" : ""}`}>
        <span
          className={`tabular font-mono font-bold tracking-tight ${
            isFullscreen
              ? "text-[clamp(6rem,22vw,18rem)] leading-none"
              : "text-[34px] leading-[38px] md:text-[48px] md:leading-[52px]"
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

      <button
        type="button"
        onClick={toggleBoxFullscreen}
        aria-label={isFullscreen ? "Keluar layar penuh timer" : "Layar penuh timer"}
        title={isFullscreen ? "Keluar layar penuh timer" : "Layar penuh timer"}
        className={`inline-flex size-11 shrink-0 items-center justify-center rounded-md transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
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
  );
}