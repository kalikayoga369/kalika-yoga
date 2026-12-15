// Netlify runs this after every form submission that passes its spam filter.
// Only the Kali Mantra Sadhana form (/kali/) is handled: it makes one private download link
// and emails it from hello@kalika.yoga. Every email entered stays in Netlify (Forms > kali-sadhana)
// so the owner can export the list for Ecosend.
import crypto from "node:crypto";
import { store, FORM, isExpired } from "../lib/kali.mjs";
import { sendDownloadEmail } from "../lib/kali-email.mjs";

export default async req => {
  const { payload } = await req.json();
  if (payload?.form_name !== FORM) return new Response("ignored");
  const email = String(payload.data?.email || payload.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return new Response("no email");

  const db = store();
  // If the same address asks again while its link still works, send that same link again,
  // but never more than once every 10 minutes (so nobody can flood someone's inbox).
  const prev = await db.get(`e/${email}`, { type: "json" });
  if (prev?.sent && Date.now() - new Date(prev.sent).getTime() < 10 * 60e3) return new Response("recently sent");
  let token = prev?.token;
  let rec = token && (await db.get(`t/${token}`, { type: "json" }));
  if (!rec || isExpired(rec)) {
    token = crypto.randomBytes(24).toString("base64url");
    rec = { created: new Date().toISOString(), email, downloads: {} };
    await db.setJSON(`t/${token}`, rec);
  }
  try {
    await sendDownloadEmail(email, token);
  } catch (err) {
    console.error("kali email failed", err);
    return new Response("email failed", { status: 500 });
  }
  await db.setJSON(`e/${email}`, { token, sent: new Date().toISOString() });
  return new Response("ok");
};
