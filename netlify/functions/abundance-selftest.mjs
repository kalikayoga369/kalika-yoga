// TEMPORARY check for the preview copy only (removed before going live).
// Sends one sample download email to hello@kalika.yoga and checks GitHub can hand out a file link.
import crypto from "node:crypto";
import { store, signedUrl, json } from "../lib/abundance.mjs";
import { sendDownloadEmail } from "../lib/abundance-email.mjs";

export default async req => {
  if (!new URL(req.url).hostname.includes("deploy-preview")) return new Response("Not found", { status: 404 });
  const out = {};
  const token = crypto.randomBytes(24).toString("base64url");
  await store().setJSON(`t/${token}`, { created: new Date().toISOString(), email: "hello@kalika.yoga", session: "selftest", downloads: {} });
  out.link = `/abundance/download/?t=${token}`;
  try { await signedUrl("meanings"); out.github = "ok"; } catch (e) { out.github = String(e.message || e); }
  try { await sendDownloadEmail("hello@kalika.yoga", token); out.email = "sent"; } catch (e) { out.email = String(e.message || e); }
  return json(out);
};

export const config = { path: "/api/abundance/selftest" };
