(() => {
  const wide = window.matchMedia('(width >= 760px)');
  document.querySelectorAll('.open').forEach(list => {
    const all = [...list.querySelectorAll('.open__item')], button = i => i.querySelector('button');
    const show = (item, open) => { item.classList.toggle('is-open', open); button(item).setAttribute('aria-expanded', open); };
    const fit = () => {
      list.style.removeProperty('--tall');
      if (!wide.matches) return;
      if (!all.some(i => i.classList.contains('is-open'))) show(all[0], true);
      const tall = all.map(i => { const p = i.querySelector('.open__panel'); p.style.display = 'grid'; const h = p.offsetHeight; p.style.display = ''; return h; });
      list.style.setProperty('--tall', `${Math.max(...tall)}px`);
    };
    all.forEach(item => button(item).addEventListener('click', () => {
      const was = item.classList.contains('is-open');
      if (was && wide.matches) return;
      const top = button(item).getBoundingClientRect().top;
      all.forEach(i => show(i, i === item && !was));
      if (!wide.matches) window.scrollBy({ top: button(item).getBoundingClientRect().top - top, behavior: 'instant' });
    }));
    new ResizeObserver(fit).observe(list.parentNode);
    document.fonts?.ready.then(fit);
  });
  document.querySelectorAll('.turn').forEach(card => {
    const [front, back] = card.querySelectorAll('button');
    const turn = on => { card.classList.toggle('is-turned', on); front.setAttribute('aria-expanded', on); setTimeout(() => (on ? back : front).focus({ preventScroll: true }), 260); };
    front.addEventListener('click', () => turn(true));
    back.addEventListener('click', () => turn(false));
    card.addEventListener('keydown', e => { if (e.key === 'Escape' && card.classList.contains('is-turned')) turn(false); });
  });
  document.querySelectorAll('.walk').forEach(walk => {
    const row = walk.querySelector('.walk__row'), [before, next] = walk.querySelectorAll('[data-go]');
    const mark = () => { before.disabled = row.scrollLeft < 8; next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 8; };
    [before, next].forEach(b => b.addEventListener('click', () => row.scrollBy({ left: b.dataset.go * (row.children[1].offsetLeft - row.children[0].offsetLeft) })));
    row.addEventListener('scroll', mark, { passive: true });
    new ResizeObserver(mark).observe(row);
  });
})();
