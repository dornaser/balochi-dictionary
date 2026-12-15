import { normalize } from "./normalize";
import { levenshtein } from "./levenshtein";
import type { DictEntry, Direction, SearchResult } from "./types";

interface Key {
  norm: string;
  entryIdx: number;
  raw: string;
}

class FieldIndex {
  private keys: Key[] = [];
  private exact = new Map<string, number[]>();

  add(raw: string, entryIdx: number) {
    const norm = normalize(raw);
    if (!norm) return;
    this.keys.push({ norm, entryIdx, raw });
  }

  /** بعد از افزودن همه‌ی کلیدها صدا زده شود */
  finalize() {
    this.keys.sort((a, b) => (a.norm < b.norm ? -1 : a.norm > b.norm ? 1 : 0));
    this.exact.clear();
    this.keys.forEach((k, i) => {
      const list = this.exact.get(k.norm);
      if (list) list.push(i);
      else this.exact.set(k.norm, [i]);
    });
  }

  exactMatches(q: string): Key[] {
    return (this.exact.get(q) ?? []).map((i) => this.keys[i]);
  }

  /** اولین اندیسی که norm >= q */
  private lowerBound(q: string): number {
    let lo = 0;
    let hi = this.keys.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.keys[mid].norm < q) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  prefixMatches(q: string, limit: number): Key[] {
    const out: Key[] = [];
    for (let i = this.lowerBound(q); i < this.keys.length; i++) {
      const k = this.keys[i];
      if (!k.norm.startsWith(q)) break;
      if (k.norm !== q) out.push(k);
      if (out.length >= limit) break;
    }
    return out;
  }

  fuzzyMatches(q: string, max: number): Key[] {
    const out: Key[] = [];
    for (const k of this.keys) {
      if (Math.abs(k.norm.length - q.length) > max) continue;
      if (levenshtein(q, k.norm, max) <= max) out.push(k);
    }
    return out;
  }
}

export class SearchEngine {
  private entries: DictEntry[] = [];
  private idx: Record<Direction, FieldIndex> = {
    bal: new FieldIndex(),
    "fa-bal": new FieldIndex(),
    "en-bal": new FieldIndex(),
  };

  constructor(entries: DictEntry[]) {
    this.entries = entries;
    entries.forEach((e, i) => {
      this.idx.bal.add(e.balochi, i);
      e.fa.forEach((t) => this.idx["fa-bal"].add(t, i));
      e.en.forEach((t) => this.idx["en-bal"].add(t, i));
    });
    Object.values(this.idx).forEach((f) => f.finalize());
  }

  search(query: string, dir: Direction, limit = 20): SearchResult[] {
    const q = normalize(query);
    if (!q) return [];

    const index = this.idx[dir];
    const found = new Map<number, SearchResult>();

    const put = (k: Key, rank: 1 | 2 | 3) => {
      const old = found.get(k.entryIdx);
      if (old && old.rank <= rank) return;
      found.set(k.entryIdx, {
        entry: this.entries[k.entryIdx],
        rank,
        matched: dir === "bal" ? undefined : k.raw,
      });
    };

    index.exactMatches(q).forEach((k) => put(k, 1));
    index.prefixMatches(q, limit * 3).forEach((k) => put(k, 2));

    // فازی فقط وقتی نتیجه کم است و کلمه به‌اندازه‌ی کافی بلند است
    if (found.size < limit && q.length >= 3) {
      const max = q.length >= 7 ? 2 : 1;
      index.fuzzyMatches(q, max).forEach((k) => put(k, 3));
    }

    return [...found.values()]
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          a.entry.balochi.length - b.entry.balochi.length ||
          a.entry.id - b.entry.id,
      )
      .slice(0, limit);
  }
}
