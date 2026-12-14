// A download button was pressed (a form POST, so link scanners can never trigger it).
// Checks the link is still valid and the file has not been downloaded, marks it as used,
// then sends the browser to GitHub's short-lived signed link for that file.
import { store, FILES, isExpired, signedUrl } from "../lib/abundance.mjs";

const back = (token, err) =>
  new Response(null, { status: 303, headers: { location: `/abundance/download/?t=${encodeURIComponent(token || "")}&e=${err}` } });

export default async req => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const form = await req.formData();
  const token = String(form.get("t") || "");
  const key = String(form.get("f") || "");
  if (!token || !FILES.some(f => f.key === key)) return back(token, "invalid");

  const db = store();
  const rec = await db.get(`t/${token}`, { type: "json" });
  if (!rec) return back(token, "invalid");
  if (isExpired(rec)) return back(token, "expired");
  if (rec.downloads?.[key]) return back(token, "used");

  let link;
  try {
    link = await signedUrl(key); // get the link first, so a GitHub hiccup never uses up the download
  } catch (err) {
    console.error("abundance download failed", key, err);
    return back(token, "error");
  }
  rec.downloads = { ...rec.downloads, [key]: new Date().toISOString() };
  await db.setJSON(`t/${token}`, rec);
  return new Response(null, { status: 303, headers: { location: link, "cache-control": "no-store" } });
};

export const config = { path: "/api/abundance/download" };
