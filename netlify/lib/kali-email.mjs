// Kali Mantra Sadhana download email (same design as the Abundance email), sent from hello@kalika.yoga through Porkbun (smtp.porkbun.com, port 587, STARTTLS).
import nodemailer from "nodemailer";
import { SITE } from "./kali.mjs";

const FROM = "hello@kalika.yoga";

// Wording approved by the owner (2026-12-15). Never reword it here without her say.
const SUBJECT = "Your Kali Mantra Sadhana";
const THANKS = "Congratulations, you have taken a sacred step toward Kali Ma and your dharma. May Kali Ma protect you on your journey.";
const BUTTON = "Download Your Files";
const SIGNOFF = "With love, Satya";
const NEWS = "You'll also hear from Kalika Yoga with new offerings and spiritual insights. You can unsubscribe from any email at any time."; // approved by the owner 2026-12-15
const POINTS = [
  "Open this link on the device you want to listen on (phone, tablet or computer). Each recording can only be downloaded once.",
  "Download in a place with good WiFi or phone signal, so the download doesn't get interrupted.",
  "This link works for 6 hours.",
  "If you need assistance or have issues downloading, email hello@kalika.yoga.",
];

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function emailParts(token) {
  const link = `${SITE}/kali/download/?t=${encodeURIComponent(token)}`;
  const serif = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
  const sans = "Jost, 'Helvetica Neue', Arial, sans-serif";
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<style>:root{color-scheme:light only;supported-color-schemes:light only;}</style>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&family=Jost:wght@300;500&display=swap" rel="stylesheet"></head>
<body style="margin:0;background:#FFF7DE;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF7DE;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#C5D0AE;border-radius:24px;">
<tr><td align="center" style="padding:40px 32px 8px;">
<img src="${SITE}/img/logo.png" width="72" height="72" alt="Kalika Yoga" style="display:block;border:0;">
<p style="margin:16px 0 0;font:500 12px/1 ${sans};letter-spacing:4px;text-transform:uppercase;color:#002E2D;">Kalika Yoga™</p>
<h1 style="margin:12px 0 0;font:500 34px/1.15 ${serif};color:#002E2D;">Kali Mantra Sadhana</h1>
</td></tr>
<tr><td style="padding:24px 32px 8px;font:300 17px/1.7 ${sans};color:#002E2D;text-align:center;">${esc(THANKS)}</td></tr>
<tr><td align="center" style="padding:20px 32px 28px;">
<a href="${link}" style="display:inline-block;padding:15px 34px;background:#002E2D;color:#FFF7DE;border-radius:999px;font:500 13px/1 ${sans};letter-spacing:3px;text-transform:uppercase;text-decoration:none;">${BUTTON}</a>
</td></tr>
<tr><td style="padding:0 24px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF7DE;border-radius:18px;">
<tr><td style="padding:22px 26px;font:300 15px/1.65 ${sans};color:#002E2D;">
${POINTS.map(p => `<p style="margin:0 0 10px;">✦&nbsp; ${esc(p).replace("hello@kalika.yoga", '<a href="mailto:hello@kalika.yoga" style="color:#002E2D;">hello@kalika.yoga</a>')}</p>`).join("")}
</td></tr></table>
</td></tr>
<tr><td style="padding:0 32px 20px;font:300 14px/1.6 ${sans};color:#002E2D;text-align:center;">${esc(NEWS)}</td></tr>
<tr><td align="center" style="padding:0 32px 36px;font:italic 500 22px/1.3 ${serif};color:#002E2D;">${SIGNOFF}</td></tr>
</table>
<p style="margin:20px 0 0;font:300 12px/1.6 ${sans};color:#002E2D;">If the button doesn't open, copy this link into your browser:<br><a href="${link}" style="color:#002E2D;word-break:break-all;">${link}</a></p>
</td></tr></table></body></html>`;
  const text = `${THANKS}\n\n${BUTTON}: ${link}\n\n${POINTS.map(p => `* ${p}`).join("\n")}\n\n${NEWS}\n\n${SIGNOFF}\n`;
  return { subject: SUBJECT, html, text };
}

export async function sendDownloadEmail(to, token) {
  const transport = nodemailer.createTransport({
    host: "smtp.porkbun.com",
    name: "kalika.yoga",
    port: 587,
    secure: false, // STARTTLS
    requireTLS: true,
    auth: { user: FROM, pass: process.env.SMTP_PASSWORD },
  });
  const { subject, html, text } = emailParts(token);
  await transport.sendMail({ from: `"Kalika Yoga" <${FROM}>`, replyTo: FROM, to, subject, html, text });
}
