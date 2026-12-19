// Small saved-records store on Cloudflare D1 (the free database), used the same way the
// old Netlify Blobs store was: get(key, { type: "json" }) and setJSON(key, value).
// Each offering ("abundance", "kali") keeps its records under its own name.
// Also holds the Worker's settings and secrets (ENV) so every file can read them.

export let ENV = {};
export const setEnv = env => { ENV = env; };

// Makes the two tables the first time they are needed (same as worker/schema.sql).
let ready;
async function ensure() {
  ready ??= ENV.DB.batch([
    ENV.DB.prepare("CREATE TABLE IF NOT EXISTS records (name TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY (name, key))"),
    ENV.DB.prepare("CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY AUTOINCREMENT, form TEXT NOT NULL, email TEXT, data TEXT NOT NULL, created TEXT NOT NULL)"),
  ]).catch(err => { ready = undefined; throw err; });
  return ready;
}

export function store(name) {
  const db = () => ENV.DB;
  return {
    async get(key) {
      await ensure();
      const row = await db().prepare("SELECT value FROM records WHERE name = ?1 AND key = ?2").bind(name, key).first();
      return row ? JSON.parse(row.value) : null;
    },
    async setJSON(key, value) {
      await ensure();
      await db()
        .prepare("INSERT INTO records (name, key, value, updated) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(name, key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
        .bind(name, key, JSON.stringify(value), new Date().toISOString())
        .run();
    },
  };
}

// Every form entry is also kept here (like Netlify Forms did), so lists such as the
// Kali sign-ups can be exported for Ecosend.
export async function saveEntry(form, email, data) {
  await ensure();
  await ENV.DB.prepare("INSERT INTO entries (form, email, data, created) VALUES (?1, ?2, ?3, ?4)")
    .bind(form, email, JSON.stringify(data), new Date().toISOString())
    .run();
}
