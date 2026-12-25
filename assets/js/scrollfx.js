/* ============================================================
   VELORA — scroll engine
   One rAF pass turns scroll position into a normalised 0→1 number
   per element, written as the CSS custom property --p. CSS does all
   the animating from there, so every effect stays on the compositor
   and the whole page shares a single layout read.

   Opt in from markup:
     data-fx="enter"    0→1 as the element rises into place
     data-fx="through"  0→1 across its entire passage (parallax)
     data-fx="cover"    0→1 through a tall section (pinned children)
     data-fx="exit"     0→1 as the element leaves upward (the hero)

   Tune the window with data-fx-from / data-fx-to, given as fractions
   of viewport height measured from the top (1 = bottom edge).
   ============================================================ */

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;

const DEFAULTS = {
  enter:   { from: 1.02, to: 0.58 },
  through: { from: 1.00, to: 0.00 },
  exit:    { from: 0.00, to: -1.0 },
};

export function initScrollFx(smooth, { reduced = false } = {}) {
  const root = document.documentElement;
  const items = [...document.querySelectorAll('[data-fx]')].map((el) => {
    const kind = el.dataset.fx || 'enter';
    const d = DEFAULTS[kind] || DEFAULTS.enter;
    return {
      el,
      kind,
      from: num(el.dataset.fxFrom, d.from),
      to: num(el.dataset.fxTo, d.to),
      last: -2,
    };
  });

  /* Reduced motion: hand every element its finished state once and stop.
     Nothing is left mid-animation and no frame loop runs. */
  if (reduced) {
    items.forEach(({ el, kind }) => {
      el.style.setProperty('--p', kind === 'through' ? '0.5' : '1');
      el.classList.add('is-in');
    });
    root.style.setProperty('--vel', '0');
    initRail(smooth, { reduced: true });
    return;
  }

  let vel = 0;

  const update = ({ velocity }) => {
    const vh = window.innerHeight || 1;

    /* Pass 1 — read. No style is written in this loop, so the browser
       computes layout once instead of once per element. */
    const next = new Array(items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const r = it.el.getBoundingClientRect();

      // Skip anything far outside the viewport; its value cannot have
      // changed in a way the eye could catch.
      if (r.bottom < -vh * 0.75 || r.top > vh * 1.75) { next[i] = null; continue; }

      let p;
      if (it.kind === 'cover') {
        const dist = Math.max(1, it.el.offsetHeight - vh);
        p = clamp(-r.top / dist, 0, 1);
      } else if (it.kind === 'exit') {
        p = clamp(-r.top / Math.max(1, r.height), 0, 1);
      } else {
        // enter / through: a reference edge travels between two
        // viewport-relative marks. "enter" watches the top edge so the
        // reveal fires as the element arrives; "through" watches the
        // centre so parallax is symmetrical about mid-screen.
        const a = it.from * vh;
        const b = it.to * vh;
        const edge = it.kind === 'through' ? r.top + r.height / 2 : r.top;
        p = clamp((a - edge) / Math.max(1, a - b), 0, 1);
      }
      next[i] = p;
    }

    /* Pass 2 — write. Only when the value actually moved. */
    for (let i = 0; i < items.length; i++) {
      const p = next[i];
      if (p === null) continue;
      const it = items[i];
      if (Math.abs(p - it.last) < 0.0015) continue;
      it.last = p;
      it.el.style.setProperty('--p', p.toFixed(4));
      if (p > 0.001 && !it.el.classList.contains('is-in')) it.el.classList.add('is-in');
    }

    // Shared velocity signal, smoothed so a single jumpy frame cannot
    // snap the page. Used for skew, marquee drift and media stretch.
    vel = lerp(vel, clamp(velocity / 42, -1, 1), 0.12);
    if (Math.abs(vel) < 0.0008) vel = 0;
    root.style.setProperty('--vel', vel.toFixed(4));
  };

  smooth.onFrame(update);
  update({ velocity: 0 });

  initRail(smooth);
}

