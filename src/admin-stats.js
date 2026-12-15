// Yönetim paneli: /yonetim/istatistik — ziyaretler, en çok okunan yazılar, kaynaklar, robotlar.
// Veriler src/stats.js içindeki çerezsiz ölçümden gelir. Grafikler sunucuda SVG olarak çizilir;
// üzerine gelince açılan bilgi kutuları public/js/admin.js içindedir.

import { h } from './layout.js';
import { shell } from './admin.js';
import { LANGS, langNames } from './i18n.js';
import * as S from './stats.js';

const PERIODS = [
  [1, 'Bugün'],
  [7, '7 gün'],
  [30, '30 gün'],
  [90, '90 gün'],
  [365, '12 ay'],
];
const PERIOD_NAME = { 1: 'düne', 7: 'önceki 7 güne', 30: 'önceki 30 güne', 90: 'önceki 90 güne', 365: 'önceki 12 aya' };

const nf = new Intl.NumberFormat('tr-TR');
const nf1 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const num = (n) => nf.format(Math.round(n || 0));
const pct = (x) => `%${nf.format(Math.round((x || 0) * 100))}`;
const dur = (s) => {
  const t = Math.round(s || 0);
  if (!t) return '–';
  return t >= 60 ? `${Math.floor(t / 60)} dk ${String(t % 60).padStart(2, '0')} sn` : `${t} sn`;
};
const dayLabel = (day, long) =>
  new Date(day + 'T12:00:00Z').toLocaleDateString('tr-TR', long ? { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' } : { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthLabel = (ym, long) => new Date(ym + '-15T12:00:00Z').toLocaleDateString('tr-TR', { month: long ? 'long' : 'short', year: long ? 'numeric' : '2-digit', timeZone: 'UTC' });
const regionNames = new Intl.DisplayNames(['tr'], { type: 'region' });
const countryName = (code) => {
  if (!code) return 'Bilinmiyor';
  try {
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
};

const CHANNELS = { direct: 'Doğrudan', search: 'Arama motoru', ai: 'Yapay zekâ asistanı', social: 'Sosyal medya', other: 'Diğer siteler' };
const DEVICES = { desktop: 'Masaüstü', mobile: 'Telefon', tablet: 'Tablet' };

/* ------------------------------ grafik parçaları ------------------------------ */

// Eksen için yuvarlak bir üst sınır ve adım (1, 2, 5 × 10ⁿ).
function niceScale(max, ticks = 4) {
  const raw = Math.max(1, max) / ticks;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].find((m) => m * pow >= raw) * pow);
  return { step, top: step * Math.ceil(Math.max(1, max) / step) };
}

// Tablo satırlarındaki ince çubuk: taban düz, veri ucu yuvarlak.
function bar(frac, cls = '') {
  const w = Math.max(2, Math.round(Math.min(1, frac || 0) * 132));
  const d = w >= 5 ? `M0 0H${w - 4}a4 4 0 0 1 0 8H0Z` : `M0 0H${w}V8H0Z`;
  return `<svg class="st-bar ${cls}" width="132" height="8" viewBox="0 0 132 8" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
}

/**
 * Zaman içinde görüntüleme ve ziyaretçi: tek eksende iki çizgi.
 * @param {{ label: string, long: string, views: number, visitors: number }[]} points
 */
function trendChart(points, caption) {
  const W = 960;
  const H = 300;
  const left = 52;
  const right = 108;
  const top = 18;
  const bottom = 36;
  const pw = W - left - right;
  const ph = H - top - bottom;
  const { step, top: yMax } = niceScale(Math.max(...points.map((p) => p.views)));
  const n = points.length;
  const dx = n > 1 ? pw / (n - 1) : 0;
  const x = (i) => (n > 1 ? left + i * dx : left + pw / 2);
  const y = (v) => top + ph - (v / yMax) * ph;
  const line = (key) => points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join('');
  const base = top + ph;
  const area = `${line('views')}L${x(n - 1).toFixed(1)} ${base}L${x(0).toFixed(1)} ${base}Z`;

  const grid = [];
  for (let v = 0; v <= yMax; v += step) {
    grid.push(`<line class="st-grid" x1="${left}" x2="${left + pw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>
      <text class="st-tick" x="${left - 10}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${num(v)}</text>`);
  }
  const every = Math.max(1, Math.ceil(n / 8));
  const xLabels = points
    .map((p, i) => (i % every === 0 || i === n - 1) && (i === n - 1 || n - 1 - i >= every * 0.6) ? `<text class="st-tick" x="${x(i).toFixed(1)}" y="${H - 12}" text-anchor="middle">${h(p.label)}</text>` : '')
    .join('');

  // Çizgi uçlarına ad yazılır; uçlar birbirine çok yakınsa yalnızca lejant kalır.
  const last = points[n - 1];
  const apart = Math.abs(y(last.views) - y(last.visitors)) >= 16;
  const endLabels = apart
    ? `<text class="st-end" x="${(x(n - 1) + 12).toFixed(1)}" y="${(y(last.views) + 4).toFixed(1)}">Görüntüleme</text>
       <text class="st-end" x="${(x(n - 1) + 12).toFixed(1)}" y="${(y(last.visitors) + 4).toFixed(1)}">Ziyaretçi</text>`
    : '';

  const data = { x0: n > 1 ? left : left + pw / 2, dx, top, h: ph, max: yMax, w: W, pts: points.map((p) => [p.long, p.views, p.visitors]) };
  return `<div class="st-chart" data-trend="${h(JSON.stringify(data))}">
    <ul class="st-legend"><li><span class="st-key st-key-a"></span>Sayfa görüntüleme</li><li><span class="st-key st-key-b"></span>Ziyaretçi</li></ul>
    <div class="st-scroll"><svg class="st-svg" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${h(caption)}. Ok tuşlarıyla noktalar arasında gezilir; aynı veriler grafiğin altındaki tabloda da var.">
      ${grid.join('')}
      ${xLabels}
      <path class="st-area" d="${area}"/>
      <path class="st-line st-line-a" d="${line('views')}"/>
      <path class="st-line st-line-b" d="${line('visitors')}"/>
      <circle class="st-dot st-dot-a" cx="${x(n - 1).toFixed(1)}" cy="${y(last.views).toFixed(1)}" r="4.5"/>
      <circle class="st-dot st-dot-b" cx="${x(n - 1).toFixed(1)}" cy="${y(last.visitors).toFixed(1)}" r="4.5"/>
      ${endLabels}
      <g class="st-hover" hidden><line class="st-cross" y1="${top}" y2="${base}"/><circle class="st-dot st-dot-a" r="4.5"/><circle class="st-dot st-dot-b" r="4.5"/></g>
    </svg></div>
    <details class="st-table"><summary>Tablo olarak göster</summary>
      <table><thead><tr><th scope="col">Dönem</th><th scope="col" class="st-num">Sayfa görüntüleme</th><th scope="col" class="st-num">Ziyaretçi</th></tr></thead>
      <tbody>${points.map((p) => `<tr><th scope="row">${h(p.long)}</th><td class="st-num">${num(p.views)}</td><td class="st-num">${num(p.visitors)}</td></tr>`).join('')}</tbody></table>
    </details>
  </div>`;
}

