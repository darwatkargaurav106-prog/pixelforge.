/* PIXELFORGE — shared runtime */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- NAV ---------- */
const nav = document.querySelector('.nav');
const onScrollNav = () => nav && nav.classList.toggle('scrolled', window.scrollY > 24);
window.addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

const burger = document.querySelector('.nav__burger');
const menu = document.querySelector('.menu');
if (burger && menu) {
  const close = () => { menu.classList.remove('open'); burger.classList.remove('open'); burger.setAttribute('aria-expanded','false'); };
  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  window.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* ---------- CONTEXT CURSOR ---------- */
const fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
if (fine && !reduceMotion) {
  const dot = document.querySelector('.cursor__dot');
  const ring = document.querySelector('.cursor__ring');
  const cursor = document.querySelector('.cursor');
  if (dot && ring) {
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    window.addEventListener('mousemove', e => { x = e.clientX; y = e.clientY; dot.style.left = x + 'px'; dot.style.top = y + 'px'; });
    const loop = () => { rx += (x - rx) * .16; ry += (y - ry) * .16; ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; requestAnimationFrame(loop); };
    loop();
    const labelEl = document.querySelector('.cursor__tag');
    const setState = (hover, label) => {
      cursor.classList.toggle('is-hover', hover && !label);
      cursor.classList.toggle('is-label', !!label);
      if (labelEl) labelEl.textContent = label || '';
    };
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('[data-cursor]');
      if (t) { setState(true, t.getAttribute('data-cursor')); return; }
      setState(!!e.target.closest('a,button,.btn,[role=button]'), null);
    });
    document.addEventListener('mouseout', () => setState(false, null));
  }
}

/* ---------- PAGE TRANSITIONS ---------- */
const overlay = document.querySelector('.transition');
let transitioning = false;
function go(url) {
  if (transitioning) return;
  transitioning = true;
  if (overlay && !reduceMotion) {
    overlay.classList.remove('is-out');
    overlay.classList.add('is-in');
    setTimeout(() => { window.location.href = url; }, 420);
  } else {
    window.location.href = url;
  }
}
function revealIn() {
  if (!overlay || reduceMotion) return;
  overlay.classList.remove('is-in');
  overlay.classList.remove('is-out');
  void overlay.offsetWidth; // restart animation
  overlay.classList.add('is-out');
  setTimeout(() => overlay.classList.remove('is-out'), 850);
}
window.addEventListener('pageshow', revealIn);
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-nogo]');
  const link = e.target.closest('a[href]');
  if (a === link || (link && link.target === '_blank')) return;
  if (link) {
    const href = link.getAttribute('href');
    if (href && href.startsWith('/') || (href && !href.startsWith('#') && !href.startsWith('mailto') && !href.startsWith('http'))) {
      if (href === link.origin + location.pathname) return;
      e.preventDefault();
      go(link.href);
    }
  }
});

/* ---------- HERO SAFETY NET ----------
   The hero copy is hidden until the Three.js intro reveals it ('.loaded' /
   '.show'). If the ES module ever fails to load or WebGL is unavailable,
   the hero must not be stranded invisible. This live in the classic (non-module)
   script so it runs regardless of the module graph. */
const heroEl = document.querySelector('.hero');
if (heroEl) {
  const revealHero = () => {
    heroEl.classList.add('loaded');
    heroEl.querySelectorAll('[data-aos-init]').forEach(el => el.classList.add('show'));
  };
  setTimeout(revealHero, 4300);
  heroEl.classList.contains('loaded') && revealHero();
}

/* ---------- REVEAL ---------- */
const revealEls = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !reduceMotion) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('in'));
}

/* service-stage expand */
document.querySelectorAll('.service').forEach(s => {
  const btn = s.querySelector('.service__toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const open = s.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
});

/* contact chips */
document.querySelectorAll('.chips .chip').forEach(chip => {
  chip.addEventListener('click', () => chip.classList.toggle('on'));
});

/* footer year */
document.querySelectorAll('#year, .year').forEach(el => el.textContent = new Date().getFullYear());

document.body.classList.add('js');