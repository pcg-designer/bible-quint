// Share the day's verse (user, 2026-12-24), on the home page and the Verse of the Day page.
// The links carry the verse, its reference and an address that opens the Verse of the Day page on the day that was shared.
// 'Share as a picture' turns the card into a tall one, made here in the browser: logo, drawing, verse, reference, a line, our address.
(() => {
  const row = document.querySelector('.share'), box = document.querySelector('.today__items');
  if (!row || !box) return;
  const card = row.closest('.today__card');
  const say = row.querySelector('[role="status"]');
  const SITE = 'https://biblequint.com/';
  const INK = '#171618', LIME = '#c4e456';

  const words = () => {
    const ref = card.querySelector('cite').textContent.trim();
    const verse = card.querySelector('.verse p').textContent.trim();
    const day = box.dataset.day;
    return { ref, verse, name: card.querySelector('.today__name').textContent.trim(), art: card.querySelector('.today__art').dataset.art,
      url: new URL(row.dataset.url + (day ? `?day=${day}` : ''), location.href).href };
  };

  const links = () => {
    const { ref, verse, url } = words(), q = encodeURIComponent, text = `${verse}\n${ref}`;
    const to = {
      whatsapp: `https://wa.me/?text=${q(`${text}\n\n${url}`)}`,
      sms: `sms:?&body=${q(`${text}\n\n${url}`)}`,
      email: `mailto:?subject=${q(`A verse for you: ${ref}`)}&body=${q(`${text}\n\n${url}`)}`,
      x: `https://x.com/intent/post?text=${q(text)}&url=${q(url)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}`,
    };
    for (const [key, href] of Object.entries(to)) {
      const a = row.querySelector(`[data-share="${key}"]`);
      a.href = href;
      if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `${a.getAttribute('aria-label').replace(/ \(.*/, '')} (opens in a new tab)`); }
    }
    row.classList.add('is-ready');
  };
  links();
  document.addEventListener('bq:day', links);

  // 'A friend in mind' at the end of the home page: the same links, always for the visitor's own day
  const send = document.querySelectorAll('[data-send]');
  const sendLinks = () => send.forEach(a => {
    const from = document.querySelector(`.share [data-share="${a.dataset.send}"]`);
    if (!from?.href) return;
    a.href = from.href;
    if (from.target) { a.target = from.target; a.rel = from.rel; a.setAttribute('aria-label', from.getAttribute('aria-label')); }
  });
  sendLinks();
  document.addEventListener('bq:day', sendLinks);

  // No tooltips (user, 2026-12-24): the copy icon turns into a tick for a moment
  let back;
  const copy = row.querySelector('[data-share="copy"]'), chain = copy.innerHTML;
  const mark = d => chain.replace(/<path.*<\/path>|<path.*\/>/, `<path d="${d}"/>`);
  copy.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(words().url); } catch { ok = false; }
    say.textContent = ok ? 'Link copied' : 'Could not copy';
    copy.innerHTML = mark(ok ? 'M4.5 12.500l5 5 10-11' : 'M6 6l12 12M18 6L6 18');
    clearTimeout(back);
    back = setTimeout(() => { copy.innerHTML = chain; say.textContent = ''; }, 2500);
  });

  // ---- The tall card, 1080 by 1920 ----
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const text = async from => { const r = await fetch(from); if (!r.ok) throw new Error(r.status); return r.text(); };
  // An SVG at a given width, with the room it needs round it, as a picture for the canvas
  const svgImage = async (svg, width, css = '', room = 0) => {
    const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(/[\s,]+/).map(Number);
    const box = [x - room, y - room, w + 2 * room, h + 2 * room], high = width * box[3] / box[2];
    const out = svg.replace(/viewBox="[^"]+"/, `viewBox="${box.join(' ')}" width="${width}" height="${high}"`).replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
    return { img: await image(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(out)}`), w: width, h: high };
  };
  // The site's own rules for line drawings, so the picture has the same lines as the page
  const drawRules = () => [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } })
    .filter(r => /^\.draw( |$)/.test(r.selectorText || '')).map(r => r.cssText).join('');

  // Lines that fit the width; the last one is never a lonely word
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
    const W = 1080, H = 1920, M = 84, wide = W - 2 * M;
    const at = document.createElement('canvas'), c = at.getContext('2d');
    at.width = W; at.height = H;
    const [logoSvg, drawSvg] = await Promise.all([text(row.dataset.logo), text(art), document.fonts.load('300 64px Prompt'), document.fonts.load('500 34px Prompt')]);
    c.fillStyle = LIME;
    c.fillRect(0, 0, W, H);
    c.fillStyle = INK;
    c.textBaseline = 'alphabetic';

    // From the foot up: our address, the line, the reference, the verse; the drawing has the room between them and the logo
    c.font = '400 38px Prompt';
    c.fillText(SITE, M, 1772);
    c.fillRect(M, 1672, wide, 2);
    c.font = '500 40px Prompt';
    c.fillText(ref, M, 1600);
    let size = 68, ls;
    for (; ; size -= 2) {
      c.font = `300 ${size}px Prompt`;
      ls = lines(c, verse, wide);
      if (ls.length * size * 1.36 <= 640 || size <= 36) break;
    }
    const step = size * 1.36, first = 1600 - 112 - (ls.length - 1) * step;
    ls.forEach((l, i) => c.fillText(l, M, first + i * step));

    const logo = await svgImage(logoSvg, 380);
    c.drawImage(logo.img, M, 150, logo.w, logo.h);
    if (name) {
      c.font = '500 28px Prompt';
      const w = c.measureText(name).width + 44;
      c.fillRect(W - M - w, 156, w, 58);
      c.fillStyle = '#fff';
      c.fillText(name, W - M - w + 22, 195);
      c.fillStyle = INK;
    }
    const top = 150 + logo.h + 60, room = first - size - 60 - top;
    const css = `${drawRules()}svg{--ink:${INK};--white:#fff;--red:#b3001b}svg.draw{--line-w:.5;--paper:${LIME};--spot:${LIME};--glow:color-mix(in srgb,${LIME} 35%,#fff)}`;
    let d = await svgImage(drawSvg, Math.min(760, wide), css, 5);
    if (d.h > room) d = { img: d.img, w: d.w * room / d.h, h: room };
    c.drawImage(d.img, (W - d.w) / 2, top + (room - d.h) / 2, d.w, d.h);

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
        <img alt="" width="1080" height="1920"><p class="share-card__sorry" role="alert" hidden>The picture could not be made. The other icons still work.</p>
        <div class="share-card__do"><button class="btn" type="button" data-do="share">Share picture</button><button class="btn" type="button" data-do="save">Save picture</button></div>`;
      // Known before the card is seen, so the buttons never change under the reader's finger
      dialog.querySelector('[data-do="share"]').hidden = !navigator.canShare?.({ files: [new File([''], 'verse.png', { type: 'image/png' })] });
      document.body.append(dialog);
      dialog.addEventListener('close', () => opener.focus({ preventScroll: true }));   // Safari does not go back to it by itself
      dialog.addEventListener('click', e => { if (e.target === dialog || e.target.closest('.share-card__close')) dialog.close(); });
      dialog.querySelector('[data-do="save"]').addEventListener('click', () => {
        if (!now) return;
        const a = document.createElement('a');
        a.href = dialog.querySelector('img').src;
        a.download = now.name;
        a.click();
      });
      dialog.querySelector('[data-do="share"]').addEventListener('click', () => {
        const { ref, url } = words();
        if (now) navigator.share({ files: [now], text: `${ref}\n${url}` }).catch(() => {});   // closed without sending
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