/** Günün saatlerine göre görüntüleme: 24 sütun, tek seri. */
function hourChart(rows) {
  const byHour = new Map(rows.map((r) => [r.key, r.n]));
  const vals = Array.from({ length: 24 }, (_, i) => byHour.get(i) || 0);
  const W = 960;
  const H = 190;
  const left = 52;
  const top = 22;
  const bottom = 30;
  const pw = W - left - 16;
  const ph = H - top - bottom;
  const { step, top: yMax } = niceScale(Math.max(...vals), 2);
  const slot = pw / 24;
  const bw = 22;
  const base = top + ph;
  const peak = vals.indexOf(Math.max(...vals));
  const grid = [];
  for (let v = 0; v <= yMax; v += step) {
    const gy = (base - (v / yMax) * ph).toFixed(1);
    grid.push(`<line class="st-grid" x1="${left}" x2="${left + pw}" y1="${gy}" y2="${gy}"/><text class="st-tick" x="${left - 10}" y="${Number(gy) + 4}" text-anchor="end">${num(v)}</text>`);
  }
  const hh = (i) => `${String(i).padStart(2, '0')}:00`;
  const cols = vals
    .map((v, i) => {
      const bh = (v / yMax) * ph;
      const bx = left + i * slot + (slot - bw) / 2;
      const r = Math.min(4, bh);
      const shape = v ? `<path class="st-col" d="M${bx.toFixed(1)} ${base}V${(base - bh + r).toFixed(1)}a${r} ${r} 0 0 1 ${r} -${r}h${bw - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}V${base}Z"/>` : '';
      const label = i === peak && v ? `<text class="st-val" x="${(bx + bw / 2).toFixed(1)}" y="${(base - bh - 6).toFixed(1)}" text-anchor="middle">${num(v)}</text>` : '';
      const tick = i % 3 === 0 ? `<text class="st-tick" x="${(bx + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${hh(i)}</text>` : '';
      // Sütunun bütün yüksekliği ve aralığı üzerine gelinebilir alandır.
      return `${shape}${label}${tick}<rect class="st-hit" x="${(left + i * slot).toFixed(1)}" y="${top}" width="${slot.toFixed(1)}" height="${ph}" data-tip="${hh(i)}–${hh((i + 1) % 24)}|${num(v)} görüntüleme"/>`;
    })
    .join('');
  return `<div class="st-chart">
    <div class="st-scroll"><svg class="st-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Günün saatlerine göre sayfa görüntüleme. Aynı veriler grafiğin altındaki tabloda da var.">${grid.join('')}${cols}</svg></div>
    <details class="st-table"><summary>Tablo olarak göster</summary>
      <table><thead><tr><th scope="col">Saat</th><th scope="col" class="st-num">Sayfa görüntüleme</th></tr></thead>
      <tbody>${vals.map((v, i) => `<tr><th scope="row">${hh(i)}–${hh((i + 1) % 24)}</th><td class="st-num">${num(v)}</td></tr>`).join('')}</tbody></table>
    </details>
  </div>`;
}

