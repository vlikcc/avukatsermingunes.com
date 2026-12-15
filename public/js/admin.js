document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-confirm]');
  if (b && !confirm(b.dataset.confirm)) e.preventDefault();
});

// İstatistik grafikleri: üzerine gelince (veya klavyeyle) değerleri gösteren bilgi kutusu.
(() => {
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const fmt = new Intl.NumberFormat('tr-TR');
  const tipFor = (chart) => chart.querySelector('.st-tip') || chart.appendChild(Object.assign(el('div', 'st-tip'), { hidden: true }));
  // Kutuyu imlecin yanına, grafiğin dışına taşmayacak biçimde yerleştirir.
  const place = (chart, tip, x, y) => {
    tip.hidden = false;
    const box = chart.getBoundingClientRect();
    const left = x + 14 + tip.offsetWidth > box.width ? x - 14 - tip.offsetWidth : x + 14;
    tip.style.left = Math.max(0, left) + 'px';
    tip.style.top = Math.max(0, Math.min(box.height - tip.offsetHeight, y - tip.offsetHeight / 2)) + 'px';
  };

  // Çizgi grafiği: dikey çizgi en yakın döneme oturur, kutu iki seriyi birlikte gösterir.
  for (const chart of document.querySelectorAll('[data-trend]')) {
    const d = JSON.parse(chart.dataset.trend);
    const svg = chart.querySelector('svg');
    const hover = svg.querySelector('.st-hover');
    const [cross, dotA, dotB] = hover.children;
    const tip = tipFor(chart);
    let index = -1;
    const xOf = (i) => d.x0 + i * d.dx;
    const yOf = (v) => d.top + d.h - (v / d.max) * d.h;
    const show = (i) => {
      index = Math.max(0, Math.min(d.pts.length - 1, i));
      const [label, views, visitors] = d.pts[index];
      const x = xOf(index);
      cross.setAttribute('x1', x);
      cross.setAttribute('x2', x);
      dotA.setAttribute('cx', x);
      dotA.setAttribute('cy', yOf(views));
      dotB.setAttribute('cx', x);
      dotB.setAttribute('cy', yOf(visitors));
      hover.removeAttribute('hidden');
      tip.replaceChildren(el('p', 'st-tip-head', label));
      for (const [key, value, name] of [['st-key-a', views, 'görüntüleme'], ['st-key-b', visitors, 'ziyaretçi']]) {
        const row = el('p', 'st-tip-row');
        row.append(el('span', 'st-key ' + key), el('strong', '', fmt.format(value)), el('span', '', name));
        tip.append(row);
      }
      const r = svg.getBoundingClientRect();
      const c = chart.getBoundingClientRect();
      const scale = r.width / d.w;
      place(chart, tip, r.left - c.left + x * scale, r.top - c.top + yOf(Math.max(views, visitors)) * scale);
    };
    const hide = () => {
      hover.setAttribute('hidden', '');
      tip.hidden = true;
      index = -1;
    };
    svg.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * d.w;
      show(d.dx ? Math.round((x - d.x0) / d.dx) : 0);
    });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focus', () => index < 0 && show(d.pts.length - 1));
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step) {
        e.preventDefault();
        show((index < 0 ? d.pts.length - 1 : index) + step);
      } else if (e.key === 'Escape') hide();
    });
  }

  // Sütunlar: her sütunun kendi alanı "başlık|değer" biçiminde data-tip taşır.
  document.addEventListener('pointermove', (e) => {
    const mark = e.target instanceof Element && e.target.closest('[data-tip]');
    for (const t of document.querySelectorAll('.st-chart:not([data-trend]) .st-tip')) if (!mark || !t.parentElement.contains(mark)) t.hidden = true;
    if (!mark) return;
    const chart = mark.closest('.st-chart');
    const tip = tipFor(chart);
    const [head, value] = mark.dataset.tip.split('|');
    const row = el('p', 'st-tip-row');
    row.append(el('strong', '', value));
    tip.replaceChildren(el('p', 'st-tip-head', head), row);
    const c = chart.getBoundingClientRect();
    place(chart, tip, e.clientX - c.left, e.clientY - c.top);
  });
})();
