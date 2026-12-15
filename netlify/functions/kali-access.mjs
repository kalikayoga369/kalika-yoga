// Called by the Kali download page to see which files are still available.
// Opening the page (or an email program scanning the link) never counts as a download.
import { store, FILES, expiresAt, isExpired, json } from "../lib/kali.mjs";

export default async req => {
  const token = new URL(req.url).searchParams.get("t");
  if (!token) return json({ status: "invalid" }, 404);
  const rec = await store().get(`t/${token}`, { type: "json" });
  if (!rec) return json({ status: "invalid" }, 404);
  if (isExpired(rec)) return json({ status: "expired" });
  return json({
    status: "ok",
    token,
    expiresAt: expiresAt(rec).toISOString(),
    files: FILES.map(f => ({ key: f.key, name: f.name, downloaded: Boolean(rec.downloads?.[f.key]) })),
  });
};

export const config = { path: "/api/kali/access" };