/* ------------------------------ kartlar ------------------------------ */

const card = (title, body, { note, wide } = {}) =>
  `<section class="st-card${wide ? ' st-wide' : ''}"><h2>${h(title)}</h2>${note ? `<p class="st-note">${note}</p>` : ''}${body}</section>`;
const empty = '<p class="empty">Bu dönemde kayıt yok.</p>';

/** Sıralı çubuklu liste: [{ label (HTML), n, extra? }] */
function ranked(rows, { unit = 'Görüntüleme', nameHead = '', extraHead, share = true, cls = '' } = {}) {
  if (!rows.length) return empty;
  const max = Math.max(...rows.map((r) => r.n));
  const total = rows.reduce((a, r) => a + r.n, 0);
  return `<table class="st-rank"><thead><tr><th scope="col">${h(nameHead)}</th>${extraHead ? `<th scope="col">${h(extraHead)}</th>` : ''}<th scope="col" class="st-num" colspan="2">${h(unit)}</th>${share ? '<th scope="col" class="st-num">Pay</th>' : ''}</tr></thead>
    <tbody>${rows
      .map(
        (r) => `<tr><th scope="row">${r.label}</th>${extraHead ? `<td class="muted">${r.extra || ''}</td>` : ''}<td class="st-barcell">${bar(r.n / max, cls)}</td><td class="st-num">${num(r.n)}</td>${share ? `<td class="st-num muted">${pct(r.n / total)}</td>` : ''}</tr>`,
      )
      .join('')}</tbody></table>`;
}

function pageTable(rows, { reading }) {
  if (!rows.length) return empty;
  const max = rows[0].views;
  return `<div class="st-scroll"><table class="st-rank st-pages"><thead><tr><th scope="col" class="st-num">#</th><th scope="col">Sayfa</th><th scope="col" class="st-num" colspan="2">Görüntüleme</th><th scope="col" class="st-num">Ziyaretçi</th><th scope="col" class="st-num">Ort. süre</th>${
    reading ? '<th scope="col" class="st-num">Sonuna kadar okuyan</th>' : ''
  }</tr></thead>
    <tbody>${rows
      .map((r, i) => {
        const page = S.describePage(r.path);
        return `<tr><td class="st-num muted">${i + 1}</td>
          <th scope="row"><a href="${h(r.path)}" target="_blank" rel="noopener">${h(page?.title || r.path)}</a> <span class="lang-tag">${h(r.lang.toUpperCase())}</span><br><span class="st-path">${h(r.path)}</span></th>
          <td class="st-barcell">${bar(r.views / max)}</td><td class="st-num">${num(r.views)}</td><td class="st-num">${num(r.visitors)}</td><td class="st-num">${dur(r.avgSeconds)}</td>${
            reading ? `<td class="st-num">${r.readRate == null ? '–' : pct(r.readRate)}</td>` : ''
          }</tr>`;
      })
      .join('')}</tbody></table></div>`;
}

