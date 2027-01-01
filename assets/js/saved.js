(() => {
  const KEY = 'bq-saved';
  const known = s => typeof s === 'string' && /^[a-z0-9-]+$/.test(s);
  let list = [];
  const read = () => {
    try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); list = Array.isArray(l) ? [...new Set(l.filter(known))] : []; } catch { /* the list as it was on this page */ }
  };
  const write = next => {
    list = next;
    let kept = true;
    try { if (next.length) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { kept = false; }
    return kept;
  };
  const button = (words, press) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    return b;
  };
  read();
  const buttons = [...document.querySelectorAll('[data-save]')];
  if (buttons.length) {
    const to = document.querySelector('.keep__to'), note = document.createElement('p');
    note.className = 'saved-note';
    note.setAttribute('role', 'status');
    document.querySelector('.send').after(note);
    let away;
    const show = () => {
      for (const b of buttons) {
        const on = list.includes(b.dataset.save);
        b.classList.toggle('is-saved', on);
        b.querySelector('.keep__word').innerHTML = on ? 'Saved<span class="visually-hidden">, press to take it off your list</span>' : 'Save for later';
      }
      to.hidden = !list.includes(buttons[0].dataset.save);
    };
    const say = (words, quiet, link) => {
      note.textContent = words;
      note.classList.toggle('is-quiet', quiet);
      if (link) { const a = document.createElement('a'); a.href = link; a.textContent = 'See your saved topics'; note.append(' ', a); }
      clearTimeout(away);
      away = setTimeout(() => { note.textContent = ''; }, 6000);
    };
    for (const b of buttons) b.addEventListener('click', () => {
      read();
      const s = b.dataset.save, on = !list.includes(s), kept = write(on ? [s, ...list] : list.filter(x => x !== s)), quiet = !b.dataset.list;
      if (!kept) { write(list.filter(x => x !== s)); show(); say('Your browser does not let us save anything here. A private window can be the reason.', false); return; }
      show();
      say(on ? 'Saved for later.' : 'Taken off your list.', quiet, on && !quiet && b.dataset.list);
    });
    addEventListener('storage', e => { if (e.key === KEY || e.key === null) { read(); show(); } });
    addEventListener('pageshow', e => { if (e.persisted) { read(); show(); } });
    show();
    return;
  }
  const page = document.querySelector('.saved > .wrap');
  if (!page) return;
  const q = s => page.querySelector(s), cards = q('.topic-cards'), said = q('.saved__said'), none = q('.saved__none'), take = q('.saved__take');
  let all;
  const say = (words, undo) => {
    said.textContent = words;
    if (undo) said.append(' ', button('Undo', () => { write(undo); show(); say('Your list is as it was.'); cards.querySelector('a')?.focus({ preventScroll: true }); }));
  };
  const name = li => li.querySelector('.topic-card__name').textContent;
  const show = () => {
    const there = new Map([...cards.children].map(li => [li.dataset.slug, li]));
    const mine = list.filter(s => all[s]);
    for (const [s, li] of there) if (!mine.includes(s)) li.remove();
    mine.forEach((s, i) => {
      let li = there.get(s);
      if (!li) {
        const t = document.createElement('template');
        t.innerHTML = all[s];
        li = t.content.firstElementChild;
        li.dataset.slug = s;
        const off = button('', () => {
          const before = list, next = li.nextElementSibling || li.previousElementSibling;
          const kept = write(list.filter(x => x !== s));
          show();
          say(`${name(li)} is off your list.`, kept && before);
          (next ? next.querySelector('.saved__off') : none.querySelector('a')).focus({ preventScroll: true });
        });
        off.className = 'saved__off';
        off.setAttribute('aria-label', `Take ${name(li)} off your list`);
        off.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false"><path d="m2 2 12 12M14 2 2 14"/></svg>';
        li.append(off);
      }
      if (cards.children[i] !== li) cards.insertBefore(li, cards.children[i] || null);
      if (!there.has(s)) window.bqDrawNear(li.querySelector('.topic-card__art'));
    });
    none.hidden = !!mine.length;
    take.hidden = !mine.length;
    const link = `${page.dataset.url}#keep=${mine.join('.')}`, names = mine.map(s => name(cards.querySelector(`[data-slug="${s}"]`))), e = encodeURIComponent;
    take.querySelector('[data-way="whatsapp"]').href = `https://wa.me/?text=${e(`My saved topics on Bible Quint:\n${link}\n\n${names.join('\n')}`)}`;
    take.querySelector('[data-way="email"]').href = `mailto:?subject=${e('My saved topics on Bible Quint')}&body=${e(`Open this link, and the topics are on your list again:\r\n${link}\r\n\r\n${names.join('\r\n')}`)}`;
    take.querySelector('[data-way="copy"]').dataset.link = link;
  };
  const fromLink = () => {
    const sent = location.hash.match(/^#keep=([a-z0-9.-]+)/)?.[1];
    if (!sent) return;
    history.replaceState(null, '', location.pathname + location.search);
    const fresh = [...new Set(sent.split('.'))].filter(s => all[s] && !list.includes(s)), before = list;
    if (!fresh.length) { say('The topics from your link are already here.'); return; }
    const kept = write([...fresh, ...list]);
    show();
    say(kept ? 'The topics from your link are here.' : 'Here are the topics from your link. Your browser does not let us keep them, so hold on to the link.', kept && before);
  };
  const copy = take.querySelector('[data-way="copy"]'), word = copy.querySelector('span');
  copy.addEventListener('click', async () => {
    const ok = await navigator.clipboard.writeText(copy.dataset.link).then(() => true, () => false);
    word.textContent = ok ? 'Link copied' : 'Could not copy it';
    say(ok ? 'The link to your list is copied.' : 'The link could not be copied. Try WhatsApp or email.');
    clearTimeout(copy.back);
    copy.back = setTimeout(() => { word.textContent = 'Copy the link'; }, 2500);
  });
  fetch(page.dataset.cards).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then(c => {
    all = c;
    fromLink();
    show();
    addEventListener('hashchange', fromLink);
    addEventListener('storage', e => { if (e.key === KEY || e.key === null) { read(); show(); } });
    addEventListener('pageshow', e => { if (e.persisted) { read(); show(); } });
  }).catch(() => say('Your topics could not be loaded. Your list is safe: check your connection and open this page again.'));
})();
