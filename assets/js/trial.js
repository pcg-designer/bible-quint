// Trial page only (/trial/): the quick look as a vertical reel (user, 2026-12-22). Plain browser code, no library.
// One idea to a screen. It moves on by itself (each screen has its own time, data-d, from its number of words);
// the reader can scroll at any time, hold a finger down to stop it, or pause it with the button.
// Readers who ask for less motion get no autoplay and no movement: they scroll.
(() => {
  const reel = document.getElementById('quick-look');
  if (!reel) return;
  const html = document.documentElement;
  const frame = reel.querySelector('.reel__frame');
  const track = reel.querySelector('.reel__track');
  const slides = [...track.querySelectorAll('.rs')];
  const bars = [...reel.querySelectorAll('.reel__bar')];
  const pauseBtn = reel.querySelector('.reel__pause');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let now = -1, paused = false, held = false, pushed = false, opener = null;

  reel.classList.add('is-live');

  const go = (i, jump) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ top: slides[i].offsetTop, behavior: jump || still.matches ? 'auto' : 'smooth' });
  };

  // The shape sits behind the drawing on a screen that has one, or behind the part marked data-shape;
  // otherwise trial.css places it for that colour
  const place = s => {
    const art = s.querySelector('.rs__art'), mark = art || s.querySelector('[data-shape]'), st = frame.style;
    if (!mark) { ['--x', '--y', '--s'].forEach(p => st.removeProperty(p)); return; }
    const W = frame.clientWidth, box = mark.getBoundingClientRect(), at = s.getBoundingClientRect();
    const d = art ? Math.min(box.width, box.height) * .96 : Math.min(W * .92, Math.max(box.width, box.height) * 1.25);
    st.setProperty('--x', `${box.left - at.left + box.width / 2 - W / 2}px`);
    st.setProperty('--y', `${box.top - at.top + box.height / 2 - W / 2}px`);
    st.setProperty('--s', (d / W).toFixed(3));
  };

  const setPause = p => {
    paused = p;
    reel.classList.toggle('is-paused', paused || held || document.hidden);
    pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? 'Play' : 'Pause');
  };

  const show = i => {
    if (i === now) return;
    const s = slides[i];
    const lost = document.activeElement && slides[now] && slides[now].contains(document.activeElement);
    now = i;
    frame.dataset.tone = s.dataset.tone;
    slides.forEach((x, k) => { x.classList.toggle('is-on', k === i); x.inert = k !== i; });
    if (lost) track.focus({ preventScroll: true });
    place(s);
    const secs = parseFloat(s.dataset.d) || 0;
    bars.forEach((b, k) => { b.classList.remove('now'); b.classList.toggle('done', k < i || (k === i && !secs)); });
    if (secs) {
      void bars[i].offsetWidth;   // start the bar again from empty
      bars[i].style.setProperty('--d', `${secs}s`);
      bars[i].classList.add('now');
    }
    pauseBtn.hidden = !secs || still.matches;
    const draw = s.querySelector('.draw');
    if (draw && window.bqDraw) window.bqDraw(draw);
  };

  // A bar that has filled moves the reel on
  reel.addEventListener('animationend', e => {
    if (bars[now] && e.target.parentElement === bars[now]) go(now + 1);
  });

  const seen = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) show(slides.indexOf(e.target)); });
  }, { root: track, threshold: .6 });
  slides.forEach(s => seen.observe(s));

  // Hold a finger (or the mouse) down to stop for a moment
  const hold = on => { held = on; setPause(paused); };
  track.addEventListener('pointerdown', () => hold(true));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => track.addEventListener(t, () => hold(false)));
  document.addEventListener('visibilitychange', () => setPause(paused));
  pauseBtn.addEventListener('click', () => setPause(!paused));

  reel.querySelector('[data-again]').addEventListener('click', () => {
    go(0, true);
    setPause(still.matches);
  });
  reel.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(now + +b.dataset.go)));

  const open = push => {
    if (!reel.hidden) return;
    opener = document.activeElement;
    reel.hidden = false;
    html.classList.add('reel-open');
    now = -1;
    track.scrollTop = 0;
    setPause(still.matches);
    show(0);
    track.focus({ preventScroll: true });
    if (push) { history.pushState({ reel: 1 }, '', '#quick-look'); pushed = true; }
  };

  const close = fromHistory => {
    if (reel.hidden) return;
    reel.hidden = true;
    html.classList.remove('reel-open');
    bars.forEach(b => b.classList.remove('now', 'done'));
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    if (fromHistory) { pushed = false; return; }
    if (pushed) { pushed = false; history.back(); }
    else if (location.hash === '#quick-look') history.replaceState(null, '', location.pathname + location.search);
  };

  document.querySelectorAll('[data-open-reel]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    open(true);
  }));
  reel.querySelector('.reel__close').addEventListener('click', () => close(false));
  window.addEventListener('popstate', () => {
    if (location.hash === '#quick-look') open(false);
    else close(true);
  });
  if (location.hash === '#quick-look') open(false);

  window.addEventListener('resize', () => {
    if (reel.hidden || now < 0) return;
    track.scrollTop = slides[now].offsetTop;
    place(slides[now]);
  });

  reel.addEventListener('keydown', e => {
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); close(false); return; }
    if (['ArrowDown', 'PageDown'].includes(k)) { e.preventDefault(); go(now + 1); return; }
    if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); go(now - 1); return; }
    if (k === 'Home') { e.preventDefault(); go(0); return; }
    if (k === 'End') { e.preventDefault(); go(slides.length - 1); return; }
    if (k === ' ' && !e.target.closest('a, button')) { e.preventDefault(); if (!still.matches) setPause(!paused); return; }
    if (k === 'Tab') {   // keep the keyboard inside the reel while it is open
      const can = [...reel.querySelectorAll('a[href], button')]
        .filter(el => !el.hidden && el.tabIndex >= 0 && !el.closest('[inert]') && el.getClientRects().length);
      if (!can.length) return;
      const first = can[0], last = can[can.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === track)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