// Öncekine göre değişim: yön işaretiyle birlikte yazılır (yalnızca renge bırakılmaz).
function delta(cur, prev, name) {
  if (!prev) return `<p class="st-delta muted">${h(name)} göre: karşılaştırılacak veri yok</p>`;
  const change = (cur - prev) / prev;
  const dir = Math.abs(change) < 0.005 ? 'flat' : change > 0 ? 'up' : 'down';
  const sign = { up: '▲', down: '▼', flat: '●' }[dir];
  const word = { up: 'artış', down: 'azalış', flat: 'değişim yok' }[dir];
  return `<p class="st-delta"><span class="st-delta-${dir}"><span aria-hidden="true">${sign}</span> ${dir === 'flat' ? '' : pct(Math.abs(change)) + ' '}${word}</span> <span class="muted">${h(name)} göre</span></p>`;
}

const tile = (label, value, sub = '') => `<div class="st-tile"><p class="st-tile-label">${h(label)}</p><p class="st-tile-value">${value}</p>${sub}</div>`;

/* ------------------------------ sayfa ------------------------------ */

export function statsPage(session, query) {
  const d = PERIODS.some(([k]) => String(k) === query.get('d')) ? Number(query.get('d')) : 30;
  const lang = LANGS.includes(query.get('dil')) ? query.get('dil') : null;
  const to = S.today();
  const from = S.addDays(to, -(d - 1));
  const prevTo = S.addDays(from, -1);
  const prevFrom = S.addDays(prevTo, -(d - 1));
  const link = (dd, ll) => `/yonetim/istatistik?d=${dd}${ll ? `&dil=${ll}` : ''}`;

  const filters = `<div class="st-filters">
    <nav class="admin-tabs" aria-label="Dönem">${PERIODS.map(([k, label]) => `<a href="${link(k, lang)}"${k === d ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
    <nav class="admin-tabs" aria-label="Site dili">${[[null, 'Tüm diller'], ...LANGS.map((l) => [l, langNames[l]])]
      .map(([k, label]) => `<a href="${link(d, k)}"${k === lang ? ' aria-current="page"' : ''}>${h(label)}</a>`)
      .join('')}</nav>
  </div>`;

  const since = S.firstDay();
  const cur = S.totals(from, to, lang);
  const prev = S.totals(prevFrom, prevTo, lang);
  const vs = PERIOD_NAME[d];
  const bookings = S.counter('randevu', from, to);
  const messages = S.counter('mesaj', from, to);
  const bookingVisitors = S.kindVisitors('booking', from, to, lang);
  const live = S.liveVisitors(5);

  const tiles = `<div class="st-tiles">
    ${tile('Sayfa görüntüleme', num(cur.views), delta(cur.views, prev.views, vs))}
    ${tile('Ziyaretçi', num(cur.visitors), delta(cur.visitors, prev.visitors, vs))}
    ${tile('Ziyaretçi başına sayfa', cur.visitors ? nf1.format(cur.views / cur.visitors) : '–', '<p class="st-delta muted">bir ziyaretçinin açtığı ortalama sayfa</p>')}
    ${tile('Ortalama okuma süresi', dur(cur.avgSeconds), '<p class="st-delta muted">makale, mevzuat ve kanun maddesi sayfalarında</p>')}
    ${tile('Randevu talebi', num(bookings), `<p class="st-delta muted">${bookingVisitors ? `randevu sayfasını ${num(bookingVisitors)} ziyaretçi açtı` : 'randevu sayfası bu dönemde açılmadı'}${lang ? ' · talepler tüm dillerden' : ''}</p>`)}
    ${tile('İletişim mesajı', num(messages), `<p class="st-delta muted">iletişim formundan gelen${lang ? ' · tüm dillerden' : ''}</p>`)}
  </div>`;

  // Zaman dilimleri: bugün için saatler, 12 ay için aylar, diğerlerinde günler.
  let points;
  if (d === 1) {
    const rows = new Map(S.series(from, to, lang, 'hour').map((r) => [r.key, r]));
    points = Array.from({ length: S.localParts().hour + 1 }, (_, i) => {
      const hh = `${String(i).padStart(2, '0')}:00`;
      return { label: hh, long: `Bugün ${hh}`, views: rows.get(i)?.views || 0, visitors: rows.get(i)?.visitors || 0 };
    });
  } else if (d === 365) {
    const rows = new Map(S.series(from, to, lang, 'month').map((r) => [r.key, r]));
    points = [];
    for (let m = new Date(from.slice(0, 7) + '-15T12:00:00Z'); m.toISOString().slice(0, 7) <= to.slice(0, 7); m.setUTCMonth(m.getUTCMonth() + 1)) {
      const ym = m.toISOString().slice(0, 7);
      points.push({ label: monthLabel(ym), long: monthLabel(ym, true), views: rows.get(ym)?.views || 0, visitors: rows.get(ym)?.visitors || 0 });
    }
  } else {
    const rows = new Map(S.series(from, to, lang, 'day').map((r) => [r.key, r]));
    points = Array.from({ length: d }, (_, i) => {
      const day = S.addDays(from, i);
      return { label: dayLabel(day), long: dayLabel(day, true), views: rows.get(day)?.views || 0, visitors: rows.get(day)?.visitors || 0 };
    });
  }
  const trendTitle = d === 1 ? 'Bugün saat saat' : d === 365 ? 'Aylara göre ziyaretler' : 'Günlere göre ziyaretler';

  const src = S.sources(from, to, lang);
  const langs = lang ? [] : S.breakdown('lang', from, to, null);

  const botRows = S.bots(from, to);

  const body = !since
    ? `<p class="form-warn">Henüz ölçülmüş bir ziyaret yok. Sayım, bu sürüm yayına alındıktan sonraki ziyaretlerle başlar; geçmişe dönük veri yoktur. Yönetim paneline giriş yapılan tarayıcıdan yapılan ziyaretler sayılmaz.</p>`
    : `${tiles}
    ${card(trendTitle, trendChart(points, `${trendTitle}: sayfa görüntüleme ve ziyaretçi sayısı`), { wide: true })}
    ${card('En çok okunan makaleler', pageTable(S.topPages(from, to, lang, ['makale'], 15), { reading: true }), {
      wide: true,
      note: '“Sonuna kadar okuyan”: yazının en az %90’ını görenlerin, süresi ölçülebilen görüntülemelere oranı.',
    })}
    ${card('En çok okunan mevzuat yazıları ve kanun maddeleri', pageTable(S.topPages(from, to, lang, ['mevzuat', 'madde', 'kanun'], 15), { reading: true }), { wide: true })}
    ${card('Diğer sayfalar', pageTable(S.topPages(from, to, lang, ['home', 'about', 'areas', 'alan', 'crossborder', 'blog', 'makaleler', 'contact', 'booking', 'imprint', 'privacy', 'cookies'], 12), { reading: false }), { wide: true })}
    <div class="st-grid2">
      ${card('Ziyaretçiler nereden geliyor', ranked(src.channels.map((r) => ({ label: h(CHANNELS[r.key] || r.key), n: r.n })), { unit: 'Geliş', nameHead: 'Kanal' }), {
        note: 'Siteye dışarıdan gelişler. “Doğrudan”: adres yazarak, yer iminden veya kaynağını bildirmeyen uygulamalardan.',
      })}
      ${card('Kaynak siteler', ranked(src.refs.map((r) => ({ label: h(r.key), n: r.n, extra: h(CHANNELS[r.source] || '') })), { unit: 'Geliş', nameHead: 'Kaynak', extraHead: 'Tür', share: false }))}
      ${card('Ziyaretin başladığı sayfalar', ranked(S.entryPages(from, to, lang, 10).map((r) => ({ label: `<a href="${h(r.path)}" target="_blank" rel="noopener">${h(S.describePage(r.path)?.title || r.path)}</a> <span class="lang-tag">${h(r.lang.toUpperCase())}</span>`, n: r.n })), { unit: 'Geliş', nameHead: 'Sayfa', share: false }))}
      ${card('Ülkeler', ranked(S.breakdown('country', from, to, lang, 10).map((r) => ({ label: h(countryName(r.key)), n: r.n })), { nameHead: 'Ülke' }), {
        note: 'Ülke bilgisi Cloudflare’in ilettiği başlıktan alınır; IP adresi kaydedilmez.',
      })}
      ${lang ? '' : card('Site dilleri', ranked(langs.map((r) => ({ label: h(langNames[r.key] || r.key), n: r.n })), { nameHead: 'Dil' }))}
      ${card('Cihazlar', ranked(S.breakdown('device', from, to, lang).map((r) => ({ label: h(DEVICES[r.key] || r.key), n: r.n })), { nameHead: 'Cihaz' }))}
      ${card('Tarayıcılar', ranked(S.breakdown('browser', from, to, lang).map((r) => ({ label: h(r.key), n: r.n })), { nameHead: 'Tarayıcı' }))}
    </div>
    ${d === 1 ? '' : card('Günün saatlerine göre', hourChart(S.breakdown('hour', from, to, lang, 24)), { wide: true, note: `Saatler ${h(S.TZ)} saat dilimine göredir.` })}`;

  const botCard = card(
    'Robotlar ve otomatik istemciler',
    botRows.length ? ranked(botRows.map((r) => ({ label: h(r.name), n: r.n, extra: h(S.BOT_KINDS[S.botKind(r.name)]) })), { unit: 'Sayfa isteği', nameHead: 'Robot', extraHead: 'Tür', cls: 'st-bar-muted' }) : empty,
    {
      wide: true,
      note: 'Sunucuya ulaşan sayfa istekleri (statik dosyalar hariç, tüm diller). Cloudflare önbelleğinden karşılanan istekler burada görünmez. Robotlar yukarıdaki ziyaret sayılarına dâhil değildir.',
    },
  );

  return shell(
    'İstatistik',
    `<div class="admin-title admin-title-row"><div><h1>İstatistik</h1>
      <p class="muted">${h(dayLabel(from, true))} – ${h(dayLabel(to, true))}${since ? ` · Ölçüm başlangıcı: ${h(dayLabel(since, true))}` : ''}</p></div>
      <p class="st-live"><span class="st-live-dot${live ? ' on' : ''}" aria-hidden="true"></span>Son 5 dakikada <strong>${num(live)}</strong> ziyaretçi</p></div>
    ${filters}
    <div class="st">
    ${body}
    ${botCard}
    <details class="st-about"><summary>Bu sayılar nasıl toplanıyor?</summary>
      <ul>
        <li>Ziyaretler sitenin kendi sunucusunda ölçülür; çerez kullanılmaz, IP adresi kaydedilmez ve veri hiçbir dış hizmete gönderilmez.</li>
        <li>Sayım, sayfadaki küçük bir betikle yapılır. Betik çalıştırmayan robotlar sayılmaz; bu yüzden rakamlar Cloudflare panelindeki istek sayılarından çok daha düşüktür.</li>
        <li><strong>Ziyaretçi</strong>, bir gün içindeki tekil tarayıcıdır. Aynı kişi başka bir gün geldiğinde yeniden sayılır.</li>
        <li>Tarayıcısı “izlenmek istemiyorum” sinyali (Do Not Track / Global Privacy Control) gönderenler ve yönetim paneline giriş yapılan tarayıcılar sayılmaz.</li>
        <li>Okuma süresi, sayfanın ekranda görünür kaldığı süredir. Kayıtlar ${S.RETENTION_DAYS} gün sonra silinir.</li>
        <li>Arama motorunda hangi sorgularla bulunduğunuzu bu panel göstermez; bunun için Google Search Console gerekir.</li>
      </ul>
    </details>
    </div>`,
    session,
  );
}
