(() => {
  const roads = [...document.querySelectorAll('.stop__road')];
  let asked = false;
  const walk = () => {
    asked = false;
    const here = innerHeight * .6, at = roads.map(r => r.getBoundingClientRect());
    roads.forEach((r, i) => { r.firstElementChild.style.clipPath = `inset(0 0 ${Math.max(0, Math.min(at[i].height, at[i].bottom - here))}px 0)`; });
  };
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(walk); } };
  addEventListener('scroll', ask, { passive: true });
  new ResizeObserver(ask).observe(document.body);
  walk();
})();
