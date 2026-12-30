/* Line drawings: each one draws itself once when it comes into view, flows into one small movement and comes to rest,
   all within about two and a half seconds. Plain browser code (Web Animations), no library (user, 2026-12-19).
   Every movement ends on the finished drawing as it stands in the file, so nothing has to be kept or cleaned up.
   Readers who ask for less motion see the finished drawings at once.
   Moving parts are marked data-m="..." in src/drawings/*.svg. */
(() => {
  const root = document.documentElement;
  const drawings = [...document.querySelectorAll('.draw')];
  if (!root.classList.contains('draws')) return;
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) { root.classList.remove('draws'); return; }
  const OUT = 'cubic-bezier(.22, 1, .36, 1)';
  const IN_OUT = 'cubic-bezier(.65, 0, .35, 1)';
  const SWAY = 'cubic-bezier(.37, 0, .63, 1)';
  const SPEED = .35;
  const play = (el, frames, delay, duration, easing = IN_OUT, fill = 'backwards') =>
    el.animate(frames, { delay: delay * SPEED, duration: duration * SPEED, easing, fill });
  const line = (el, delay, duration = 800) => play(el, [
    { strokeDasharray: '1 1', strokeDashoffset: 1, strokeOpacity: 0 },
    { strokeOpacity: 1, offset: .12 },
    { strokeDasharray: '1 1', strokeDashoffset: 0, strokeOpacity: 1 },
  ], delay, duration);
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
  const MOVES = {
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
    'stone-with-a-new-shoot': { at: 1000, live: (p, t) => [sway(p.shoot[0], '63px 65px', [5, -3, 1.5], t, 2200)] },
    'branch-with-fruit': { at: 1000, live: (p, t) => [sway(p.branch[0], '10px 100px', [2.5, -1.5, .8], t, 2200)] },
    'door-to-knock-at': { at: 900, live: (p, t) => [sway(p.ring[0], '72.5px 68px', [-28, 16, -12, 5], t, 1700)] },
    'sparrow-alone-on-a-housetop': { at: 900, live: (p, t) => [sway(p.bird[0], '64px 82px', [4, -2.5, 1], t, 2000)] },
    'scales-in-balance': { at: 1000, live: (p, t) => [sway(p.beam[0], '60px 35px', [-6, 4, -2, .8], t, 2400)] },
    'basin-and-towel': { at: 1000, live: (p, t) => [slide(p.ripple[0], [4, -3, 1.5], t, 2000), sway(p.towel[0], '88px 55px', [1.6, -1, .5], t, 2000)] },
    'plant-being-watered': { at: 1000, live: (p, t) => [sway(p.jug[0], '24px 38px', [7, -3, 1.5], t, 2000), sway(p.plant[0], '79px 80px', [3, -2, 1], t + 300, 2000)] },
    'path-to-the-top': { at: 1100, live: (p, t) => [sway(p.flag[0], '64.6px 12px', [-9, 6, -3], t, 1800)] },
    'coin-into-a-jar': { at: 900, live: (p, t) => [play(p.coin[0], [0, -9, 0, -3, 0].map(y => ({ transform: `translateY(${y}px)`, easing: SWAY })), t, 1700, 'linear')] },
    'helmet-of-salvation': { at: 1000, live: (p, t) => [sway(p.helmet[0], '62px 112px', [-4, 2.5, -1], t, 2000)] },
    'lamp-to-my-feet': { at: 1000, live: (p, t) => [sway(p.flame[0], '88px 60px', [4, -3, 1.5], t, 1800)] },
  };
  const parts = svg => {
    const out = {};
    svg.querySelectorAll('[data-m]').forEach(el => (out[el.dataset.m] ||= []).push(el));
    return out;
  };
  const moving = svg => {
    const els = [...svg.querySelectorAll('[data-move]')];
    return els.length && {
      at: 1000,
      live: (p, t) => els.flatMap((el, i) => {
        const [kind, ...n] = el.dataset.move.split(' '), at = t + i * 120;
        const [x, y, a] = n.map(Number);
        if (kind === 'sway') return sway(el, `${x}px ${y}px`, [a, -a * .6, a * .3], at, 2200);
        if (kind === 'slide') return slide(el, [x, -x * .4, x * .2], at, 2000);
        if (kind === 'lift') return play(el, [0, x, 0, x * .4, 0].map(v => ({ transform: `translateY(${v}px)`, easing: SWAY })), at, 1900, 'linear');
        return [...el.querySelectorAll('[pathLength]')].map(l => line(l, at, 1900));
      }),
    };
  };
  const moveOf = svg => MOVES[svg.dataset.draw] || moving(svg) || {};
  const busy = new WeakSet();
  const until = (svg, moves) => {
    busy.add(svg);
    Promise.allSettled(moves.map(a => a.finished)).then(() => busy.delete(svg));
  };
  const LAYER = { offset: 250, sweep: 700, alone: 1100 };
  const SWEEP = [{ clipPath: 'polygon(-5% -5%, 20% -5%, -5% 20%)' }, { clipPath: 'polygon(-5% -5%, 215% -5%, -5% 215%)' }];
  const layered = (svg, groups, wait) => {
    svg.classList.add('is-on');
    const length = groups.length > 1 ? LAYER.sweep : LAYER.alone;
    groups.forEach((g, n) => g.animate(SWEEP, { delay: wait + n * LAYER.offset, duration: length, easing: 'cubic-bezier(.35, .1, .35, 1)', fill: 'backwards' }));
    const end = wait + (groups.length - 1) * LAYER.offset + length;
    svg.querySelectorAll(':scope > .g').forEach(el => el.animate([{ fillOpacity: 0 }, { fillOpacity: 1 }],
      { delay: end - 300, duration: 1500, easing: OUT, fill: 'backwards' }));
    busy.add(svg);
  };
  const lit = (svg, wait, x, y, opening, length) => {
    const m = svg.getScreenCTM(), at = new DOMPoint(x, y).matrixTransform(m), box = opening.getBoundingClientRect(), unit = m.a;
    const sheet = opening.appendChild(document.createElement('div')), all = Math.hypot(box.width, box.height) * 1.7;
    sheet.className = 'lit';
    sheet.style.setProperty('--x', `${at.x - box.x}px`);
    sheet.style.setProperty('--y', `${at.y - box.y}px`);
    svg.classList.add('is-on');
    busy.add(svg);
    const done = () => { sheet.remove(); busy.delete(svg); };
    sheet.animate([{ '--reach': `${unit * 14}px` }, { '--reach': `${unit * 40}px`, offset: .14 }, { '--reach': `${all * .5}px`, offset: .7 }, { '--reach': `${all}px` }],
      { delay: wait, duration: length, easing: 'linear', fill: 'backwards' }).finished.then(done, done);
  };
  const emmaus = (svg, wait) => {
    svg.classList.add('is-on');
    const one = q => svg.querySelector(q);
    const come = (el, frames, at, duration, easing = OUT) => el.animate(frames, { delay: wait + at, duration, easing, fill: 'backwards' });
    const sun = one('[data-part="sun"] > g'), glow = one('.evening'), hero = svg.closest('.hero');
    glow.style.transformOrigin = '118px 94px';
    come(sun, [{ opacity: 0 }, { opacity: 1 }], 0, 350);
    come(sun, [{ transform: 'translateY(-14px)' }, { transform: 'none' }], 0, 2000, 'cubic-bezier(.3, .1, .3, 1)');
    come(glow, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 150, 1300);
    return lit(svg, wait, 118, 94, hero, 2300);
  };
  const NS = 'http://www.w3.org/2000/svg';
  const make = (name, attrs, ...inside) => {
    const el = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.append(...inside);
    return el;
  };
  const byLight = (svg, wait) => {
    let scene = svg.querySelector('.in-light');
    if (!scene) {
      const id = svg.dataset.draw, [cx, cy] = svg.dataset.heart.split(' ');
      const at = { cx, cy };
      const stop = (offset, color, opacity) => make('stop', { offset, 'stop-color': color, 'stop-opacity': opacity });
      scene = make('g', { class: 'in-light' }, ...svg.querySelectorAll(':scope > g'));
      svg.append(
        make('radialGradient', { id: `warm-${id}` }, stop(0, '#ffc13d', .6), stop(.45, '#ffc13d', .2), stop(1, '#ffc13d', 0)),
        make('radialGradient', { id: `rim-${id}` }, stop(.6, '#fff', 1), stop(1, '#fff', 0)),
        make('mask', { id: `light-${id}`, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 520, height: 280 },
          make('circle', { class: 'reach', ...at, r: 800, fill: `url(#rim-${id})` })),
        make('circle', { class: 'warm', ...at, r: 62, fill: `url(#warm-${id})`, opacity: 0 }),
        scene);
      svg.querySelectorAll('.reach, .warm').forEach(el => { el.style.transformOrigin = `${at.cx}px ${at.cy}px`; });
    }
    svg.classList.add('is-on');
    const come = (el, frames, delay, duration, easing = OUT) => el.animate(frames, { delay: wait + delay, duration, easing, fill: 'backwards' });
    const warm = svg.querySelector('.warm');
    come(warm, [{ transform: 'scale(.3)' }, { transform: 'none' }], 0, 600);
    come(warm, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .5 }, { opacity: 0 }], 0, 1200, 'linear');
    scene.setAttribute('mask', `url(#light-${svg.dataset.draw})`);
    busy.add(svg);
    come(svg.querySelector('.reach'), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 50, 950, 'cubic-bezier(.3, .1, .4, 1)').finished
      .then(() => scene.removeAttribute('mask'), () => {});
  };
  const lightUp = (art, wait) => {
    art.style.setProperty('--wait', `${wait * .4}ms`);
    art.classList.add('is-lit', 'is-coming');
    art.addEventListener('animationend', e => {
      if (e.animationName === 'colour-in') setTimeout(() => art.classList.remove('is-coming'), 100);
    });
  };
  const colourIn = (svg, wait) => {
    svg.classList.add('is-on');
    lightUp(svg.parentElement, wait);
    busy.add(svg);
  };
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
    all('[data-part="moon"]').forEach(g => come(g, [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 1000, 1000));
    all('[data-part="stars"] > path').forEach((s, i) => come(s, fade, 1100 + (i * 7 % 26) * 40, 400));
    all('[data-part="flame"]').forEach(g => come(g, [0, 5, -4, 2, 0].map(a => ({ transform: `rotate(${a}deg)`, easing: SWAY })), 1500, 1200, 'linear'));
    return lit(svg, wait, 325, 338, svg.closest('.ask-hero'), 2300);
  };
  const start = (svg, wait) => {
    if (svg.dataset.draw === 'nicodemus-by-night') return byNight(svg, wait);
    if (svg.dataset.draw === 'road-to-emmaus') return emmaus(svg, wait);
    if (svg.dataset.light) return lit(svg, wait, ...svg.dataset.light.split(' ').map(Number), svg.closest('.wide-open'), 1700);
    if (svg.closest('.picker__art')) return byLight(svg, wait);
    if (svg.closest('.topic-card__art')) return colourIn(svg, wait);
    const groups = [...svg.querySelectorAll(':scope > [data-layer]')];
    if (groups.length) return layered(svg, groups, wait);
    const move = moveOf(svg);
    const p = parts(svg);
    const own = (move.own || []).join('|');
    const lines = [...svg.querySelectorAll('[pathLength]')].filter(el => {
      const part = el.closest('[data-m]');
      return !part || !own || !own.split('|').includes(part.dataset.m);
    });
    const big = lines.length > 60;
    const step = big ? 2400 / lines.length : Math.min(70, 800 / lines.length);
    svg.classList.add('is-on');
    lines.forEach((el, i) => {
      const kind = el.getAttribute('class');
      const at = wait + 120 + i * step;
      if (kind === 'c' || kind === 'g') {
        el.style.transformBox = 'fill-box';
        el.style.transformOrigin = '50% 50%';
        if (big && kind === 'g') {
          play(el, [{ fillOpacity: 0, transform: 'scale(.8)' }, { fillOpacity: 1, transform: 'none' }], wait + 120 + lines.length * step + 300, 4600, OUT);
          return;
        }
        play(el, [{ fillOpacity: 0, transform: 'scale(.72)' }, { fillOpacity: 1, transform: 'none' }], i ? at : wait, 1100, OUT);
        return;
      }
      if (!['l', 'r', 't', 'q', 'rq'].includes(kind)) play(el, [{ fillOpacity: 0 }, { fillOpacity: 1 }], at, 450, 'ease-out');
      if (['l', 'r', 'w', 'rw', 't', 'q', 'rq'].includes(kind)) line(el, at, move.slow || (big ? 600 : 850));
    });
    if (move.arrive) move.arrive(p);
    if (move.live) until(svg, move.live(p, wait + move.at));
    else busy.add(svg);
  };
  root.classList.add('draws-ready');
  const seen = new IntersectionObserver(entries => {
    let wait = 0;
    entries.forEach(e => {
      if (!e.isIntersecting || (e.intersectionRatio < .34 && !e.target.closest('.wide-open'))) return;
      seen.unobserve(e.target);
      start(e.target, wait);
      wait += 110;
    });
  }, { threshold: [.08, .35] });
  drawings.forEach(d => seen.observe(d));
  const paint = new IntersectionObserver(entries => {
    let wait = 0;
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      paint.unobserve(e.target);
      lightUp(e.target, wait);
      wait += 110;
    });
  }, { threshold: .05 });
  const paintWhenSeen = front => { if (!front.classList.contains('is-lit')) paint.observe(front); };
  document.querySelectorAll('.q-card__front, .word__front').forEach(paintWhenSeen);
  window.bqDraw = svg => {
    seen.unobserve(svg);
    svg.getAnimations({ subtree: true }).forEach(a => a.cancel());
    start(svg, 0);
  };
  const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const again = svg => {
    if (!mouse) return;
    const area = svg.closest('.picker__art, .q-card__front, .hero__side, .word__front') || svg;
    area.addEventListener('pointerenter', () => {
      const move = moveOf(svg);
      if (move.live && svg.classList.contains('is-on') && !busy.has(svg)) until(svg, move.live(parts(svg), 0));
    });
  };
  drawings.forEach(again);
  window.bqWatch = svg => {
    const front = svg.closest('.q-card__front');
    if (front) paintWhenSeen(front);
    seen.observe(svg);
    again(svg);
  };
})();
