// Stripe calls this when a payment finishes (event checkout.session.completed).
// Only payments through the Abundance payment link get the files; the 14, 40 and 90 day
// Sadhana links are ignored. Each payment gets one private link, emailed from hello@kalika.yoga.
import crypto from "node:crypto";
import { store, json } from "../lib/abundance.mjs";
import { sendDownloadEmail } from "../lib/abundance-email.mjs";

function verify(raw, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=")).filter(p => p.length === 2 && p[0] !== "v1"));
  const sigs = header.split(",").filter(p => p.startsWith("v1=")).map(p => p.slice(3));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 600) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex");
  return sigs.some(s => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}

export default async req => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const raw = await req.text();
  if (!verify(raw, req.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET)) {
    return json({ error: "bad signature" }, 400);
  }
  const event = JSON.parse(raw);
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return json({ ignored: event.type });
  }
  const session = event.data.object;
  if (!process.env.ABUNDANCE_PAYMENT_LINK_ID || session.payment_link !== process.env.ABUNDANCE_PAYMENT_LINK_ID) {
    return json({ ignored: "other payment link" });
  }
  if (session.payment_status !== "paid") return json({ ignored: "not paid yet" });

  const email = session.customer_details?.email || session.customer_email;
  const db = store();

  // Stripe may send the same event more than once: reuse the link already made for this payment.
  const existing = await db.get(`s/${session.id}`, { type: "json" });
  const token = existing?.token || crypto.randomBytes(24).toString("base64url");
  let rec = existing && (await db.get(`t/${token}`, { type: "json" }));
  if (!rec) {
    rec = { created: new Date().toISOString(), email, session: session.id, downloads: {} };
    await db.setJSON(`t/${token}`, rec);
    await db.setJSON(`s/${session.id}`, { token });
  }
  if (rec.emailed) return json({ ok: true, already: true });
  if (!email) return json({ ok: true, note: "no email on payment" });

  try {
    await sendDownloadEmail(email, token);
  } catch (err) {
    console.error("abundance email failed", err);
    return json({ error: "email failed" }, 500); // Stripe will try again later
  }
  rec.emailed = new Date().toISOString();
  await db.setJSON(`t/${token}`, rec);
  return json({ ok: true });
};

export const config = { path: "/api/abundance/stripe-webhook" };
