// Netlify runs this after every form submission that passes its spam filter.
// Only the Kali Mantra Sadhana form (/kali/) is handled: it makes one private download link
// and emails it from hello@kalika.yoga. Every email entered stays in Netlify (Forms > kali-sadhana)
// so the owner can export the list for Ecosend.
// Written in Netlify's classic "handler" style, the style Netlify documents for form events.
import crypto from "node:crypto";
import { connectLambda } from "@netlify/blobs";
import { store, FORM, isExpired } from "../lib/kali.mjs";
import { sendDownloadEmail } from "../lib/kali-email.mjs";

const done = (msg, statusCode = 200) => { console.log("kali:", msg); return { statusCode, body: msg }; };

export const handler = async event => {
  connectLambda(event);
  let payload;
  try { payload = JSON.parse(event.body || "{}").payload; } catch { return done("unreadable event"); }
  if (payload?.form_name !== FORM) return done(`ignored form ${payload?.form_name}`);
  const email = String(payload.data?.email || payload.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return done("no valid email");

  const db = store("eventual"); // form events can only use the default ("eventual") reads
  // If the same address asks again while its link still works, send that same link again,
  // but never more than once every 10 minutes (so nobody can flood someone's inbox).
  const prev = await db.get(`e/${email}`, { type: "json" });
  if (prev?.sent && Date.now() - new Date(prev.sent).getTime() < 10 * 60e3) return done("sent less than 10 minutes ago, skipped");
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
    return done("email failed", 500);
  }
  await db.setJSON(`e/${email}`, { token, sent: new Date().toISOString() });
  return done("email sent");
};
