import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import { normalize } from '@balochi/shared';

export type Direction = 'fa-bal' | 'en-bal' | 'bal';

@Injectable()
export class SearchService implements OnModuleDestroy {
  private pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  onModuleDestroy() {
    return this.pool.end();
  }

  async search(q: string, dir: Direction, limit = 20) {
    const n = normalize(q);
    if (!n) return [];

    if (dir === 'bal') return this.searchBalochi(n, limit);
    return this.searchToBalochi(n, dir === 'fa-bal' ? 'fa' : 'en', limit);
  }

  // بلوچی -> فارسی و انگلیسی
  private async searchBalochi(n: string, limit: number) {
    const { rows } = await this.pool.query(
      `SELECT e.id, e.balochi, e.pos, e.note,
         COALESCE(json_agg(DISTINCT t.text) FILTER (WHERE t.lang = 'fa'), '[]') AS fa,
         COALESCE(json_agg(DISTINCT t.text) FILTER (WHERE t.lang = 'en'), '[]') AS en,
         CASE
           WHEN e.balochi_norm = $1 THEN 1
           WHEN e.balochi_norm LIKE $1 || '%' THEN 2
           ELSE 3
         END AS rank,
         similarity(e.balochi_norm, $1) AS sim
       FROM entries e
       LEFT JOIN translations t ON t.entry_id = e.id
       WHERE e.balochi_norm LIKE $1 || '%' OR e.balochi_norm % $1
       GROUP BY e.id
       ORDER BY rank, sim DESC, e.balochi_norm
       LIMIT $2`,
      [n, limit],
    );
    return rows;
  }
  // فارسی یا انگلیسی -> بلوچی
  private async searchToBalochi(n: string, lang: 'fa' | 'en', limit: number) {
    const { rows } = await this.pool.query(
      `SELECT e.id, e.balochi, e.pos, e.note,
         json_agg(DISTINCT t.text) AS matched,
         MIN(CASE
           WHEN t.text_norm = $1 THEN 1
           WHEN t.text_norm LIKE $1 || '%' THEN 2
           ELSE 3
         END) AS rank,
         MAX(similarity(t.text_norm, $1)) AS sim
       FROM translations t
       JOIN entries e ON e.id = t.entry_id
       WHERE t.lang = $2
         AND (t.text_norm LIKE $1 || '%' OR t.text_norm % $1)
       GROUP BY e.id
       ORDER BY rank, sim DESC, e.balochi_norm
       LIMIT $3`,
      [n, lang, limit],
    );
    return rows;
  }
}
