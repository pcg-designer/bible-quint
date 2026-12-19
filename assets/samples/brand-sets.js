// Switch the whole page between colour sets and font sets; the choice is kept in the address so it can be shared.
(() => {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  const keys = ['colours', 'fonts'];
  keys.forEach(k => { if (q.get(k)) root.dataset[k] = q.get(k); });
  document.addEventListener('DOMContentLoaded', () => {
    keys.forEach(k => {
      const on = document.querySelector(`input[name="${k}"][value="${root.dataset[k]}"]`);
      if (on) on.checked = true;
    });
    document.querySelector('.chooser').addEventListener('change', e => {
      root.dataset[e.target.name] = e.target.value;
      const p = new URLSearchParams(keys.map(k => [k, root.dataset[k]]));
      history.replaceState(null, '', `?${p}${location.hash}`);
    });
  });
})();
