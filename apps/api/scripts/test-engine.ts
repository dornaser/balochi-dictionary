import Database from 'better-sqlite3';
import { SearchEngine, type DictEntry } from '@balochi/shared';

const db = new Database('../../data/dist/dictionary.db', { readonly: true });

const entries: DictEntry[] = db
  .prepare('SELECT id, balochi, pos, note FROM entries ORDER BY id')
  .all()
  .map((e: any) => ({ ...e, fa: [], en: [] }));

const byId = new Map(entries.map((e) => [e.id, e]));
for (const t of db
  .prepare('SELECT entry_id, lang, text FROM translations')
  .all() as any[]) {
  byId.get(t.entry_id)?.[t.lang as 'fa' | 'en'].push(t.text);
}

let t0 = performance.now();
const engine = new SearchEngine(entries);
console.log(`ساخت ایندکس: ${(performance.now() - t0).toFixed(1)}ms`);

const tests: [string, 'fa-bal' | 'en-bal' | 'bal'][] = [
  ['آب', 'fa-bal'],
  ['كتاب', 'fa-bal'],
  ['water', 'en-bal'],
  ['WATER', 'en-bal'],
  ['watr', 'en-bal'],
  ['شپ', 'bal'],
  ['گو', 'bal'],
  ['', 'bal'],
];

for (const [q, dir] of tests) {
  t0 = performance.now();
  const r = engine.search(q, dir);
  const ms = (performance.now() - t0).toFixed(2);
  console.log(
    `[${dir}] "${q}" → ${ms}ms`,
    r.map((x) => `${x.entry.balochi}(r${x.rank})`).join(', ') || '(خالی)',
  );
}
