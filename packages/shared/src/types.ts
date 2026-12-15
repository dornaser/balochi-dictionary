export interface DictEntry {
  id: number;
  balochi: string;
  pos: string | null;
  note: string | null;
  fa: string[];
  en: string[];
}

export type Direction = "fa-bal" | "en-bal" | "bal";

export interface SearchResult {
  entry: DictEntry;
  rank: 1 | 2 | 3; // 1 دقیق، 2 پیشوندی، 3 فازی
  matched?: string; // متنی که با آن تطابق پیدا شد (برای جهت‌های فارسی/انگلیسی)
}
