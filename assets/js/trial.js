/* Trial page only (/trial/). What is on trial now: the home topics section as a picker (2026-12-22).
   Wide screens: one topic is always open; choosing another swaps the panel beside the list, and its drawing draws itself.
   Phones: each topic opens and closes under its own name. Up and down arrows move between topics. */
(() => {
  const picker = document.querySelector('.picker');
  if (!picker) return;
  const btns = [...picker.querySelectorAll('.picker__btn')];
  const wide = matchMedia('(width >= 900px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const panelOf = b => document.getElementById(b.getAttribute('aria-controls'));

  const show = (b, on) => {
    b.setAttribute('aria-expanded', on);
    panelOf(b).hidden = !on;
  };

  const open = b => {
    const panel = panelOf(b);
    if (wide.matches) btns.forEach(o => o !== b && show(o, false));
    show(b, true);
    if (calm.matches) return;
    panel.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
                  { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' });
    const svg = panel.querySelector('.draw');
    if (svg && window.bqDraw) window.bqDraw(svg);
  };

  btns.forEach((b, i) => {
    b.addEventListener('click', () => {
      const isOpen = b.getAttribute('aria-expanded') === 'true';
      if (isOpen) { if (!wide.matches) show(b, false); return; }
      open(b);
    });
    b.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); btns[(i + step + btns.length) % btns.length].focus(); }
      if (e.key === 'Home') { e.preventDefault(); btns[0].focus(); }
      if (e.key === 'End') { e.preventDefault(); btns.at(-1).focus(); }
    });
  });

  // Going from a phone-sized window to a wide one: keep exactly one topic open
  wide.addEventListener('change', () => {
    if (!wide.matches) return;
    const openOnes = btns.filter(b => b.getAttribute('aria-expanded') === 'true');
    const keep = openOnes[0] || btns[0];
    btns.forEach(b => show(b, b === keep));
  });
})();
