import 'dotenv/config';
import { readFileSync } from 'fs';
import { parse } from 'csv-parse/sync';
import { Pool } from 'pg';
import { normalize, canonical } from '@balochi/shared';

const file = process.argv[2];
if (!file) {
  console.error('Usage: tsx scripts/import-csv.ts <path-to-csv>');
  process.exit(1);
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const split = (s: string) =>
  (s ?? '')
    .split(/[;،]/)
    .map((x) => x.trim())
    .filter(Boolean);

async function main() {
  const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const rows: Record<string, string>[] = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  const client = await pool.connect();
  let entries = 0;
  let translations = 0;
  let skipped = 0;

  try {
    await client.query('BEGIN');

    for (const [i, r] of rows.entries()) {
      const balochi = canonical(r.balochi);
      if (!balochi) {
        console.warn(`ردیف ${i + 2}: کلمه بلوچی خالی است، رد شد`);
        skipped++;
        continue;
      }

      const res = await client.query(
        `INSERT INTO entries (balochi, balochi_norm, pos, example_balochi, example_fa, note)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (balochi, (COALESCE(pos, '')))
         DO UPDATE SET
           example_balochi = COALESCE(EXCLUDED.example_balochi, entries.example_balochi),
           example_fa      = COALESCE(EXCLUDED.example_fa, entries.example_fa),
           note            = COALESCE(EXCLUDED.note, entries.note)
         RETURNING id`,
        [
          balochi,
          normalize(balochi),
          r.pos || null,
          r.example_balochi || null,
          r.example_fa || null,
          r.note || null,
        ],
      );
      const entryId: number = res.rows[0].id;
      entries++;

      for (const [lang, col] of [
        ['fa', r.fa],
        ['en', r.en],
      ] as const) {
        for (const t of split(col)) {
          const ins = await client.query(
            `INSERT INTO translations (entry_id, lang, text, text_norm)
             SELECT $1, $2, $3, $4
             WHERE NOT EXISTS (
               SELECT 1 FROM translations
               WHERE entry_id = $1 AND lang = $2 AND text_norm = $4
             )`,
            [entryId, lang, t, normalize(t)],
          );
          translations += ins.rowCount ?? 0;
        }
      }
    }

    await client.query('COMMIT');
    console.log(
      `تمام شد: ${entries} مدخل، ${translations} معنی، ${skipped} ردیف ردشده`,
    );
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('خطا، هیچ‌چیز ذخیره نشد:', e);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
