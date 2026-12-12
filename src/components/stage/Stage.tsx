"use client";

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { Play, Shuffle, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import BrandWaves from "@/components/BrandWaves";
import type { PublicLive, PublicQuestion, PublicState } from "@/lib/types";
import DebateTimer from "./DebateTimer";
import { useCountdown } from "./useCountdown";

type Phase = "idle" | "rolling" | "result";
type RollResult = { ok: boolean; question?: PublicQuestion; drawId?: number; error?: string };

const ROLL_DURATION = 1900;

function questionFontSize(text: string) {
  const n = text.length;
  if (n < 90) return "clamp(1.75rem, 4.2vw, 4.25rem)";
  if (n < 160) return "clamp(1.75rem, 3.5vw, 3.6rem)";
  if (n < 260) return "clamp(1.6rem, 2.9vw, 3rem)";
  return "clamp(1.4rem, 2.4vw, 2.5rem)";
}

export default function Stage() {
  const [entered, setEntered] = useState(false);
  const [data, setData] = useState<PublicState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [phase, setPhase] = useState<Phase>("idle");
  const [rolling, setRolling] = useState<{ q: PublicQuestion; key: number } | null>(null);
  const [current, setCurrent] = useState<PublicQuestion | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [timerOverride, setTimerOverride] = useState<boolean | null>(null);

  const timer = useCountdown(120);
  const { apply: applyTimer } = timer;
  /** drawId terakhir yang sudah ditampilkan layar ini. null = data awal belum dimuat. */
  const seenDrawId = useRef<number | null>(null);
  const currentRef = useRef<PublicQuestion | null>(null);
  const dataRef = useRef<PublicState | null>(null);
  const rollTimeout = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const enteredRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    enteredRef.current = entered;
  }, [entered]);

  /** Tampilkan soal (atau kosongkan layar) tanpa animasi. */
  const show = useCallback((q: PublicQuestion | null) => {
    currentRef.current = q;
    setCurrent(q);
    const next: Phase = q ? "result" : "idle";
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const load = useCallback(async () => {
    try {
      const sentAt = Date.now();
      const res = await fetch("/api/state", { cache: "no-store" });
      // Sesi panggung berakhir: muat ulang agar formulir login tampil.
      if (res.status === 401) return window.location.reload();
      if (!res.ok) throw new Error();
      const next: PublicState = await res.json();
      dataRef.current = next;
      setData(next);
      setLoadError(null);
      applyTimer(next.live, sentAt);
      if (seenDrawId.current === null) {
        // Catat drawId saat ini tanpa otomatis menampilkan pertanyaan saat baru buka layar.
        seenDrawId.current = next.live.drawId;
        show(null);
      }
    } catch {
      setLoadError("Tidak dapat memuat data. Periksa koneksi ke server.");
    }
  }, [applyTimer, show]);

  // Muat data awal, lalu sinkronkan berkala agar perubahan dari CMS ikut tampil.
  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const id = window.setInterval(() => {
      if (phaseRef.current !== "rolling") load();
    }, 5000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  useEffect(() => {
    return () => {
      if (rollTimeout.current) window.clearTimeout(rollTimeout.current);
    };
  }, []);

  const categories = data?.categories ?? [];
  const activeFilter = filter !== "all" && categories.some((c) => c.id === filter) ? filter : "all";
  const inScope = (data?.questions ?? []).filter(
    (q) => activeFilter === "all" || q.categoryId === activeFilter,
  );
  const remaining = inScope.filter((q) => !q.asked).length;
  const showTimer = timerOverride ?? data?.settings.showTimer ?? true;
  const categoryById = (id: string) => categories.find((c) => c.id === id);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setNotice("Browser menolak mode layar penuh.");
    }
  }, []);

  /** Animasi acak, lalu berhenti di hasil request (dari layar ini atau dari layar lain). */
  const roll = useCallback(
    (pool: PublicQuestion[], request: Promise<RollResult>) => {
      setNotice(null);
      phaseRef.current = "rolling";
      setPhase("rolling");

      const startedAt = performance.now();
      let key = 0;
      let lastIndex = -1;

      const finish = async () => {
        const result = await request;
        if (result.ok && result.question) {
          if (result.drawId !== undefined) {
            seenDrawId.current = Math.max(seenDrawId.current ?? 0, result.drawId);
          }
          // Timer sudah disetel server ke durasi bicara soal ini (lihat drawQuestion).
          show(result.question);
        } else {
          setNotice(result.error ?? "Gagal mengacak pertanyaan.");
          const fallback: Phase = currentRef.current ? "result" : "idle";
          phaseRef.current = fallback;
          setPhase(fallback);
        }
        setRolling(null);
        load();
      };

      if (reduceMotion || pool.length === 0) {
        // Tanpa teks yang berganti cepat: jeda singkat, lalu langsung tampilkan hasil.
        rollTimeout.current = window.setTimeout(finish, 900);
        return;
      }

      const tick = () => {
        const elapsed = performance.now() - startedAt;
        if (elapsed >= ROLL_DURATION) {
          finish();
          return;
        }
        let index = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && index === lastIndex) index = (index + 1) % pool.length;
        lastIndex = index;
        key += 1;
        setRolling({ q: pool[index], key });
        // Melambat menjelang akhir, seperti slot yang berhenti berputar.
        const progress = elapsed / ROLL_DURATION;
        rollTimeout.current = window.setTimeout(tick, 45 + 260 * progress ** 3);
      };
      tick();
    },
    [show, load, reduceMotion],
  );

  const draw = useCallback(() => {
    if (!enteredRef.current || phaseRef.current === "rolling" || !data) return;
    const pool = data.questions.filter(
      (q) => activeFilter === "all" || q.categoryId === activeFilter,
    );
    if (!pool.some((q) => !q.asked)) {
      setNotice("Semua pertanyaan di babak ini sudah keluar. Reset status dari CMS.");
      return;
    }

    const sentAt = Date.now();
    const request: Promise<RollResult> = fetch("/api/draw", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId: activeFilter === "all" ? null : activeFilter }),
    })
      .then(async (res) => {
        if (res.status === 401) window.location.reload();
        const body = await res.json();
        if (!res.ok) return { ok: false, error: body.error };
        const live = body as PublicLive;
        applyTimer(live, sentAt);
        return { ok: true, question: live.question ?? undefined, drawId: live.drawId };
      })
      .catch(() => ({ ok: false, error: "Gagal menghubungi server." }));

    roll(pool, request);
  }, [data, activeFilter, roll, applyTimer]);

  // Sinkron antar perangkat: cek tiap detik apakah layar lain mengacak setelah layar ini masuk.
  useEffect(() => {
    let busy = false;
    const rollingNow = () => phaseRef.current === "rolling";
    const sync = async () => {
      if (busy || rollingNow() || seenDrawId.current === null) return;
      busy = true;
      try {
        const sentAt = Date.now();
        const res = await fetch("/api/live", { cache: "no-store" });
        if (res.status === 401) return window.location.reload();
        if (!res.ok) return;
        const live: PublicLive = await res.json();
        // Timer disamakan setiap detik (kontrol timer dilakukan di /timer).
        applyTimer(live, sentAt);
        // Layar ini mungkin mulai mengacak selagi request berjalan.
        if (rollingNow() || live.drawId <= (seenDrawId.current ?? 0)) return;
        seenDrawId.current = live.drawId;
        if (!enteredRef.current) return;
        const q = live.question;
        if (!q) {
          show(null);
          load();
          return;
        }
        const sameRound = dataRef.current?.questions.filter((x) => x.categoryId === q.categoryId);
        roll(sameRound?.length ? sameRound : [q], Promise.resolve({ ok: true, question: q }));
      } catch {
        // Koneksi putus sementara: dicoba lagi pada detik berikutnya.
      } finally {
        busy = false;
      }
    };
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [roll, show, load, applyTimer]);

  // Pintasan keyboard layar panggung. Simpan handler terbaru di ref agar listener cukup dipasang sekali.
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyHandler.current = (e: KeyboardEvent) => {
      if (!enteredRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Spasi/Enter pada tombol atau tautan yang sedang fokus menjalankan aksi tombol itu sendiri.
      const onControl = !!target?.closest("button, a[href], [role='button']");
      if ((e.code === "Space" || e.key === "Enter") && !onControl) {
        e.preventDefault();
        if (!e.repeat) draw();
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "f") toggleFullscreen();
      else if (key === "t") setTimerOverride(!showTimer);
      else if (/^[0-9]$/.test(key) && phaseRef.current !== "rolling") {
        const n = Number(key);
        if (n === 0) setFilter("all");
        else if (categories[n - 1]) setFilter(categories[n - 1].id);
      }
    };
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandler.current(e);
    // Setelah klik mouse, lepas fokus tombol agar Spasi kembali menjadi pintasan "acak".
    // Fokus dari keyboard (Tab) tidak disentuh.
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || e.pointerType === "touch") {
        const el = document.activeElement as HTMLElement | null;
        if (el?.matches("button")) window.setTimeout(() => el.blur(), 0);
      }
    };
    window.addEventListener("keydown", listener);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("keydown", listener);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  function handleStart() {
    show(null);
    setNotice(null);
    setEntered(true);
    // Buka konteks audio sejak interaksi klik pertama agar buzzer siap berbunyi.
    const warmup = new Audio("/sounds/buzzer.mp3");
    warmup.muted = true;
    void warmup.play().then(() => {
      warmup.pause();
    }).catch(() => {
      // Abaikan jika browser belum mengizinkan
    });
  }

  const settings = data?.settings;
  const shown = phase === "rolling" ? rolling?.q : current;
  const shownCategory = shown ? categoryById(shown.categoryId) : undefined;
  const isRolling = phase === "rolling";
  const bankEmpty = !!data && data.questions.length === 0;
  const scopeEmpty = !!data && inScope.length === 0;
  const offline = !!data && !!loadError;

  const idleMessage = !data
    ? (loadError ?? "Memuat bank pertanyaan...")
    : bankEmpty
      ? "Bank pertanyaan masih kosong. Tambahkan pertanyaan lewat CMS di halaman /admin."
      : scopeEmpty
        ? "Babak ini belum berisi pertanyaan. Pilih babak lain atau tambahkan lewat CMS."
        : remaining === 0
          ? "Seluruh pertanyaan pada babak ini sudah keluar. Reset status lewat CMS untuk mengulang."
          : "Tekan “Acak Pertanyaan” untuk menampilkan pertanyaan debat Calon Ketua ITS TV 2027.";

  return (
    <MotionConfig reducedMotion="user">
      <div className="brand-bg relative flex min-h-dvh flex-1 flex-col overflow-hidden">
        <BrandWaves />

        {!entered ? (
          <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 md:px-8">
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center gap-8 rounded-xl border border-white bg-white/80 px-6 py-12 text-center shadow-xl sm:px-10 sm:py-16"
            >
              <span className="rounded-full bg-surface-container px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-primary sm:text-sm">
                ITS TV · Layar Panggung
              </span>

              <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-navy sm:text-6xl md:text-7xl">
                DEBAT CALON KETUA ITS TV 2027
              </h1>

              {settings?.subtitle && (
                <p className="max-w-2xl text-base font-medium text-on-surface-variant sm:text-lg">
                  {settings.subtitle}
                </p>
              )}

              <button
                type="button"
                onClick={handleStart}
                className="inline-flex min-h-14 items-center justify-center gap-3 rounded-lg bg-primary px-10 py-4 font-display text-xl font-bold text-white shadow-md transition-colors duration-[120ms] ease-out hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.99]"
              >
                <Play className="size-5 fill-current" aria-hidden />
                Mulai
              </button>
            </motion.section>
          </main>
        ) : (
          <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 md:px-8 md:py-8">
            <h1 className="sr-only">{settings?.eventTitle ?? "DEBAT CALON KETUA ITS TV 2027"}</h1>

            <div className="flex flex-col gap-6 rounded-xl border border-white bg-white/75 p-4 shadow-xl sm:p-6 md:p-8">
              {/* Pilihan babak */}
              <nav aria-label="Pilih kategori babak debat" className="flex justify-center">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {[{ id: "all", name: "Semua Babak" }, ...categories].map((c) => {
                    const active = activeFilter === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={isRolling}
                        onClick={() => setFilter(c.id)}
                        aria-pressed={active}
                        className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-[120ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${
                          active
                            ? "bg-primary text-white"
                            : "border border-outline-variant bg-white text-on-surface hover:bg-surface-low"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </nav>

              {/* Kartu pertanyaan: titik fokus utama */}
              <article className="flex min-h-80 flex-col gap-6 rounded-xl border border-outline-variant bg-white p-6 shadow-lg sm:p-8 md:p-12">
                {shown && (
                  <header className="flex flex-wrap items-center gap-3 border-b border-outline-variant pb-4">
                    {shownCategory && (
                      <span className="whitespace-nowrap rounded-bl-lg rounded-br-sm rounded-tl-sm rounded-tr-lg bg-linear-to-r from-navy to-primary-container px-6 py-1 font-display text-sm font-bold text-white">
                        {shownCategory.name}
                      </span>
                    )}
                    <span className="tabular font-mono text-[13px] font-semibold text-primary">
                      {shown.code}
                    </span>
                    {isRolling && (
                      <span className="ml-auto inline-flex items-center gap-2 text-sm font-semibold text-on-surface-variant">
                        <Shuffle
                          className="size-4 motion-safe:animate-spin [animation-duration:1.2s]"
                          aria-hidden
                        />
                        Mengacak
                      </span>
                    )}
                  </header>
                )}

                <div className="flex flex-1 items-center py-4" aria-live="polite">
                  {isRolling ? (
                    <div className="relative w-full overflow-hidden">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {rolling && (
                          <motion.p
                            key={rolling.key}
                            initial={{ y: 60, opacity: 0, filter: "blur(6px)" }}
                            animate={{ y: 0, opacity: 0.7, filter: "blur(1.5px)" }}
                            exit={{ y: -60, opacity: 0, filter: "blur(6px)" }}
                            transition={{ duration: 0.09, ease: "linear" }}
                            className="line-clamp-3 font-display font-extrabold leading-tight text-navy"
                            style={{ fontSize: questionFontSize(rolling.q.text) }}
                          >
                            {rolling.q.text}
                          </motion.p>
                        )}
                      </AnimatePresence>
                      {!rolling && (
                        <p className="font-display text-3xl font-extrabold text-navy/70 md:text-4xl">
                          Mengacak pertanyaan...
                        </p>
                      )}
                    </div>
                  ) : current ? (
                    <motion.p
                      key={current.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                      className="text-balance font-display font-extrabold leading-[1.2] tracking-tight text-navy"
                      style={{ fontSize: questionFontSize(current.text) }}
                    >
                      {current.text}
                    </motion.p>
                  ) : (
                    <p
                      className={`text-balance font-display text-[28px] font-extrabold leading-9 tracking-tight md:text-[44px] md:leading-[54px] ${
                        loadError && !data ? "text-error" : "text-navy"
                      }`}
                    >
                      {idleMessage}
                    </p>
                  )}
                </div>
              </article>

              <AnimatePresence>
                {(offline || notice) && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col gap-2"
                  >
                    {offline && (
                      <p
                        role="alert"
                        className="flex items-center justify-center gap-2 rounded-md border border-warning/40 bg-white px-4 py-3 text-center text-sm font-semibold text-warning"
                      >
                        <WifiOff className="size-4 shrink-0" aria-hidden />
                        Koneksi ke server terputus. Pengacakan tidak tersimpan sampai koneksi kembali.
                      </p>
                    )}
                    {notice && (
                      <p
                        role="status"
                        className="rounded-md bg-error-container px-4 py-3 text-center text-sm font-semibold text-on-error-container"
                      >
                        {notice}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Tampilan timer & tombol acak */}
              <section
                aria-label="Timer bicara dan kontrol pengacak"
                className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
              >
                {showTimer && settings && (
                  <div className="lg:col-span-7">
                    <DebateTimer
                      timer={timer}
                      questionCode={current?.code ?? null}
                      questionText={current?.text ?? null}
                    />
                  </div>
                )}
                <div
                  className={`flex items-stretch ${showTimer ? "lg:col-span-5" : "lg:col-span-12"}`}
                >
                  <button
                    type="button"
                    onClick={draw}
                    disabled={!data || isRolling || remaining === 0}
                    className="inline-flex min-h-20 w-full items-center justify-center gap-4 rounded-lg bg-primary px-8 py-6 font-display text-[22px] font-bold leading-7 text-white shadow-md transition-colors duration-[120ms] ease-out hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.99] disabled:bg-surface-high disabled:text-on-surface-variant disabled:shadow-none"
                  >
                    <Shuffle
                      className={`size-7 ${isRolling ? "motion-safe:animate-spin" : ""}`}
                      aria-hidden
                    />
                    {isRolling
                      ? "Mengacak..."
                      : scopeEmpty
                        ? "Belum ada pertanyaan"
                        : remaining === 0 && data
                          ? "Pertanyaan habis"
                          : "Acak Pertanyaan"}
                  </button>
                </div>
              </section>
            </div>
          </main>
        )}
      </div>
    </MotionConfig>
  );
}