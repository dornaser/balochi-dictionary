CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS entries (
  id              SERIAL PRIMARY KEY,
  balochi         TEXT NOT NULL,
  balochi_norm    TEXT NOT NULL,
  pos             TEXT,
  example_balochi TEXT,
  example_fa      TEXT,
  note            TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_entries_word_pos
  ON entries (balochi, (COALESCE(pos, '')));

CREATE TABLE IF NOT EXISTS translations (
  id         SERIAL PRIMARY KEY,
  entry_id   INTEGER NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  lang       CHAR(2) NOT NULL CHECK (lang IN ('fa', 'en')),
  text       TEXT NOT NULL,
  text_norm  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_entries_norm_trgm
  ON entries USING gin (balochi_norm gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_entries_norm_prefix
  ON entries (balochi_norm text_pattern_ops);

CREATE INDEX IF NOT EXISTS idx_trans_norm_trgm
  ON translations USING gin (text_norm gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_trans_lang_norm_prefix
  ON translations (lang, text_norm text_pattern_ops);
CREATE INDEX IF NOT EXISTS idx_trans_entry ON translations (entry_id);