"use client";

import {
  ClipboardList,
  ExternalLink,
  FileUp,
  FolderTree,
  Loader2,
  LogOut,
  RefreshCw,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import BrandWaves from "@/components/BrandWaves";
import type { Database } from "@/lib/types";
import CategoriesPanel from "./CategoriesPanel";
import ImportPanel from "./ImportPanel";
import QuestionsPanel from "./QuestionsPanel";
import SettingsPanel from "./SettingsPanel";

export type CallApi = <T = unknown>(
  path: string,
  method: string,
  body?: unknown,
  successMessage?: string,
) => Promise<T | null>;

const TABS = [
  { id: "questions", label: "Bank Pertanyaan", icon: ClipboardList },
  { id: "categories", label: "Babak", icon: FolderTree },
  { id: "import", label: "Impor & Ekspor", icon: FileUp },
  { id: "settings", label: "Pengaturan", icon: Settings },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function AdminApp() {
  const router = useRouter();
  const [db, setDb] = useState<Database | null>(null);
  const [tab, setTab] = useState<TabId>("questions");
  const [toast, setToast] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [syncError, setSyncError] = useState(false);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((type: "ok" | "error", text: string) => {
    setToast({ type, text });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/data", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) throw new Error();
      setDb(await res.json());
      setSyncError(false);
    } catch {
      setSyncError(true);
    }
  }, [router]);

  useEffect(() => {
    const id = window.setTimeout(refresh, 0);
    // Sinkron berkala supaya status "sudah keluar" dari layar panggung ikut terlihat.
    const poll = window.setInterval(refresh, 5000);
    return () => {
      window.clearTimeout(id);
      window.clearInterval(poll);
    };
  }, [refresh]);

  const call: CallApi = useCallback(
    async (path, method, body, successMessage) => {
      try {
        const res = await fetch(path, {
          method,
          headers: { "Content-Type": "application/json" },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          router.refresh();
          return null;
        }
        if (!res.ok) {
          showToast("error", data.error ?? "Permintaan gagal.");
          return null;
        }
        if (successMessage) showToast("ok", successMessage);
        await refresh();
        return data;
      } catch {
        showToast("error", "Tidak dapat menghubungi server.");
        return null;
      }
    },
    [refresh, router, showToast],
  );

  // Pola tab ARIA: panah kiri/kanan, Home, End berpindah tab.
  function onTabKey(e: React.KeyboardEvent) {
    const i = TABS.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % TABS.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    document.getElementById(`tab-${TABS[next].id}`)?.focus();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <div className="brand-bg relative min-h-dvh flex-1 overflow-hidden">
      <BrandWaves />

      <header className="sticky top-0 z-40 border-b border-white bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 md:px-8">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-primary">CMS Bank Pertanyaan</p>
            <p className="truncate font-display text-lg font-extrabold text-navy">
              {db?.settings.eventTitle ?? "Debat Pemilihan Ketua ITS TV"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-white transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ExternalLink className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Buka layar panggung</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-low hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <LogOut className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Keluar</span>
            </button>
          </div>
        </div>
        <div
          role="tablist"
          aria-label="Menu CMS"
          onKeyDown={onTabKey}
          className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6 md:px-8"
        >
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls="cms-panel"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary ${
                tab === id
                  ? "border-primary text-primary"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:px-8">
        {syncError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-lg bg-error-container p-4 text-sm text-on-error-container sm:flex-row sm:items-center"
          >
            <p className="flex-1 font-semibold">
              {db
                ? "Gagal menyinkronkan dengan server. Data di bawah mungkin belum yang terbaru."
                : "Data bank pertanyaan tidak bisa dimuat. Pastikan server masih berjalan, lalu coba lagi."}
            </p>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-white px-4 font-semibold text-on-error-container transition-colors hover:bg-surface-low focus-visible:outline-2 focus-visible:outline-primary"
            >
              <RefreshCw className="size-4" aria-hidden /> Coba lagi
            </button>
          </div>
        )}
        {!db ? (
          !syncError && (
            <div className="flex items-center gap-2 py-20 text-on-surface-variant" role="status">
              <Loader2 className="size-5 motion-safe:animate-spin" aria-hidden /> Memuat data...
            </div>
          )
        ) : (
          <div id="cms-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "questions" && <QuestionsPanel db={db} call={call} />}
            {tab === "categories" && <CategoriesPanel db={db} call={call} />}
            {tab === "import" && <ImportPanel db={db} call={call} />}
            {tab === "settings" && <SettingsPanel db={db} call={call} />}
          </div>
        )}
      </main>

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.type === "ok"
              ? "bg-tertiary text-white"
              : "bg-error-container text-on-error-container"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
