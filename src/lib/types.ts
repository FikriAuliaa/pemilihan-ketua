export type CategoryColor =
  "blue" | "gold" | "red" | "cyan" | "violet" | "emerald" | "orange" | "pink";

export interface Category {
  id: string;
  name: string;
  color: CategoryColor;
  createdAt: string;
}

export interface Question {
  id: string;
  code: string;
  text: string;
  categoryId: string;
  /** Nama panelis atau sumber pertanyaan. */
  panelist: string;
  /** Durasi bicara khusus pertanyaan ini (detik). null = pakai durasi default. */
  duration: number | null;
  /** Catatan / kunci poin untuk panelis. Tidak pernah dikirim ke layar panggung. */
  notes: string;
  asked: boolean;
  askedAt: string | null;
  createdAt: string;
}

export interface Settings {
  eventTitle: string;
  subtitle: string;
  /** Durasi timer default dalam detik. */
  defaultTimer: number;
  /** Pilihan preset timer dalam detik. */
  timerPresets: number[];
  /** Apakah timer tampil secara default di layar panggung. */
  showTimer: boolean;
}

export interface Database {
  version: 1;
  counter: number;
  settings: Settings;
  categories: Category[];
  questions: Question[];
}

export type PublicQuestion = Omit<Question, "notes">;

export interface PublicState {
  settings: Settings;
  categories: Category[];
  questions: PublicQuestion[];
}

export interface ImportItem {
  text: string;
  category?: string;
  panelist?: string;
  duration?: number;
  notes?: string;
}
