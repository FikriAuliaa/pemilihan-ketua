"use client";

import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import BrandWaves from "@/components/BrandWaves";

const BUZZER_SRC = "/sounds/buzzer.mp3";
const PRESETS = [60, 90, 120, 180];

function formatTime(ms: number) {
  const totalSec = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function StandaloneTimer() {
  const [durationSec, setDurationSec] = useState<number>(120);
  const [remainingMs, setRemainingMs] = useState<number>(120 * 1000);
  const [running, setRunning] = useState<boolean>(false);
  const [customSec, setCustomSec] = useState<string>("120");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const endAtRef = useRef<number | null>(null);
  const prevFinishedRef = useRef<boolean>(false);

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

  const playBuzzer = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || muted) return;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Abaikan jika browser memblokir pemutaran otomatis.
    });
  }, [muted]);

  const finished = remainingMs === 0;
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const critical = finished || secondsLeft <= 15;

  useEffect(() => {
    const wasFinished = prevFinishedRef.current;
    prevFinishedRef.current = finished;
    if (finished && !wasFinished) {
      playBuzzer();
    }
  }, [finished, playBuzzer]);

  useEffect(() => {
    if (!running) {
      endAtRef.current = null;
      return;
    }

    if (endAtRef.current === null) {
      endAtRef.current = Date.now() + remainingMs;
    }

    const interval = window.setInterval(() => {
      if (endAtRef.current === null) return;
      const left = Math.max(0, endAtRef.current - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        endAtRef.current = null;
        setRunning(false);
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [running, remainingMs]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === boxRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  function startTimer() {
    if (running) return;
    const baseMs = remainingMs > 0 ? remainingMs : durationSec * 1000;
    setRemainingMs(baseMs);
    endAtRef.current = Date.now() + baseMs;
    setRunning(true);
  }

  function pauseTimer() {
    if (!running) return;
    if (endAtRef.current !== null) {
      setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    }
    endAtRef.current = null;
    setRunning(false);
  }

  function resetTimer(targetSeconds?: number) {
    const nextSec = targetSeconds ?? durationSec;
    endAtRef.current = null;
    setRunning(false);
    setDurationSec(nextSec);
    setRemainingMs(nextSec * 1000);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(customSec);
    if (!Number.isInteger(parsed) || parsed < 10 || parsed > 3600) {
      setErrorMsg("Durasi harus antara 10 dan 3600 detik.");
      return;
    }
    setErrorMsg(null);
    resetTimer(parsed);
  }

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement === boxRef.current) {
        await document.exitFullscreen();
      } else if (boxRef.current) {
        await boxRef.current.requestFullscreen();
      }
    } catch {
      // Abaikan jika browser memblokir layar penuh.
    }
  }, []);

  return (
    <div className="brand-bg relative flex min-h-dvh flex-1 flex-col overflow-hidden">
      <BrandWaves />

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <div
          ref={boxRef}
          className={`flex flex-col items-center justify-center gap-8 rounded-xl border border-white bg-white/85 p-6 text-center shadow-xl sm:p-10 ${
            isFullscreen
              ? "fixed inset-0 z-50 rounded-none border-0 bg-navy text-white"
              : ""
          }`}
        >
          <h1
            className={`font-display text-lg font-bold tracking-tight sm:text-xl ${
              isFullscreen ? "text-white" : "text-navy"
            }`}
          >
            Timer Mandiri
          </h1>

          <div className="flex flex-col items-center gap-2">
            <span
              className={`tabular font-mono font-bold tracking-tight ${
                isFullscreen
                  ? "text-[clamp(6rem,22vw,18rem)] leading-none"
                  : "text-[clamp(4rem,14vw,8.5rem)] leading-none"
              } ${
                critical
                  ? "text-error"
                  : isFullscreen
                    ? "text-white"
                    : "text-on-surface"
              }`}
            >
              {formatTime(remainingMs)}
            </span>
            {finished && (
              <span className="text-sm font-semibold text-error">
                Waktu habis
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {running ? (
              <button
                type="button"
                onClick={pauseTimer}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface-low px-6 text-sm font-semibold text-primary transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Pause className="size-4" aria-hidden />
                Jeda
              </button>
            ) : (
              <button
                type="button"
                onClick={startTimer}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Play className="size-4" aria-hidden />
                Mulai
              </button>
            )}

            <button
              type="button"
              onClick={() => resetTimer()}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isFullscreen
                  ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                  : "border border-outline-variant bg-white text-on-surface hover:bg-surface-low"
              }`}
            >
              <RotateCcw className="size-4" aria-hidden />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              aria-label={muted ? "Aktifkan suara buzzer" : "Bisukan suara buzzer"}
              title={muted ? "Aktifkan suara buzzer" : "Bisukan suara buzzer"}
              className={`inline-flex size-11 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isFullscreen
                  ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                  : "border border-outline-variant bg-white text-on-surface hover:bg-surface-low"
              }`}
            >
              {muted ? (
                <VolumeX className="size-5" aria-hidden />
              ) : (
                <Volume2 className="size-5" aria-hidden />
              )}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh timer"}
              title={isFullscreen ? "Keluar layar penuh" : "Layar penuh timer"}
              className={`inline-flex size-11 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                isFullscreen
                  ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                  : "border border-outline-variant bg-white text-on-surface hover:bg-surface-low"
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="size-5" aria-hidden />
              ) : (
                <Maximize2 className="size-5" aria-hidden />
              )}
            </button>
          </div>

          {!isFullscreen && (
            <div className="flex w-full max-w-md flex-col gap-4 border-t border-outline-variant pt-5">
              <div
                className="flex flex-wrap items-center justify-center gap-2"
                role="group"
                aria-label="Preset durasi"
              >
                {PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => resetTimer(sec)}
                    aria-pressed={durationSec === sec}
                    className={`tabular min-h-11 min-w-14 rounded-sm px-3 font-mono text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      durationSec === sec
                        ? "bg-primary text-white"
                        : "border border-outline-variant bg-white text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    {sec}d
                  </button>
                ))}
              </div>

              <form onSubmit={applyCustom} className="flex flex-col gap-2 sm:flex-row">
                <div className="flex flex-1 flex-col gap-1 text-left">
                  <label
                    htmlFor="standalone-custom-sec"
                    className="text-xs font-semibold text-on-surface"
                  >
                    Durasi kustom (detik)
                  </label>
                  <input
                    id="standalone-custom-sec"
                    type="number"
                    min={10}
                    max={3600}
                    value={customSec}
                    onChange={(e) => setCustomSec(e.target.value)}
                    className="min-h-11 w-full rounded-md border border-outline-variant bg-white px-4 py-2 font-mono text-sm text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center self-end rounded-md border border-outline-variant bg-surface-low px-5 text-sm font-semibold text-primary transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Terapkan
                </button>
              </form>

              {errorMsg && (
                <p role="alert" className="text-sm font-semibold text-error">
                  {errorMsg}
                </p>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}