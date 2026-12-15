import 'dotenv/config';
import { mkdirSync, existsSync, unlinkSync } from 'fs';
import { dirname } from 'path';
import { Pool } from 'pg';
import Database from 'better-sqlite3';

const out = process.argv[2] ?? '../../data/dist/dictionary.db';
mkdirSync(dirname(out), { recursive: true });
if (existsSync(out)) unlinkSync(out);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

async function main() {
  const db = new Database(out);
  db.pragma('journal_mode = OFF');
  db.pragma('synchronous = OFF');

  db.exec(`
    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);

    CREATE TABLE entries (
      id              INTEGER PRIMARY KEY,
      balochi         TEXT NOT NULL,
      balochi_norm    TEXT NOT NULL,
      pos             TEXT,
      example_balochi TEXT,
      example_fa      TEXT,
      note            TEXT
    );

    CREATE TABLE translations (
      id        INTEGER PRIMARY KEY,
      entry_id  INTEGER NOT NULL,
      lang      TEXT NOT NULL,
      text      TEXT NOT NULL,
      text_norm TEXT NOT NULL
    );
  `);

  const entries = (await pool.query('SELECT * FROM entries ORDER BY id')).rows;
  const trans = (await pool.query('SELECT * FROM translations ORDER BY id'))
    .rows;

  const insE = db.prepare(
    `INSERT INTO entries VALUES (@id,@balochi,@balochi_norm,@pos,@example_balochi,@example_fa,@note)`,
  );
  const insT = db.prepare(
    `INSERT INTO translations VALUES (@id,@entry_id,@lang,@text,@text_norm)`,
  );

  db.transaction(() => {
    for (const e of entries) insE.run(e);
    for (const t of trans) insT.run({ ...t, lang: String(t.lang).trim() });
  })();

  // ایندکس‌ها بعد از درج داده (سریع‌تر)
  db.exec(`
    CREATE INDEX idx_entries_norm ON entries (balochi_norm);
    CREATE INDEX idx_trans_lang_norm ON translations (lang, text_norm);
    CREATE INDEX idx_trans_entry ON translations (entry_id);
  `);

  const version = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const setMeta = db.prepare('INSERT INTO meta VALUES (?, ?)');
  setMeta.run('data_version', version);
  setMeta.run('entry_count', String(entries.length));

  db.exec('VACUUM');
  db.close();
  await pool.end();
  console.log(
    `ساخته شد: ${out} | ${entries.length} مدخل، ${trans.length} معنی، نسخه ${version}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
