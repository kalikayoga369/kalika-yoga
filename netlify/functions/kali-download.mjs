// A download button was pressed (a form POST, so link scanners can never trigger it).
// Checks the link is still valid and the file has not been downloaded, marks it as used,
// then sends the browser to GitHub's short-lived signed link for that file.
import { store, FILES, isExpired, signedUrl } from "../lib/kali.mjs";

const back = (token, err) =>
  new Response(null, { status: 303, headers: { location: `/kali/download/?t=${encodeURIComponent(token || "")}&e=${err}` } });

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
    console.error("kali download failed", key, err);
    return back(token, "error");
  }

  // Images: GitHub would open these as a web page, so the site hands the file over itself,
  // marked as a download. The visitor stays on the download page and the image saves to the device.
  const file = FILES.find(f => f.key === key);
  let image = null;
  if (/\.png$/i.test(file.name)) {
    try {
      const res = await fetch(link);
      if (!res.ok) throw new Error(`image fetch ${res.status}`);
      image = await res.arrayBuffer();
    } catch (err) {
      console.error("kali image download failed", key, err);
      return back(token, "error");
    }
  }

  rec.downloads = { ...rec.downloads, [key]: new Date().toISOString() };
  await db.setJSON(`t/${token}`, rec);

  if (image) {
    return new Response(image, {
      status: 200,
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename="${file.name.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "content-length": String(image.byteLength),
        "cache-control": "no-store",
      },
    });
  }
  return new Response(null, { status: 303, headers: { location: link, "cache-control": "no-store" } });
};

export const config = { path: "/api/kali/download" };
