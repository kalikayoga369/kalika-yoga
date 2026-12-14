// Abundance Mantra Sadhana: private delivery of the bundle files.
// The files live as release assets in the PRIVATE GitHub repo kalikayoga369/abundance-files
// (release tag "abundance-v1"). They never touch the website repo or Netlify bandwidth:
// a download button asks GitHub for a short-lived signed link and sends the browser there.
//
// Netlify environment variables (Site configuration > Environment variables):
//   STRIPE_WEBHOOK_SECRET      whsec_...  (secret, from the Stripe webhook endpoint)
//   ABUNDANCE_PAYMENT_LINK_ID  plink_...  (only this Stripe payment link sends the files)
//   SMTP_PASSWORD              password of the hello@kalika.yoga Porkbun inbox (secret)
//   GITHUB_FILES_TOKEN         fine-grained token, read-only "Contents" on abundance-files (secret)
import { getStore } from "@netlify/blobs";

export const HOURS = 6;
export const SITE = "https://kalika.yoga";
const REPO = "kalikayoga369/abundance-files";
const TAG = "abundance-v1";

// Order shown on the download page. Names are the owner's file names, unchanged.
export const FILES = [
  { key: "hanuman", name: "Om Sri Hanumate Namaha.m4a" },
  { key: "ganesha", name: "Om Gam Ganapataye Namaha.m4a" },
  { key: "lakshmi", name: "Om Shrim Maha Lakshmiyei Namaha.m4a" },
  { key: "meanings", name: "Mantra Meanings and Pronunciation.m4a" },
  { key: "flourishing", name: "Flourishing.png" },
  { key: "flourishing-clear", name: "Flourishing (no background).png" },
  { key: "guide", name: "Abundance Mantra Sadhana Guide.pdf" },
];

export const store = () => getStore({ name: "abundance", consistency: "strong" });

export const expiresAt = rec => new Date(new Date(rec.created).getTime() + HOURS * 3600e3);
export const isExpired = rec => Date.now() > expiresAt(rec).getTime();

// GitHub turns spaces and brackets into dots, so match names by letters and numbers only.
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");

async function gh(path, accept = "application/vnd.github+json") {
  return fetch(`https://api.github.com/repos/${REPO}${path}`, {
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_FILES_TOKEN}`,
      Accept: accept,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "kalika-yoga-site",
    },
    redirect: "manual",
  });
}

// Returns a short-lived signed download link for one file (GitHub answers with a redirect).
export async function signedUrl(fileKey) {
  const file = FILES.find(f => f.key === fileKey);
  if (!file) throw new Error("unknown file");
  const rel = await gh(`/releases/tags/${TAG}`);
  if (!rel.ok) throw new Error(`release lookup failed: ${rel.status}`);
  const asset = (await rel.json()).assets.find(a => norm(a.name) === norm(file.name));
  if (!asset) throw new Error(`file not found in release: ${file.name}`);
  const res = await gh(`/releases/assets/${asset.id}`, "application/octet-stream");
  const loc = res.headers.get("location");
  if (res.status >= 300 && res.status < 400 && loc) return loc;
  throw new Error(`asset link failed: ${res.status}`);
}

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
