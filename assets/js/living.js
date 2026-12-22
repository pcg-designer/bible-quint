/* Trial (user, 2026-12-22, page /living-scene/): the shepherd scene keeps gently moving after it has drawn itself,
   so it feels alive. The traced drawing cannot step leg after leg, so the life comes from small loops: the shepherd
   rises and falls in a walking rhythm, the staff rocks in his hand, the flock follows a beat behind, each sheep
   flicks an ear now and then, the birds drift and beat their wings, the water ripples, the reeds sway and the sun's
   light breathes. The parts are groups made by research/drawing-trial/living.py.
   A button stops and starts it (movement that goes on for more than five seconds must be able to stop), it rests
   while it is off screen, and readers who ask for less motion see the drawing still. Plain browser code. */
(() => {
  const svg = document.querySelector('.draw[data-draw="trial/shepherd-living"]');
  const btn = document.querySelector('.living__pause');
  if (!svg || !btn) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate) { btn.hidden = true; return; }

  const parts = name => [...svg.querySelectorAll(`[data-m="${name}"]`)];
  const loops = [];
  const SOFT = 'cubic-bezier(.37, 0, .63, 1)';
  // A movement that repeats for ever; each step eases in and out, so the turns are soft
  const loop = (el, frames, duration, { delay = 0, origin = '50% 50%' } = {}) => {
    el.style.transformBox = 'fill-box';
    el.style.transformOrigin = origin;
    const a = el.animate(frames.map(f => ({ ...f, easing: SOFT })), { duration, delay, iterations: Infinity, easing: 'linear' });
    a.pause();
    loops.push(a);
  };
  const T = (x, y, r = 0) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)` });

  const STRIDE = 1400;   // one left and one right step
  // The shepherd: up on each step, leaning a touch forward and back
  parts('walker').forEach(el => loop(el, [T(0, 0), T(0, -1.6, .4), T(0, 0), T(0, -1.6, -.3), T(0, 0)], STRIDE, { origin: '50% 100%' }));
  // The staff rocks in his hand (the hand sits about 44% across and 24% down the staff)
  parts('staff').forEach(el => loop(el, [T(0, 0, 0), T(0, 0, 1.4), T(0, 0, 0), T(0, 0, -.9), T(0, 0, 0)], STRIDE, { origin: '44% 24%' }));
  // The flock follows a little behind
  parts('flock').forEach(el => loop(el, [T(0, 0), T(.4, -1.3), T(0, 0), T(.4, -1.3), T(0, 0)], STRIDE, { delay: -STRIDE * .3, origin: '50% 100%' }));
  // Now and then each sheep flicks an ear
  parts('ear').forEach((el, i) => loop(el, [T(0, 0, 0), T(0, 0, 0), T(0, 0, -16), T(0, 0, 8), T(0, 0, 0), T(0, 0, 0)], 3200 + i * 900, { delay: -i * 1300, origin: '60% 5%' }));
  // The birds drift across the sky and beat their wings
  parts('bird').forEach((el, i) => loop(el, [T(0, 0), T(-12, -5), T(-22, 1), T(-9, 6), T(0, 0)], 9000 + i * 1800, { delay: -i * 2500 }));
  parts('wings').forEach((el, i) => loop(el, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.5)' }, { transform: 'scaleY(1)' }], 760 + i * 140, { origin: '50% 70%' }));
  // The water ripples
  parts('ripple').forEach((el, i) => loop(el, [{ ...T(0, 0), opacity: 1 }, { ...T(5, 0), opacity: .5 }, { ...T(0, 0), opacity: 1 }], 2800 + (i % 3) * 500, { delay: -i * 450 }));
  // The reeds sway from their roots
  parts('reeds').forEach(el => loop(el, [T(0, 0, 0), T(0, 0, 2.4), T(0, 0, -1.4), T(0, 0, 0)], 3600, { origin: '50% 100%' }));
  // The sun's light breathes
  svg.querySelectorAll('.g').forEach(el => loop(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], 5200));

  let started = false, onScreen = true, stopped = false;
  const sync = () => loops.forEach(a => (started && onScreen && !stopped ? a.play() : a.pause()));
  btn.addEventListener('click', () => {
    stopped = !stopped;
    btn.setAttribute('aria-pressed', String(stopped));
    btn.setAttribute('aria-label', stopped ? 'Play the scene' : 'Pause the scene');
    sync();
  });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(svg);
  // Start once the drawing has drawn itself and its light has come in
  const begin = () => setTimeout(() => { started = true; sync(); }, 2200);
  if (svg.classList.contains('is-on')) begin();
  else new MutationObserver((_, mo) => { if (svg.classList.contains('is-on')) { mo.disconnect(); begin(); } }).observe(svg, { attributes: true, attributeFilter: ['class'] });
})();
