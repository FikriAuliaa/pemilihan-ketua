import { promises as fs } from "fs";
import path from "path";
import { randomInt, randomUUID } from "crypto";
import seed from "./seed-data.json";
import type {
  Category,
  CategoryColor,
  Database,
  ImportItem,
  PublicLive,
  PublicQuestion,
  PublicState,
  Question,
  Settings,
  TimerState,
} from "./types";
import { CATEGORY_COLORS } from "./colors";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

export class DbError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

function now() {
  return new Date().toISOString();
}

function formatCode(n: number) {
  return `Q-${String(n).padStart(3, "0")}`;
}

function buildSeed(): Database {
  const createdAt = now();
  const categories: Category[] = seed.categories.map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color as CategoryColor,
    createdAt,
  }));
  const questions: Question[] = seed.questions.map((q, i) => ({
    id: randomUUID(),
    code: formatCode(i + 1),
    text: q.text,
    categoryId: q.categoryId,
    panelist: q.panelist,
    duration: q.duration,
    notes: q.notes,
    asked: false,
    askedAt: null,
    createdAt,
  }));
  return {
    version: 1,
    counter: questions.length,
    settings: { ...seed.settings },
    categories,
    questions,
    live: { drawId: 0, questionId: null, drawnAt: null },
    timer: freshTimer(seed.settings.defaultTimer),
  };
}

function freshTimer(seconds: number, version = 0): TimerState {
  return { version, duration: seconds, remainingMs: seconds * 1000, startedAt: null };
}

function timerRemaining(t: TimerState, at = Date.now()) {
  return t.startedAt === null ? t.remainingMs : Math.max(0, t.remainingMs - (at - t.startedAt));
}

async function writeDb(db: Database) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DB_FILE);
}

async function loadDb(): Promise<Database> {
  let raw: string;
  try {
    raw = await fs.readFile(DB_FILE, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      const fresh = buildSeed();
      await writeDb(fresh);
      return fresh;
    }
    throw err;
  }
  try {
    const db = JSON.parse(raw) as Database;
    // Data lama belum punya field panelis/durasi.
    for (const q of db.questions) {
      q.panelist ??= "";
      q.duration ??= null;
    }
    db.live ??= { drawId: 0, questionId: null, drawnAt: null };
    db.timer ??= freshTimer(db.settings.defaultTimer);
    return db;
  } catch {
    // Simpan file yang rusak agar tidak hilang, lalu mulai dari seed.
    await fs.rename(DB_FILE, `${DB_FILE}.corrupt-${Date.now()}`);
    const fresh = buildSeed();
    await writeDb(fresh);
    return fresh;
  }
}

// Semua operasi dijalankan berurutan agar tidak ada tulis-menimpa antar request.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export function readDb(): Promise<Database> {
  return enqueue(loadDb);
}

function mutate<T>(fn: (db: Database) => T): Promise<T> {
  return enqueue(async () => {
    const db = await loadDb();
    const result = fn(db);
    await writeDb(db);
    return result;
  });
}

function toPublic(q: Question): PublicQuestion {
  const { notes: _notes, ...rest } = q;
  void _notes;
  return rest;
}

function publicLive(db: Database): PublicLive {
  const q = db.live.questionId ? db.questions.find((x) => x.id === db.live.questionId) : undefined;
  return {
    drawId: db.live.drawId,
    question: q ? toPublic(q) : null,
    timer: db.timer,
    serverNow: Date.now(),
  };
}

/** Kosongkan layar panggung bila soal yang tampil dihapus atau di-reset. */
function clearLiveIf(db: Database, gone: (id: string) => boolean) {
  if (db.live.questionId && gone(db.live.questionId)) {
    db.live = { drawId: db.live.drawId + 1, questionId: null, drawnAt: null };
  }
}

export async function getPublicState(): Promise<PublicState> {
  const db = await readDb();
  return {
    settings: db.settings,
    categories: db.categories,
    questions: db.questions.map(toPublic),
    live: publicLive(db),
  };
}

export async function getLive(): Promise<PublicLive> {
  return publicLive(await readDb());
}

/* ---------- Validasi ---------- */

function cleanText(value: unknown, field: string, max = 2000): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new DbError(`${field} wajib diisi.`);
  }
  const text = value.trim();
  if (text.length > max) throw new DbError(`${field} maksimal ${max} karakter.`);
  return text;
}

function optionalText(value: unknown, max = 4000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function cleanDuration(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 10 || n > 1800) {
    throw new DbError("Durasi bicara harus antara 10 dan 1800 detik.");
  }
  return n;
}

function cleanColor(value: unknown, fallback: CategoryColor): CategoryColor {
  return CATEGORY_COLORS.includes(value as CategoryColor) ? (value as CategoryColor) : fallback;
}

