"use client";

import {
  CircleCheck,
  FileQuestion,
  History,
  Pencil,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import type { Database, Question } from "@/lib/types";
import type { CallApi } from "./AdminApp";
import { Button, Card, Field, inputClass } from "./ui";

type Draft = {
  categoryId: string;
  text: string;
  panelist: string;
  duration: string;
  notes: string;
};

const emptyDraft = (categoryId: string): Draft => ({
  categoryId,
  text: "",
  panelist: "",
  duration: "",
  notes: "",
});

export default function QuestionsPanel({ db, call }: { db: Database; call: CallApi }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<"all" | "available" | "used">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(db.categories[0]?.id ?? ""));
  const [saving, setSaving] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const categoryById = (id: string) => db.categories.find((c) => c.id === id);
  const activeCategory = category !== "all" ? categoryById(category) : undefined;
  const editing = editingId ? db.questions.find((q) => q.id === editingId) : undefined;
  const draftCategory = categoryById(draft.categoryId)
    ? draft.categoryId
    : (db.categories[0]?.id ?? "");

  const total = db.questions.length;
  const used = db.questions.filter((q) => q.asked).length;
  const usedInScope = db.questions.filter(
    (q) => q.asked && (!activeCategory || q.categoryId === activeCategory.id),
  ).length;

  const kw = query.trim().toLowerCase();
  const filtered = db.questions.filter(
    (q) =>
      (category === "all" || q.categoryId === category) &&
      (status === "all" || (status === "used" ? q.asked : !q.asked)) &&
      (!kw ||
        q.text.toLowerCase().includes(kw) ||
        q.code.toLowerCase().includes(kw) ||
        q.panelist.toLowerCase().includes(kw)),
  );

  const durationOptions = [...new Set([...db.settings.timerPresets, editing?.duration ?? 0])]
    .filter((n) => n > 0)
    .sort((a, b) => a - b);

  function resetForm() {
    setEditingId(null);
    setDraft(emptyDraft(draftCategory));
  }

  function startEdit(q: Question) {
    setEditingId(q.id);
    setDraft({
      categoryId: q.categoryId,
      text: q.text,
      panelist: q.panelist,
      duration: q.duration ? String(q.duration) : "",
      notes: q.notes,
    });
    textRef.current?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const body = {
      categoryId: draftCategory,
      text: draft.text,
      panelist: draft.panelist,
      duration: draft.duration ? Number(draft.duration) : null,
      notes: draft.notes,
    };
    const res = editingId
      ? await call(`/api/admin/questions/${editingId}`, "PATCH", body, "Pertanyaan diperbarui.")
      : await call("/api/admin/questions", "POST", body, "Pertanyaan disimpan.");
    setSaving(false);
    if (res) resetForm();
  }

  async function remove(q: Question) {
    if (!window.confirm(`Hapus pertanyaan ${q.code}?\n\n"${q.text}"`)) return;
    const res = await call(
      `/api/admin/questions/${q.id}`,
      "DELETE",
      undefined,
      "Pertanyaan dihapus.",
    );
    if (res && editingId === q.id) resetForm();
  }

  function toggleStatus(q: Question) {
    call(
      `/api/admin/questions/${q.id}`,
      "PATCH",
      { asked: !q.asked },
      q.asked ? `${q.code} kembali tersedia.` : `${q.code} ditandai sudah keluar.`,
    );
  }

  function resetStatus() {
    const scope = activeCategory ? `babak "${activeCategory.name}"` : "semua babak";
    if (
      !window.confirm(
        `Reset status ${scope}? Semua pertanyaan di dalamnya kembali tersedia untuk diundi.`,
      )
    )
      return;
    call(
      "/api/admin/reset",
      "POST",
      activeCategory ? { categoryId: activeCategory.id } : {},
      `Status ${scope} direset.`,
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Judul & reset */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-[28px] font-bold leading-9 tracking-tight text-on-surface">
          Kelola Bank Pertanyaan Debat
        </h1>
        <Button onClick={resetStatus} disabled={usedInScope === 0}>
          <RotateCcw className="size-[18px]" aria-hidden />
          {activeCategory ? `Reset Status: ${activeCategory.name}` : "Reset Status Acakan"}
        </Button>
      </section>

      {/* Ringkasan */}
      <section aria-label="Ringkasan bank soal" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Total Pertanyaan",
            value: total,
            Icon: FileQuestion,
            tone: "text-on-surface",
            icon: "text-primary",
          },
          {
            label: "Siap Diundi",
            value: total - used,
            Icon: CircleCheck,
            tone: "text-tertiary",
            icon: "text-tertiary",
          },
          {
            label: "Sudah Keluar",
            value: used,
            Icon: History,
            tone: "text-on-surface-variant",
            icon: "text-on-surface-variant",
          },
        ].map(({ label, value, Icon, tone, icon }) => (
          <article
            key={label}
            className="flex items-center justify-between gap-4 rounded-lg border border-outline-variant bg-white p-6"
          >
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.2px] text-on-surface-variant">
                {label}
              </span>
              <span className={`tabular font-display text-[28px] font-bold leading-9 ${tone}`}>
                {value}
              </span>
            </div>
            <Icon className={`size-7 ${icon}`} aria-hidden />
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Formulir input / sunting */}
        <aside className="flex flex-col gap-4 rounded-lg border border-outline-variant bg-white p-6 xl:col-span-4">
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant pb-2">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              {editing ? `Sunting ${editing.code}` : "Input Pertanyaan Baru"}
            </h2>
            {editing && (
              <span className="rounded-full bg-surface-container px-2 py-1 font-mono text-[13px] font-semibold text-primary">
                {editing.code}
              </span>
            )}
          </div>

          {db.categories.length === 0 ? (
            <p className="text-sm text-on-surface-variant">
              Buat babak terlebih dahulu di tab Babak sebelum menambah pertanyaan.
            </p>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <Field label="Kategori / Babak Debat" htmlFor="q-cat">
                <select
                  id="q-cat"
                  value={draftCategory}
                  onChange={(e) => setDraft({ ...draft, categoryId: e.target.value })}
                  className={inputClass}
                >
                  {db.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Teks Pertanyaan" htmlFor="q-text">
                <textarea
                  id="q-text"
                  ref={textRef}
                  required
                  rows={4}
                  value={draft.text}
                  onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                  className={inputClass}
                  placeholder="Tulis pertanyaan debat Calon Ketua ITS TV 2027..."
                />
              </Field>
              <Field label="Nama Panelis / Sumber" htmlFor="q-panelist">
                <input
                  id="q-panelist"
                  value={draft.panelist}
                  onChange={(e) => setDraft({ ...draft, panelist: e.target.value })}
                  className={inputClass}
                  placeholder="Contoh: Dewan Pembina ITS TV"
                />
              </Field>
              <Field label="Durasi Bicara Default" htmlFor="q-duration">
                <select
                  id="q-duration"
                  value={draft.duration}
                  onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                  className={inputClass}
                >
                  <option value="">Ikuti pengaturan ({db.settings.defaultTimer} detik)</option>
                  {durationOptions.map((n) => (
                    <option key={n} value={n}>
                      {n} detik ({n % 60 === 0 ? `${n / 60} menit` : `${(n / 60).toFixed(1)} menit`}
                      )
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Catatan / Kunci Poin Panelis"
                hint="Hanya terlihat di CMS, tidak tampil di layar panggung."
                htmlFor="q-notes"
              >
                <textarea
                  id="q-notes"
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  className={inputClass}
                  placeholder="Opsional"
                />
              </Field>
              <div className="flex flex-col gap-2 pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={saving || !draft.text.trim()}
                  className="w-full"
                >
                  <Save className="size-[18px]" aria-hidden />
                  {editing ? "Perbarui Pertanyaan" : "Simpan Pertanyaan"}
                </Button>
                {editing && (
                  <Button onClick={resetForm} className="w-full text-on-surface-variant">
                    Batal Edit
                  </Button>
                )}
              </div>
            </form>
          )}
        </aside>

        {/* Filter & tabel */}
        <div className="flex flex-col gap-4 xl:col-span-8">
          <Card className="flex flex-col gap-4 p-4">
            <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
              <div className="md:col-span-7">
                <Field label="Cari pertanyaan" htmlFor="q-search">
                  <div className="relative flex items-center">
                    <Search
                      className="pointer-events-none absolute left-4 size-[18px] text-on-surface-variant"
                      aria-hidden
                    />
                    <input
                      id="q-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className={`${inputClass} pl-11`}
                      placeholder="Teks pertanyaan, panelis, atau kode"
                    />
                  </div>
                </Field>
              </div>
              <div className="md:col-span-5">
                <Field label="Status acakan" htmlFor="q-status">
                  <select
                    id="q-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as typeof status)}
                    className={inputClass}
                  >
                    <option value="all">Semua Status</option>
                    <option value="available">Tersedia (Belum Keluar)</option>
                    <option value="used">Sudah Keluar</option>
                  </select>
                </Field>
              </div>
            </div>
            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label="Filter babak"
            >
              {[{ id: "all", name: "Semua Babak" }, ...db.categories].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  aria-pressed={category === c.id}
                  className={`min-h-11 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                    category === c.id
                      ? "bg-primary text-white"
                      : "border border-outline-variant bg-surface-low text-on-surface hover:bg-surface-container"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead className="border-b border-outline-variant bg-surface-low">
                  <tr>
                    {["Kode", "Pertanyaan & Panelis", "Babak", "Status", "Aksi"].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className={`px-4 py-4 text-xs font-semibold uppercase tracking-[0.2px] text-on-surface-variant ${
                          h === "Aksi" ? "text-right" : ""
                        }`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-8 text-center text-sm text-on-surface-variant"
                      >
                        {total === 0
                          ? "Belum ada pertanyaan. Isi formulir di samping atau gunakan tab Impor & Ekspor."
                          : "Tidak ada pertanyaan yang sesuai dengan filter."}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((q) => (
                      <tr
                        key={q.id}
                        className={`transition-colors hover:bg-surface-low/60 ${editingId === q.id ? "bg-surface-low" : ""}`}
                      >
                        <td className="tabular whitespace-nowrap px-4 py-4 align-top font-mono text-[13px] font-semibold text-primary">
                          {q.code}
                        </td>
                        <td className="min-w-56 px-4 py-4 align-top">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm text-on-surface">{q.text}</span>
                            <span className="text-xs font-semibold text-on-surface-variant">
                              Panelis: {q.panelist || "Umum"} ·{" "}
                              {q.duration ?? db.settings.defaultTimer}d
                            </span>
                            {q.notes && (
                              <span className="text-xs text-tertiary">Catatan: {q.notes}</span>
                            )}
                          </div>
                        </td>
                        <td className="min-w-24 max-w-36 px-4 py-4 align-top text-xs font-semibold text-on-surface-variant">
                          {categoryById(q.categoryId)?.name ?? "Tanpa babak"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 align-top">
                          <button
                            type="button"
                            onClick={() => toggleStatus(q)}
                            title={
                              q.asked
                                ? "Klik untuk ubah ke Tersedia"
                                : "Klik untuk tandai Sudah Keluar"
                            }
                            className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                              q.asked
                                ? "bg-surface-high text-on-surface-variant hover:bg-surface-highest"
                                : "bg-tertiary-container text-on-tertiary-container"
                            }`}
                          >
                            {q.asked ? (
                              <History className="size-4" aria-hidden />
                            ) : (
                              <CircleCheck className="size-4" aria-hidden />
                            )}
                            {q.asked ? "Sudah Keluar" : "Tersedia"}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-right align-top">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(q)}
                              aria-label={`Edit ${q.code}`}
                              className="inline-flex size-11 items-center justify-center rounded-md border border-outline-variant bg-surface-low text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <Pencil className="size-4" aria-hidden />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(q)}
                              aria-label={`Hapus ${q.code}`}
                              className="inline-flex size-11 items-center justify-center rounded-md bg-error-container text-on-error-container transition-colors hover:bg-error hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
