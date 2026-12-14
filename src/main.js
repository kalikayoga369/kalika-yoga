// Scroll-driven parallax, progress and reveal. No dependencies.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = s => [...document.querySelectorAll(s)];
const clamp = v => Math.min(1, Math.max(0, v));

// mobile menu
const menuBtn = document.querySelector('.menu-btn');
const menu = document.querySelector('.nav ul');
menuBtn?.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
menu?.addEventListener('click', e => { if (e.target.tagName === 'A') menu.classList.remove('open'); });

// reveal on enter
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.15 });
$$('.reveal').forEach(el => io.observe(el));

// hero: split words, spawn light particles
const h1 = document.querySelector('.hero h1');
if (h1) h1.innerHTML = h1.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
const pc = document.querySelector('.particles');
if (pc && !reduce) for (let i = 0; i < 36; i++) {
  const s = document.createElement('span');
  s.style.cssText = `left:${Math.random() * 100}%;--d:${1 + Math.random() * 3}px;--t:${10 + Math.random() * 14}s;--delay:${-Math.random() * 20}s;--x:${(Math.random() - .5) * 200}px`;
  pc.appendChild(s);
}

const header = document.querySelector('.site-header');
const speeds = $$('[data-speed]'), rotors = $$('[data-rotate]'), progs = $$('[data-progress]');
let lastY = 0, ticking = false;

function frame() {
  ticking = false;
  const y = scrollY, vh = innerHeight;
  if (header) {
    header.classList.toggle('scrolled', y > 10);
    header.classList.toggle('hide', y > lastY && y > 400 && !menu?.classList.contains('open'));
  }
  lastY = y;
  if (reduce) return;
  for (const el of speeds) {
    const r = el.parentElement.getBoundingClientRect();
    el.style.setProperty('--y', ((r.top + r.height / 2 - vh / 2) * -el.dataset.speed).toFixed(1));
  }
  // each turning graphic starts upright and only turns once it has scrolled into view
  for (const el of rotors) {
    const top = el.offsetParent ? el.offsetParent.getBoundingClientRect().top + y + el.offsetTop : 0;
    const start = Math.max(0, top - vh);
    el.style.setProperty('--r', (Math.max(0, y - start) * el.dataset.rotate).toFixed(2));
  }
  for (const el of progs) {
    const r = el.getBoundingClientRect(), mode = el.dataset.progress;
    const p = mode === 'stick' ? -r.top / (r.height - vh)
      : mode === 'page' ? y / (document.documentElement.scrollHeight - vh)
      : mode === 'track' ? (vh * .7 - r.top) / r.height
      : (vh - r.top) / (vh * .7); // enter
    el.style.setProperty('--pr', clamp(p).toFixed(3));
  }
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
addEventListener('resize', frame);
frame();
if (reduce) progs.forEach(el => el.style.setProperty('--pr', 1));

// contact form → opens the visitor's email app (no backend yet)
document.querySelector('#consult-form')?.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = `Name: ${f.get('first')} ${f.get('last')}\nEmail: ${f.get('email')}\n\nWhat I'm seeking:\n${f.get('seeking')}`;
  location.href = `mailto:Hello@kalika.yoga?subject=${encodeURIComponent('Free Consultation Request')}&body=${encodeURIComponent(body)}`;
});

document.querySelectorAll('.year').forEach(el => el.textContent = new Date().getFullYear());

// Book Now: first tell the buyer what their purchase gives back, then go on to the payment page
const give = document.querySelector('#give');
if (give?.showModal) $$('.card a[href*="buy.stripe.com"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  give.querySelector('#give-go').href = a.href;
  give.showModal();
}));

// Abundance pop-up (Home and Services): opens once the visitor scrolls to "Universal by nature" (Home)
// or the Sadhana cards (Services). It never moves the page, and after it is closed it stays away for 7 days.
const abPop = document.querySelector('#abundance-pop');
if (abPop?.showModal) {
  const KEY = 'abundancePopClosed', WEEK = 7 * 864e5;
  let seen = 0, keepY = 0;
  try { seen = Number(localStorage.getItem(KEY)) || 0; } catch {}
  if (location.hostname.includes('deploy-preview')) seen = 0; // preview copies: always show it, for checking
  const stay = () => scrollTo({ top: keepY, behavior: 'instant' });
  const remember = () => { try { localStorage.setItem(KEY, Date.now()); } catch {} };
  const open = () => {
    if (document.querySelector('dialog[open]')) return;
    keepY = scrollY;
    abPop.showModal();
    stay();
  };
  if (Date.now() - seen > WEEK) {
    const watch = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { watch.disconnect(); open(); }
    }, { threshold: 0.6 });
    $$('[data-ab-pop]').forEach(el => watch.observe(el));
  }
  abPop.addEventListener('close', () => { remember(); stay(); requestAnimationFrame(stay); });
  abPop.querySelector('a').addEventListener('click', remember);
  abPop.addEventListener('click', e => { if (e.target === abPop) abPop.close(); }); // tap outside to close
}
