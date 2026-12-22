// Trial page only (/trial/): the quick look, a vertical reel for every study (user, 2026-12-22). Plain browser code, no library.
// The page lists the studies; choosing one fetches its small data file (assets/data/quick/<hub>-<slug>.json, cut word for
// word from the study by build/quicklook.py) and builds seven screens in the popup. It moves on by itself (each screen has
// its own time, from its number of words); the reader can scroll at any time, hold a finger down to stop it, or pause it.
// Readers who ask for less motion get no autoplay and no movement: they scroll.
(() => {
  const reel = document.getElementById('quick-look');
  if (!reel) return;
  const base = reel.dataset.base || '/';
  const html = document.documentElement;
  const frame = reel.querySelector('.reel__frame');
  const track = reel.querySelector('.reel__track');
  const bars = [...reel.querySelectorAll('.reel__bar')];
  const pauseBtn = reel.querySelector('.reel__pause');
  const disc = reel.querySelector('.reel__shape'), ring = reel.querySelector('.reel__ring');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let slides = [], parts = [], now = -1, paused = false, held = false, pushed = false, opener = null, shutting = 0;
  let current = '', seen = null, tick = 0;
  const drawings = new Map();

  reel.classList.add('is-live');

  // ---------- Building a reel from its data ----------
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const words = (...t) => t.join(' ').split(/\s+/).filter(Boolean).length;

  const screen = (tone, label, kids, art) => {
    const s = el('section', `rs rs--${tone}${art ? ' rs--art' : ''}`);
    s.dataset.tone = tone;
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'screen');
    if (art) {
      const a = el('div', 'rs__art');
      Object.assign(a.dataset, art);
      s.append(a);
    }
    const t = el('div', 'rs__text');
    t.append(el('p', 'rs__label', label), ...kids.filter(Boolean));
    s.append(t);
    return s;
  };

  const quote = (cls, text, ref) => {
    const q = el('blockquote', cls);
    q.append(el('p', '', `\u201c${text}\u201d`));
    const f = el('footer');
    f.append(el('cite', '', ref));
    q.append(f);
    return q;
  };

  const make = d => {
    const w = d.word, v = d.verse, e = d.example, st = d.step;
    const word = el('p', 'rs__word');
    word.lang = w.lang === 'Greek' ? 'grc-Latn' : 'hbo-Latn';
    word.append(el('i', '', w.w));
    Object.assign(word.dataset, { disc: '0 0.45 1.18', ring: '0 0.45 1.42' });
    const note = el('p', 'rs__small', w.note);
    note.append(el('span', 'rs__strong', `${w.lang}, Strong\u2019s ${w.strong}`));
    const who = el('p', 'rs__who', e.name);
    who.append(el('span', '', e.ref));
    const end = el('div', 'rs__end');
    const read = el('a', 'rs__btn rs__btn--main', 'Read the full study');
    read.href = base + d.url.replace(/^\//, '');
    const again = el('button', 'rs__btn', 'Watch again');
    again.type = 'button';
    again.dataset.again = '';
    end.append(read, again);

    const answer = el('p', `rs__big${words(d.answer) > 42 ? ' rs__big--long' : ''}`, d.answer);
    const verse = quote(`rs__verse${words(v.text) > 48 ? ' rs__verse--long' : ''}`, v.text, v.ref);
    const keep = quote(`rs__verse rs__verse--close${words(d.close.text) > 26 ? ' rs__verse--longclose' : ''}`, d.close.text, d.close.ref);

    return [
      screen('cover', d.hub, [el('p', 'rs__q', d.cover), el('p', 'rs__hint', 'It moves on by itself, or scroll at your own pace.')],
        { svg: d.scene, kind: 'scene', disc: '0.04 0 1.04', ring: '-0.26 0.14 0.62' }),
      screen('answer', 'The answer', [answer]),
      screen('word', 'The word', [word, el('p', 'rs__mean', `\u201c${w.mean}\u201d`), note]),
      screen('verse', 'The verse', [v.lead && el('p', 'rs__lead', v.lead), verse],
        { svg: d.verseIcon, kind: 'icon', disc: '0 0 0.96', ring: '0.2 0.12 1.16' }),
      screen('example', 'From the Bible', [who, el('p', 'rs__mid', e.story), e.lesson && el('p', 'rs__small', e.lesson)]),
      screen('step', 'A step for today', [el('p', 'rs__big rs__big--xl', st.head), el('p', 'rs__small', st.text)],
        { svg: d.icon, kind: 'icon', disc: '0 0.04 0.98', ring: '0.34 -0.3 0.4' }),
      screen('close', 'A verse to keep', [keep, end]),
    ].map((s, i, all) => {
      s.dataset.d = d.secs[i];
      s.setAttribute('aria-label', `${i + 1} of ${all.length}: ${s.querySelector('.rs__label').textContent}`);
      return s;
    });
  };

  const svgText = name => {
    if (!drawings.has(name)) {
      drawings.set(name, fetch(`${base}assets/drawings/q/${name}.svg`).then(r => (r.ok ? r.text() : '')).catch(() => ''));
    }
    return drawings.get(name);
  };

  // Put a drawing in its place (once) and draw it
  const drawIn = async s => {
    const a = s.querySelector('.rs__art');
    if (!a) return;
    if (!a.firstElementChild) a.innerHTML = await svgText(a.dataset.svg);
    const svg = a.querySelector('svg');
    if (svg && s.classList.contains('is-on') && window.bqDraw) window.bqDraw(svg);
  };

  const fill = d => {
    if (seen) seen.disconnect();
    track.replaceChildren(...make(d));
    slides = [...track.querySelectorAll('.rs')];
    parts = slides.map(s => ({ s, art: s.querySelector('.rs__art'), text: s.querySelector('.rs__text'), moved: false }));
    frame.style.setProperty('--c', d.color);
    reel.style.setProperty('--c', d.color);
    reel.setAttribute('aria-label', `Quick look: ${d.title}`);
    seen = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) show(slides.indexOf(e.target)); });
    }, { root: track, threshold: .6 });
    slides.forEach(s => seen.observe(s));
    [d.scene, d.verseIcon, d.icon].forEach(svgText);   // fetch the drawings early
  };

  // ---------- Moving through the reel ----------
  const go = (i, jump) => {
    if (!slides.length) return;
    i = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ top: slides[i].offsetTop, behavior: jump || still.matches ? 'auto' : 'smooth' });
  };

  // The two shapes (a filled disc and a thin ring) move to a new place for every screen: round the drawing, or round a
  // part marked data-disc / data-ring ("across down size", parts of that box); otherwise trial.css places them.
  // Measured with offsets, so the movement of a screen in flight does not throw them off.
  const within = (n0, s) => {
    let x = 0, y = 0;
    for (let n = n0; n && n !== s; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: n0.offsetWidth, h: n0.offsetHeight };
  };
  const put = (shape, s, kind) => {
    const mark = s.querySelector(`[data-${kind}]`), st = shape.style;
    if (!mark) { ['--cx', '--cy', '--d'].forEach(p => st.removeProperty(p)); return; }
    const [dx, dy, k] = mark.dataset[kind].split(' ').map(Number);
    const b = within(mark, s), unit = Math.min(frame.clientWidth, frame.clientHeight);
    const art = mark.classList.contains('rs__art');
    const size = art ? Math.min(b.w, b.h) * k : Math.max(Math.max(b.w, b.h) * k, unit * (kind === 'disc' ? .62 : .78));
    st.setProperty('--cx', `${b.x + b.w / 2 + dx * b.w}px`);
    st.setProperty('--cy', `${b.y + b.h / 2 + dy * b.h}px`);
    st.setProperty('--d', Math.min(size / unit, 1.3).toFixed(3));
  };
  const place = s => { put(disc, s, 'disc'); put(ring, s, 'ring'); };

  // As a screen is scrolled, its drawing and words move at their own pace: a screen that leaves lags behind, shrinks
  // and fades under the next; a screen that arrives brings its drawing first and its words a beat later.
  const depth = () => {
    tick = 0;
    const H = track.clientHeight, top = track.scrollTop;
    parts.forEach(o => {
      const p = (o.s.offsetTop - top) / H;
      const set = (n, y, sc, op) => { if (n) { n.style.transform = `translateY(${y}px) scale(${sc})`; n.style.opacity = op; } };
      if (Math.abs(p) >= 1 || Math.abs(p) < .002) {
        if (o.moved) { [o.art, o.text].forEach(n => { if (n) { n.style.transform = ''; n.style.opacity = ''; } }); o.moved = false; }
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
    if (i === now || i < 0) return;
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
    drawIn(s);
  };

  // A bar that has filled moves the reel on
  reel.addEventListener('animationend', e => {
    if (bars[now] && e.target.parentElement === bars[now]) go(now + 1);
  });

  // Hold a finger (or the mouse) down to stop for a moment
  const hold = on => { held = on; setPause(paused); };
  track.addEventListener('pointerdown', () => hold(true));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => track.addEventListener(t, () => hold(false)));
  document.addEventListener('visibilitychange', () => setPause(paused));
  pauseBtn.addEventListener('click', () => setPause(!paused));
  track.addEventListener('click', e => {
    if (e.target.closest('[data-again]')) { go(0, true); setPause(still.matches); }
  });
  reel.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(now + +b.dataset.go)));

  // ---------- Opening and closing ----------
  const open = async (slug, push) => {
    if (shutting) { clearTimeout(shutting); shutting = 0; reel.classList.remove('is-closing'); }
    if (slug !== current) {
      let d;
      try { d = await (await fetch(`${base}assets/data/quick/${slug}.json`)).json(); } catch (err) { d = null; }
      if (!d) return false;
      current = slug;
      fill(d);
    }
    if (reel.hidden) opener = document.activeElement;
    reel.hidden = false;
    html.classList.add('reel-open');
    now = -1;
    track.scrollTop = 0;
    setPause(still.matches);
    show(0);
    track.focus({ preventScroll: true });
    if (push) { history.pushState({ reel: slug }, '', `#quick-look/${slug}`); pushed = true; }
    return true;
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
    else if (location.hash.startsWith('#quick-look')) history.replaceState(null, '', location.pathname + location.search);
  };
  // A click on the dimmed page around the box closes it
  reel.addEventListener('click', e => { if (e.target === reel) close(false); });
  reel.querySelector('.reel__close').addEventListener('click', () => close(false));

  document.addEventListener('click', async e => {
    const a = e.target.closest('a[data-reel]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (!(await open(a.dataset.reel, true))) location.href = a.href;   // no data: go to the full study
  });
  const fromHash = () => (location.hash.match(/^#quick-look\/([\w-]+)$/) || [])[1];
  window.addEventListener('popstate', () => {
    const slug = fromHash();
    if (slug) open(slug, false);
    else close(true);
  });
  if (fromHash()) open(fromHash(), false);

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
        .filter(n => !n.hidden && n.tabIndex >= 0 && !n.closest('[inert]') && n.getClientRects().length);
      if (!can.length) return;
      const first = can[0], last = can[can.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === track)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
