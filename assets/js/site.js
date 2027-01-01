(() => {
  const html = document.documentElement, head = document.querySelector('.site-header');
  if (!head) return;
  const panel = head.querySelector('.site-header__panel'), opener = head.querySelector('[data-open="topics"]');
  const fit = () => panel.style.setProperty('--art', `${panel.getBoundingClientRect().right - 1 - opener.getBoundingClientRect().right}px`);
  addEventListener('resize', () => { if (!panel.hidden) fit(); });
  const topics = (on, back) => {
    if (panel.hidden === !on) return;
    panel.hidden = !on;
    if (on) fit();
    head.classList.toggle('is-open', on);
    opener.setAttribute('aria-expanded', String(on));
    if (back) opener.focus();
  };
  opener.addEventListener('click', () => topics(panel.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) topics(false, true); });
  document.addEventListener('pointerdown', e => { if (!panel.contains(e.target) && !opener.contains(e.target)) topics(false); });
  head.addEventListener('focusout', e => { if (e.relatedTarget && !head.contains(e.relatedTarget)) topics(false); });
  const rows = [...head.querySelectorAll('.cat')];
  rows.forEach(row => {
    const name = row.firstElementChild;
    const show = () => rows.forEach(r => {
      r.classList.toggle('is-on', r === row);
      r.firstElementChild.setAttribute('aria-expanded', String(r === row));
    });
    name.addEventListener('click', show);
    name.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(); });
  });
  const menu = document.querySelector('.menu'), steps = menu.querySelector('.menu__steps');
  const button = head.querySelector('.site-header__menu'), back = menu.querySelector('.menu__back'), logo = menu.querySelector('.brand'), promise = menu.querySelector('.menu__foot p');
  const all = [...menu.querySelectorAll('.menu__step')], step = name => all.find(s => s.dataset.step === name);
  let now = 'menu', closing;
  const go = (name, returning) => {
    const from = now, to = step(name);
    now = name;
    steps.classList.toggle('is-back', !!returning);
    all.forEach(s => { s.hidden = s !== to; });
    steps.scrollTop = 0;
    back.hidden = !to.dataset.back;
    logo.hidden = !!to.dataset.back;
    promise.hidden = !!to.dataset.back;
    const spot = returning ? to.querySelector(`[data-to="${from}"]`) : to.querySelector('h2');
    if (!spot) return;
    if (spot.tagName === 'H2') spot.tabIndex = -1;
    spot.focus({ preventScroll: !returning });
  };
  menu.tabIndex = -1;
  const shut = () => {
    if (!menu.open) return;
    menu.classList.remove('is-in');
    html.classList.remove('menu-open');
    clearTimeout(closing);
    closing = setTimeout(() => { menu.close(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240);
  };
  button.addEventListener('click', () => {
    clearTimeout(closing);
    if (!menu.open) { go('menu'); menu.showModal(); menu.focus({ preventScroll: true }); }
    menu.getBoundingClientRect();
    menu.classList.add('is-in');
    html.classList.add('menu-open');
  });
  menu.addEventListener('click', e => {
    const to = e.target.closest('[data-to]');
    if (to) return go(to.dataset.to);
    if (e.target.closest('.menu__back')) return go(step(now).dataset.back, true);
    if (e.target === menu || e.target.closest('a, .menu__shut')) shut();
  });
  menu.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  matchMedia('(width <= 760px)').addEventListener('change', () => { shut(); topics(false); });
  const wide = document.querySelector('.wide-open');
  let jump = location.hash.length > 1;
  document.addEventListener('click', e => { if (e.target.closest('a[href*="#"]')) jump = true; });
  for (const hand of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(hand, () => { jump = false; }, { passive: true });
  let last = scrollY, waiting = false;
  const look = () => {
    waiting = false;
    const y = Math.max(0, scrollY);
    head.classList.toggle('is-down', y > (wide ? 24 : head.offsetHeight));
    if (y < 120 || jump) head.classList.remove('is-gone');
    else if (Math.abs(y - last) < 6) return;
    else head.classList.toggle('is-gone', y > last && panel.hidden);
    html.classList.toggle('head-gone', head.classList.contains('is-gone'));
    last = y;
  };
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(look); } }, { passive: true });
  look();
  const bar = head.querySelector('.progress');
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
(() => {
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
  const named = (e, d) => e.day && (!e.year || e.year === d.getFullYear()) ? e.day : '';
  const fill = (el, e, d) => {
    const q = s => el.querySelector(s);
    el.style.setProperty('--c', e.color);
    el.style.setProperty('--deep', e.deep);
    q('.verse p').textContent = e.verse;
    q('cite').textContent = e.ref;
    const name = q('.today__name');
    name.textContent = named(e, d);
    name.hidden = !name.textContent;
    return q;
  };
  const textures = {};
  const inHand = (art, from) => {
    const css = getComputedStyle(art);
    const all = ['--wash', '--edge', '--patch'].map(n => css.getPropertyValue(n).match(/textures\/[\w-]+\.webp/)?.[0]).filter(Boolean).map(f => textures[f] ||= (() => {
      const i = new Image();
      i.src = new URL(`../${f}`, new URL(from, location.href));
      return i.decode().then(() => i, () => i);
    })());
    return Promise.race([Promise.all(all), new Promise(r => setTimeout(r, 1500))]);
  };
  let lights = 0;
  const draw = art => {
    const from = art.dataset.art;
    return fetch(from)
      .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
      .then(svg => inHand(art, from).then(() => svg))
      .then(svg => {
        if (art.dataset.art !== from) return;
        art.innerHTML = svg.replaceAll('glow-', `glow-${++lights}-`);
        const ink = art.firstElementChild, sky = ink.querySelector('.sky');
        if (sky) {
          const paint = document.createElement('span'), under = ink.cloneNode(false), place = sky.parentNode.cloneNode(false);
          paint.className = 'topic-card__paint';
          under.setAttribute('class', 'topic-card__sky');
          under.removeAttribute('data-draw');
          place.append(...ink.querySelectorAll('.sky'));
          under.append(place);
          paint.append(under);
          art.prepend(paint);
        }
        window.bqWatch?.(ink);
      })
      .catch(() => {});
  };
  const close = 'IntersectionObserver' in window && new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    close.unobserve(e.target);
    draw(e.target);
  }), { rootMargin: '600px' });
  const drawWhenNear = window.bqDrawNear = art => { if (close) close.observe(art); else draw(art); };
  document.querySelectorAll('.topic-card__art, .hero__pic[data-art], .scene').forEach(drawWhenNear);
  const closer = document.querySelector('.closer');
  closer?.querySelector('.closer__show').addEventListener('click', () => {
    closer.classList.add('is-all');
    closer.querySelector('.topic-card:nth-child(4) a')?.focus({ preventScroll: true });
  });
  const weekOf = el => {
    const now = new Date();
    const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.parse(el.dataset.start)) / 864e5);
    const count = Number(el.dataset.count);
    return ((Math.floor(days / 7) % count) + count) % count;
  };
  const six = closer?.querySelector('.topic-cards');
  if (six && String(weekOf(six)) !== six.dataset.week) {
    const mine = weekOf(six);
    fetch(`${six.dataset.src}${mine}.html`)
      .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
      .then(html => {
        if (six.querySelector(':focus')) return;
        six.innerHTML = html;
        six.dataset.week = mine;
        six.querySelectorAll('.topic-card__art').forEach(drawWhenNear);
      })
      .catch(() => {});
  }
  document.querySelectorAll('.pray__art').forEach(drawWhenNear);
  document.querySelectorAll('.pray__feel input').forEach(i => i.addEventListener('change', () => {
    const svg = document.querySelector(`.pray__one[data-pray="${i.value}"] .draw`);
    if (svg && !calm.matches) window.bqDraw?.(svg);
  }));
  const box = document.querySelector('.today__items[data-today]');
  if (box) {
    const asked = box.closest('.today--page') && /^(\d{4})-(\d\d)-(\d\d)$/.exec(new URLSearchParams(location.search).get('day') || '');
    const then = asked && new Date(+asked[1], asked[2] - 1, +asked[3]);
    const shared = then && then.getMonth() === asked[2] - 1 && +then !== +ago(0);
    const d = shared ? then : ago(0);
    entry(box.dataset.today, d).then(e => {
      if (!e) return;
      if (shared) {
        box.querySelector('.daily h1').textContent = `Verse for ${d.getDate()} ${part.month.format(d)}`;
        box.querySelector('.daily__past .btn--manna').insertAdjacentHTML('afterend', `<a class="btn btn--line" href="${location.pathname}">See today\u2019s verse</a>`);
      }
      const q = fill(box.querySelector('.today__item'), e, d);
      q('.today__topic').textContent = e.name;
      q('.today__line').textContent = e.full || e.line;
      const link = q('.today__card--day .btn');
      link.href = e.href;
      link.querySelector('.visually-hidden').textContent = `: ${e.name}`;
      const art = q('.today__art');
      if (e.art !== art.dataset.art) {
        art.dataset.art = e.art;
        art.firstElementChild.style.visibility = 'hidden';
        drawWhenNear(art);
      }
      box.dataset.day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
      document.dispatchEvent(new Event('bq:day'));
      const place = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (place && !box.closest('section').contains(place) && performance.now() < 4000) {
        let ours = true;
        for (const act of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(act, () => { ours = false; }, { once: true, passive: true });
        const put = () => { if (ours) place.scrollIntoView({ behavior: 'instant' }); };
        put();
        document.fonts.ready.then(() => requestAnimationFrame(put));
        for (const wait of [150, 500, 1000]) setTimeout(put, wait);
      }
    }).catch(() => {});
  }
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
    }).catch(() => {}).then(() => rows.forEach(row => drawWhenNear(row.querySelector('.past__art'))));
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
      link.focus({ preventScroll: true });
    });
  }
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
          .catch(() => { got.delete(art); return null; }));
      }
      return got.get(art);
    };
    const play = svg => {
      if (!svg) return;
      if (!calm.matches && window.bqDraw) window.bqDraw(svg);
      else svg.classList.add('is-on');
    };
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
      b.addEventListener('pointerenter', () => load(artOf(b)));
      b.addEventListener('focus', () => load(artOf(b)));
      b.addEventListener('keydown', e => {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (step) { e.preventDefault(); btns[(i + step + btns.length) % btns.length].focus(); }
        if (e.key === 'Home') { e.preventDefault(); btns[0].focus(); }
        if (e.key === 'End') { e.preventDefault(); btns.at(-1).focus(); }
      });
    });
    wide.addEventListener('change', () => {
      if (!wide.matches) return;
      const keep = btns.find(isOpen) || btns[0];
      btns.forEach(b => show(b, b === keep));
      load(artOf(keep)).then(svg => svg && svg.classList.add('is-on'));
    });
  }
  const grids = [...document.querySelectorAll('.q-grid')];
  if (!grids.length) return;
  const cardsOf = el => [...el.querySelectorAll('.q-card')];
  const phone = matchMedia('(width <= 600px)');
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
  const week = document.querySelector('.q-grid--week');
  const rest = document.querySelector('.ask .q-grid');
  const mine = weekOf(week);
  if (String(mine) !== week.dataset.week) {
    if (rest) {
      const place = c => Number(c.querySelector('.q-card__back').id.split('-')[1]);
      const all = grids.flatMap(cardsOf).sort((x, y) => place(x) - place(y));
      all.forEach(c => (c.dataset.weeks.split(' ').includes(String(mine)) ? week : rest).append(c));
      week.dataset.week = mine;
    } else {
      fetch(`${week.dataset.src}${mine}.html`)
        .then(r => (r.ok ? r.text() : Promise.reject(new Error(r.status))))
        .then(html => {
          if (week.querySelector('.is-turned, :focus')) return;
          week.innerHTML = html;
          week.dataset.week = mine;
          cardsOf(week).forEach(ready);
        })
        .catch(() => {});
    }
  }
  phone.addEventListener('change', () => cardsOf(document).forEach(c => toFront.get(c)()));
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
      next.querySelector('.q-card__turn').focus({ preventScroll: true });
    });
    phone.addEventListener('change', show);
    show();
  }
})();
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
document.querySelectorAll('.toc a[href^="#"], .toc-phone a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const part = document.getElementById(a.hash.slice(1));
  if (!part || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  part.scrollIntoView();
  part.tabIndex = -1;
  part.focus({ preventScroll: true });
}));
(() => {
  const card = document.querySelector('.word');
  if (!card) return;
  const front = card.querySelector('.word__front'), back = card.querySelector('.word__back'), turn = card.querySelector('.word__turn');
  const set = (turned, focus) => {
    card.classList.toggle('is-turned', turned);
    turn.setAttribute('aria-expanded', String(turned));
    front.inert = turned;
    back.inert = !turned;
    if (focus) (turned ? back : turn).focus({ preventScroll: true });
  };
  set(false, false);
  front.addEventListener('click', () => { if (getSelection().isCollapsed) set(true, true); });
  card.querySelector('.word__return').addEventListener('click', () => set(false, true));
  back.addEventListener('keydown', e => { if (e.key === 'Escape') set(false, true); });
})();
document.querySelectorAll('.walk__form').forEach(form => {
  const field = form.elements.email, note = form.nextElementSibling;
  const say = (words, wrong) => {
    note.textContent = words;
    note.classList.toggle('is-wrong', wrong);
    field.setAttribute('aria-invalid', String(wrong));
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    field.value = field.value.trim();
    if (!field.checkValidity()) { say('That address does not look right. It should be like name@example.com.', true); field.focus(); return; }
    say('Weekly Manna has not started yet, so nothing was sent and your address was not kept.', false);
  });
});
(() => {
  const box = document.getElementById('write');
  if (!box) return;
  const form = box.querySelector('form'), { name, email, subject, message, use, manna } = form.elements, said = box.querySelector('.write__said'), about = box.querySelector('.write__about');
  let opener;
  const wrong = (field, words) => {
    document.getElementById(`${field.id}-w`).textContent = words;
    if (words) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
  };
  const fit = () => {
    const { title, hint, send } = subject.selectedOptions[0].dataset;
    document.getElementById('write-h').textContent = title;
    message.placeholder = hint;
    form.querySelector('[type="submit"]').textContent = send;
    box.querySelectorAll('[data-for]').forEach(p => { p.hidden = !p.dataset.for.split(' ').includes(subject.value); });
    for (const f of [email, message]) wrong(f, '');
  };
  const open = (kind, topic, from) => {
    opener = from;
    if (subject.value !== kind) said.textContent = '';
    subject.value = kind;
    about.hidden = !topic;
    box.setAttribute('aria-labelledby', topic ? 'write-h write-about' : 'write-h');
    about.querySelector('strong').textContent = topic || '';
    fit();
    box.showModal();
    for (const part of [form, box.querySelector('.write__in')]) part.scrollTop = 0;
  };
  document.querySelectorAll('[data-write]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open(a.dataset.write, a.dataset.about, a);
  }));
  subject.addEventListener('change', () => { said.textContent = ''; fit(); });
  for (const f of [email, message]) f.addEventListener('input', () => wrong(f, ''));
  let beside = false;
  box.addEventListener('pointerdown', e => { beside = e.target === box; });
  box.addEventListener('click', e => { if ((beside && e.target === box) || e.target.closest('.write__close')) box.close(); });
  box.addEventListener('wheel', e => { if (!e.target.closest('.write__in')) e.preventDefault(); }, { passive: false });
  box.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  message.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    said.textContent = '';
    for (const f of [name, email, message]) f.value = f.value.trim();
    wrong(email, !email.value ? email.dataset.empty : email.checkValidity() ? '' : 'Please check your email.');
    wrong(message, message.value ? '' : message.dataset.empty);
    const first = form.querySelector('[aria-invalid]');
    if (first) { first.focus(); return; }
    const title = subject.selectedOptions[0].text, topic = about.hidden ? '' : about.querySelector('strong').textContent;
    const body = [message.value, topic && `Topic: ${topic}`, name.value && `Name: ${name.value}`, `Email: ${email.value}`,
      subject.value === 'question' && `You may use my question on the site, without my name: ${use.checked ? 'yes' : 'no'}`, manna.checked && 'Send me Weekly Manna: yes'].filter(Boolean).join('\n\n');
    const link = document.createElement('a');
    link.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(topic ? `${title}: ${topic}` : title)}&body=${encodeURIComponent(body.replace(/\r?\n/g, '\r\n'))}`;
    link.textContent = 'send them by email';
    said.append('This form does not work yet, so nothing was sent. Your words are still here, and you can ', link, '.');
  });
  const led = () => { const s = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (s && s.dataset.opens && !box.open) open(s.dataset.opens); };
  led();
  addEventListener('hashchange', led);
})();
(() => {
  const send = document.querySelector('.send');
  if (!send) return;
  const button = send.querySelector('.send__more button'), label = button.querySelector('span'), said = send.querySelector('[role="status"]');
  const apps = matchMedia('(pointer: coarse)').matches && navigator.share;
  if (apps) {
    button.classList.add('has-apps');
    label.textContent = 'More ways to share';
  }
  button.addEventListener('click', async () => {
    const { url, title } = button.dataset;
    if (apps) {
      try { await navigator.share({ title, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const ok = await navigator.clipboard.writeText(url).then(() => true, () => false);
    button.classList.toggle('is-done', ok);
    said.textContent = ok ? 'Link copied' : 'Could not copy the link';
    clearTimeout(button.back);
    button.back = setTimeout(() => { button.classList.remove('is-done'); said.textContent = ''; }, 2000);
  });
  const end = document.querySelector('.after:not(.walk-after)'), asks = [...document.querySelectorAll('.walk')], top = document.querySelector('header').offsetHeight;
  let last = scrollY, waiting = false;
  const look = () => {
    waiting = false;
    const y = Math.max(0, scrollY), ended = end && end.getBoundingClientRect().top < innerHeight;
    if (asks.some(a => { const r = a.getBoundingClientRect(); return r.top < innerHeight && r.bottom > top; })) send.classList.add('is-away');
    else if (ended || y < 40) send.classList.remove('is-away');
    else if (Math.abs(y - last) < 8) return;
    else send.classList.toggle('is-away', y > last);
    last = y;
  };
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(look); } }, { passive: true });
})();
