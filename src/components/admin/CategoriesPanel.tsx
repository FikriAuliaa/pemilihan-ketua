"use client";

import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { Category, Database } from "@/lib/types";
import type { CallApi } from "./AdminApp";
import { Button, Card, Field, inputClass } from "./ui";

function CategoryRow({
  category,
  index,
  count,
  used,
  call,
}: {
  category: Category;
  index: number;
  count: number;
  used: number;
  call: CallApi;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);

  async function save() {
    const res = await call(
      `/api/admin/categories/${category.id}`,
      "PATCH",
      { name },
      "Babak diperbarui.",
    );
    if (res) setEditing(false);
  }

  async function remove() {
    const msg =
      count > 0
        ? `Hapus babak "${category.name}"?\n\n${count} pertanyaan di dalamnya juga akan ikut terhapus.`
        : `Hapus babak "${category.name}"?`;
    if (!window.confirm(msg)) return;
    await call(`/api/admin/categories/${category.id}`, "DELETE", undefined, "Babak dihapus.");
  }

  if (editing) {
    return (
      <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="sm:flex-1">
          <Field label="Nama babak" htmlFor={`cat-name-${category.id}`}>
            <input
              id={`cat-name-${category.id}`}
              value={name}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              className={inputClass}
            />
          </Field>
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="primary" onClick={save} disabled={!name.trim()}>
            <Check className="size-4" aria-hidden /> Simpan
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditing(false);
              setName(category.name);
            }}
          >
            <X className="size-4" aria-hidden /> Batal
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 p-4">
      <span
        className="tabular grid size-8 shrink-0 place-items-center rounded-sm bg-surface-container font-mono text-[13px] font-semibold text-primary"
        title={`Tombol ${index + 1} di layar panggung`}
      >
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-on-surface">{category.name}</p>
        <p className="text-xs text-on-surface-variant">
          {count} pertanyaan · {count - used} siap diundi
        </p>
      </div>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setEditing(true)}
        aria-label={`Edit ${category.name}`}
      >
        <Pencil className="size-4" aria-hidden />
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={remove}
        aria-label={`Hapus ${category.name}`}
        className="hover:text-error"
      >
        <Trash2 className="size-4" aria-hidden />
      </Button>
    </li>
  );
}

export default function CategoriesPanel({ db, call }: { db: Database; call: CallApi }) {
  const [name, setName] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const res = await call("/api/admin/categories", "POST", { name }, "Babak ditambahkan.");
    if (res) setName("");
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-[28px] font-bold leading-9 tracking-tight text-on-surface">
        Kelola Babak Debat
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <div className="border-b border-outline-variant px-4 py-3">
            <h2 className="font-display text-lg font-semibold text-on-surface">Daftar babak</h2>
            <p className="text-xs text-on-surface-variant">
              Nomor di kiri adalah tombol angka untuk memilih babak di layar panggung (0 = Semua
              Babak).
            </p>
          </div>
          {db.categories.length === 0 ? (
            <p className="p-10 text-center text-sm text-on-surface-variant">Belum ada babak.</p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {db.categories.map((c, i) => {
                const qs = db.questions.filter((q) => q.categoryId === c.id);
                return (
                  <CategoryRow
                    key={c.id}
                    category={c}
                    index={i}
                    count={qs.length}
                    used={qs.filter((q) => q.asked).length}
                    call={call}
                  />
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="p-6 lg:col-span-4">
          <form onSubmit={add} className="flex flex-col gap-4">
            <h2 className="font-display text-lg font-semibold text-on-surface">Tambah babak</h2>
            <Field label="Nama babak" htmlFor="cat-new-name">
              <input
                id="cat-new-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                placeholder="Contoh: Amplop A, Leadership"
              />
            </Field>
            <Button type="submit" variant="primary" disabled={!name.trim()}>
              <Plus className="size-4" aria-hidden /> Tambah babak
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