function requireCategory(db: Database, id: unknown): string {
  if (typeof id !== "string" || !db.categories.some((c) => c.id === id)) {
    throw new DbError("Kategori tidak ditemukan.");
  }
  return id;
}

function nextColor(db: Database): CategoryColor {
  return CATEGORY_COLORS[db.categories.length % CATEGORY_COLORS.length];
}

/* ---------- Pengacakan ---------- */

export function drawQuestion(categoryId: string | null) {
  return mutate((db) => {
    if (categoryId && !db.categories.some((c) => c.id === categoryId)) {
      throw new DbError("Kategori tidak ditemukan.", 404);
    }
    const pool = db.questions.filter(
      (q) => !q.asked && (!categoryId || q.categoryId === categoryId),
    );
    if (pool.length === 0) return null;
    const picked = pool[randomInt(pool.length)];
    picked.asked = true;
    picked.askedAt = now();
    db.live = { drawId: db.live.drawId + 1, questionId: picked.id, drawnAt: picked.askedAt };
    // Timer semua layar disetel ke durasi bicara soal ini (atau durasi default), belum berjalan.
    db.timer = freshTimer(picked.duration ?? db.settings.defaultTimer, db.timer.version + 1);
    return publicLive(db);
  });
}

/* ---------- Timer bersama ---------- */

export function controlTimer(action: unknown, seconds: unknown) {
  return mutate((db) => {
    const t = db.timer;
    const at = Date.now();
    const left = timerRemaining(t, at);
    if (action === "start") {
      if (t.startedAt !== null && left > 0) return publicLive(db);
      db.timer = {
        version: t.version + 1,
        duration: t.duration,
        remainingMs: left > 0 ? left : t.duration * 1000,
        startedAt: at,
      };
    } else if (action === "pause") {
      if (t.startedAt === null) return publicLive(db);
      db.timer = { version: t.version + 1, duration: t.duration, remainingMs: left, startedAt: null };
    } else if (action === "reset") {
      const next = seconds === undefined || seconds === null ? t.duration : cleanDuration(seconds);
      db.timer = freshTimer(next ?? t.duration, t.version + 1);
    } else {
      throw new DbError("Aksi timer tidak dikenal.");
    }
    return publicLive(db);
  });
}

/* ---------- Kategori ---------- */

export function createCategory(input: { name?: unknown; color?: unknown }) {
  return mutate((db) => {
    const name = cleanText(input.name, "Nama kategori", 80);
    if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      throw new DbError("Kategori dengan nama itu sudah ada.");
    }
    const category: Category = {
      id: randomUUID(),
      name,
      color: cleanColor(input.color, nextColor(db)),
      createdAt: now(),
    };
    db.categories.push(category);
    return category;
  });
}

export function updateCategory(id: string, input: { name?: unknown; color?: unknown }) {
  return mutate((db) => {
    const category = db.categories.find((c) => c.id === id);
    if (!category) throw new DbError("Kategori tidak ditemukan.", 404);
    if (input.name !== undefined) {
      const name = cleanText(input.name, "Nama kategori", 80);
      if (db.categories.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
        throw new DbError("Kategori dengan nama itu sudah ada.");
      }
      category.name = name;
    }
    if (input.color !== undefined) category.color = cleanColor(input.color, category.color);
    return category;
  });
}

export function deleteCategory(id: string) {
  return mutate((db) => {
    if (!db.categories.some((c) => c.id === id)) {
      throw new DbError("Kategori tidak ditemukan.", 404);
    }
    const removedQuestions = db.questions.filter((q) => q.categoryId === id).length;
    db.categories = db.categories.filter((c) => c.id !== id);
    db.questions = db.questions.filter((q) => q.categoryId !== id);
    clearLiveIf(db, (qid) => !db.questions.some((q) => q.id === qid));
    return { removedQuestions };
  });
}

/* ---------- Pertanyaan ---------- */

export function createQuestion(input: {
  text?: unknown;
  categoryId?: unknown;
  panelist?: unknown;
  duration?: unknown;
  notes?: unknown;
}) {
  return mutate((db) => {
    db.counter += 1;
    const question: Question = {
      id: randomUUID(),
      code: formatCode(db.counter),
      text: cleanText(input.text, "Isi pertanyaan"),
      categoryId: requireCategory(db, input.categoryId),
      panelist: optionalText(input.panelist, 120),
      duration: cleanDuration(input.duration),
      notes: optionalText(input.notes),
      asked: false,
      askedAt: null,
      createdAt: now(),
    };
    db.questions.push(question);
    return question;
  });
}

