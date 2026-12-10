import type { ImportItem } from "@/lib/types";

const TEXT_KEYS = ["pertanyaan", "question", "text", "isi", "isi pertanyaan", "soal"];
const CATEGORY_KEYS = ["kategori", "category", "amplop", "babak"];
const NOTES_KEYS = ["catatan", "notes", "note", "kunci", "kunci poin", "catatan panelis"];
const PANELIST_KEYS = ["panelis", "panelist", "sumber", "nama panelis"];
const DURATION_KEYS = ["durasi", "duration", "detik"];

function toDuration(value: string | undefined) {
  const n = Number((value ?? "").trim());
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

function stripNumbering(line: string) {
  return line.replace(/^\s*(\d+[.)]|[-*•])\s+/, "").trim();
}

/** Satu pertanyaan per baris. Format opsional: `Pertanyaan | Nama panelis | durasi detik`. */
export function parseLines(input: string): ImportItem[] {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [text, panelist, duration] = line.split("|").map((part) => part.trim());
      return {
        text: stripNumbering(text),
        panelist: panelist || undefined,
        duration: toDuration(duration),
      };
    })
    .filter((item) => item.text.length > 0);
}

function parseCsvRows(input: string): string[][] {
  const firstLine = input.split(/\r?\n/, 1)[0] ?? "";
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim()));
}

export function parseCsv(input: string): ImportItem[] {
  const rows = parseCsvRows(input.replace(/^﻿/, ""));
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const find = (keys: string[]) => header.findIndex((h) => keys.includes(h));
  let textIdx = find(TEXT_KEYS);
  let catIdx = find(CATEGORY_KEYS);
  let panelistIdx = find(PANELIST_KEYS);
  let durationIdx = find(DURATION_KEYS);
  let notesIdx = find(NOTES_KEYS);
  let body = rows.slice(1);

  if (textIdx === -1) {
    // Tanpa header: pertanyaan, kategori, panelis, durasi, catatan.
    textIdx = 0;
    catIdx = 1;
    panelistIdx = 2;
    durationIdx = 3;
    notesIdx = 4;
    body = rows;
  }

  return body
    .map((r) => ({
      text: (r[textIdx] ?? "").trim(),
      category: catIdx >= 0 ? (r[catIdx] ?? "").trim() || undefined : undefined,
      panelist: panelistIdx >= 0 ? (r[panelistIdx] ?? "").trim() || undefined : undefined,
      duration: durationIdx >= 0 ? toDuration(r[durationIdx]) : undefined,
      notes: notesIdx >= 0 ? (r[notesIdx] ?? "").trim() || undefined : undefined,
    }))
    .filter((item) => item.text.length > 0);
}

function pick(obj: Record<string, unknown>, keys: string[]) {
  for (const [k, v] of Object.entries(obj)) {
    if (keys.includes(k.toLowerCase()) && typeof v === "string") return v.trim();
  }
  return undefined;
}

export function parseJson(input: string): ImportItem[] {
  let data: unknown;
  try {
    data = JSON.parse(input);
  } catch {
    throw new Error("File JSON tidak valid.");
  }
  // Mendukung array langsung atau objek { questions: [...] } (misalnya hasil ekspor).
  const list = Array.isArray(data)
    ? data
    : data && typeof data === "object" && Array.isArray((data as { questions?: unknown }).questions)
      ? (data as { questions: unknown[] }).questions
      : null;
  if (!list) throw new Error("JSON harus berupa array pertanyaan.");

  return list
    .map((entry): ImportItem | null => {
      if (typeof entry === "string") return { text: entry.trim() };
      if (entry && typeof entry === "object") {
        const obj = entry as Record<string, unknown>;
        const text = pick(obj, TEXT_KEYS);
        if (!text) return null;
        const rawDuration = Object.entries(obj).find(([k]) =>
          DURATION_KEYS.includes(k.toLowerCase()),
        )?.[1];
        return {
          text,
          category: pick(obj, CATEGORY_KEYS),
          panelist: pick(obj, PANELIST_KEYS),
          duration: toDuration(rawDuration === undefined ? undefined : String(rawDuration)),
          notes: pick(obj, NOTES_KEYS),
        };
      }
      return null;
    })
    .filter((item): item is ImportItem => !!item && item.text.length > 0);
}

function csvCell(value: string) {
  return /[",\n;]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(
  rows: { text: string; category: string; panelist: string; duration: string; notes: string }[],
) {
  const lines = [
    "pertanyaan,kategori,panelis,durasi,catatan",
    ...rows.map((r) =>
      [r.text, r.category, r.panelist, r.duration, r.notes].map(csvCell).join(","),
    ),
  ];
  return "﻿" + lines.join("\n");
}

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
