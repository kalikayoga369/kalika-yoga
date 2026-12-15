// Kali Mantra Sadhana (free offering): private delivery of the files.
// The files live in the PRIVATE GitHub repo kalikayoga369/abundance-files, folder "kali/".
// A download button asks GitHub for a short-lived private link and sends the browser there.
// Uses the same Netlify environment variables as the Abundance Bundle:
//   SMTP_PASSWORD, GITHUB_FILES_TOKEN (read-only "Contents" on abundance-files).
import { getStore } from "@netlify/blobs";

export const HOURS = 6;
export const SITE = "https://kalika.yoga";
export const FORM = "kali-sadhana"; // the Netlify form on /kali/
const REPO = "kalikayoga369/abundance-files";
const FOLDER = "kali";

// Order shown on the download page. Names are the owner's file names.
export const FILES = [
  { key: "mantra", name: "Om Krim Kalikaye Namaha.m4a" },
  { key: "pronunciation", name: "Kali Mantra Pronunciation.m4a" },
  { key: "yantra", name: "Kali Yantra.png" },
  { key: "yantra-clear", name: "Kali Yantra (no background).png" },
  { key: "guide", name: "Kali Mantra Sadhana Guide.pdf" },
];

export const store = (consistency = "strong") => getStore({ name: "kali", consistency });

export const expiresAt = rec => new Date(new Date(rec.created).getTime() + HOURS * 3600e3);
export const isExpired = rec => Date.now() > expiresAt(rec).getTime();

// Returns GitHub's short-lived private link for one file.
export async function signedUrl(fileKey) {
  const file = FILES.find(f => f.key === fileKey);
  if (!file) throw new Error("unknown file");
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${FOLDER}/${encodeURIComponent(file.name)}`, {
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_FILES_TOKEN}`,
      Accept: "application/vnd.github.object+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "kalika-yoga-site",
    },
  });
  if (!res.ok) throw new Error(`file lookup failed: ${res.status}`);
  const link = (await res.json()).download_url;
  if (!link) throw new Error("no download link");
  return link;
}

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
