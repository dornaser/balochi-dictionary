import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'fs';
import { Pool } from 'pg';

const out = process.argv[2] ?? '../../data/dist/dictionary.json';

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

async function main() {
  const entries = (
    await pool.query('SELECT id, balochi, pos, note FROM entries ORDER BY id')
  ).rows.map((e) => ({ ...e, fa: [] as string[], en: [] as string[] }));
  const byId = new Map(entries.map((e) => [e.id, e]));

  const trans = (
    await pool.query(
      'SELECT entry_id, lang, text FROM translations ORDER BY id',
    )
  ).rows;
  for (const t of trans) {
    byId.get(t.entry_id)?.[String(t.lang).trim() as 'fa' | 'en'].push(t.text);
  }

  const version = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  mkdirSync('../../data/dist', { recursive: true });
  writeFileSync(out, JSON.stringify({ version, entries }), 'utf8');
  await pool.end();
  console.log(`ساخته شد: ${out} | ${entries.length} مدخل | نسخه ${version}`);
}

main();
