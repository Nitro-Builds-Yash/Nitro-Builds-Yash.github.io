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
    ctx.strokeStyle = 'rgba(167,139,250,0.13)';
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
      if (window.__awardQuest) window.__awardQuest('konami');
      showToast(document.body.classList.contains('retro') ? '🎮 Achievement unlocked: retro mode' : 'Retro mode off');
    }
  });
}


// Cursor spotlight on cards and a gentle 3D tilt on the player card.
function initSpotlight() {
  const cards = document.querySelectorAll('.project, .mini-card, .skill-group, .job-body, .edu-item, .cert-col, .stat');
  cards.forEach((c) => {
    c.classList.add('spot');
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  const card = document.querySelector('.player-card');
  if (!card || reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
  });
  card.addEventListener('pointerleave', () => { card.style.transform = ''; });
}

// Duplicate the tech strip so its scroll loops seamlessly.
function initTechStrip() {
  const track = document.querySelector('.tech-track');
  if (!track) return;
  track.innerHTML += track.innerHTML;
  [...track.children].slice(track.children.length / 2).forEach((el) => el.setAttribute('aria-hidden', 'true'));
}

// Gamification: earn XP for exploring, unlock achievements, level up.
function initQuests() {
  const quests = [
    { id: 'about', label: 'Read the origin story', xp: 100, section: 'about', icon: 'fa-user' },
    { id: 'experience', label: 'Check the work history', xp: 100, section: 'experience', icon: 'fa-briefcase' },
    { id: 'projects', label: 'Inspect the loot (projects)', xp: 150, section: 'projects', icon: 'fa-gem' },
    { id: 'skills', label: 'Explore the skill tree', xp: 100, section: 'skills', icon: 'fa-sitemap' },
    { id: 'education', label: 'Open the training records', xp: 100, section: 'education', icon: 'fa-graduation-cap' },
    { id: 'arcade', label: 'Discover the arcade', xp: 100, section: 'arcade', icon: 'fa-gamepad' },
    { id: 'play', label: 'Play a game', xp: 150, icon: 'fa-play' },
    { id: 'resume', label: 'Grab the resume', xp: 150, icon: 'fa-file-arrow-down' },
    { id: 'contact', label: 'Reach the final stage', xp: 100, section: 'contact', icon: 'fa-flag-checkered' },
  ];
  const secret = { id: 'konami', label: 'Secret: retro mode', xp: 250, icon: 'fa-star' };
  const PER_LEVEL = 250;
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('ay-quests') || '[]'); } catch { return []; } },
    set(v) { try { localStorage.setItem('ay-quests', JSON.stringify(v)); } catch {} },
  };
  let done = new Set(store.get());
  const all = [...quests, secret];
  const xpOf = () => all.filter((q) => done.has(q.id)).reduce((a, q) => a + q.xp, 0);

  const $ = (id) => document.getElementById(id);
  const list = $('questList'), pill = $('hudPill'), log = $('questLog');
  if (!list || !pill) return;

  const render = () => {
    const xp = xpOf();
    const lvl = Math.floor(xp / PER_LEVEL) + 1;
    $('hudLevel').textContent = lvl;
    $('hudXp').textContent = xp;
    $('hudBarFill').style.width = ((xp % PER_LEVEL) / PER_LEVEL) * 100 + '%';
    const shown = done.has('konami') ? all : quests;
    list.innerHTML = shown.map((q) => `<li class="${done.has(q.id) ? 'done' : ''}"><i class="fa-solid ${done.has(q.id) ? 'fa-circle-check' : q.icon}"></i><span>${q.label}</span><em>+${q.xp}</em></li>`).join('');
    $('questCount').textContent = `${quests.filter((q) => done.has(q.id)).length}/${quests.length}`;
    const pc = document.querySelector('.pc-lvl');
    if (pc) pc.textContent = 'LVL ' + (21 + lvl);
  };

  const burst = () => {
    if (reduceMotion) return;
    const r = pill.getBoundingClientRect();
    const colors = ['#8b5cf6', '#22d3ee', '#f472b6', '#facc15', '#4ade80'];
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('span');
      p.className = 'pixel-bit';
      p.style.left = r.left + r.width / 2 + 'px';
      p.style.top = r.top + 'px';
      p.style.background = colors[i % colors.length];
      const a = Math.random() * Math.PI - Math.PI, d = 60 + Math.random() * 90;
      p.style.setProperty('--dx', Math.cos(a) * d + 'px');
      p.style.setProperty('--dy', Math.sin(a) * d + 'px');
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
  };

  const award = (id) => {
    if (done.has(id)) return;
    const q = all.find((x) => x.id === id);
    if (!q) return;
    const before = Math.floor(xpOf() / PER_LEVEL);
    done.add(id); store.set([...done]); render();
    const after = Math.floor(xpOf() / PER_LEVEL);
    pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
    const msg = after > before ? `⬆ LEVEL UP! You're now level ${after + 1}` : `🏆 ${q.label}  +${q.xp} XP`;
    achievement(msg, after > before);
    if (after > before) burst();
    if (quests.every((x) => done.has(x.id)) && id !== 'konami') setTimeout(() => achievement('👑 All quests complete. Thanks for exploring!', true), 1800);
  };

  const achievement = (text, big) => {
    const el = document.createElement('div');
    el.className = 'achv' + (big ? ' big' : '');
    el.innerHTML = `<span class="achv-k">${big ? 'LEVEL UP' : 'ACHIEVEMENT'}</span><span>${text}</span>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 2800);
  };
  window.__awardQuest = award;

  pill.addEventListener('click', () => {
    const open = log.hidden;
    log.hidden = !open;
    pill.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!log.hidden && !e.target.closest('#gameHud')) { log.hidden = true; pill.setAttribute('aria-expanded', 'false'); }
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const q = quests.find((x) => x.section === e.target.id);
        if (q) { award(q.id); io.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    quests.filter((q) => q.section).forEach((q) => { const el = document.getElementById(q.section); if (el) io.observe(el); });
  }
  document.querySelectorAll('a[href$=".pdf"]').forEach((a) => a.addEventListener('click', () => award('resume')));
  const start = document.getElementById('startGameBtn');
  if (start) start.addEventListener('click', () => award('play'));
  render();
}

document.addEventListener('DOMContentLoaded', () => {
  initMenu();
  initScrollProgress();
  initReveal();
  initActiveNav();
  initTypewriter();
  initGrid();
  initCounters();
  initCopyEmail();
  initKonami();
  initSpotlight();
  initTechStrip();
  initQuests();
});
