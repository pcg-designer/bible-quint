// Trial page only (/trial/): look through the first fourteen days of 'A word for today'.
(() => {
  const data = document.getElementById('duo-days');
  if (!data) return;
  const days = JSON.parse(data.textContent);
  const box = document.querySelector('.duo');
  const q = s => box.querySelector(s);
  const buttons = [...box.querySelectorAll('[data-day]')];
  const got = {};
  let now = 0;
  const show = async i => {
    now = i;
    const d = days[i];
    buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    q('.duo__cards').style.setProperty('--c', d.color);
    q('.verse p').textContent = d.verse;
    q('cite').textContent = d.ref;
    q('.today__name').textContent = d.day || '';
    q('.today__name').hidden = !d.day;
    q('.today__topic').textContent = d.name;
    q('.today__line').textContent = d.line;
    q('.duo__card--day .btn').href = d.href;
    q('.duo__card--day .visually-hidden').textContent = `: ${d.name}`;
    got[i] ||= fetch(d.art).then(r => r.text());
    const svg = await got[i];
    if (now !== i) return;
    q('.duo__art').innerHTML = svg;
    if (window.bqWatch) window.bqWatch(q('.duo__art svg'));
    else q('.duo__art svg').classList.add('is-on');
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
  // The circle draws itself when it comes into view: down to the day's card, then back up to the verse
  const arcs = [...box.querySelectorAll('.duo__arc')];
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    arcs.forEach(a => { a.style.visibility = 'hidden'; });
    new IntersectionObserver((seen, watch) => {
      if (!seen[0].isIntersecting) return;
      watch.disconnect();
      arcs.forEach((a, i) => {
        a.style.visibility = '';
        a.querySelector('.duo__pen').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { delay: 100 + i * 560, duration: 560, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'backwards' });
        a.querySelector('.duo__tip').animate([{ opacity: 0 }, { opacity: 1 }], { delay: 580 + i * 560, duration: 160, easing: 'ease-out', fill: 'backwards' });
      });
    }, { threshold: .6 }).observe(arcs[0]);
  }
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const at = days.findIndex(d => d.key === key);
  if (at > 0) show(at);
})();
