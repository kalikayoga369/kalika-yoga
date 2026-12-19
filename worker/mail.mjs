// Two ways the site sends email:
//  1. sendFromHello: customer emails (Abundance and Kali downloads), sent from the hello@kalika.yoga
//     Porkbun inbox (smtp.porkbun.com, port 587, STARTTLS), exactly as on Netlify.
//  2. notifyOwner: "new form entry" emails to hello@kalika.yoga, sent the same way (from the inbox to itself),
//     with Reply-To set to the visitor so pressing Reply answers them.
import { WorkerMailer } from "worker-mailer";
import { ENV } from "./store.mjs";

const HELLO = "hello@kalika.yoga";

const connect = () => WorkerMailer.connect({
    host: "smtp.porkbun.com",
    port: 587,
    secure: false,
    startTls: true,
    name: "kalika.yoga",
    credentials: { username: HELLO, password: ENV.SMTP_PASSWORD },
    authType: ["plain", "login"],
    socketTimeoutMs: 20000,
    responseTimeoutMs: 20000,
  });

export async function sendFromHello({ to, subject, html, text }) {
  const mailer = await connect();
  try {
    await mailer.send({ from: { name: "Kalika Yoga", email: HELLO }, reply: HELLO, to, subject, html, text });
  } finally {
    try { await mailer.close(); } catch {}
  }
}

export async function notifyOwner({ subject, text, replyTo }) {
  const mailer = await connect();
  try {
    await mailer.send({ from: { name: "Kalika Yoga website", email: HELLO }, ...(replyTo ? { reply: replyTo } : {}), to: HELLO, subject, text });
  } finally {
    try { await mailer.close(); } catch {}
  }
}
