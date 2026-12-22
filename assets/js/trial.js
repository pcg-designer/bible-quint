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
  let now = -1, paused = false, held = false, pushed = false, opener = null, shutting = 0;

  reel.classList.add('is-live');

  const go = (i, jump) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ top: slides[i].offsetTop, behavior: jump || still.matches ? 'auto' : 'smooth' });
  };

  // The two shapes (a filled disc and a thin ring) move to a new place for every screen. Round a drawing, or round a part
  // marked data-disc / data-ring ("across down size", parts of that box), trial.js works the place out; otherwise trial.css
  // places them for that colour. Measured with offsets, so the movement of a screen in flight does not throw them off.
  const disc = reel.querySelector('.reel__shape'), ring = reel.querySelector('.reel__ring');
  const within = (el, s) => {
    let x = 0, y = 0;
    for (let n = el; n && n !== s; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };
  const put = (shape, s, kind) => {
    const mark = s.querySelector(`[data-${kind}]`), st = shape.style;
    if (!mark) { ['--cx', '--cy', '--d'].forEach(p => st.removeProperty(p)); return; }
    const [dx, dy, k] = mark.dataset[kind].split(' ').map(Number);
    const b = within(mark, s), unit = Math.min(frame.clientWidth, frame.clientHeight);
    const size = (mark.classList.contains('rs__art') ? Math.min(b.w, b.h) : Math.max(b.w, b.h)) * k;
    st.setProperty('--cx', `${b.x + b.w / 2 + dx * b.w}px`);
    st.setProperty('--cy', `${b.y + b.h / 2 + dy * b.h}px`);
    st.setProperty('--d', Math.min(size / unit, 1.3).toFixed(3));
  };
  const place = s => { put(disc, s, 'disc'); put(ring, s, 'ring'); };

  // As a screen is scrolled, its drawing and words move at their own pace: a screen that leaves lags behind, shrinks
  // and fades under the next; a screen that arrives brings its drawing first and its words a beat later.
  const parts = slides.map(s => ({ s, art: s.querySelector('.rs__art'), text: s.querySelector('.rs__text'), moved: false }));
  let tick = 0;
  const depth = () => {
    tick = 0;
    const H = track.clientHeight, top = track.scrollTop;
    parts.forEach(o => {
      const p = (o.s.offsetTop - top) / H;
      const set = (el, y, sc, op) => { if (el) { el.style.transform = `translateY(${y}px) scale(${sc})`; el.style.opacity = op; } };
      if (Math.abs(p) >= 1 || Math.abs(p) < .002) {
        if (o.moved) { [o.art, o.text].forEach(el => { if (el) { el.style.transform = ''; el.style.opacity = ''; } }); o.moved = false; }
        return;
      }
      o.moved = true;
      if (p < 0) {
        const q = -p;
        set(o.text, q * H * .42, 1 - q * .06, Math.max(0, 1 - q * 1.7).toFixed(3));
        set(o.art, q * H * .34, 1 - q * .14, Math.max(0, 1 - q * 1.5).toFixed(3));
      } else {
        set(o.text, p * H * .24, 1, Math.max(0, 1 - p * 1.3).toFixed(3));
        set(o.art, p * H * .1, 1 - p * .1, Math.max(0, 1 - p * .9).toFixed(3));
      }
    });
  };
  track.addEventListener('scroll', () => { if (!still.matches && !tick) tick = requestAnimationFrame(depth); }, { passive: true });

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
    if (!reel.hidden && !shutting) return;
    if (shutting) { clearTimeout(shutting); shutting = 0; reel.classList.remove('is-closing'); }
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
    if (reel.hidden || shutting) return;
    const done = () => {
      shutting = 0;
      reel.hidden = true;
      reel.classList.remove('is-closing');
      html.classList.remove('reel-open');
      bars.forEach(b => b.classList.remove('now', 'done'));
    };
    reel.classList.add('is-paused');
    if (still.matches) done();
    else { reel.classList.add('is-closing'); shutting = setTimeout(done, 230); }
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    if (fromHistory) { pushed = false; return; }
    if (pushed) { pushed = false; history.back(); }
    else if (location.hash === '#quick-look') history.replaceState(null, '', location.pathname + location.search);
  };
  // A click on the dimmed page around the box closes it
  reel.addEventListener('click', e => { if (e.target === reel) close(false); });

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
    depth();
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
