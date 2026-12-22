// Trial page only (/trial/): Play for one study (user, 2026-12-22). Plain browser code, no library.
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Part one, the Quint: arrows and dots move the snapping row one card at a time; the dots follow the scroll.
  const row = document.querySelector('.quint');
  if (row) {
    const cards = [...row.children];
    const dots = [...document.querySelectorAll('.quint__dot')];
    const [prev, next] = document.querySelectorAll('.quint__btn');
    let at = 0;
    const show = i => { at = i; dots.forEach((d, j) => d.setAttribute('aria-current', j === i ? 'true' : 'false')); prev.disabled = i === 0; next.disabled = i === cards.length - 1; };
    const go = i => {
      const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
      row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
    };
    // The card nearest the middle of the row is the current one (on wide screens several show at once)
    let waiting = false;
    const nearest = () => {
      waiting = false;
      const mid = row.scrollLeft + row.clientWidth / 2;
      let best = 0, gap = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < gap) { gap = d; best = i; } });
      if (best !== at || !dots[best].hasAttribute('aria-current')) show(best);
    };
    row.addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(nearest); } }, { passive: true });
    row.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
    });
    prev.addEventListener('click', () => go(at - 1));
    next.addEventListener('click', () => go(at + 1));
    dots.forEach((d, i) => d.addEventListener('click', e => { e.preventDefault(); go(i); }));
    show(0);
    cards.forEach(c => c.addEventListener('click', () => go(cards.indexOf(c))));
  }

  // Part two, the deck. While the finger is down the top card IS the finger (transform written directly, no easing);
  // on release it flies off if dragged far enough or flicked fast, otherwise it springs back.
  const stack = document.querySelector('.deck__stack');
  if (!stack) return;
  const cards = [...stack.children];
  const end = document.querySelector('.deck__end');
  const btns = document.querySelector('.deck__btns');
  const live = document.querySelector('.deck__live');
  const said = document.querySelector('.deck__said');
  let top = 0, yes = 0;

  const lay = () => cards.forEach((c, j) => {
    const k = j - top;
    c.style.transition = still ? 'none' : 'transform .3s cubic-bezier(.23, 1, .32, 1), opacity .3s ease-out';
    c.style.zIndex = String(cards.length - j);
    c.style.visibility = k < 0 || k > 2 ? 'hidden' : 'visible';
    if (k >= 0) { c.style.transform = `translateY(${k * 12}px) scale(${1 - k * .04})`; c.style.opacity = '1'; }
    c.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
    c.querySelectorAll('.swipe__tag').forEach(t => { t.style.opacity = '0'; });
  });

  const finish = () => {
    stack.hidden = true; btns.hidden = true; end.hidden = false;
    said.textContent = yes === 0 ? 'None of these today. Keep this close for the days that come.'
      : yes === 1 ? 'One of these is yours today. Here is what God says to you:'
      : 'Some of these are yours today. Here is what God says to you:';
    end.focus();
  };

  const fling = dir => {
    const c = cards[top];
    if (!c) return;
    c.style.transition = still ? 'opacity .15s linear' : 'transform .42s cubic-bezier(.2, .7, .2, 1), opacity .42s ease-out';
    if (still) c.style.opacity = '0';
    else { c.style.transform = `translateX(${dir * 1.25 * window.innerWidth}px) rotate(${dir * 24}deg)`; }
    if (dir > 0) yes++;
    live.textContent = dir > 0 ? 'That’s me' : 'Not today';
    top++;
    setTimeout(() => (top >= cards.length ? finish() : lay()), still ? 150 : 260);
  };

  // Pointer tracking on the top card
  let down = null;
  stack.addEventListener('pointerdown', e => {
    const c = cards[top];
    if (!c || !c.contains(e.target) || e.button !== 0) return;
    c.setPointerCapture(e.pointerId);
    c.style.transition = 'none';
    down = { c, x: e.clientX, t: performance.now(), lx: e.clientX, lt: performance.now(), v: 0 };
  });
  stack.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x, now = performance.now();
    down.v = (e.clientX - down.lx) / Math.max(1, now - down.lt);   // px per ms, from the last move
    down.lx = e.clientX; down.lt = now;
    down.c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    const [yesTag, noTag] = down.c.querySelectorAll('.swipe__tag');
    yesTag.style.opacity = String(Math.min(1, Math.max(0, dx / 90)));
    noTag.style.opacity = String(Math.min(1, Math.max(0, -dx / 90)));
  });
  const up = e => {
    if (!down) return;
    const dx = e.clientX - down.x, w = down.c.offsetWidth, v = down.v;
    const c = down.c; down = null;
    if (Math.abs(dx) > w * .35 || (Math.abs(v) > .5 && Math.abs(dx) > 24)) fling(Math.sign(dx || v));
    else {   // not far enough: back to rest, quickly
      c.style.transition = 'transform .25s cubic-bezier(.23, 1, .32, 1)';
      c.style.transform = 'none';
      c.querySelectorAll('.swipe__tag').forEach(t => { t.style.transition = 'opacity .2s ease-out'; t.style.opacity = '0'; });
    }
  };
  stack.addEventListener('pointerup', up);
  stack.addEventListener('pointercancel', up);

  btns.addEventListener('click', e => { const b = e.target.closest('[data-dir]'); if (b) fling(Number(b.dataset.dir)); });
  stack.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); fling(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); fling(-1); }
  });
  document.querySelector('.deck__again').addEventListener('click', () => {
    top = 0; yes = 0; end.hidden = true; stack.hidden = false; btns.hidden = false;
    cards.forEach(c => { c.style.transition = 'none'; c.style.transform = 'none'; c.style.opacity = '1'; });
    lay(); stack.focus();
  });
  lay();
})();
