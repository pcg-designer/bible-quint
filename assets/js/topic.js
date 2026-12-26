(() => {
  let n = 0;
  const near = new IntersectionObserver(all => all.forEach(e => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    fetch(e.target.dataset.pen).then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status)))).then(svg => {
      e.target.innerHTML = svg.replaceAll('glow-', `glow-pen${++n}-`);
      window.bqWatch?.(e.target.firstElementChild);
    }).catch(() => {});
  }), { rootMargin: '600px' });
  document.querySelectorAll('[data-pen]').forEach(p => near.observe(p));
})();
