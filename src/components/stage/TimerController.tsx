"use client";

import { ExternalLink, Pause, Play, RefreshCw, RotateCcw, Timer, Volume2, WifiOff } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import BrandWaves from "@/components/BrandWaves";
import type { PublicLive, PublicState } from "@/lib/types";
import DebateTimer from "./DebateTimer";
import { useCountdown } from "./useCountdown";

export default function TimerController() {
  const [state, setState] = useState<PublicState | null>(null);
  const [offline, setOffline] = useState(false);
  const [customSeconds, setCustomSeconds] = useState("120");
  const [formError, setFormError] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const timer = useCountdown(120);
  const { apply: applyTimer } = timer;

  useEffect(() => {
    const audio = new Audio("/sounds/buzzer.mp3");
    audio.preload = "auto";
    previewAudioRef.current = audio;
    return () => {
      audio.pause();
      previewAudioRef.current = null;
    };
  }, []);

  function testBuzzer() {
    const audio = previewAudioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Abaikan jika gagal diputar
    });
  }

  const loadInitial = useCallback(async () => {
    try {
      const sentAt = Date.now();
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.status === 401) return window.location.reload();
      if (!res.ok) throw new Error();
      const next: PublicState = await res.json();
      setState(next);
      setOffline(false);
      applyTimer(next.live, sentAt);
    } catch {
      setOffline(true);
    }
  }, [applyTimer]);

  useEffect(() => {
    const first = window.setTimeout(loadInitial, 0);
    const metaPoll = window.setInterval(loadInitial, 5000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(metaPoll);
    };
  }, [loadInitial]);

  useEffect(() => {
    let busy = false;
    const syncLive = async () => {
      if (busy) return;
      busy = true;
      try {
        const sentAt = Date.now();
        const res = await fetch("/api/live", { cache: "no-store" });
        if (res.status === 401) return window.location.reload();
        if (!res.ok) throw new Error();
        const live: PublicLive = await res.json();
        setOffline(false);
        applyTimer(live, sentAt);
        setState((prev) => (prev ? { ...prev, live } : prev));
      } catch {
        setOffline(true);
      } finally {
        busy = false;
      }
    };
    const id = window.setInterval(syncLive, 1000);
    return () => window.clearInterval(id);
  }, [applyTimer]);

  function applyCustomDuration(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(customSeconds);
    if (!Number.isInteger(parsed) || parsed < 10 || parsed > 1800) {
      setFormError("Durasi harus berupa angka bulat antara 10 dan 1800 detik.");
      return;
    }
    setFormError(null);
    timer.reset(parsed);
  }

  const presets = state?.settings.timerPresets ?? [60, 90, 120, 180];
  const activeQuestion = state?.live.question ?? null;
  const activeCategory = activeQuestion
    ? state?.categories.find((c) => c.id === activeQuestion.categoryId)
    : undefined;

  return (
    <div className="brand-bg relative flex min-h-dvh flex-1 flex-col overflow-hidden">
      <BrandWaves />

      <header className="sticky top-0 z-30 border-b border-white bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-container text-primary">
              <Timer className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary">Controller Timer</p>
              <p className="truncate font-display text-lg font-extrabold text-navy">
                {state?.settings.eventTitle ?? "Debat Pemilihan Ketua ITS TV"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-white px-3 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ExternalLink className="size-4" aria-hidden />
              <span>Layar Panggung</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-white transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              CMS
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-4 py-6 sm:px-6 md:py-8">
        {offline && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-white px-4 py-3 text-sm font-semibold text-warning"
          >
            <span className="inline-flex items-center gap-2">
              <WifiOff className="size-4 shrink-0" aria-hidden />
              Koneksi terputus. Sinkronisasi timer akan dilanjutkan otomatis saat tersambung.
            </span>
            <button
              type="button"
              onClick={loadInitial}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-outline-variant bg-surface-low px-3 text-xs font-semibold text-on-surface hover:bg-surface-container"
            >
              <RefreshCw className="size-3.5" aria-hidden /> Muat ulang
            </button>
          </div>
        )}

        <div className="flex flex-col gap-6 rounded-xl border border-white bg-white/80 p-4 shadow-xl sm:p-6 md:p-8">
          <section className="rounded-lg border border-outline-variant bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2px] text-on-surface-variant">
                Pertanyaan Aktif di Panggung
              </span>
              {activeCategory && (
                <span className="rounded-full bg-surface-container px-3 py-0.5 text-xs font-semibold text-primary">
                  {activeCategory.name}
                </span>
              )}
              {activeQuestion && (
                <span className="font-mono text-xs font-semibold text-primary">
                  {activeQuestion.code}
                </span>
              )}
            </div>
            {activeQuestion ? (
              <div className="mt-2 flex flex-col gap-1">
                <p className="font-display text-lg font-bold text-navy sm:text-xl">
                  {activeQuestion.text}
                </p>
                <p className="text-xs text-on-surface-variant">
                  Panelis: {activeQuestion.panelist || "Umum"} · Durasi soal:{" "}
                  {activeQuestion.duration ?? state?.settings.defaultTimer ?? 120} detik
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-on-surface-variant">
                Belum ada pertanyaan yang sedang tampil di layar panggung.
              </p>
            )}
          </section>

          <DebateTimer
            timer={timer}
            questionCode={activeQuestion?.code ?? null}
            questionText={activeQuestion?.text ?? null}
          />

          <section
            aria-label="Kontrol timer"
            className="flex flex-col gap-5 rounded-lg border border-outline-variant bg-white p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={timer.toggle}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-white transition-colors duration-[120ms] hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-surface-low px-4 text-sm font-semibold text-on-surface transition-colors duration-[120ms] hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <RotateCcw className="size-[18px]" aria-hidden />
                  Reset Timer
                </button>

                <button
                  type="button"
                  onClick={testBuzzer}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-outline-variant bg-white px-4 text-sm font-semibold text-on-surface transition-colors duration-[120ms] hover:bg-surface-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Volume2 className="size-[18px]" aria-hidden />
                  Tes Buzzer
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preset durasi">
                {presets.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => timer.reset(p)}
                    aria-pressed={timer.duration === p}
                    className={`tabular min-h-11 min-w-11 rounded-sm px-2.5 font-mono text-[13px] font-semibold transition-colors duration-[120ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      timer.duration === p
                        ? "bg-primary text-white"
                        : "border border-outline-variant bg-surface-low text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    {p}d
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={applyCustomDuration}
              className="flex flex-col gap-3 border-t border-outline-variant pt-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <label htmlFor="custom-seconds" className="block text-sm font-semibold text-on-surface">
                  Setel durasi kustom (detik)
                </label>
                <p className="text-xs text-on-surface-variant">
                  Mengatur ulang dan menyamakan durasi timer di semua layar (10–1800 detik).
                </p>
                <input
                  id="custom-seconds"
                  type="number"
                  min={10}
                  max={1800}
                  value={customSeconds}
                  onChange={(e) => setCustomSeconds(e.target.value)}
                  className="mt-2 min-h-11 w-full rounded-md border border-outline-variant bg-white px-4 py-2 font-mono text-sm text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-outline-variant bg-surface-low px-5 text-sm font-semibold text-primary transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Terapkan Durasi
              </button>
            </form>

            {formError && (
              <p role="alert" className="text-sm font-semibold text-error">
                {formError}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}