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
  const frame = reel.querySelector('.reel__frame'), dim = reel.querySelector('.reel__dim');
  const track = reel.querySelector('.reel__track');
  const bars = [...reel.querySelectorAll('.reel__bar')];
  const pauseBtn = reel.querySelector('.reel__pause');
  const disc = reel.querySelector('.reel__shape'), ring = reel.querySelector('.reel__ring');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let slides = [], parts = [], now = -1, paused = false, held = false, pushed = false, opener = null, shutting = 0;
  let current = '', seen = null, tick = 0, shown = null;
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

  const own = name => /^quick\//.test(name || '');   // the study's own upright picture, or a shared step picture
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

  // A verse in quotation marks, unless it has its own (the WEB marks speech): then exactly as the WEB prints it
  const marked = text => (/[\u201c\u201d]/.test(text) ? text : `\u201c${text}\u201d`);
  const quote = (cls, text, ref) => {
    const q = el('blockquote', cls);
    q.append(el('p', '', marked(text)));
    const f = el('footer');
    f.append(el('cite', '', ref));
    q.append(f);
    return q;
  };

  const make = d => {
    const w = d.word, v = d.verse, e = d.example, st = d.step;
    const word = el('p', `rs__word${[...w.w].length > 8 ? ' rs__word--long' : ''}`);
    word.lang = w.lang === 'Greek' ? 'grc-Latn' : 'hbo-Latn';
    word.append(el('i', '', w.w));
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

    // The answer: words quoted from Scripture get a highlighter stroke in the topic colour once the text is in
    const answer = el('p', `rs__big${words(d.answer) > 42 ? ' rs__big--long' : ''}`);
    d.answer.split(/(\u201c[^\u201d]+\u201d)/).forEach((bit, i) => answer.append(i % 2 ? el('mark', 'rs__mark', bit) : bit));
    // The question comes in word by word (read out whole: the pieces are hidden from screen readers)
    const q = el('p', 'rs__q');
    const said = el('span', 'rs__words');
    said.setAttribute('aria-hidden', 'true');
    d.cover.split(' ').forEach((t, i) => {
      if (i) said.append(' ');
      const w = el('span', 'rs__w', t);
      w.style.setProperty('--i', i);
      said.append(w);
    });
    q.append(el('span', 'visually-hidden', d.cover), said);
    const verse = quote(`rs__verse${words(v.text) > 48 ? ' rs__verse--long' : ''}`, v.text, v.ref);
    const keep = quote(`rs__verse rs__verse--close${words(d.close.text) > 26 ? ' rs__verse--longclose' : ''}`, d.close.text, d.close.ref);

    return [
      screen('cover', d.hub, [q, el('p', 'rs__hint', still.matches ? 'Scroll down at your own pace.'
        : 'It moves on by itself. Scroll at your own pace, or press and hold to pause.')],
        { svg: d.scene, kind: own(d.scene) ? 'pic' : 'scene', disc: '0.04 0 1.04', ring: '-0.26 0.14 0.62' }),
      screen('answer', 'The answer', [answer]),
      (() => {   // the round shape is sized from the whole block (word, meaning, verses), so the words stay inside it
        const ws = screen('word', 'The word', [word, el('p', `rs__mean${w.mean.length > 44 ? ' rs__mean--long' : ''}`, `\u201c${w.mean}\u201d`), note]);
        Object.assign(ws.querySelector('.rs__text').dataset, { disc: '0 0 1.08', ring: '0 0 1.3', round: '' });
        return ws;
      })(),
      screen('verse', 'The verse', [v.lead && el('p', 'rs__lead', v.lead), verse],
        { svg: d.verseIcon, kind: 'icon', disc: '0 0 0.96', ring: '0.2 0.12 1.16' }),
      screen('example', 'From the Bible', [who, el('p', 'rs__mid', e.story), e.lesson && el('p', 'rs__small', e.lesson)]),
      screen('step', 'A step for today', [el('p', 'rs__big rs__big--xl', st.head), el('p', 'rs__small', st.text)],
        own(d.icon)   // the shared upright picture for this kind of step (2026-12-23)
          ? { svg: d.icon, kind: 'pic', disc: '0 0.04 0.98', ring: '0.34 -0.3 0.4' }
          : d.icon === 'lamp-to-my-feet'   // Psalm 119:105: the round shape is the light round the flame, the lamp stands free
            ? { svg: d.icon, kind: 'icon', shape: 'round', disc: '0.23 -0.28 0.6', ring: '0.23 -0.28 0.86' }
            : { svg: d.icon, kind: 'icon', disc: '0 0.04 0.98', ring: '0.34 -0.3 0.4' }),
      screen('close', 'A verse to keep', [keep, end]),
    ].map((s, i, all) => {
      s.dataset.d = d.secs[i];
      s.setAttribute('aria-label', `${i + 1} of ${all.length}: ${s.querySelector('.rs__label').textContent}`);
      return s;
    });
  };

  // The way on from the last screen: the next study in the path of the grid (the last leads back to the first)
  const nextLink = d => {
    const end = track.querySelector('.rs__end');
    if (!end) return;
    end.querySelector('.rs__next')?.remove();
    const n = d.next;
    if (!n) return;
    const nx = el('a', 'rs__next');
    nx.href = base + n.url.replace(/^\//, '');
    nx.dataset.reel = n.slug;
    nx.style.setProperty('--nc', n.color);
    nx.append(el('span', 'rs__nextLabel', 'Next scroll study'), el('span', 'rs__nextName', n.name));
    end.append(nx);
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
    if (!a.firstElementChild) {
      a.innerHTML = await svgText(a.dataset.svg);
      if (slides[now] === s) place(s);   // now the drawing is there, the shapes can find it
    }
    const svg = a.querySelector('svg');
    if (svg && s.classList.contains('is-on') && window.bqDraw) window.bqDraw(svg);
  };

  const fill = d => {
    shown = d;
    if (seen) seen.disconnect();
    track.replaceChildren(...make(d));
    slides = [...track.querySelectorAll('.rs')];
    requestAnimationFrame(() => slides.forEach(fit));
    parts = slides.map(s => ({ s, art: s.querySelector('.rs__art'), text: s.querySelector('.rs__text'), moved: false }));
    frame.style.setProperty('--c', d.color);
    reel.style.setProperty('--c', d.color);
    reel.setAttribute('aria-label', `Bible Scroll Study: ${d.title}`);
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
  // The smallest circle round every line of a block of words (centred on the block), measured without the scroll movement
  const range = document.createRange();
  const circle = (mark, s) => {
    const keep = mark.style.transform;
    mark.style.transform = 'none';
    const sr = s.getBoundingClientRect(), tb = mark.getBoundingClientRect();
    const cx = tb.left + tb.width / 2, cy = tb.top + tb.height / 2;
    let r = 0;
    for (const n of mark.children) {
      range.selectNodeContents(n);
      for (const b of range.getClientRects()) {
        r = Math.max(r, Math.hypot(Math.max(Math.abs(b.left - cx), Math.abs(b.right - cx)), Math.max(Math.abs(b.top - cy), Math.abs(b.bottom - cy))));
      }
    }
    mark.style.transform = keep;
    return { x: cx - sr.left, y: cy - sr.top, r };
  };

  const put = (shape, s, kind) => {
    const mark = s.querySelector(`[data-${kind}]`), st = shape.style;
    if (!mark) { ['--cx', '--cy', '--d'].forEach(p => st.removeProperty(p)); return; }
    const [dx, dy, k] = mark.dataset[kind].split(' ').map(Number);
    if ('round' in mark.dataset) {   // the word screen: the shape goes round the words themselves
      const c = circle(mark, s), unit = Math.min(frame.clientWidth, frame.clientHeight);
      st.setProperty('--cx', `${c.x}px`);
      st.setProperty('--cy', `${c.y}px`);
      st.setProperty('--d', Math.min((2 * c.r * k + 16) / unit, 1.4).toFixed(3));
      return;
    }
    const b = within(mark, s), unit = Math.min(frame.clientWidth, frame.clientHeight);
    const art = mark.classList.contains('rs__art');
    // Round a drawing, measure the drawing itself (its viewBox, fitted and centred in the box), not the box
    const vb = art && mark.querySelector('svg')?.viewBox?.baseVal;
    if (vb && vb.width && vb.height) {
      const r = vb.width / vb.height, w = Math.min(b.w, b.h * r), h = w / r;
      b.x += (b.w - w) / 2; b.y += (b.h - h) / 2; b.w = w; b.h = h;
    }
    const size = art ? Math.min(b.w, b.h) * k : Math.max(Math.max(b.w, b.h) * k, unit * (kind === 'disc' ? .62 : .78));
    st.setProperty('--cx', `${b.x + b.w / 2 + dx * b.w}px`);
    st.setProperty('--cy', `${b.y + b.h / 2 + dy * b.h}px`);
    st.setProperty('--d', Math.min(size / unit, 1.3).toFixed(3));
  };
  const place = s => { put(disc, s, 'disc'); put(ring, s, 'ring'); };

  // A screen whose words do not fit (a long verse on a small phone): the words get a little smaller until they do
  const fit = s => {
    const t = s.querySelector('.rs__text');
    let z = 1;
    t.style.removeProperty('--z');
    // and on the word screen, a little (never below .88) so the circle round the words stays near the frame's size
    const big = () => 'round' in t.dataset && 2 * circle(t, s).r * 1.08 + 16 > Math.min(frame.clientWidth, frame.clientHeight) * .96;
    while ((s.scrollHeight > s.clientHeight + 1 && z > .7) || (z > .88 && big())) {
      z = Math.round((z - .06) * 100) / 100;
      t.style.setProperty('--z', z);
    }
  };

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
    frame.dataset.shape = s.querySelector('.rs__art')?.dataset.shape || '';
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

  // ---------- Sharing: the verse to keep as a picture, with the link to this quick look ----------
  const shareBtn = reel.querySelector('.reel__share'), sheet = reel.querySelector('.reel__sheet');
  const said = reel.querySelector('.reel__said');
  const logo = new Image();
  logo.src = `${base}assets/brand/logo/logo.svg`;
  const link = () => `${location.origin}${location.pathname}#quick-look/${current}`;
  const lines = (x, text, max) => text.split(' ').reduce((out, w) => {
    const t = out.length ? `${out[out.length - 1]} ${w}` : w;
    if (out.length && x.measureText(t).width > max) out.push(w); else if (out.length) out[out.length - 1] = t; else out.push(w);
    return out;
  }, []);
  // The topic's Bible scene as a picture for the canvas: the page's line styles written into the drawing itself
  const sceneImage = async (name, spot) => {
    let t = await svgText(name);
    if (!t) return null;
    const css = '*{stroke-linecap:round;stroke-linejoin:round}.l,.r{fill:none;stroke:#171618;stroke-width:2.3}'
      + '.w,.rw{fill:#fff;stroke:#171618;stroke-width:2.3}.m{fill:#fff}.c,.cf{fill:' + spot + '}.r,.rw{stroke:#b3001b}.rf{fill:#b3001b}'
      + '.t{fill:none;stroke:#171618;stroke-opacity:.5;stroke-width:1.6}.k{fill:#171618}.g{display:none}';
    t = t.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/>/, `><style>${css}</style>`);
    const url = URL.createObjectURL(new Blob([t], { type: 'image/svg+xml' }));
    const img = new Image();
    await new Promise(r => { img.onload = img.onerror = r; img.src = url; });
    URL.revokeObjectURL(url);
    return img.naturalWidth ? img : null;
  };

  // 1080 by 1350 (4:5): the topic's colour, the verse in the heading font, and the white round shape with the topic's
  // Bible scene in it (as on the reel's first screen) when the verse leaves room for it
  const picture = async d => {
    await Promise.all(['500 64px "League Spartan"', '500 30px Prompt', '400 30px Prompt'].map(f => document.fonts.load(f))).catch(() => {});
    if (!logo.complete) await new Promise(r => { logo.onload = logo.onerror = r; });
    const W = 1080, H = 1350, pad = 96, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = d.color; x.fillRect(0, 0, W, H);
    const n = d.close.text.split(/\s+/).length, size = n > 45 ? 50 : n > 28 ? 58 : 70;
    x.font = `500 ${size}px "League Spartan"`;
    const rows = lines(x, marked(d.close.text), W - pad * 2);
    const end = 250 + size + rows.length * Math.round(size * 1.16) + 24;   // the foot of the reference
    const r = Math.min(260, (H - 56 - (end + 56)) / 2);   // room left for the round shape, bottom right
    const art = r >= 170 && await sceneImage(d.scene, d.color);
    if (art) {
      const cx = W - 78 - r, cy = H - 56 - r, side = 2 * r / 1.04;
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(23, 22, 24, .4)'; x.lineWidth = 2;
      x.beginPath(); x.arc(cx - side * .26, cy + side * .14, side * .31, 0, Math.PI * 2); x.stroke();
      // An upright picture is fitted by its height, so it stays inside the round shape
      const tall = art.naturalHeight > art.naturalWidth;
      const h = tall ? side * 1.04 : side * art.naturalHeight / art.naturalWidth;
      const w = tall ? h * art.naturalWidth / art.naturalHeight : side;
      x.drawImage(art, cx - w / 2 - side * .04, cy - h / 2, w, h);
    } else {
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(W - 30, H - 30, 350, 0, Math.PI * 2); x.fill();
      x.strokeStyle = 'rgba(23, 22, 24, .4)'; x.lineWidth = 2; x.beginPath(); x.arc(W - 30, H - 30, 460, 0, Math.PI * 2); x.stroke();
    }
    x.fillStyle = '#171618';
    x.fillRect(pad, 147, 44, 2);
    x.font = '500 26px Prompt';
    x.fillText('A VERSE TO KEEP', pad + 64, 157);
    x.font = `500 ${size}px "League Spartan"`;
    let y = 250 + size;
    rows.forEach(l => { x.fillText(l, pad, y); y += Math.round(size * 1.16); });
    x.font = '500 32px Prompt';
    x.fillText(d.close.ref, pad, y + 24);
    if (logo.naturalWidth) x.drawImage(logo, pad, H - 176, 330, 330 * 122.2 / 671.3);
    x.font = '400 28px Prompt';
    x.fillText('biblequint.com', pad, H - 84);
    return new Promise(r => c.toBlob(r, 'image/png'));
  };
  const file = async () => {
    const blob = await picture(shown);
    return blob && new File([blob], `bible-quint-${current}.png`, { type: 'image/png' });
  };
  const showSheet = on => {
    sheet.hidden = !on;
    shareBtn.setAttribute('aria-expanded', String(on));
    if (on) sheet.querySelector('button').focus();
  };
  shareBtn.addEventListener('click', async () => {
    if (!shown) return;
    setPause(true);
    if (!sheet.hidden) { showSheet(false); return; }
    // On a phone: the phone's own share sheet, with the picture where it can take one
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        const f = await file();
        if (f && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: shown.title, text: `${shown.cover} ${link()}` });
        else await navigator.share({ title: shown.title, text: shown.cover, url: link() });
        return;
      } catch (err) { if (err.name === 'AbortError') return; }
    }
    showSheet(true);
  });
  sheet.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-copy')) {
      try { await navigator.clipboard.writeText(link()); said.textContent = 'Link copied'; } catch (err) { said.textContent = link(); }
      b.textContent = 'Link copied';
      setTimeout(() => { b.textContent = 'Copy the link'; }, 1800);
      return;
    }
    const f = await file();
    if (!f) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    said.textContent = 'Picture saved';
    showSheet(false);
    shareBtn.focus();
  });
  reel.addEventListener('keydown', e => {   // Escape closes the share panel first, then the reel
    if (e.key === 'Escape' && !sheet.hidden) { e.stopImmediatePropagation(); showSheet(false); shareBtn.focus(); }
  }, true);
  frame.addEventListener('pointerdown', e => { if (!sheet.hidden && !sheet.contains(e.target) && !shareBtn.contains(e.target)) showSheet(false); });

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

  // Pull down on the first screen to close (touch): the box follows the finger; let go past a fifth of its height,
  // or with a quick flick, and it closes downward; otherwise it springs back
  let pull = null;
  track.addEventListener('touchstart', e => {
    pull = e.touches.length === 1 && track.scrollTop <= 2
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY, dy: 0, t0: performance.now(), h: 0, on: false } : null;
  }, { passive: true });
  track.addEventListener('touchmove', e => {
    if (!pull) return;
    const t = e.touches[0], dy = t.clientY - pull.y, dx = t.clientX - pull.x;
    if (!pull.on) {
      if (dy > 10 && dy > Math.abs(dx) * 1.5 && track.scrollTop <= 0) {
        pull.on = true; pull.h = frame.offsetHeight; pull.t0 = performance.now();   // measured once, not on every move
        frame.style.transition = dim.style.transition = 'none';
      }
      else { if (dy < -4 || Math.abs(dx) > 10) pull = null; return; }
    }
    e.preventDefault();
    pull.dy = dy;
    const y = Math.max(0, dy);
    frame.style.transform = `translateY(${y}px) scale(${1 - Math.min(y / 4000, .04)})`;
    dim.style.opacity = (1 - Math.min(y / (pull.h * .7), 1) * .56).toFixed(3);   // the page behind shows through as the box goes
  }, { passive: false });
  const letGo = () => {
    const p = pull;
    pull = null;
    if (!p || !p.on) return;
    frame.style.transition = dim.style.transition = '';
    const speed = p.dy / Math.max(1, performance.now() - p.t0);   // over the whole pull: a quick flick is enough
    if (p.dy > p.h * .2 || (speed > .11 && p.dy > 40)) {
      frame.style.transform = `translateY(${Math.round(p.dy + p.h * .25)}px) scale(.96)`;
      close(false);
    } else {
      frame.style.transform = '';
      dim.style.removeProperty('opacity');   // fades back with the box
    }
  };
  track.addEventListener('touchend', letGo);
  track.addEventListener('touchcancel', letGo);

  // ---------- Opening and closing ----------
  // A reel's words (and then its drawings) start loading as soon as a finger touches its link or a mouse rests on it
  const reels = new Map();
  const warm = slug => {
    if (!reels.has(slug)) {
      reels.set(slug, fetch(`${base}assets/data/quick/${slug}.json`).then(r => (r.ok ? r.json() : null)).catch(() => null)
        .then(d => { if (d) [d.scene, d.verseIcon, d.icon].forEach(n => n && svgText(n)); else reels.delete(slug); return d; }));
    }
    return reels.get(slug);
  };
  const warmFrom = e => { const a = e.target.closest && e.target.closest('a[data-reel]'); if (a) warm(a.dataset.reel); };
  document.addEventListener('pointerover', warmFrom, { passive: true });
  document.addEventListener('touchstart', warmFrom, { passive: true });
  document.addEventListener('focusin', warmFrom);

  const open = async (slug, push) => {
    if (shutting) { clearTimeout(shutting); shutting = 0; reel.classList.remove('is-closing'); }
    if (slug !== current) {
      const d = await warm(slug);
      if (!d) return false;
      current = slug;
      fill(d);
    }
    nextLink(shown);
    if (!sheet.hidden) showSheet(false);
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
    if (!sheet.hidden) showSheet(false);
    const done = () => {
      shutting = 0;
      reel.hidden = true;
      reel.classList.remove('is-closing');
      frame.style.removeProperty('transform');   // after a pull down
      dim.style.removeProperty('opacity');
      reel.classList.remove('is-from');
      frame.style.removeProperty('--ox');
      frame.style.removeProperty('--oy');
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
  reel.addEventListener('click', e => { if (e.target === reel || e.target === dim) close(false); });
  reel.querySelector('.reel__close').addEventListener('click', () => close(false));

  document.addEventListener('click', async e => {
    const a = e.target.closest('a[data-reel]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const inside = reel.contains(a);   // 'Next quick look': the new reel takes the place of this one in the history
    if (!inside && reel.hidden) {
      // The box grows out of the link that was tapped, and goes back into it on closing
      const r = a.getBoundingClientRect(), k = innerWidth < 768 ? .95 : .85;
      frame.style.setProperty('--ox', `${Math.round(r.left + r.width / 2 - innerWidth * (1 - k) / 2)}px`);
      frame.style.setProperty('--oy', `${Math.round(r.top + r.height / 2 - innerHeight * (1 - k) / 2)}px`);
      reel.classList.add('is-from');
    }
    if (!(await open(a.dataset.reel, !inside))) location.href = a.href;   // no data: go to the full study
    else if (inside) history.replaceState({ reel: a.dataset.reel }, '', `#quick-look/${a.dataset.reel}`);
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
    slides.forEach(fit);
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
