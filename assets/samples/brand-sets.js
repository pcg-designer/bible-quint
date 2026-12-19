// Switch the whole page between heading fonts, inks, and with or without an accent; the choice is kept in the address so it can be shared.
(() => {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  const keys = ['head', 'ink', 'accent'];
  keys.forEach(k => { if (q.get(k)) root.dataset[k] = q.get(k); });
  document.addEventListener('DOMContentLoaded', () => {
    keys.forEach(k => {
      const on = document.querySelector(`input[name="${k}"][value="${root.dataset[k]}"]`);
      if (on) on.checked = true;
    });
    // "See the whole page in …" picks that font in the bar above and goes back to the top.
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-pick]');
      if (!a) return;
      e.preventDefault();
      document.querySelector(`input[name="head"][value="${a.dataset.pick}"]`).click();
      scrollTo({ top: 0, behavior: 'instant' });
    });
    document.querySelector('.chooser').addEventListener('change', e => {
      root.dataset[e.target.name] = e.target.value;
      const p = new URLSearchParams(keys.map(k => [k, root.dataset[k]]));
      history.replaceState(null, '', `?${p}${location.hash}`);
    });
  });
})();
