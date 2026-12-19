// Kalika Yoga on Cloudflare.
// Pages and pictures are served straight from the built site (_site). This script only runs for:
//   /api/form                    the five forms: saves each entry and emails it to hello@kalika.yoga
//                                (the Kali form also emails the visitor their private download link)
//   /api/abundance/...           Abundance Mantra Sadhana: Stripe webhook, download page, downloads
//   /api/kali/...                Kali Mantra Sadhana: download page, downloads
//   /oauth/...                   "Login with GitHub" for the blog editor at /admin
import crypto from "node:crypto";
import { setEnv, saveEntry } from "./store.mjs";
import { notifyOwner } from "./mail.mjs";
import { store as kaliStore, FORM as KALI_FORM, isExpired } from "./kali.mjs";
import { sendDownloadEmail as sendKaliEmail } from "./kali-email.mjs";
import abundanceAccess from "./abundance-access.mjs";
import abundanceDownload from "./abundance-download.mjs";
import abundanceWebhook from "./abundance-webhook.mjs";
import kaliAccess from "./kali-access.mjs";
import kaliDownload from "./kali-download.mjs";

const ROUTES = {
  "/api/abundance/access": abundanceAccess,
  "/api/abundance/download": abundanceDownload,
  "/api/abundance/stripe-webhook": abundanceWebhook,
  "/api/kali/access": kaliAccess,
  "/api/kali/download": kaliDownload,
};

// Each form: email subject and the thank-you page (same pages as on Netlify).
const FORMS = {
  enrollment: { subject: "New enrollment form", thanks: "/enrollmentform/thanks/" },
  "kali-sadhana": { subject: "New Kali Mantra Sadhana sign-up", thanks: "/kali/thanks/" },
  "sound-healing": { subject: "New Shamanic Sound Healing booking form", thanks: "/sound-healing/booking/thanks/" },
  "lunar-new-year": { subject: "New Lunar New Year Gathering form", thanks: "/lunar-new-year/thanks/" },
  "mandala-light-code": { subject: "New Mandala Light Code request", thanks: "/mandala-light-codes/" },
};
const SKIP = new Set(["form-name", "bot-field", "redirect"]);

export default {
  async fetch(request, env, ctx) {
    setEnv(env);
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/form") return await handleForm(request, ctx);
      if (ROUTES[url.pathname]) return await ROUTES[url.pathname](request);
      if (url.pathname === "/oauth/auth") return oauthStart(url, env);
      if (url.pathname === "/oauth/callback") return await oauthCallback(request, url, env);
    } catch (err) {
      console.error("worker error", url.pathname, err && (err.stack || err.message));
      return new Response("Something went wrong", { status: 500 });
    }
    return env.ASSETS.fetch(request);
  },
};

// ---------- forms ----------

async function handleForm(request, ctx) {
  if (request.method !== "POST") return new Response("Not found", { status: 404 });
  let data;
  try { data = await request.formData(); } catch { return new Response("Bad request", { status: 400 }); }
  const name = String(data.get("form-name") || "");
  const form = FORMS[name];
  if (!form) return new Response("Bad request", { status: 400 });

  // Sent by the page's own script (stays on the page) or a normal form post (goes to the thank-you page).
  const fromScript = request.headers.get("X-Requested-With") === "fetch";
  const done = () => fromScript
    ? new Response("OK", { status: 200, headers: { "cache-control": "no-store" } })
    : Response.redirect(new URL(form.thanks, request.url).toString(), 303);

  // Spam trap: real people never fill in the hidden box.
  if (String(data.get("bot-field") || "").trim()) return done();

  // Gather every field (checkbox groups can repeat a name).
  const fields = {};
  for (const [k, v] of data.entries()) {
    if (SKIP.has(k) || typeof v !== "string") continue;
    const val = v.trim().slice(0, 20000);
    fields[k] = fields[k] ? `${fields[k]}, ${val}` : val;
  }
  const email = String(fields.email || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return new Response("Please enter a valid email address.", { status: 400 });

  await saveEntry(name, email.toLowerCase(), fields);

  let note = "";
  if (name === KALI_FORM) note = await kaliSignup(email.toLowerCase());

  const label = k => k.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());
  const who = [fields["first-name"], fields["last-name"]].filter(Boolean).join(" ") || email;
  const text = Object.entries(fields).map(([k, v]) => `${label(k)}:\n${v || "(left empty)"}\n`).join("\n")
    + (note ? `\n${note}\n` : "")
    + `\nSent from kalika.yoga on ${new Date().toUTCString()}.\nReply to this email to answer ${who} directly.`;

  // Email to the owner; a hiccup here never stops the visitor from reaching the thank-you page.
  ctx.waitUntil(notifyOwner({ subject: `${form.subject}: ${who.slice(0, 80)}`, text, replyTo: email })
    .catch(err => console.error("owner email failed", name, err && err.message)));
  return done();
}

