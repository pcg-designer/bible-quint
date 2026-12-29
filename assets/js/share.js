(() => {
  const box = document.querySelector('.today__items');
  if (!box) return;
  const row = box.querySelector('.share'), card = box.querySelector('.today__item');
  const SITE = 'BIBLEQUINT.COM';
  const INK = '#171618';
  const words = () => {
    const ref = card.querySelector('cite').textContent.trim();
    const verse = card.querySelector('.verse p').textContent.trim();
    return { ref, verse, name: card.querySelector('.today__name').textContent.trim(), art: card.querySelector('.today__art').dataset.art,
      url: new URL(box.dataset.url, location.href).href };
  };
  const message = () => { const { ref, verse, url } = words(); return `${verse}\n${ref}\n\n${url}`; };
  const links = () => {
    const { ref } = words(), q = encodeURIComponent, all = q(message());
    const to = {
      whatsapp: `https://wa.me/?text=${all}`,
      sms: `sms:?&body=${all}`,
      email: `mailto:?subject=${q(`A verse for you: ${ref}`)}&body=${all}`,
    };
    for (const [key, href] of Object.entries(to)) for (const a of document.querySelectorAll(`[data-send="${key}"]`)) {
      a.href = href;
      if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `${(a.getAttribute('aria-label') || a.textContent).replace(/ \(.*/, '')} (opens in a new tab)`); }
    }
    row?.classList.add('is-ready');
  };
  links();
  document.addEventListener('bq:day', links);
  if (!row) return;
  const say = row.querySelector('[role="status"]');
  const touch = matchMedia('(pointer: coarse)').matches;
  const answer = async (button, value, done, spoken) => {
    const label = button.querySelector('span') || button;
    button.dataset.words ??= label.textContent;
    let ok = true;
    try { await navigator.clipboard.writeText(value); } catch { ok = false; }
    label.textContent = ok ? done : 'Could not copy';
    say.textContent = ok ? spoken : 'Could not copy';
    clearTimeout(button.back);
    button.back = setTimeout(() => { label.textContent = button.dataset.words; say.textContent = ''; }, 2500);
  };
  const asText = row.querySelector('[data-share="text"]');
  asText.addEventListener('click', async () => {
    if (touch && navigator.share) {
      try { await navigator.share({ text: message() }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    answer(asText, message(), 'Verse copied', 'The verse, its reference and the link are copied');
  });
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const text = async from => { const r = await fetch(from); if (!r.ok) throw new Error(r.status); return r.text(); };
  const svgImage = async (svg, width, css = '', room = 0) => {
    const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(/[\s,]+/).map(Number);
    const box = [x - room, y - room, w + 2 * room, h + 2 * room], high = width * box[3] / box[2];
    const out = svg.replace(/viewBox="[^"]+"/, `viewBox="${box.join(' ')}" width="${width}" height="${high}"`).replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
    return { img: await image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(out)}`), w: width, h: high };
  };
  const drawRules = () => [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } })
    .filter(r => /^\.draw( |$)/.test(r.selectorText || '')).map(r => r.cssText).join('');
  const lines = (c, t, width) => {
    const fit = max => t.split(' ').reduce((ls, w) => {
      const next = ls.length ? `${ls.at(-1)} ${w}` : w;
      if (ls.length && c.measureText(next).width <= max) ls[ls.length - 1] = next; else ls.push(w);
      return ls;
    }, []);
    let best = fit(width);
    for (let max = width; max > width * .7; max -= 12) {
      const now = fit(max);
      if (now.length > best.length) break;
      best = now;
      if (c.measureText(now.at(-1)).width > max * .45) break;
    }
    return best;
  };
  const make = async ({ ref, verse, name, art }) => {
    const W = 1080, H = 1350, M = 84, wide = W - 2 * M;
    const at = document.createElement('canvas'), c = at.getContext('2d');
    at.width = W; at.height = H;
    const [logoSvg, drawSvg] = await Promise.all([text(row.dataset.logo), text(art), document.fonts.load('300 64px Prompt'), document.fonts.load('400 38px Prompt'), document.fonts.load('500 92px "League Spartan"')]);
    const color = getComputedStyle(card).getPropertyValue('--c').trim(), deep = getComputedStyle(card).getPropertyValue('--deep').trim();
    c.fillStyle = `color-mix(in srgb, ${color} 82%, #fff)`;
    c.fillRect(0, 0, W, H);
    const paint = document.createElement('canvas'), brush = paint.getContext('2d');
    paint.width = W; paint.height = H;
    const wash = await image(new URL('../textures/wash-1.webp', document.querySelector('link[href*="main.css"]').href).href), big = Math.max(W / wash.width, H / wash.height);
    brush.fillStyle = deep;
    brush.fillRect(0, 0, W, H);
    brush.globalCompositeOperation = 'screen';
    brush.drawImage(wash, (W - wash.width * big) / 2, (H - wash.height * big) / 2, wash.width * big, wash.height * big);
    c.globalCompositeOperation = 'multiply';
    c.drawImage(paint, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = INK;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'center';
    const mid = W / 2, draw = (t, y) => c.fillText(t, mid, y);
    c.font = '400 34px Prompt';
    c.textAlign = 'right';
    c.fillText(SITE, W - M, H - 82);
    c.textAlign = 'center';
    const logo = await svgImage(logoSvg, 300);
    c.drawImage(logo.img, M, H - 102 - logo.h / 2, logo.w, logo.h);
    c.fillRect(M, H - 176, wide, 2);
    let size = 60, ls;
    for (; ; size -= 2) {
      c.font = `300 ${size}px Prompt`;
      ls = lines(c, verse, wide);
      if (ls.length * size * 1.36 <= 470 || size <= 34) break;
    }
    const step = size * 1.36, first = H - 240 - (ls.length - 1) * step;
    ls.forEach((l, i) => draw(l, first + i * step));
    let head = 96;
    for (; head > 60; head -= 2) { c.font = `500 ${head}px "League Spartan"`; if (c.measureText(ref).width <= wide) break; }
    let top = 84 + head;
    draw(ref, top);
    if (name) {
      c.font = '400 32px Prompt';
      const w = c.measureText(name).width + 48;
      c.fillRect(mid - w / 2, top + 40, w, 64);
      c.fillStyle = '#fff';
      draw(name, top + 83);
      c.fillStyle = INK;
      top += 100;
    }
    top += 44;
    const room = first - size - 36 - top;
    const css = `${drawRules()}svg{--ink:${INK};--white:#fff;--red:#b3001b}svg.draw{--line-w:.5;--paper:color-mix(in srgb,${color} 10%,#fff);--spot:${color};--glow:rgb(255 255 255/.75)}`;
    let d = await svgImage(drawSvg, 680, css, 5);
    const high = Math.min(room, 640);
    if (d.h > high) d = { img: d.img, w: d.w * high / d.h, h: high };
    c.drawImage(d.img, mid - d.w / 2, top + (room - d.h) / 2, d.w, d.h);
    const blob = await new Promise(ok => at.toBlob(ok, 'image/png'));
    const file = `bible-quint-${ref.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    return new File([blob], file, { type: 'image/png' });
  };
  let made, dialog, now;
  const picture = () => {
    const w = words();
    if (made?.for !== w.ref) made = { for: w.ref, file: make(w) };
    return made.file;
  };
  const open = async () => {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'share-card';
      dialog.setAttribute('aria-labelledby', 'share-card-title');
      dialog.innerHTML = `<div class="share-card__top"><h2 id="share-card-title">Share This Verse</h2><button class="share-card__close" type="button" aria-label="Close">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
        <img alt="" width="1080" height="1350"><p class="share-card__sorry" role="alert" hidden>The picture could not be made. You can still share the verse as text.</p>
        <div class="share-card__do"><button class="btn" type="button" data-do="share">Share picture</button><button class="btn" type="button" data-do="save">Save picture</button><button class="btn" type="button" data-do="link">Copy link</button></div>`;
      const sends = touch && navigator.canShare?.({ files: [new File([''], 'verse.png', { type: 'image/png' })] });
      dialog.querySelector('[data-do="share"]').hidden = !sends;
      dialog.querySelector('[data-do="link"]').hidden = !!sends;
      dialog.querySelector('[data-do="link"]').addEventListener('click', e => answer(e.currentTarget, words().url, 'Link copied', 'Link copied'));
      document.body.append(dialog);
      dialog.addEventListener('close', () => opener.focus({ preventScroll: true }));
      dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('.share-card__close')) dialog.close(); });
      dialog.querySelector('[data-do="save"]').addEventListener('click', () => {
        if (!now) return;
        const a = document.createElement('a');
        a.href = dialog.querySelector('img').src;
        a.download = now.name;
        a.click();
      });
      dialog.querySelector('[data-do="share"]').addEventListener('click', () => {
        if (now) navigator.share({ files: [now], text: words().url }).catch(() => {});
      });
    }
    const img = dialog.querySelector('img'), { ref, verse } = words();
    dialog.showModal();
    try {
      const file = await picture();
      if (now !== file) {
        if (img.src) URL.revokeObjectURL(img.src);
        now = file;
        img.src = URL.createObjectURL(file);
        img.alt = `${verse} ${ref}`;
      }
    } catch {
      made = null;
      img.hidden = true;
      dialog.querySelector('.share-card__do').hidden = true;
      dialog.querySelector('.share-card__sorry').hidden = false;
    }
  };
  const opener = row.querySelector('[data-share="picture"]');
  opener.addEventListener('click', open);
})();
