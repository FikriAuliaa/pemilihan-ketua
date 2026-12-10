"use client";

import { ArrowLeft, Loader2, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import BrandWaves from "@/components/BrandWaves";
import { inputClass } from "./ui";

const COPY = {
  admin: {
    title: "CMS Bank Pertanyaan",
    label: "Password admin",
  },
  stage: {
    title: "Layar Panggung",
    label: "Password panggung",
  },
} as const;

export default function LoginForm({
  scope,
  configured,
}: {
  scope: "admin" | "stage";
  configured: boolean;
}) {
  const copy = COPY[scope];
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, scope }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Login gagal.");
        return;
      }
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="brand-bg relative grid min-h-dvh flex-1 place-items-center overflow-hidden px-4">
      <BrandWaves />
      <form
        onSubmit={submit}
        className="relative z-10 w-full max-w-sm rounded-xl border border-white bg-white/90 p-8 shadow-xl"
      >
        <div className="mb-6 grid size-12 place-items-center rounded-md bg-surface-container text-primary">
          <LockKeyhole className="size-6" aria-hidden />
        </div>
        <h1 className="font-display text-[28px] font-bold leading-9 tracking-tight text-on-surface">
          {copy.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">
          Debat Pemilihan Ketua ITS TV. Khusus panitia.
        </p>

        {!configured ? (
          <p className="mt-6 rounded-md bg-error-container p-3 text-sm text-on-error-container">
            <code>ADMIN_PASSWORD</code> belum diatur. Tambahkan ke file <code>.env</code>, lalu
            jalankan ulang server.
          </p>
        ) : (
          <>
            <label htmlFor="password" className="mt-6 block text-sm font-semibold text-on-surface">
              {copy.label}
            </label>
            <input
              id="password"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} mt-1`}
              placeholder="Masukkan password"
            />
            {error && (
              <p className="mt-3 text-sm font-semibold text-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || !password}
              className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary font-semibold text-white shadow-sm transition-colors hover:bg-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            >
              {loading && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
              Masuk
            </button>
          </>
        )}

        {scope === "admin" && (
          <Link
            href="/"
            className="mt-4 flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary-container"
          >
            <ArrowLeft className="size-4" aria-hidden /> Kembali ke layar panggung
          </Link>
        )}
      </form>
    </main>
  );
}
