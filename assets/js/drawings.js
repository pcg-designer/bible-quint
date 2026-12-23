/* Line drawings: each one draws itself once when it comes into view, flows into one small movement and comes to rest,
   all within about two and a half seconds. Plain browser code (Web Animations), no library (user, 2026-12-19).
   Every movement ends on the finished drawing as it stands in the file, so nothing has to be kept or cleaned up.
   Readers who ask for less motion see the finished drawings at once.
   Moving parts are marked data-m="..." in src/drawings/*.svg. */
(() => {
  const root = document.documentElement;
  const drawings = [...document.querySelectorAll('.draw')];
  // A page may have no drawings at first and add them later (the quick look on /trial/), so keep going with none:
  // window.bqDraw below must be there for it.
  if (!root.classList.contains('draws')) return;
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) { root.classList.remove('draws'); return; }

  const OUT = 'cubic-bezier(.22, 1, .36, 1)';      // arriving: quick start, long soft landing
  const IN_OUT = 'cubic-bezier(.65, 0, .35, 1)';   // moving from one place to another
  const SWAY = 'cubic-bezier(.37, 0, .63, 1)';     // rocking to and fro

  // Every wait and every length below goes through here, so SPEED sets the pace of all drawings at once
  // (user, 2026-12-21: the drawing was too slow to arrive; .55 means a little over half the time it used to take)
  const SPEED = .35;   // user, 2026-12-22: faster again (was .55, before that 1)
  const play = (el, frames, delay, duration, easing = IN_OUT, fill = 'backwards') =>
    el.animate(frames, { delay: delay * SPEED, duration: duration * SPEED, easing, fill });

  // Draws a line from its first point to its last
  const line = (el, delay, duration = 800) => play(el, [
    { strokeDasharray: '1 1', strokeDashoffset: 1, strokeOpacity: 0 },
    { strokeOpacity: 1, offset: .12 },
    { strokeDasharray: '1 1', strokeDashoffset: 0, strokeOpacity: 1 },
  ], delay, duration);

  // Rocks to and fro, a little less each time, until it rests
  const sway = (el, origin, angles, delay, duration, more = () => '') => {
    el.style.transformOrigin = origin;
    const steps = [0, ...angles, 0];
    return play(el, steps.map((a, i) => ({ transform: `rotate(${a}deg)${more(i, steps.length - 1)}`, easing: SWAY })), delay, duration, 'linear');
  };
  const slide = (el, xs, delay, duration) =>
    play(el, [0, ...xs, 0].map(x => ({ transform: `translateX(${x}px)`, easing: SWAY })), delay, duration, 'linear');
  const beat = (el, origin, delay) => {
    el.style.transformOrigin = origin;
    return play(el, [1, 1.1, 1, 1.07, 1].map(s => ({ transform: `scale(${s})`, easing: SWAY })), delay, 1500, 'linear');
  };
  // A page lifts off the right side and lands on the left
  const turnPage = (el, origin, delay) => {
    el.style.transformOrigin = origin;
    return play(el, [
      { visibility: 'visible', transform: 'skewY(0deg) scaleX(1)' },
      { transform: 'skewY(-13deg) scaleX(.72)' },
      { transform: 'skewY(0deg) scaleX(0)' },
      { transform: 'skewY(13deg) scaleX(-.72)' },
      { visibility: 'visible', transform: 'skewY(0deg) scaleX(-1)' },
    ], delay, 1500, IN_OUT, 'none');
  };
  const rays = (els, delay, step = 80) => els.map((r, i) => line(r, delay + Math.abs(i - (els.length - 1) / 2) * step, 650));

  // own: parts that do not draw themselves with the rest; arrive: how those parts come in;
  // live: the closing movement, also played again when the mouse comes over the drawing
  const MOVES = {
    // The home page Bible scenes (cut from our own pictures, research/drawing-trial/fulllines.py) have no moving parts:
    // see layered() and emmaus() below.
    // The sun's rays come out from the middle once the book is drawn, and shine again under the mouse
    'open-bible-at-sunrise': { own: ['ray'], at: 1000, live: (p, t) => rays(p.ray, t) },
    'lilies-of-the-field': { at: 1400, live: (p, t) => [sway(p.lily[0], '60px 105px', [2.5, -2, 1], t, 2600)] },
    'heart-held-in-a-hand': { at: 1000, live: (p, t) => [beat(p.heart[0], '60px 45px', t)] },
    'hourglass': {
      at: 1000,
      live: (p, t) => {
        p.glass[0].style.transformOrigin = '60px 60px';
        return [ // the glass turns over, then the sand runs again
          play(p.glass[0], [{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], t, 1300, IN_OUT, 'none'),
          play(p.sand[0], [{ strokeOpacity: 1 }, { strokeOpacity: 0, offset: .3 }, { strokeOpacity: 0 }], t, 1300, 'linear', 'none'),
          play(p.sand[0], [
            { strokeDasharray: '1 1', strokeDashoffset: 1, strokeOpacity: 0 }, { strokeOpacity: 1, offset: .03 },
            { strokeDasharray: '1 1', strokeDashoffset: 0, strokeOpacity: 1 }], t + 1300, 1100, IN_OUT, 'none'),
        ];
      },
    },
    'signpost-with-two-ways': { at: 900, live: (p, t) => [sway(p.sign[0], '60px 32px', [-7, 4, -2], t, 1700), sway(p.sign[1], '60px 60px', [7, -4, 2], t + 120, 1700)] },
    'hammer': { at: 900, live: (p, t) => [sway(p.hammer[0], '91px 99px', [-20, 8, -12, 3], t, 1700)] },
    'strong-tower': { at: 1100, live: (p, t) => [sway(p.flag[0], '60px 9.5px', [-9, 6, -3], t, 1800)] },
    // Ezekiel 36:26, a new heart: the shoot from the stone moves in the air
    'stone-with-a-new-shoot': { at: 1000, live: (p, t) => [sway(p.shoot[0], '63px 65px', [5, -3, 1.5], t, 2200)] },
    // Hebrews 12:11, the peaceful fruit: the branch bows a little under its fruit
    'branch-with-fruit': { at: 1000, live: (p, t) => [sway(p.branch[0], '10px 100px', [2.5, -1.5, .8], t, 2200)] },
    'lamp-to-my-feet': { at: 1000, live: (p, t) => [sway(p.flame[0], '88px 60px', [4, -3, 1.5], t, 1800)] },
  };

  const parts = svg => {
    const out = {};
    svg.querySelectorAll('[data-m]').forEach(el => (out[el.dataset.m] ||= []).push(el));
    return out;
  };
  const busy = new WeakSet();
  const until = (svg, moves) => {
    busy.add(svg);
    Promise.allSettled(moves.map(a => a.finished)).then(() => busy.delete(svg));
  };

  // Big scenes in parts (data-layer, research/drawing-trial/fulllines.py): sky and sea, then the boat, then the
  // people with their beards and hair. The parts overlap and flow into one another, and the whole picture is drawn
  // in about 1.1 seconds (user, 2026-12-22: "under 1 second or 1.1 ... smooth, relaxed, ease-in and ease-out").
  // Real milliseconds here, not scaled by SPEED.
  // The lines are whole shapes cut from the original drawing (user, 2026-12-23), so each part is uncovered in one sweep
  // from the top left corner to the bottom right, as a hand would draw it.
  const LAYER = { offset: 250, sweep: 700, alone: 1100 };
  const SWEEP = [{ clipPath: 'polygon(-5% -5%, 20% -5%, -5% 20%)' }, { clipPath: 'polygon(-5% -5%, 215% -5%, -5% 215%)' }];
  const layered = (svg, groups, wait) => {
    svg.classList.add('is-on');
    const length = groups.length > 1 ? LAYER.sweep : LAYER.alone;
    groups.forEach((g, n) => g.animate(SWEEP, { delay: wait + n * LAYER.offset, duration: length, easing: 'cubic-bezier(.35, .1, .35, 1)', fill: 'backwards' }));
    const end = wait + (groups.length - 1) * LAYER.offset + length;
    // the soft light comes last and slowly, once the lines are drawn (user, 2026-12-22)
    svg.querySelectorAll(':scope > .g').forEach(el => el.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }],
      { delay: end - 300, duration: 1500, easing: OUT, fill: 'backwards' }));
    busy.add(svg);
  };

  // The road to Emmaus (Luke 24:13-15), cut into parts so that each comes in its own way (user, 2026-12-23): the olive
  // branches swing in, the hills draw across, the homes rise behind them, the bushes grow from the ground, far ones first,
  // the road runs down toward us, the two disciples come walking, and then Jesus comes near and goes with them.
  // About two and a half seconds in all. Real milliseconds, not scaled by SPEED.
  const emmaus = (svg, wait) => {
    svg.classList.add('is-on');
    const part = n => [...svg.querySelectorAll(`:scope > [data-part="${n}"]`)];
    const come = (el, frames, at, duration, easing = OUT) => el.animate(frames, { delay: wait + at, duration, easing, fill: 'backwards' });
    // Down the road from the village: small and far off, then near; a light step on the way
    const walk = (g, x, from, at, duration) => {
      g.style.transformOrigin = `${x}px 374px`;
      const frames = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, far = (1 - t) ** 2.2, step = Math.abs(Math.sin(t * Math.PI * 4)) * 3 * (1 - t);
        frames.push({ transform: `translate(${(from - x) * far}px, ${-150 * far - step}px) scale(${1 - .68 * far})`, opacity: Math.min(1, t * 5) });
      }
      come(g, frames, at, duration, 'linear');
    };
    part('branch').forEach(g => {
      const left = g.getBBox().x < 240;
      g.style.transformOrigin = left ? '0px 15px' : '480px 0px';
      come(g, [{ transform: `rotate(${left ? -38 : 38}deg)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], 0, 1100);
    });
    part('hills').forEach(g => come(g, [{ clipPath: 'inset(-5% 100% -5% 0)' }, { clipPath: 'inset(-5% 0 -5% 0)' }], 0, 750, IN_OUT));
    part('homes').forEach(g => come(g, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, 600));
    part('green').forEach(g => {
      const box = g.getBBox(), foot = box.y + box.height;
      g.style.transformOrigin = `${box.x + box.width / 2}px ${foot}px`;
      come(g, [{ transform: 'scale(.6, .1)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], 450 + Math.max(0, foot - 100) * 2.2, 550);
    });
    part('road').forEach(g => ['.s', '.f'].forEach(c => g.querySelectorAll(c).forEach((el, i, all) => come(el, [{ opacity: 0 }, {}], 450 + 750 * i / all.length, 350))));
    part('older').forEach(g => walk(g, 172, 262, 700, 1100));
    part('younger').forEach(g => walk(g, 307, 304, 780, 1100));
    part('jesus').forEach(g => walk(g, 238, 240, 1350, 1200));   // straight down between the two, never across them
    // the low sun comes up behind the hills and its light spreads (Luke 24:29, almost evening)
    part('sun').forEach(g => {
      g.style.transformOrigin = '118px 76px';
      come(g, [{ transform: 'translateY(16px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], 600, 1500);
    });
    busy.add(svg);
    setTimeout(() => busy.delete(svg), wait + 2600);
  };

  // Nicodemus comes to Jesus by night (John 3:1-21): the lamp is lit first, its light spreads and shows the two men and the
  // roof, then the city, the moon and the stars come out, and the flame moves a little and rests. About two and a half
  // seconds in all. Real milliseconds, not scaled by SPEED.
  const byNight = (svg, wait) => {
    svg.classList.add('is-on');
    const all = q => [...svg.querySelectorAll(q)];
    const come = (el, frames, at, duration, easing = OUT) => el.animate(frames, { delay: wait + at, duration, easing, fill: 'backwards' });
    const fade = [{ opacity: 0 }, { opacity: 1 }];
    all('[data-part="lamp"]').forEach(g => come(g, fade, 0, 300));
    all('[data-part="flame"]').forEach(g => {
      g.style.transformOrigin = '322px 345px';
      come(g, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 200, 420);
    });
    all('.glow').forEach(g => {
      g.style.transformOrigin = '322px 335px';
      come(g, [{ transform: 'scale(.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], 350, 1300);
    });
    all('.reach').forEach(c => {
      c.style.transformOrigin = '322px 341px';
      come(c, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 400, 1500, 'cubic-bezier(.3, .1, .4, 1)');
    });
    all('[data-part="city"]').forEach(g => come(g, fade, 900, 900));
    all('[data-part="branch"]').forEach(g => {
      g.style.transformOrigin = '0px 95px';
      come(g, [{ transform: 'rotate(-7deg)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], 900, 1100);
    });
    all('[data-part="moon"]').forEach(g => come(g, [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 1000, 1000));
    all('[data-part="stars"] > path').forEach((s, i) => come(s, fade, 1100 + (i * 7 % 26) * 40, 400));   // here and there, not in a row
    all('[data-part="flame"]').forEach(g => come(g, [0, 5, -4, 2, 0].map(a => ({ transform: `rotate(${a}deg)`, easing: SWAY })), 1500, 1200, 'linear'));
    busy.add(svg);
    setTimeout(() => busy.delete(svg), wait + 2800);
  };

  const start = (svg, wait) => {
    if (svg.dataset.draw === 'nicodemus-by-night') return byNight(svg, wait);
    if (svg.dataset.draw === 'road-to-emmaus') return emmaus(svg, wait);
    const groups = [...svg.querySelectorAll(':scope > [data-layer]')];
    if (groups.length) return layered(svg, groups, wait);
    const move = MOVES[svg.dataset.draw] || {};
    const p = parts(svg);
    const own = (move.own || []).join('|');
    const lines = [...svg.querySelectorAll('[pathLength]')].filter(el => {
      const part = el.closest('[data-m]');
      return !part || !own || !own.split('|').includes(part.dataset.m);
    });
    // Small drawings draw almost together; big ones (hundreds of lines) draw in order over about three seconds
    const big = lines.length > 60;
    const step = big ? 2400 / lines.length : Math.min(70, 800 / lines.length);
    svg.classList.add('is-on');
    // The parts of the drawing: colour blooms first, then the lines follow one another
    lines.forEach((el, i) => {
      const kind = el.getAttribute('class');
      const at = wait + 120 + i * step;
      if (kind === 'c' || kind === 'g') {
        el.style.transformBox = 'fill-box';
        el.style.transformOrigin = '50% 50%';
        // In the big scenes the soft light comes last and slowly, once the lines are drawn (user, 2026-12-22)
        if (big && kind === 'g') {
          play(el, [{ fillOpacity: 0, transform: 'scale(.8)' }, { fillOpacity: 1, transform: 'none' }], wait + 120 + lines.length * step + 300, 4600, OUT);
          return;
        }
        play(el, [{ fillOpacity: 0, transform: 'scale(.72)' }, { fillOpacity: 1, transform: 'none' }], i ? at : wait, 1100, OUT);
        return;
      }
      if (!['l', 'r', 't'].includes(kind)) play(el, [{ fillOpacity: 0 }, { fillOpacity: 1 }], at, 450, 'ease-out');
      if (['l', 'r', 'w', 'rw', 't'].includes(kind)) line(el, at, move.slow || (big ? 600 : 850));
    });
    if (move.arrive) move.arrive(p);
    if (move.live) until(svg, move.live(p, wait + move.at));
    else busy.add(svg);
  };

  root.classList.add('draws-ready');
  const seen = new IntersectionObserver(entries => {
    let wait = 0;
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      start(e.target, wait);
      wait += 110;
    });
  }, { threshold: .35 });
  drawings.forEach(d => seen.observe(d));

  // For a drawing that has just come into sight by a reader's choice (a topic opened): draw it again from the start
  window.bqDraw = svg => {
    seen.unobserve(svg);
    svg.getAnimations({ subtree: true }).forEach(a => a.cancel());
    start(svg, 0);
  };

  // With a mouse, the closing movement plays again
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    drawings.forEach(svg => {
      const area = svg.closest('.picker__art, .q-card__front, .hero__side, .today__card') || svg;
      area.addEventListener('pointerenter', () => {
        const move = MOVES[svg.dataset.draw];
        if (move?.live && svg.classList.contains('is-on') && !busy.has(svg)) until(svg, move.live(parts(svg), 0));
      });
    });
  }
})();
