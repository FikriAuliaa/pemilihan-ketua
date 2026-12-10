"use client";

import { Download, FileJson, FileSpreadsheet, Upload } from "lucide-react";
import { useState } from "react";
import type { Database, ImportItem } from "@/lib/types";
import type { CallApi } from "./AdminApp";
import { downloadFile, parseCsv, parseJson, parseLines, toCsv } from "./importParsers";
import { Button, Card, Field, inputClass } from "./ui";

type Mode = "paste" | "file";

export default function ImportPanel({ db, call }: { db: Database; call: CallApi }) {
  const [mode, setMode] = useState<Mode>("paste");
  const [defaultCategory, setDefaultCategory] = useState(db.categories[0]?.id ?? "");
  const [pasted, setPasted] = useState("");
  const [fileItems, setFileItems] = useState<ImportItem[]>([]);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const items = mode === "paste" ? parseLines(pasted) : fileItems;
  const needsDefault = items.some((i) => !i.category);
  const categoryExists = (id: string) => db.categories.some((c) => c.id === id);
  const selectedDefault = categoryExists(defaultCategory)
    ? defaultCategory
    : (db.categories[0]?.id ?? "");
  const canImport = items.length > 0 && (!needsDefault || !!selectedDefault);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFileName(file.name);
    setFileError(null);
    try {
      const text = await file.text();
      const parsed = file.name.toLowerCase().endsWith(".json") ? parseJson(text) : parseCsv(text);
      if (parsed.length === 0) throw new Error("Tidak ada pertanyaan yang terbaca dari file ini.");
      setFileItems(parsed);
    } catch (err) {
      setFileItems([]);
      setFileError(err instanceof Error ? err.message : "Gagal membaca file.");
    }
  }

  async function runImport() {
    setBusy(true);
    const res = await call<{ added: number; skipped: number; createdCategories: string[] }>(
      "/api/admin/questions/import",
      "POST",
      { items, defaultCategoryId: selectedDefault || null },
    );
    setBusy(false);
    if (!res) return;
    const extra = [
      res.skipped ? `${res.skipped} dilewati` : "",
      res.createdCategories.length ? `kategori baru: ${res.createdCategories.join(", ")}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    window.alert(`${res.added} pertanyaan berhasil diimpor.${extra ? `\n${extra}` : ""}`);
    if (mode === "paste") setPasted("");
    else {
      setFileItems([]);
      setFileName("");
    }
  }

  const exportRows = () =>
    db.questions.map((q) => ({
      text: q.text,
      category: db.categories.find((c) => c.id === q.categoryId)?.name ?? "",
      panelist: q.panelist,
      duration: q.duration ? String(q.duration) : "",
      notes: q.notes,
    }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-[28px] font-bold leading-9 tracking-tight text-on-surface">
        Impor & Ekspor Pertanyaan
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
        <Card className="p-4 sm:p-6">
          <div className="mb-5 inline-flex rounded-md border border-outline-variant bg-surface-low p-1">
            {(
              [
                ["paste", "Tempel teks"],
                ["file", "File CSV / JSON"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                aria-pressed={mode === id}
                className={`min-h-11 rounded-sm px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                  mode === id
                    ? "bg-primary text-white"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            <Field
              label="Babak tujuan"
              hint={
                mode === "paste"
                  ? "Semua baris akan masuk ke babak ini."
                  : "Dipakai untuk baris yang kolom kategorinya kosong. Nama babak yang belum ada akan dibuat otomatis."
              }
              htmlFor="imp-cat"
            >
              <select
                id="imp-cat"
                value={selectedDefault}
                onChange={(e) => setDefaultCategory(e.target.value)}
                className={inputClass}
              >
                {db.categories.length === 0 && <option value="">Belum ada babak</option>}
                {db.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>

            {mode === "paste" ? (
              <Field
                label="Daftar pertanyaan"
                hint="Satu pertanyaan per baris. Penomoran (1. / 2) / -) dibuang otomatis. Format opsional: Pertanyaan? | Nama panelis | durasi detik"
                htmlFor="imp-text"
              >
                <textarea
                  id="imp-text"
                  rows={10}
                  value={pasted}
                  onChange={(e) => setPasted(e.target.value)}
                  className={`${inputClass} font-mono text-[13px] leading-relaxed`}
                  placeholder={
                    "1. Apa prioritas utama Anda sebagai ketua?\n2. Bagaimana Anda menangani anggota yang pasif? | Dewan Pembina | 90"
                  }
                />
              </Field>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-outline-variant bg-surface-low px-4 py-10 text-center transition-colors hover:border-primary focus-within:outline-2 focus-within:outline-primary">
                  <Upload className="size-6 text-primary" aria-hidden />
                  <span className="text-sm font-semibold text-on-surface">
                    {fileName || "Pilih file .csv atau .json"}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    CSV: kolom pertanyaan, kategori, panelis, durasi, catatan. JSON: array teks atau
                    objek
                  </span>
                  <input
                    type="file"
                    accept=".csv,.json,text/csv,application/json"
                    onChange={onFile}
                    className="sr-only"
                  />
                </label>
                {fileError && (
                  <p className="text-sm font-semibold text-error" role="alert">
                    {fileError}
                  </p>
                )}
              </div>
            )}

            {items.length > 0 && (
              <div className="rounded-md border border-outline-variant">
                <p className="border-b border-outline-variant bg-surface-low px-3 py-2 text-xs font-semibold text-on-surface-variant">
                  Pratinjau: {items.length} pertanyaan siap diimpor
                </p>
                <ul className="max-h-60 divide-y divide-outline-variant overflow-y-auto text-sm">
                  {items.slice(0, 50).map((item, i) => (
                    <li key={i} className="flex gap-3 px-3 py-2">
                      <span className="tabular w-6 shrink-0 text-right font-mono text-[13px] text-on-surface-variant">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-on-surface">{item.text}</p>
                        {(item.category || item.panelist || item.duration || item.notes) && (
                          <p className="mt-0.5 text-xs text-on-surface-variant">
                            {[
                              item.category,
                              item.panelist && `Panelis: ${item.panelist}`,
                              item.duration && `${item.duration}d`,
                              item.notes,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="primary" onClick={runImport} disabled={!canImport || busy}>
                <Upload className="size-4" aria-hidden />
                Impor {items.length > 0 ? `${items.length} pertanyaan` : ""}
              </Button>
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-on-surface">Templat</h2>
            <p className="mt-1 text-xs text-on-surface-variant">
              Isi templat di Excel/Google Sheets, simpan sebagai CSV, lalu impor.
            </p>
            <Button
              className="mt-3 w-full"
              onClick={() =>
                downloadFile(
                  "templat-pertanyaan.csv",
                  toCsv([
                    {
                      text: "Apa prioritas utama Anda di bulan pertama?",
                      category: "Visi & Misi",
                      panelist: "Dewan Pembina ITS TV",
                      duration: "120",
                      notes: "Target terukur",
                    },
                    {
                      text: "Bagaimana Anda menangani konflik antar-divisi?",
                      category: "Kepemimpinan",
                      panelist: "",
                      duration: "",
                      notes: "",
                    },
                  ]),
                  "text/csv;charset=utf-8",
                )
              }
            >
              <Download className="size-4" aria-hidden /> Unduh templat CSV
            </Button>
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Ekspor / cadangan
            </h2>
            <p className="mt-1 text-xs text-on-surface-variant">
              Simpan salinan bank soal. File hasil ekspor bisa diimpor kembali.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Button
                onClick={() =>
                  downloadFile("bank-soal-itstv.csv", toCsv(exportRows()), "text/csv;charset=utf-8")
                }
              >
                <FileSpreadsheet className="size-4" aria-hidden /> Ekspor CSV
              </Button>
              <Button
                onClick={() =>
                  downloadFile(
                    "bank-soal-itstv.json",
                    JSON.stringify(exportRows(), null, 2),
                    "application/json",
                  )
                }
              >
                <FileJson className="size-4" aria-hidden /> Ekspor JSON
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
