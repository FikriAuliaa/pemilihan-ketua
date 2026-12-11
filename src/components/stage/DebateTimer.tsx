"use client";

import { Maximize2, Minimize2, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Countdown } from "./useCountdown";

const BUZZER_SRC = "/sounds/buzzer.mp3";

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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prevFinishedRef = useRef<boolean>(false);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  useEffect(() => {
    const audio = new Audio(BUZZER_SRC);
    audio.preload = "auto";
    audioRef.current = audio;

    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted]);

  const playBuzzer = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || muted) return;
    try {
      audio.currentTime = 0;
      await audio.play();
      setAutoplayBlocked(false);
    } catch {
      // Browser dapat memblokir pemutaran otomatis jika tab belum pernah diinteraksi.
      setAutoplayBlocked(true);
    }
  }, [muted]);

  const seconds = Math.ceil(timer.remainingMs / 1000);
  const finished = timer.remainingMs === 0;
  // Merah saat 15 detik terakhir dan ketika waktu habis.
  const critical = finished || seconds <= 15;

  // Putar buzzer tepat saat transisi dari belum habis -> habis.
  useEffect(() => {
    const wasFinished = prevFinishedRef.current;
    prevFinishedRef.current = finished;
    if (finished && !wasFinished) {
      void playBuzzer();
    } else if (!finished) {
      setAutoplayBlocked(false);
    }
  }, [finished, playBuzzer]);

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
          <div className={`flex flex-wrap items-center gap-2 ${isFullscreen ? "mt-3 justify-center" : "mt-1"}`}>
            <span
              className={`font-semibold text-error ${
                isFullscreen ? "text-xl uppercase tracking-wider" : "text-xs"
              }`}
            >
              Waktu habis
            </span>
            {autoplayBlocked && !muted && (
              <button
                type="button"
                onClick={() => void playBuzzer()}
                className="rounded-sm bg-error px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
              >
                Bunyikan Buzzer
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setMuted((prev) => !prev)}
          aria-label={muted ? "Aktifkan suara buzzer" : "Bisukan suara buzzer"}
          title={muted ? "Aktifkan suara buzzer" : "Bisukan suara buzzer"}
          className={`inline-flex size-11 items-center justify-center rounded-md transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            isFullscreen
              ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
              : "border border-outline-variant bg-white text-on-surface hover:bg-surface-container"
          }`}
        >
          {muted ? (
            <VolumeX className="size-[18px]" aria-hidden />
          ) : (
            <Volume2 className="size-[18px]" aria-hidden />
          )}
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