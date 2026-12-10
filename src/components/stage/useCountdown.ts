"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface Countdown {
  duration: number;
  remainingMs: number;
  running: boolean;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: (seconds?: number) => void;
}

export function useCountdown(initialSeconds: number): Countdown {
  const [duration, setDuration] = useState(initialSeconds);
  const [remainingMs, setRemainingMs] = useState(initialSeconds * 1000);
  const [running, setRunning] = useState(false);
  const endAt = useRef(0);
  const durationRef = useRef(initialSeconds);
  const remainingRef = useRef(initialSeconds * 1000);

  const setRemaining = (ms: number) => {
    remainingRef.current = ms;
    setRemainingMs(ms);
  };

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const left = Math.max(0, endAt.current - Date.now());
      remainingRef.current = left;
      setRemainingMs(left);
      if (left === 0) setRunning(false);
    }, 100);
    return () => window.clearInterval(id);
  }, [running]);

  // Fungsi kontrol dibuat stabil (tidak berubah antar render).
  const start = useCallback(() => {
    const base = remainingRef.current > 0 ? remainingRef.current : durationRef.current * 1000;
    endAt.current = Date.now() + base;
    setRemaining(base);
    setRunning(true);
  }, []);

  const pause = useCallback(() => {
    setRunning(false);
    setRemaining(Math.max(0, endAt.current - Date.now()));
  }, []);

  const reset = useCallback((seconds?: number) => {
    const next = seconds ?? durationRef.current;
    durationRef.current = next;
    setRunning(false);
    setDuration(next);
    setRemaining(next * 1000);
  }, []);

  const toggle = useCallback(() => {
    if (running) pause();
    else start();
  }, [running, pause, start]);

  return { duration, remainingMs, running, start, pause, toggle, reset };
}