export function updateQuestion(
  id: string,
  input: {
    text?: unknown;
    categoryId?: unknown;
    panelist?: unknown;
    duration?: unknown;
    notes?: unknown;
    asked?: unknown;
  },
) {
  return mutate((db) => {
    const q = db.questions.find((x) => x.id === id);
    if (!q) throw new DbError("Pertanyaan tidak ditemukan.", 404);
    if (input.text !== undefined) q.text = cleanText(input.text, "Isi pertanyaan");
    if (input.categoryId !== undefined) q.categoryId = requireCategory(db, input.categoryId);
    if (input.panelist !== undefined) q.panelist = optionalText(input.panelist, 120);
    if (input.duration !== undefined) q.duration = cleanDuration(input.duration);
    if (input.notes !== undefined) q.notes = optionalText(input.notes);
    if (typeof input.asked === "boolean") {
      q.asked = input.asked;
      q.askedAt = input.asked ? now() : null;
      if (!input.asked) clearLiveIf(db, (qid) => qid === id);
    }
    return q;
  });
}

export function deleteQuestion(id: string) {
  return mutate((db) => {
    const before = db.questions.length;
    db.questions = db.questions.filter((q) => q.id !== id);
    if (db.questions.length === before) {
      throw new DbError("Pertanyaan tidak ditemukan.", 404);
    }
    clearLiveIf(db, (qid) => qid === id);
    return { ok: true };
  });
}

export function importQuestions(items: unknown, defaultCategoryId: unknown) {
  return mutate((db) => {
    if (!Array.isArray(items) || items.length === 0) {
      throw new DbError("Tidak ada pertanyaan untuk diimpor.");
    }
    if (items.length > 1000) throw new DbError("Maksimal 1000 pertanyaan sekali impor.");

    const fallbackId =
      typeof defaultCategoryId === "string" && db.categories.some((c) => c.id === defaultCategoryId)
        ? defaultCategoryId
        : null;

    let added = 0;
    let skipped = 0;
    const createdCategories: string[] = [];

    for (const raw of items as ImportItem[]) {
      const text = typeof raw?.text === "string" ? raw.text.trim() : "";
      if (!text) {
        skipped += 1;
        continue;
      }
      let categoryId = fallbackId;
      const categoryName = typeof raw.category === "string" ? raw.category.trim() : "";
      if (categoryName) {
        let cat = db.categories.find((c) => c.name.toLowerCase() === categoryName.toLowerCase());
        if (!cat) {
          cat = {
            id: randomUUID(),
            name: categoryName.slice(0, 80),
            color: nextColor(db),
            createdAt: now(),
          };
          db.categories.push(cat);
          createdCategories.push(cat.name);
        }
        categoryId = cat.id;
      }
      if (!categoryId) {
        skipped += 1;
        continue;
      }
      db.counter += 1;
      db.questions.push({
        id: randomUUID(),
        code: formatCode(db.counter),
        text: text.slice(0, 2000),
        categoryId,
        panelist: optionalText(raw.panelist, 120),
        duration: importDuration(raw.duration),
        notes: optionalText(raw.notes),
        asked: false,
        askedAt: null,
        createdAt: now(),
      });
      added += 1;
    }
    return { added, skipped, createdCategories };
  });
}

function importDuration(value: unknown): number | null {
  // Durasi yang tidak valid saat impor diabaikan (pakai default), bukan menggagalkan impor.
  const n = Number(value);
  return Number.isInteger(n) && n >= 10 && n <= 1800 ? n : null;
}

export function resetQuestions(categoryId: string | null) {
  return mutate((db) => {
    let count = 0;
    for (const q of db.questions) {
      if (q.asked && (!categoryId || q.categoryId === categoryId)) {
        q.asked = false;
        q.askedAt = null;
        count += 1;
      }
    }
    clearLiveIf(db, (qid) => !db.questions.find((q) => q.id === qid)?.asked);
    return { reset: count };
  });
}

/* ---------- Pengaturan ---------- */

export function updateSettings(input: Partial<Record<keyof Settings, unknown>>) {
  return mutate((db) => {
    const s = db.settings;
    if (input.eventTitle !== undefined)
      s.eventTitle = cleanText(input.eventTitle, "Judul acara", 120);
    if (input.subtitle !== undefined) s.subtitle = optionalText(input.subtitle, 160);
    if (input.defaultTimer !== undefined) {
      const n = Number(input.defaultTimer);
      if (!Number.isInteger(n) || n < 10 || n > 1800) {
        throw new DbError("Durasi timer harus antara 10 dan 1800 detik.");
      }
      s.defaultTimer = n;
    }
    if (input.timerPresets !== undefined) {
      if (!Array.isArray(input.timerPresets)) throw new DbError("Preset timer tidak valid.");
      const presets = [...new Set(input.timerPresets.map(Number))]
        .filter((n) => Number.isInteger(n) && n >= 10 && n <= 1800)
        .sort((a, b) => a - b)
        .slice(0, 6);
      if (presets.length === 0) throw new DbError("Isi minimal satu preset timer (10–1800 detik).");
      s.timerPresets = presets;
    }
    if (typeof input.showTimer === "boolean") s.showTimer = input.showTimer;
    return s;
  });
}
