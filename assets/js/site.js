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

  // A card's drawing is its own file, fetched when the card comes near; drawings.js then draws it once it is in sight
  let lights = 0;   // the same drawing can stand twice on a page, each in a light of its own colour
  const draw = art => {
    const from = art.dataset.art;
    return fetch(from)
      .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
      .then(svg => {
        if (art.dataset.art !== from) return;
        art.innerHTML = svg.replaceAll('glow-', `glow-${++lights}-`);
        window.bqWatch?.(art.firstElementChild);
      })
      .catch(() => {});   // without its drawing the card still has its words
  };
  const close = 'IntersectionObserver' in window && new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    close.unobserve(e.target);
    draw(e.target);
  }), { rootMargin: '600px' });
  const drawWhenNear = art => { if (close) close.observe(art); else draw(art); };
  document.querySelectorAll('.topic-card__art').forEach(drawWhenNear);   // the topic cards of a category page

  // Phones: 'Show more' brings the other three topic cards, and the reader goes on from the first of them
  const closer = document.querySelector('.closer');
  closer?.querySelector('.closer__show').addEventListener('click', () => {
    closer.classList.add('is-all');
    closer.querySelector('.topic-card:nth-child(4) a')?.focus({ preventScroll: true });
  });

  // When you don't know what to pray: the six drawings are fetched when the section comes near, and a chosen one draws itself
  document.querySelectorAll('.pray__art').forEach(drawWhenNear);
  document.querySelectorAll('.pray__feel input').forEach(i => i.addEventListener('change', () => {
    const svg = document.querySelector(`.pray__one[data-pray="${i.value}"] .draw`);
    if (svg && !calm.matches) window.bqDraw?.(svg);
  }));

  const box = document.querySelector('.today__items[data-today]');
  if (box) {
    // A verse a friend has shared (/verse-of-the-day/?day=2026-12-24) opens on its own day, with a way to today's
    const asked = box.closest('.today--page') && /^(\d{4})-(\d\d)-(\d\d)$/.exec(new URLSearchParams(location.search).get('day') || '');
    const then = asked && new Date(+asked[1], asked[2] - 1, +asked[3]);
    const shared = then && then.getMonth() === asked[2] - 1 && +then !== +ago(0);   // a real date, and not today
    const d = shared ? then : ago(0);
    entry(box.dataset.today, d).then(e => {
      if (!e) return;
      if (shared) {
        box.querySelector('.today__card--verse .today__label').textContent = `Verse for ${d.getDate()} ${part.month.format(d)}`;
        box.querySelector('.today__more').insertAdjacentHTML('afterbegin', `<a class="btn" href="${location.pathname}">See today\u2019s verse</a>`);
      }
      const q = fill(box.querySelector('.today__item'), e, d);
      q('.today__body').classList.toggle('is-long', e.verse.length > 230);
      q('.today__topic').textContent = e.name;
      q('.today__line').textContent = e.full || e.line;
      const link = q('.today__card--day .btn');
      link.href = e.href;
      link.querySelector('.visually-hidden').textContent = `: ${e.name}`;
      const art = q('.today__art');
      if (e.art !== art.dataset.art) {
        art.dataset.art = e.art;
        art.firstElementChild.style.visibility = 'hidden';   // the drawing of another day keeps the room until this one is here
        drawWhenNear(art);
      }
      box.dataset.day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
      document.dispatchEvent(new Event('bq:day'));   // for share.js
      // The day's verse may be longer or shorter than the one the page came with, which moves what is below it.
      // A visitor who came for a place further down (View past days) is put back on it.
      const place = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (place && !box.closest('section').contains(place) && performance.now() < 4000) {
        // More than once, as the browser may still be gliding there and the fonts may still come; never against the reader's own hand.
        let ours = true;
        for (const act of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(act, () => { ours = false; }, { once: true, passive: true });
        const put = () => { if (ours) place.scrollIntoView({ behavior: 'instant' }); };
        put();
        document.fonts.ready.then(() => requestAnimationFrame(put));
        for (const wait of [150, 500, 1000]) setTimeout(put, wait);
      }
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
        { delay: 100, duration: 560, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'backwards' });
      arrow.querySelector('.today__head').animate([{ opacity: 0 }, { opacity: 1 }],
        { delay: 580, duration: 160, easing: 'ease-out', fill: 'backwards' });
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
        q('.past__art').dataset.art = e.art;
      });
    }).catch(() => {}).then(() => rows.forEach(row => drawWhenNear(row.querySelector('.past__art'))));   // a day still folded away comes near only once it is shown

    // A week at a time, so the page does not run on for thirty days
    const more = document.querySelector('.past__more');
    const WEEK = 7;
    let shown = WEEK;
    const fold = () => {
      rows.forEach((row, i) => { row.hidden = i >= shown; });
      more.hidden = shown >= rows.length;
    };
    fold();
    more.querySelector('button').addEventListener('click', () => {
      const next = rows[shown];
      shown = rows.length - shown - WEEK < WEEK ? rows.length : shown + WEEK;
      fold();
      const link = next.querySelector('a');
      link.focus({ preventScroll: true });   // keyboard and screen reader go on from the first new day
    });
  }

  // What is on your heart today? (user, 2026-12-22): the topics as a picker.
  // Wide screens: one topic is always open; choosing another swaps the panel beside the list, and its drawing draws itself.
  // Phones: each topic opens and closes under its own name. Up and down arrows move between topics.
  // Each topic's drawing is its own file, fetched when the picker comes near (the open topic), when a reader points at or
  // focuses a topic, or when it is chosen, so the page does not carry all seven.
  const picker = document.querySelector('.picker');
  if (picker) {
    const btns = [...picker.querySelectorAll('.picker__btn')];
    const wide = matchMedia('(width >= 900px)');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const panelOf = b => document.getElementById(b.getAttribute('aria-controls'));
    const isOpen = b => b.getAttribute('aria-expanded') === 'true';
    const artOf = b => panelOf(b).querySelector('.picker__art[data-art]');

    const got = new Map();
    const load = art => {
      if (!art) return Promise.resolve(null);
      if (!got.has(art)) {
        got.set(art, fetch(art.dataset.art)
          .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
          .then(svg => { art.innerHTML = svg; return art.querySelector('svg'); })
          .catch(() => { got.delete(art); return null; }));   // try again the next time the topic is chosen
      }
      return got.get(art);
    };
    // Draw it in, or show it finished for readers who ask for less motion (or if the drawing script is missing)
    const play = svg => {
      if (!svg) return;
      if (!calm.matches && window.bqDraw) window.bqDraw(svg);
      else svg.classList.add('is-on');
    };

    // The open topic: fetched once the picker is near, drawn once it is in sight
    const seen = 'IntersectionObserver' in window && new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      load(e.target).then(play);
    }), { threshold: .35 });
    const near = seen && new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      near.disconnect();
      btns.filter(isOpen).forEach(b => load(artOf(b)));
    }, { rootMargin: '600px 0px' });
    if (seen) {
      near.observe(picker);
      btns.filter(isOpen).forEach(b => artOf(b) && seen.observe(artOf(b)));
    } else {
      btns.filter(isOpen).forEach(b => load(artOf(b)).then(play));
    }

    const show = (b, on) => {
      b.setAttribute('aria-expanded', on);
      panelOf(b).hidden = !on;
    };

    // Only the drawing moves (user, 2026-12-22): the panel and its studies appear at once, the drawing draws itself in
    const open = b => {
      if (wide.matches) btns.forEach(o => o !== b && show(o, false));
      show(b, true);
      if (seen && artOf(b)) seen.unobserve(artOf(b));
      load(artOf(b)).then(play);
    };

    btns.forEach((b, i) => {
      b.addEventListener('click', () => {
        if (isOpen(b)) { if (!wide.matches) show(b, false); return; }
        open(b);
      });
      // A reader about to choose a topic: start fetching its drawing
      b.addEventListener('pointerenter', () => load(artOf(b)));
      b.addEventListener('focus', () => load(artOf(b)));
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
      const keep = btns.find(isOpen) || btns[0];
      btns.forEach(b => show(b, b === keep));
      load(artOf(keep)).then(svg => svg && svg.classList.add('is-on'));
    });
  }

  // The question cards (user, 2026-12-23), on the home page and the Questions page
  const grids = [...document.querySelectorAll('.q-grid')];
  if (!grids.length) return;
  const cardsOf = el => [...el.querySelectorAll('.q-card')];

  const phone = matchMedia('(width <= 600px)');

  // A card turns over to its verse and back. On phones the verse opens over the card beside it, so that one rests meanwhile.
  const beside = card => { const all = cardsOf(card.parentElement); return all[all.indexOf(card) ^ 1]; };
  const toFront = new WeakMap();
  const bind = card => {
    const front = card.querySelector('.q-card__front');
    const back = card.querySelector('.q-card__back');
    const turn = card.querySelector('.q-card__turn');
    const set = (turned, focus) => {
      card.classList.toggle('is-turned', turned);
      turn.setAttribute('aria-expanded', String(turned));
      front.inert = turned;
      back.inert = !turned;
      if (beside(card)) beside(card).inert = turned && phone.matches;
      if (focus) (turned ? back : turn).focus({ preventScroll: true });
    };
    set(false, false);
    toFront.set(card, () => set(false, false));
    turn.addEventListener('click', () => set(true, true));
    card.querySelector('.q-card__return').addEventListener('click', () => set(false, true));
    back.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); set(false, true); } });
  };

  const ready = card => {
    bind(card);
    drawWhenNear(card.querySelector('[data-art]'));
  };
  cardsOf(document).forEach(ready);

  // This week's questions: the page is built with the eight of the week it was made in. In any other week (a new one begins on Sunday,
  // by the visitor's own date) the Questions page moves its cards about, and the home page fetches the eight it does not have.
  const week = document.querySelector('.q-grid--week');
  const rest = document.querySelector('.ask .q-grid');
  const now = new Date();
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.parse(week.dataset.start)) / 864e5);
  const count = Number(week.dataset.count);
  const mine = ((Math.floor(days / 7) % count) + count) % count;
  if (String(mine) !== week.dataset.week) {
    if (rest) {
      const place = c => Number(c.querySelector('.q-card__back').id.split('-')[1]);   // the order of questions.json
      const all = grids.flatMap(cardsOf).sort((x, y) => place(x) - place(y));
      all.forEach(c => (c.dataset.weeks.split(' ').includes(String(mine)) ? week : rest).append(c));
      week.dataset.week = mine;
    } else {
      fetch(`${week.dataset.src}${mine}.html`)
        .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
        .then(html => {
          if (week.querySelector('.is-turned, :focus')) return;   // never take away a card someone is reading
          week.innerHTML = html;
          week.dataset.week = mine;
          cardsOf(week).forEach(ready);
        })
        .catch(() => {});   // without the file the eight on the page stay
      // the six topic cards that belong to the week's questions
      const six = document.querySelector('.closer .topic-cards');
      fetch(`${six.dataset.src}${mine}.html`)
        .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
        .then(html => {
          if (six.querySelector(':focus')) return;
          six.innerHTML = html;
          six.querySelectorAll('.topic-card__art').forEach(drawWhenNear);
        })
        .catch(() => {});
    }
  }

  phone.addEventListener('change', () => cardsOf(document).forEach(c => toFront.get(c)()));   // two across or four: start with the questions

  // On phones the other questions come ten at a time; a button brings the next ten. Wider screens show them all.
  const STEP = 10;
  const more = document.querySelector('.ask__more');
  let shown = STEP;
  const show = () => {
    if (!rest) return;
    const cards = cardsOf(rest);
    cards.forEach((c, i) => { c.hidden = phone.matches && i >= shown; });
    more.hidden = !cards.at(-1).hidden;
  };
  if (rest) {
    more.firstElementChild.addEventListener('click', () => {
      const next = cardsOf(rest)[shown];
      shown += STEP;
      show();
      next.querySelector('.q-card__turn').focus({ preventScroll: true });   // a keyboard or a screen reader goes on from the first new card
    });
    phone.addEventListener('change', show);
    show();
  }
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