// Kali form: one private download link per address, emailed from hello@kalika.yoga.
// If the same address asks again while its link still works, the same link is sent again,
// but never more than once every 10 minutes (so nobody can flood someone's inbox).
async function kaliSignup(email) {
  const db = kaliStore();
  const prev = await db.get(`e/${email}`);
  if (prev?.sent && Date.now() - new Date(prev.sent).getTime() < 10 * 60e3) return "Download email: already sent less than 10 minutes ago, not sent again.";
  let token = prev?.token;
  let rec = token && (await db.get(`t/${token}`));
  if (!rec || isExpired(rec)) {
    token = crypto.randomBytes(24).toString("base64url");
    rec = { created: new Date().toISOString(), email, downloads: {} };
    await db.setJSON(`t/${token}`, rec);
  }
  try {
    await sendKaliEmail(email, token);
  } catch (err) {
    console.error("kali email failed", err && err.message);
    return "Download email: COULD NOT BE SENT. Please send this person their Kali files yourself.";
  }
  await db.setJSON(`e/${email}`, { token, sent: new Date().toISOString() });
  return "Download email: sent.";
}

// ---------- blog editor login (Decap CMS + GitHub) ----------

function oauthStart(url, env) {
  if (!env.GITHUB_CLIENT_ID) return new Response("The blog editor login is not set up yet.", { status: 500 });
  const state = crypto.randomUUID();
  const gh = new URL("https://github.com/login/oauth/authorize");
  gh.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  gh.searchParams.set("redirect_uri", `${url.origin}/oauth/callback`);
  gh.searchParams.set("scope", "repo");
  gh.searchParams.set("state", state);
  return new Response(null, {
    status: 302,
    headers: { Location: gh.toString(), "Set-Cookie": `oauth_state=${state}; Path=/oauth; HttpOnly; Secure; SameSite=Lax; Max-Age=600` },
  });
}

async function oauthCallback(request, url, env) {
  const cookie = request.headers.get("Cookie") || "";
  const saved = (cookie.match(/(?:^|;\s*)oauth_state=([^;]+)/) || [])[1];
  const code = url.searchParams.get("code");
  if (!code || !saved || saved !== url.searchParams.get("state")) return loginPage(url.origin, "error", "Login expired. Please close this window and try again.");
  let token;
  try {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "kalika-yoga" },
      body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: `${url.origin}/oauth/callback` }),
    });
    token = (await r.json()).access_token;
  } catch {}
  if (!token) return loginPage(url.origin, "error", "GitHub did not allow the login. Please close this window and try again.");
  return loginPage(url.origin, "success", token);
}

// Hands the login result back to the /admin window that opened this popup (the handshake Decap CMS expects).
function loginPage(origin, status, payload) {
  const content = status === "success" ? { token: payload, provider: "github" } : { message: payload };
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const html = `<!doctype html><meta charset="utf-8"><title>Logging in…</title><p>${status === "success" ? "Logging in…" : payload.replace(/</g, "&lt;")}</p>
<script>
(function () {
  var origin = ${JSON.stringify(origin)}, message = ${JSON.stringify(message)};
  if (!window.opener) return;
  window.addEventListener("message", function (e) {
    if (e.origin !== origin) return;
    window.opener.postMessage(message, origin);
  }, false);
  window.opener.postMessage("authorizing:github", origin);
})();
</script>`;
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Set-Cookie": "oauth_state=; Path=/oauth; Max-Age=0; HttpOnly; Secure; SameSite=Lax" },
  });
}