function num(v, fallback) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

/* ---------- CHAPTER RAIL + READING PROGRESS ----------------
   The rail is built from whatever sections carry data-chapter, so
   adding a chapter to the page adds its tick automatically.        */
function initRail(smooth, { reduced = false } = {}) {
  const ticksHost = document.querySelector('[data-rail]');
  const rail = ticksHost ? ticksHost.closest('.rail') || ticksHost : null;
  const bar = document.querySelector('[data-progress]');
  const idx = document.querySelector('[data-chapter-index]');
  const chapters = [...document.querySelectorAll('[data-chapter]')];

  if (ticksHost && chapters.length) {
    ticksHost.replaceChildren();
    const span = (cls, text) => {
      const s = document.createElement('span');
      s.className = cls;
      if (text != null) s.textContent = text;       // never innerHTML
      else s.setAttribute('aria-hidden', 'true');
      return s;
    };
    chapters.forEach((sec, i) => {
      const a = document.createElement('a');
      a.className = 'rail__tick';
      a.href = `#${sec.id}`;
      a.append(
        span('rail__num', String(i + 1).padStart(2, '0')),
        span('rail__line'),
        span('rail__name', sec.dataset.chapter || '')
      );
      ticksHost.appendChild(a);
    });
    if (rail) rail.hidden = false;
  }

  const ticks = ticksHost ? [...ticksHost.querySelectorAll('.rail__tick')] : [];
  const nav = document.querySelector('.nav');
  const lights = [...document.querySelectorAll('.section--invert')];
  const footer = document.querySelector('.footer');
  const total = chapters.length;
  let lastActive = -1;
  let lastRailLight = null;
  let lastNavLight = null;
  let lastOut = null;

  // True when a light chapter is the thing actually behind a given screen
  // line. Asking the section itself, not the nearest chapter, matters:
  // the quote sits between two chapters and is dark.
  const lightAt = (y) => lights.some((s) => {
    const r = s.getBoundingClientRect();
    return r.top <= y && r.bottom > y;
  });

  const paint = ({ progress }) => {
    if (bar) bar.style.setProperty('--p', (progress || 0).toFixed(4));
    if (!total) return;

    // The rail and counter float at mid-screen; the bar sits at the top.
    const railLight = lightAt(window.innerHeight * 0.5);
    if (railLight !== lastRailLight) {
      lastRailLight = railLight;
      rail?.classList.toggle('is-light', railLight);
    }
    const navLight = lightAt(8);
    if (navLight !== lastNavLight) {
      lastNavLight = navLight;
      nav?.classList.toggle('is-light', navLight);
    }

    // The footer has its own index and legal row; the floating pair would
    // land on top of it, so they step aside once it arrives.
    const out = footer ? footer.getBoundingClientRect().top < window.innerHeight * 0.72 : false;
    if (out !== lastOut) {
      lastOut = out;
      rail?.classList.toggle('is-out', out);
    }

    const mid = window.innerHeight * 0.42;
    let active = 0;
    for (let i = 0; i < total; i++) {
      if (chapters[i].getBoundingClientRect().top <= mid) active = i;
    }
    if (active === lastActive) return;
    lastActive = active;

    ticks.forEach((t, i) => t.classList.toggle('is-active', i === active));
    if (idx) {
      idx.textContent = `${String(active + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }
  };

  if (reduced) {
    // Knowing where you are in a long document is orientation, not motion.
    // A passive scroll listener keeps the rail honest: it only toggles
    // classes and rewrites a counter, and starts no frame loop.
    const tick = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      paint({ progress: max > 0 ? clamp(window.scrollY / max, 0, 1) : 0 });
    };
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick, { passive: true });
    tick();
    return;
  }
  smooth.onFrame(paint);
  paint({ progress: 0 });
}
