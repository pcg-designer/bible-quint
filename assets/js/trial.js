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
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const at = days.findIndex(d => d.key === key);
  if (at > 0) show(at);
})();
