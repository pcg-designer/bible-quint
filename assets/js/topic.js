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
(() => {
  const from = document.querySelector('[data-refs]')?.dataset.refs;
  if (!from) return;
  const box = Object.assign(document.createElement('div'), { className: 'verse-box', tabIndex: -1, hidden: true });
  box.setAttribute('role', 'dialog');
  box.innerHTML = '<p class="verse-box__ref"></p><button class="verse-box__close" type="button" aria-label="Close"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11"/></svg></button><div class="verse-box__text"></div><p class="verse-box__end">World English Bible</p><p class="verse-box__said" role="status"></p><button class="verse-box__share" type="button" aria-label="Share this verse"><svg viewBox="0 0 24 24" aria-hidden="true"><g><circle cx="18" cy="5" r="2.600"/><circle cx="6" cy="12" r="2.600"/><circle cx="18" cy="19" r="2.600"/><path d="M8.300 10.700l7.400-4.400M8.300 13.300l7.400 4.400"/></g><path d="M4.500 12.500l5 5 10-11"/></svg></button>';
  const logo = document.querySelector('.site-header img[src*="logo"]');
  if (logo) box.append(Object.assign(new Image(), { className: 'verse-box__logo', src: logo.src, alt: '' }));
  document.body.append(box);
  const [name, close, text, , said, share] = box.children;
  let verses, open = null, kept = false, tight = false, timer;
  const load = () => (verses ??= fetch(from).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).catch(() => { verses = null; }));
  (window.requestIdleCallback || setTimeout)(load);
  const fill = (ref, v) => {
    name.textContent = ref.dataset.ref;
    box.setAttribute('aria-label', ref.dataset.ref);
    text.replaceChildren();
    let p;
    v.forEach(([number, words, gap]) => {
      if (!p || gap) text.append(p = document.createElement('p'));
      else p.append(' ');
      if (v.length > 1) p.append(Object.assign(document.createElement('sup'), { textContent: number }), '\u00a0');
      p.append(words);
    });
  };
  const more = () => box.classList.toggle('has-more', text.scrollHeight - text.clientHeight - text.scrollTop > 4);
  text.addEventListener('scroll', more, { passive: true });
  const address = location.origin + location.pathname, bible = 'World English Bible';
  const plain = all => `${open.dataset.ref} (${bible})\n\n${all.map(([n, words]) => (all.length > 1 ? `${n} ${words}` : words)).join('\n')}\n\n${address}`;
  const styled = all => {
    const safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<p><strong>${open.dataset.ref}</strong> (${bible})</p><p>${all.map(([n, words]) => (all.length > 1 ? `<sup>${n}</sup> ` : '') + safe(words)).join('<br>')}</p><p><a href="${address}">${address}</a></p>`;
  };
  const copy = async all => {
    const as = (type, words) => new Blob([words], { type });
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': as('text/plain', plain(all)), 'text/html': as('text/html', styled(all)) })]); }
    catch { await navigator.clipboard.writeText(plain(all)); }
  };
  const quiet = () => { clearTimeout(share.back); said.textContent = ''; box.classList.remove('is-copied'); };
  share.addEventListener('click', async () => {
    const all = (await load())[open.dataset.ref];
    if (matchMedia('(pointer: coarse)').matches && navigator.share) {
      try { await navigator.share({ text: plain(all) }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    quiet();
    const ok = await copy(all).then(() => true, () => false);
    said.textContent = ok ? 'Verse copied' : 'Could not copy';
    box.classList.toggle('is-copied', ok);
    share.back = setTimeout(quiet, 2500);
  });
  const place = (ref, x, keep) => {
    const lines = [...ref.getClientRects()], line = lines.find(l => x >= l.left && x <= l.right) || lines[0];
    const wide = document.documentElement.clientWidth, edge = wide < 700 ? 20 : 12, head = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
    const below = innerHeight - line.bottom, above = line.top - Math.max(head, 0), w = box.offsetWidth, x0 = scrollX, y0 = scrollY;
    text.style.maxHeight = '';
    if (text.scrollHeight - text.clientHeight < 50) text.style.maxHeight = 'none';
    let up = below < box.offsetHeight + 14 && above > below, over = box.offsetHeight + 14 - Math.max(above, below);
    if (over > 0 && keep) {
      up = false;
      const need = box.offsetHeight + 14 - below, move = Math.min(need, above - 8);
      over = need - move;
      scrollBy({ top: move, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
    if (over > 0) text.style.maxHeight = `${Math.max(96, text.offsetHeight - over)}px`;
    tight = over > 0;
    text.tabIndex = text.scrollHeight > text.clientHeight + 1 ? 0 : -1;
    text.scrollTop = 0;
    more();
    const h = box.offsetHeight;
    box.classList.toggle('is-up', up);
    box.style.left = `${Math.max(edge, Math.min(line.left - 16, wide - edge - w)) + x0}px`;
    box.style.top = `${(up ? line.top - h - 8 : line.bottom + 8) + y0}px`;
  };
  const shut = back => {
    clearTimeout(timer);
    if (!open) return;
    const ref = open;
    open.classList.remove('is-open');
    open = null;
    kept = false;
    box.hidden = true;
    box.classList.remove('is-kept');
    quiet();
    if (back) ref.focus({ preventScroll: true });
  };
  const show = async (ref, keep, x) => {
    clearTimeout(timer);
    const all = await load();
    if (!all?.[ref.dataset.ref]) return;
    if (open !== ref) {
      shut();
      open = ref;
      ref.classList.add('is-open');
      fill(ref, all[ref.dataset.ref]);
      box.hidden = false;
      box.classList.toggle('is-kept', keep);
      place(ref, x, keep);
    } else if (keep && !kept && tight) place(ref, x, true);
    if (keep) {
      kept = true;
      box.classList.add('is-kept');
      box.focus({ preventScroll: true });
    }
  };
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const ref = e.target.closest?.('.ref');
    if (ref === open && ref || box.contains(e.target)) return clearTimeout(timer);
    if (ref && !kept) {
      clearTimeout(timer);
      timer = setTimeout(show, 150, ref, false, e.clientX);
    }
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse' || kept || !(e.target.closest?.('.ref') || box.contains(e.target))) return;
    clearTimeout(timer);
    timer = setTimeout(shut, 200);
  });
  document.addEventListener('click', e => {
    const ref = e.target.closest('.ref');
    if (close.contains(e.target)) shut(true);
    else if (ref) (ref === open && kept ? shut() : show(ref, true, e.clientX));
    else if (!box.contains(e.target)) shut();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) shut(kept);
    else if (e.key === 'Tab' && kept && (e.shiftKey || document.activeElement === share)) shut(true);
    else if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.ref')) {
      e.preventDefault();
      show(e.target, true);
    }
  });
  addEventListener('resize', () => shut());
})();
