// Called by the download page to see which files are still available.
// Opening the page (or an email program scanning the link) never counts as a download.
import { store, FILES, expiresAt, isExpired, json } from "../lib/abundance.mjs";

export default async req => {
  const url = new URL(req.url);
  let token = url.searchParams.get("t");
  const session = url.searchParams.get("session_id");
  const db = store();

  // Coming straight from Stripe: find the link the webhook made for this payment.
  if (!token && session) {
    const s = await db.get(`s/${session}`, { type: "json" });
    if (!s) return json({ status: "pending" }); // the webhook has not arrived yet; the page tries again
    token = s.token;
  }
  if (!token) return json({ status: "invalid" }, 404);

  const rec = await db.get(`t/${token}`, { type: "json" });
  if (!rec) return json({ status: "invalid" }, 404);
  if (isExpired(rec)) return json({ status: "expired" });

  return json({
    status: "ok",
    token,
    expiresAt: expiresAt(rec).toISOString(),
    files: FILES.map(f => ({ key: f.key, name: f.name, downloaded: Boolean(rec.downloads?.[f.key]) })),
  });
};

export const config = { path: "/api/abundance/access" };
