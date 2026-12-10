"use client";

import { Save } from "lucide-react";
import { useState } from "react";
import type { Database } from "@/lib/types";
import type { CallApi } from "./AdminApp";
import { Button, Card, Field, inputClass } from "./ui";

const SHORTCUTS: [string, string][] = [
  ["Spasi / Enter", "Acak pertanyaan"],
  ["0", "Pilih Semua Babak"],
  ["1–9", "Pilih babak sesuai urutan di tab Babak"],
  ["S", "Mulai / jeda timer"],
  ["R", "Reset timer"],
  ["T", "Tampilkan / sembunyikan timer"],
  ["F", "Layar penuh (Esc untuk keluar)"],
];

export default function SettingsPanel({ db, call }: { db: Database; call: CallApi }) {
  const [eventTitle, setEventTitle] = useState(db.settings.eventTitle);
  const [subtitle, setSubtitle] = useState(db.settings.subtitle);
  const [defaultTimer, setDefaultTimer] = useState(String(db.settings.defaultTimer));
  const [presets, setPresets] = useState(db.settings.timerPresets.join(", "));
  const [showTimer, setShowTimer] = useState(db.settings.showTimer);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await call(
      "/api/admin/settings",
      "PATCH",
      {
        eventTitle,
        subtitle,
        defaultTimer: Number(defaultTimer),
        timerPresets: presets
          .split(/[,\s]+/)
          .filter(Boolean)
          .map(Number),
        showTimer,
      },
      "Pengaturan disimpan. Layar panggung diperbarui dalam beberapa detik.",
    );
    setSaving(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-[28px] font-bold leading-9 tracking-tight text-on-surface">
        Pengaturan
      </h1>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <form onSubmit={save} className="flex flex-col gap-5">
            <h2 className="font-display text-lg font-semibold text-on-surface">Acara & timer</h2>
            <Field
              label="Judul acara"
              hint="Tampil di header CMS dan dibacakan pembaca layar di layar panggung."
              htmlFor="s-title"
            >
              <input
                id="s-title"
                required
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field
              label="Subjudul"
              hint="Nama kabinet atau periode, untuk catatan panitia."
              htmlFor="s-sub"
            >
              <input
                id="s-sub"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className={inputClass}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Durasi bicara default (detik)"
                hint="Dipakai untuk pertanyaan yang tidak punya durasi sendiri. 10–1800."
                htmlFor="s-timer"
              >
                <input
                  id="s-timer"
                  type="number"
                  min={10}
                  max={1800}
                  required
                  value={defaultTimer}
                  onChange={(e) => setDefaultTimer(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field
                label="Preset timer (detik)"
                hint="Pisahkan dengan koma, maksimal 6."
                htmlFor="s-presets"
              >
                <input
                  id="s-presets"
                  value={presets}
                  onChange={(e) => setPresets(e.target.value)}
                  className={inputClass}
                  placeholder="60, 90, 120, 180"
                />
              </Field>
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={showTimer}
                onChange={(e) => setShowTimer(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span className="text-sm text-on-surface">
                Tampilkan timer bicara di layar panggung secara default
              </span>
            </label>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={saving}>
                <Save className="size-4" aria-hidden /> Simpan pengaturan
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-on-surface">
            Pintasan keyboard layar panggung
          </h2>
          <dl className="mt-4 divide-y divide-outline-variant text-sm">
            {SHORTCUTS.map(([key, desc]) => (
              <div key={key} className="flex items-center justify-between gap-4 py-2">
                <dt>
                  <kbd className="rounded-sm border border-outline-variant bg-surface-low px-2 py-0.5 font-mono text-[13px] font-semibold text-primary">
                    {key}
                  </kbd>
                </dt>
                <dd className="text-right text-on-surface-variant">{desc}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}
