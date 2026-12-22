// Bible Quint: header (Topics panel, phone menu) and the reading bar.
(() => {
  const html = document.documentElement;
  const header = document.querySelector('.site-header');
  const panel = document.getElementById('topics-panel');
  if (!header || !panel) return;

  const topicsBtn = header.querySelector('[data-open="topics"]');
  const menuBtn = header.querySelector('[data-open="menu"]');
  const openers = [topicsBtn, menuBtn].filter(Boolean);
  const phone = window.matchMedia('(width <= 760px)');
  let opener = null;

  const isOpen = () => !panel.hidden;

  function open(btn) {
    panel.hidden = false;
    opener = btn;
    openers.forEach(b => b.setAttribute('aria-expanded', String(b === btn)));
    if (phone.matches) html.classList.add('menu-open');
  }

  function close(returnFocus) {
    if (!isOpen()) return;
    panel.hidden = true;
    html.classList.remove('menu-open');
    openers.forEach(b => b.setAttribute('aria-expanded', 'false'));
    if (returnFocus && opener) opener.focus();
    opener = null;
  }

  openers.forEach(btn => btn.addEventListener('click', () => {
    if (isOpen() && opener === btn) close(false);
    else open(btn);
  }));

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) close(true);
  });

  // Close when the reader clicks anywhere outside the menu box (the opener buttons toggle it themselves)
  document.addEventListener('pointerdown', e => {
    if (isOpen() && !panel.contains(e.target) && !openers.some(b => b.contains(e.target))) close(false);
  });
  header.addEventListener('focusout', e => {
    if (isOpen() && !phone.matches && e.relatedTarget && !header.contains(e.relatedTarget)) close(false);
  });

  // Phone menu: keep Tab inside the header while the full-screen menu is open
  header.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !isOpen() || !phone.matches) return;
    const items = [...header.querySelectorAll('a[href], button, input')].filter(el => el.offsetParent !== null);
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  phone.addEventListener('change', () => close(false));

  // Phone menu: open a hub row to see its studies
  panel.querySelectorAll('.hub-tile__toggle').forEach(btn => btn.addEventListener('click', () => {
    const tile = btn.closest('.hub-tile');
    const on = tile.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(on));
  }));

  // Reading bar on study pages
  const bar = header.querySelector('.progress');
  const article = document.querySelector('[data-reading]');
  if (bar && article) {
    let ticking = false;
    const update = () => {
      const r = article.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const done = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      bar.style.setProperty('--read', done.toFixed(4));
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();

// Home: the day's verse and question cards that turn over. Verse of the Day: the same verse, and the days before it.
(() => {
  document.documentElement.classList.add('js');

  // A word for today comes from one small file for each month, read for the visitor's own date.
  // If a file cannot be read, the words the page came with stay as they are.
  const two = n => String(n).padStart(2, '0');
  const part = { month: new Intl.DateTimeFormat('en', { month: 'long' }), weekday: new Intl.DateTimeFormat('en', { weekday: 'long' }) };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const months = {};
  const entry = (from, d) => {
    const mm = two(d.getMonth() + 1);
    months[mm] ||= fetch(`${from}${mm}.json`).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status)));
    return months[mm].then(m => m[two(d.getDate())]);
  };
  const ago = n => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
  };
  // Easter and other days that move keep their name for their own year only
  const named = (e, d) => e.day && (!e.year || e.year === d.getFullYear()) ? e.day : '';
  const fill = (el, e, d) => {
    const q = s => el.querySelector(s);
    el.style.setProperty('--c', e.color);
    q('.verse p').textContent = e.verse;
    q('cite').textContent = e.ref;
    const name = q('.today__name');
    name.textContent = named(e, d);
    name.hidden = !name.textContent;
    return q;
  };

  const box = document.querySelector('.today__items[data-today]');
  if (box) {
    const d = ago(0);
    entry(box.dataset.today, d).then(e => {
      if (!e) return;
      const q = fill(box.querySelector('.today__item'), e, d);
      q('.today__topic').textContent = e.name;
      q('.today__line').textContent = e.line;
      const link = q('.today__card--day .btn');
      link.href = e.href;
      link.querySelector('.visually-hidden').textContent = `: ${e.name}`;
      // The day's verse may be longer or shorter than the one the page came with, which moves what is below it.
      // A visitor who came for a place further down (View past days) is put back on it.
      const place = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (place && !box.closest('section').contains(place) && performance.now() < 4000) place.scrollIntoView({ behavior: 'instant' });
    }).catch(() => {});
  }

  // The arrow between the two cards draws itself from the verse to the day's thought when it comes into view,
  // and its head lands last. Readers who ask for less motion see it finished.
  const arrow = document.querySelector('.today__arrow');
  if (arrow && !calm.matches && 'IntersectionObserver' in window && arrow.animate) {
    arrow.classList.add('is-waiting');
    new IntersectionObserver((seen, watch) => {
      if (!seen[0].isIntersecting) return;
      watch.disconnect();
      arrow.classList.remove('is-waiting');
      arrow.querySelector('.today__pen').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { delay: 100, duration: 620, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'backwards' });
      arrow.querySelector('.today__head').animate([{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }],
        { delay: 660, duration: 200, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
    }, { threshold: .6 }).observe(arrow);
  }

  // Verse of the Day page, the past days: the page comes with the days before it was built; here each row gets the visitor's own days
  const past = document.querySelector('.past__list[data-today]');
  if (past) {
    const rows = [...past.children];
    const days = rows.map((_, i) => ago(i + 1));
    Promise.all(days.map(d => entry(past.dataset.today, d))).then(all => {
      if (all.some(e => !e)) return;
      rows.forEach((row, i) => {
        const e = all[i], d = days[i];
        const q = fill(row, e, d);
        q('time').dateTime = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
        q('.cal__month').textContent = part.month.format(d);
        q('.cal__day').textContent = d.getDate();
        q('.cal__week').textContent = part.weekday.format(d);
        q('.past__topic').textContent = e.name;
        q('.past__line').textContent = e.line;
        const link = q('.past__go');
        link.href = e.href;
        link.querySelector('.visually-hidden').textContent = `: ${e.name}`;
      });
    }).catch(() => {});
  }

  // Opening headline: the two words change together. Readers who ask for less motion keep the first pair.
  const swaps = [...document.querySelectorAll('.swap')].map(el => [...el.children]);
  if (swaps.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let i = 0, timer = null;
    const step = () => {
      const next = (i + 1) % swaps[0].length;
      swaps.forEach(words => {
        words.forEach(w => w.classList.remove('is-out'));
        words[i].classList.replace('is-on', 'is-out');
        words[next].classList.add('is-on');
      });
      i = next;
    };
    const run = () => {
      clearInterval(timer);
      timer = document.hidden ? null : setInterval(step, 3200);
    };
    document.addEventListener('visibilitychange', run);
    run();
  }

  // Topic cards: while the next card slides up over a card, the covered one shrinks a little and dims (--p goes from 0 to 1)
  const stack = [...document.querySelectorAll('.hub-card')];
  if (stack.length > 1) {
    let waiting = false;
    const cover = () => {
      waiting = false;
      stack.forEach((card, i) => {
        const next = stack[i + 1];
        if (!next) return;
        const h = card.offsetHeight;
        const p = Math.min(1, Math.max(0, (card.getBoundingClientRect().top + h - next.getBoundingClientRect().top) / h));
        card.style.setProperty('--p', p.toFixed(3));
      });
    };
    const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(cover); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    cover();
  }

  // How we read the Bible here: as the photograph comes up the screen, its frame opens from 6% side margins
  // to the full width and the picture settles from 118% to its own size (--o goes from 0 to 1 with the scroll).
  // Readers who ask for less motion get the photograph still and full width.
  const read = document.querySelector('.read__clip');
  if (read && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let waiting = false;
    const open = () => {
      waiting = false;
      const vh = window.innerHeight;
      read.style.setProperty('--o', Math.min(1, Math.max(0, (vh - read.getBoundingClientRect().top) / (vh * .85))).toFixed(4));
    };
    const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(open); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    open();
  }

  document.querySelectorAll('.q-card').forEach(card => {
    const front = card.querySelector('.q-card__front');
    const back = card.querySelector('.q-card__back');
    const turn = card.querySelector('.q-card__turn');
    const set = (turned, focus) => {
      card.classList.toggle('is-turned', turned);
      turn.setAttribute('aria-expanded', String(turned));
      front.inert = turned;
      back.inert = !turned;
      if (focus) (turned ? back : turn).focus({ preventScroll: true });
    };
    set(false, false);
    turn.addEventListener('click', () => set(true, true));
    card.querySelector('.q-card__return').addEventListener('click', () => set(false, true));
    back.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); set(false, true); } });
  });
})();

// Study pages: the side list shows which part the reader is in
(() => {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const parts = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
  const mark = id => links.forEach(a => (a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  const seen = new Set();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
    const first = parts.find(p => seen.has(p));
    if (first) mark(first.id);
  }, { rootMargin: '-20% 0px -60% 0px' });
  parts.forEach(p => io.observe(p));
})();
