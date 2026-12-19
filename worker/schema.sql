-- Cloudflare D1 database "kalika-yoga" (run once: npx wrangler d1 execute kalika-yoga --remote --file worker/schema.sql)
CREATE TABLE IF NOT EXISTS records (
  name TEXT NOT NULL,      -- "abundance" or "kali"
  key TEXT NOT NULL,       -- t/<token>, s/<stripe session>, e/<email>
  value TEXT NOT NULL,     -- JSON
  updated TEXT NOT NULL,
  PRIMARY KEY (name, key)
);
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form TEXT NOT NULL,      -- enrollment, kali-sadhana, sound-healing, lunar-new-year, mandala-light-code
  email TEXT,
  data TEXT NOT NULL,      -- JSON of every field
  created TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS entries_form ON entries (form, created);
