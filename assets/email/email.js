(() => {
  // Every email is shown whole
  document.querySelectorAll('.tr-mail').forEach(f => {
    const fit = () => { const d = f.contentDocument; if (d?.body) f.style.height = d.documentElement.offsetHeight + 2 + 'px'; };
    f.addEventListener('load', () => { fit(); f.contentDocument.fonts.ready.then(fit); f.contentDocument.querySelectorAll('img').forEach(i => i.addEventListener('load', fit)); });
    fit();
  });
})();
