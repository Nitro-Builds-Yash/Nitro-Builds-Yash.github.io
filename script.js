/* Portfolio interactions: menu, scroll progress, reveal-on-scroll, typewriter,
   background grid, stat counters, copy email, active nav link and a Konami easter egg. */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function showToast(text) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function initMenu() {
  const btn = document.getElementById('menuBtn');
  const links = document.getElementById('navLinks');
  if (!btn || !links) return;
  btn.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
    btn.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
  });
  links.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => {
      links.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = '<i class="fa-solid fa-bars"></i>';
    })
  );
}

// Scroll progress shown as an XP bar, plus a shadow on the nav once scrolled.
function initScrollProgress() {
  const fill = document.getElementById('xpFill');
  const nav = document.getElementById('nav');
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    if (fill) fill.style.width = pct + '%';
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((el) => io.observe(el));
}

function initActiveNav() {
  const links = [...document.querySelectorAll('.nav-links a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  sections.forEach((s) => io.observe(s));
}

function initTypewriter() {
  const el = document.getElementById('typewriter');
  if (!el) return;
  const lines = [
    'halo ask "What does the policy say about refunds?" --cite',
    'voxcode "add input validation to the signup route"',
    'pytest -q && docker build -t rag-api .',
    'curl -X POST /search -d \'{"query": "author citations"}\'',
  ];
  if (reduceMotion) {
    el.textContent = lines[0];
    return;
  }
  let line = 0, char = 0, deleting = false;
  const tick = () => {
    const text = lines[line];
    el.textContent = text.slice(0, char);
    if (!deleting && char < text.length) { char++; setTimeout(tick, 38); }
    else if (!deleting) { deleting = true; setTimeout(tick, 1800); }
    else if (char > 0) { char--; setTimeout(tick, 14); }
    else { deleting = false; line = (line + 1) % lines.length; setTimeout(tick, 350); }
  };
  tick();
}

// A slow, faint perspective grid behind the hero.
function initGrid() {
  const canvas = document.getElementById('gridCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, offset = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    const horizon = h * 0.55, cx = w / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    for (let i = -24; i <= 24; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 18, horizon);
      ctx.lineTo(cx + i * 140, h);
      ctx.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const t = ((i + offset) % 14) / 14;
      const y = horizon + (h - horizon) * t * t;
      ctx.globalAlpha = t;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  resize();
  window.addEventListener('resize', () => { resize(); draw(); });
  if (reduceMotion) { draw(); return; }
  let visible = true;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
  const loop = () => {
    if (visible) { offset = (offset + 0.012) % 14; draw(); }
    requestAnimationFrame(loop);
  };
  loop();
}

function initCounters() {
  const els = document.querySelectorAll('[data-count]');
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io.unobserve(el);
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const start = performance.now(), dur = 1200;
      const step = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const v = Math.round(target * (1 - Math.pow(1 - p, 3)));
        el.textContent = v.toLocaleString('en-IN') + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}

function initCopyEmail() {
  const btn = document.getElementById('copyEmail');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const email = 'yashwanthathota@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      showToast('Email copied: ' + email);
    } catch {
      showToast(email);
    }
  });
}

// ↑ ↑ ↓ ↓ ← → ← → B A
function initKonami() {
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let i = 0;
  window.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    i = key === code[i] ? i + 1 : (key === code[0] ? 1 : 0);
    if (i === code.length) {
      i = 0;
      document.body.classList.toggle('retro');
      showToast(document.body.classList.contains('retro') ? '🎮 Achievement unlocked: retro mode' : 'Retro mode off');
    }
  });
}

// Scroll to in-page sections without adding #section to the address bar.
function initCleanAnchors() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initCleanAnchors();
  initMenu();
  initScrollProgress();
  initReveal();
  initActiveNav();
  initTypewriter();
  initGrid();
  initCounters();
  initCopyEmail();
  initKonami();
});
