# Kalika Yoga™ website (https://kalika.yoga)

Static site built with Eleventy 3 (Nunjucks + Markdown), hosted on Cloudflare (Worker `kalika-yoga`, account voiceofpythia@gmail.com, moved from Netlify on 19 December 2026). Pushing to `main` deploys automatically, for free.

## Hosting and accounts (owner's own)
- Code: GitHub `kalikayoga369/kalika-yoga` (originally forked from JimiCohen/kalika-yoga; the owner's repo is now the source of truth).
- Hosting: Cloudflare Worker `kalika-yoga` (wrangler.jsonc) serves `kalika.yoga`; a Cloudflare Redirect Rule sends `www.kalika.yoga` to it. Test address: kalika-yoga.voiceofpythia.workers.dev. The old Netlify site `kalika-yoga-d5u1` has builds stopped and is kept only as a backup for now.
- Domain: registered at Porkbun; its nameservers point to Cloudflare, which holds all DNS records. The email records (Porkbun MX, SPF, DKIM, DMARC) must never be changed.
- Forms: the five forms post to `/api/form` (worker/index.mjs). Each entry is saved in the D1 database `kalika-yoga` (table `entries`) and emailed to hello@kalika.yoga from the hello@kalika.yoga inbox itself (SMTP, worker/mail.mjs). The Kali form also emails the visitor their download link.
- Customer emails (Abundance and Kali downloads) are sent from the hello@kalika.yoga Porkbun inbox over SMTP (worker/mail.mjs). Download links and once-only download records live in D1 (table `records`, worker/store.mjs). Secrets in Cloudflare: STRIPE_WEBHOOK_SECRET, SMTP_PASSWORD, GITHUB_FILES_TOKEN, GITHUB_CLIENT_SECRET.
- Stripe webhook for Abundance: https://kalika.yoga/api/abundance/stripe-webhook
- Blog editor (`/admin`): Decap CMS saving to `kalikayoga369/kalika-yoga`; login runs on the site itself (`/oauth/auth`, worker/index.mjs) with a GitHub OAuth app.

## Run locally
- `npm install`, then `npm start` (http://localhost:8080)
- Blog editor locally: `npm run cms` in a second terminal, then open http://localhost:8080/admin/

## Layout
- `src/index.njk`: home page (hero, mantra, Sadhana programs, testimonial, Reflections, Connect)
- `src/services.njk`: Services page at /services/ (hero like the home page, then the same Sadhana and Connect sections)
- `src/_includes/sadhana.njk`, `src/_includes/connect.njk`: Sadhana programs (Stripe links) and Connect form, shared by the home and Services pages: edit them once, both pages update
- `src/about.njk`: About Satya page at /about/ (plum hero: one turning Kali yantra, no text; photo left, story right, all centred; CTA to /services/ and /consultation/)
- `src/consultation.njk`: Free Consultation page at /consultation/ (the Connect form; every Free Consultation button links here; the form also stays on the home page)
- `src/_includes/base.njk`: head (SEO meta, JSON-LD), header, footer (Treegens 8% + Stripe Climate 1.5% giving-back block)
- `src/_includes/post.njk`: blog post layout
- `src/reflections/posts/*.md`: blog posts (front matter: title, seoTitle, date, author, description, image, imageAlt, keywords)
- `src/styles.css`, `src/main.js`: all styling and scroll/parallax effects (vanilla JS, respects prefers-reduced-motion)
- `src/admin/`: Decap CMS (GitHub backend, login via the site's own `/oauth` step)
- `src/_data/site.json`: two links the owner sets at /admin, Settings > Scheduling. `bookingUrl` is her Google Calendar booking page (appointment schedule, `https://calendar.google.com/calendar/appointments/schedules/...`, Mon–Sun 8am–9:30pm WITA (no class starts at 9pm), 60 min, 30 min buffer, Google Meet); it shows the booking calendar in an iframe (`?gv=true`) on the page after the enrollment form. Stripe's Sadhana payment links redirect after payment to `/enrollmentform?path=14|40|90`. `donateUrl` (the Donate Trees links) is left empty on purpose since 2026-12-10: the owner removed tree-only donations because Stripe's per-payment fee ate most of a small gift. Mangroves stay as an add-on on the Sadhana payment pages; the "add more mangroves" sentence in the Book Now note (`<dialog id="give">` in `sadhana.njk`, opened by `main.js`) always shows. The booking iframe is hidden while `bookingUrl` is empty.
- `src/_data/seo.json`: tab/Google title, Google description and keywords for every main page (pages pick theirs via `seoPage` in front matter); the owner edits it at /admin, Settings > Page SEO. Change SEO there, not in the page files.
- `src/sitemap.njk`, `src/robots.njk`, `src/llms.njk`: SEO / AI-search files
- `ai-seo/llms.md`: the words of /llms.txt (AI search summary). The owner edits it on GitHub (how-to in `ai-seo/README.md`); `src/llms.njk` only adds the blog post list. Edit AI-search text there, not in `src/llms.njk`.

## Rules
- Every "Kalika Yoga" on HTML pages automatically gets ™ (transform in `eleventy.config.js`); don't add it by hand.
- Brand colors: teal #002E2D, charcoal #1C1D20, plum #2E002A, sage #C5D0AE, parchment #FFF7DE, gold #D9B56A. Fonts: Cormorant Garamond + Jost.
- Emails sent to customers (worker/*-email.mjs): parchment page, light sage card, parchment boxes, dark teal #002E2D for all text and the button (button text parchment). No gold or yellow. The logo stays as it is. Apply this to every future email, and keep the "light only" colour-scheme tags so dark mode cannot change the colours.
- Keep the giving-back statement (8% Treegens, 1.5% carbon removal via Stripe Climate) in the footer and the Sadhana section.
- Never reword the owner's text, and don't add new headings or labels without asking. The offerings are "Sadhanas", never "programs".
- The About text in `src/about.njk` (five paragraphs, from "Satya Mataji Padma is a mystic…" to "…blossom throughout the world.") is the owner's own wording, given on 2026-12-06. Never reword, shorten, split or reorder it; use it word for word anywhere else it appears (e.g. `ai-seo/llms.md`).
