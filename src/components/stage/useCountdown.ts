"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicLive, TimerAction, TimerState } from "@/lib/types";

export interface Countdown {
  duration: number;
  remainingMs: number;
  running: boolean;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: (seconds?: number) => void;
}

export interface SharedCountdown extends Countdown {
  /** Terapkan timer dari server. sentAt = Date.now() saat request dikirim. */
  apply: (live: Pick<PublicLive, "timer" | "serverNow">, sentAt: number) => void;
}

/** Sisa waktu (ms) pada jam server `now`. */
function leftAt(t: TimerState, now: number) {
  return t.startedAt === null ? t.remainingMs : Math.max(0, t.remainingMs - (now - t.startedAt));
}

/**
 * Timer bicara yang sama di semua layar. Server menyimpan kapan timer mulai dan sisa waktunya;
 * tiap layar menghitung sendiri angka yang tampil memakai jam server (dikoreksi selisihnya).
 */
export function useCountdown(initialSeconds: number): SharedCountdown {
  const [timer, setTimer] = useState<TimerState>({
    version: -1,
    duration: initialSeconds,
    remainingMs: initialSeconds * 1000,
    startedAt: null,
  });
  const timerRef = useRef(timer);
  /** Jam server dikurangi jam perangkat (ms). */
  const offset = useRef(0);
  /** Selama aksi dari layar ini belum dijawab server, abaikan data lama dari polling. */
  const pending = useRef(0);

  const [now, setNow] = useState(() => Date.now());

  const commit = useCallback((t: TimerState) => {
    timerRef.current = t;
    setTimer(t);
  }, []);

  const apply = useCallback<SharedCountdown["apply"]>(
    (live, sentAt) => {
      // Perkiraan jam server saat respons tiba: anggap waktu tempuh pergi dan pulang sama.
      offset.current = live.serverNow - (sentAt + Date.now()) / 2;
      if (pending.current > 0 || live.timer.version < timerRef.current.version) return;
      commit(live.timer);
    },
    [commit],
  );

  // `now` adalah perkiraan jam server, diperbarui tiap 100 ms selama timer berjalan.
  const remainingMs = leftAt(timer, now);
  const running = timer.startedAt !== null && remainingMs > 0;

  useEffect(() => {
    if (timer.startedAt === null) return;
    const tick = () => setNow(Date.now() + offset.current);
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [timer]);

  const send = useCallback(
    async (action: TimerAction, optimistic: TimerState, seconds?: number) => {
      commit(optimistic);
      pending.current += 1;
      const sentAt = Date.now();
      try {
        const res = await fetch("/api/timer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, seconds }),
        });
        if (res.status === 401) return window.location.reload();
        if (!res.ok) return;
        const live: PublicLive = await res.json();
        pending.current -= 1;
        apply(live, sentAt);
        return;
      } catch {
        // Gagal terhubung: tampilan lokal tetap, polling berikutnya menyamakan dengan server.
      }
      pending.current -= 1;
    },
    [apply, commit],
  );

  const start = useCallback(() => {
    const t = timerRef.current;
    const at = Date.now() + offset.current;
    const left = leftAt(t, at);
    if (t.startedAt !== null && left > 0) return;
    void send("start", { ...t, remainingMs: left > 0 ? left : t.duration * 1000, startedAt: at });
  }, [send]);

  const pause = useCallback(() => {
    const t = timerRef.current;
    if (t.startedAt === null) return;
    void send("pause", { ...t, remainingMs: leftAt(t, Date.now() + offset.current), startedAt: null });
  }, [send]);

  const reset = useCallback(
    (seconds?: number) => {
      const t = timerRef.current;
      const next = seconds ?? t.duration;
      void send("reset", { ...t, duration: next, remainingMs: next * 1000, startedAt: null }, seconds);
    },
    [send],
  );

  const toggle = useCallback(() => {
    const t = timerRef.current;
    if (t.startedAt !== null && leftAt(t, Date.now() + offset.current) > 0) pause();
    else start();
  }, [pause, start]);

  return {
    duration: timer.duration,
    remainingMs,
    running,
    start,
    pause,
    toggle,
    reset,
    apply,
  };
}
