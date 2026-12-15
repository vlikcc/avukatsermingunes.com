// Ziyaret ölçümü: sitenin kendi sunucusunda, çerez ve tarayıcı depolaması olmadan.
//
// - Sayfa görüntülemeleri tarayıcıdaki küçük bir bildirimle gelir (public/js/site.js → /api/olcum).
//   Betik çalıştırmayan robotlar bu yüzden sayılmaz; Cloudflare önbelleğinden karşılanan
//   sayfalar da sayılır.
// - IP adresi kaydedilmez. Tekil ziyaretçi sayısı için IP + tarayıcı türünden, her gün değişen
//   rastgele bir anahtarla karma değer üretilir; anahtar ertesi gün silinir.
// - Robot istekleri yalnızca robotun adına göre günlük toplam olarak tutulur.

import crypto from 'node:crypto';
import config from '../site.config.js';
import { db, getSetting, setSetting } from './db.js';
import { LANGS, paths } from './i18n.js';
import { findPost } from './blog.js';
import { findArea } from './content/areas.js';
import { KANUNLAR, maddeList, kanunUrl, maddeFromPath, maddeTitle } from './kanunlar.js';

export const TZ = config.booking.timezone;
export const RETENTION_DAYS = config.stats?.retentionDays ?? 400;

db.exec(`
  CREATE TABLE IF NOT EXISTS pageviews (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    vid      TEXT,                       -- tarayıcının bu görüntüleme için ürettiği geçici kimlik (süre/kaydırma güncellemesi için)
    ts       TEXT NOT NULL,              -- UTC ISO
    day      TEXT NOT NULL,              -- YYYY-MM-DD (TZ'ye göre)
    hour     INTEGER NOT NULL,           -- 0-23 (TZ'ye göre)
    path     TEXT NOT NULL,
    lang     TEXT NOT NULL,
    kind     TEXT NOT NULL,              -- makale | mevzuat | madde | kanun | alan | home | booking ...
    source   TEXT NOT NULL,              -- internal | direct | search | ai | social | other
    ref      TEXT,                       -- siteye getiren kaynağın adı (yalnızca site dışından gelişlerde)
    country  TEXT,
    device   TEXT,
    browser  TEXT,
    visitor  TEXT NOT NULL,              -- günlük değişen anahtarla üretilmiş karma değer
    seconds  INTEGER NOT NULL DEFAULT 0, -- sayfanın görünür kaldığı süre
    scroll   INTEGER NOT NULL DEFAULT 0  -- yazının (yoksa sayfanın) yüzde kaçı görüldü
  );
  CREATE INDEX IF NOT EXISTS pv_day ON pageviews(day);
  CREATE INDEX IF NOT EXISTS pv_vid ON pageviews(vid);

  -- Günlük sayaçlar: robot istekleri (bot:Ad), randevu talepleri, mesajlar.
  CREATE TABLE IF NOT EXISTS stat_counts (
    day  TEXT NOT NULL,
    name TEXT NOT NULL,
    n    INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, name)
  );
`);

/* ------------------------------ zaman ------------------------------ */

const partsFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });

/** Verilen anın site saat dilimindeki günü ve saati. */
export function localParts(date = new Date()) {
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
export const today = () => localParts().day;
export const addDays = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86400_000).toISOString().slice(0, 10);

/* ------------------------------ sayfalar ------------------------------ */

const STATIC_TITLES = {
  home: 'Ana sayfa',
  about: 'Hakkımda',
  areas: 'Çalışma alanları',
  crossborder: 'Türkiye–Almanya',
  blog: 'Hukuki yayınlar',
  makaleler: 'Makaleler (liste)',
  mevzuat: 'Mevzuat (liste)',
  contact: 'İletişim',
  booking: 'Randevu',
  imprint: 'Yasal bilgiler',
  privacy: 'Gizlilik',
  cookies: 'Çerez politikası',
};
const staticPages = new Map();
for (const [kind, title] of Object.entries(STATIC_TITLES)) {
  for (const lang of LANGS) staticPages.set(paths[kind][lang], { kind, lang, title });
}

/** Sunucunun yaptığı gibi sondaki / işaretini atar (dil ana sayfaları hariç). */
export function normalizePath(pathname) {
  const p = String(pathname || '');
  if (p.length > 1 && p.endsWith('/') && !staticPages.has(p)) return p.slice(0, -1);
  return p;
}

/**
 * Yolun sitedeki hangi sayfaya ait olduğunu bulur; böyle bir sayfa yoksa null.
 * Ölçüme yalnızca gerçekten var olan sayfalar yazılır.
 */
export function describePage(pathname) {
  const fixed = staticPages.get(pathname);
  if (fixed) return fixed;
  const madde = maddeFromPath(pathname);
  if (madde) return { kind: 'madde', lang: 'tr', title: maddeTitle(madde) };
  for (const K of Object.values(KANUNLAR)) {
    if (pathname === kanunUrl(K.key) && maddeList(K.key).length) return { kind: 'kanun', lang: 'tr', title: `${K.ad} (madde dizini)` };
  }
  for (const lang of LANGS) {
    const area = pathname.startsWith(paths.areas[lang] + '/') && findArea(lang, pathname.slice(paths.areas[lang].length + 1));
    if (area) return { kind: 'alan', lang, title: area.title[lang] };
    const law = pathname.startsWith(paths.mevzuat[lang] + '/') && findPost(lang, pathname.slice(paths.mevzuat[lang].length + 1), 'mevzuat');
    if (law) return { kind: 'mevzuat', lang, title: law.title };
    const post = pathname.startsWith(paths.blog[lang] + '/') && findPost(lang, pathname.slice(paths.blog[lang].length + 1));
    if (post) return { kind: 'makale', lang, title: post.title };
  }
  return null;
}

/* ------------------------------ tarayıcı ve robot tanıma ------------------------------ */

// [desen, görünen ad, tür]  tür: ai | search | seo | preview | other
const KNOWN_BOTS = [
  [/OAI-SearchBot/i, 'OAI-SearchBot (ChatGPT arama)', 'ai'],
  [/ChatGPT-User/i, 'ChatGPT-User', 'ai'],
  [/GPTBot/i, 'GPTBot (OpenAI)', 'ai'],
  [/Perplexity-User/i, 'Perplexity-User', 'ai'],
  [/PerplexityBot/i, 'PerplexityBot', 'ai'],
  [/Claude-(?:User|SearchBot)/i, 'Claude (kullanıcı/arama)', 'ai'],
  [/ClaudeBot|anthropic-ai/i, 'ClaudeBot (Anthropic)', 'ai'],
  [/meta-external(?:agent|fetcher)/i, 'Meta-ExternalAgent', 'ai'],
  [/Bytespider/i, 'Bytespider (TikTok)', 'ai'],
  [/Amazonbot/i, 'Amazonbot', 'ai'],
  [/CCBot/i, 'CCBot (Common Crawl)', 'ai'],
  [/DuckAssistBot/i, 'DuckAssistBot', 'ai'],
  [/MistralAI-User/i, 'MistralAI-User', 'ai'],
  [/cohere-ai/i, 'cohere-ai', 'ai'],
  [/Diffbot/i, 'Diffbot', 'ai'],
  [/YouBot/i, 'YouBot', 'ai'],
  [/Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|AdsBot-Google/i, 'Googlebot', 'search'],
  [/bingbot|BingPreview/i, 'Bingbot', 'search'],
  [/Yandex(?:Bot|Images|Mobile)/i, 'YandexBot', 'search'],
  [/DuckDuckBot/i, 'DuckDuckBot', 'search'],
  [/Applebot/i, 'Applebot', 'search'],
  [/Baiduspider/i, 'Baiduspider', 'search'],
  [/PetalBot/i, 'PetalBot', 'search'],
  [/SeznamBot/i, 'SeznamBot', 'search'],
  [/AhrefsBot/i, 'AhrefsBot', 'seo'],
  [/SemrushBot/i, 'SemrushBot', 'seo'],
  [/MJ12bot/i, 'MJ12bot', 'seo'],
  [/DotBot/i, 'DotBot', 'seo'],
  [/DataForSeoBot/i, 'DataForSeoBot', 'seo'],
  [/facebookexternalhit|Facebot/i, 'Facebook önizleme', 'preview'],
  [/Twitterbot/i, 'X/Twitter önizleme', 'preview'],
  [/LinkedInBot/i, 'LinkedIn önizleme', 'preview'],
  [/WhatsApp/i, 'WhatsApp önizleme', 'preview'],
  [/TelegramBot/i, 'Telegram önizleme', 'preview'],
  [/Slackbot|Discordbot/i, 'Slack/Discord önizleme', 'preview'],
  [/HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium/i, 'Başsız tarayıcı', 'other'],
];
export const BOT_KINDS = { ai: 'Yapay zekâ', search: 'Arama motoru', seo: 'SEO aracı', preview: 'Bağlantı önizleme', other: 'Diğer' };
const UNKNOWN_CLIENT = 'Kimliği belirsiz istemci';
export const botKind = (name) => KNOWN_BOTS.find((b) => b[1] === name)?.[2] || 'other';

/** Kullanıcı aracısı bir robota aitse adını, tarayıcıya benziyorsa null döner. */
export function botName(ua) {
  const s = String(ua || '');
  for (const [re, name] of KNOWN_BOTS) if (re.test(s)) return name;
  // Adında bot/crawler/spider geçen diğer robotlar (ör. "Epochal-Search", "SomeBot/1.0").
  const token = s.match(/[A-Za-z][\w.-]{0,30}(?:bot|crawler|spider)[\w.-]{0,10}/i)?.[0];
  if (token && !/^cubot/i.test(token)) return token.slice(0, 40);
  if (!/^Mozilla\//.test(s)) {
    // Tarayıcı kimliği taşımayan istemciler: curl, python-requests, Go-http-client, boş kimlik...
    const named = s.match(/^[A-Za-z][\w.-]{2,30}(?=[/ ]|$)/)?.[0];
    return named && /search|fetch|scan|monitor|check|index/i.test(named) ? named : UNKNOWN_CLIENT;
  }
  const compat = s.match(/compatible;\s*([A-Za-z][\w.-]{2,30})/)?.[1];
  if (compat && !/^MSIE$/i.test(compat)) return compat;
  return null;
}

function deviceOf(ua) {
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobi)/i.test(ua)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return 'mobile';
  return 'desktop';
}

function browserOf(ua) {
  if (/Edg(?:e|A|iOS)?\//.test(ua)) return 'Edge';
  if (/OPR\/|Opera/.test(ua)) return 'Opera';
  if (/SamsungBrowser\//.test(ua)) return 'Samsung Internet';
  if (/YaBrowser\//.test(ua)) return 'Yandex';
  if (/Firefox\/|FxiOS\//.test(ua)) return 'Firefox';
  if (/Chrome\/|CriOS\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Diğer';
}

/* ------------------------------ kaynak ------------------------------ */

const hostRe = (list) => new RegExp(`(?:^|\\.)(?:${list})$`, 'i');
const AI_HOSTS = hostRe('chatgpt\\.com|openai\\.com|perplexity\\.ai|gemini\\.google\\.com|bard\\.google\\.com|notebooklm\\.google\\.com|copilot\\.microsoft\\.com|claude\\.ai|you\\.com|phind\\.com|deepseek\\.com|grok\\.com|poe\\.com|mistral\\.ai|meta\\.ai');
const SEARCH_HOSTS = hostRe('google\\.[a-z.]{2,6}|bing\\.com|duckduckgo\\.com|yandex\\.[a-z.]{2,6}|yahoo\\.[a-z.]{2,6}|ecosia\\.org|startpage\\.com|brave\\.com|baidu\\.com|qwant\\.com|kagi\\.com|naver\\.com|seznam\\.cz|googlequicksearchbox');
const SOCIAL_HOSTS = hostRe('facebook\\.com|fb\\.com|instagram\\.com|t\\.co|twitter\\.com|x\\.com|linkedin\\.com|lnkd\\.in|youtube\\.com|youtu\\.be|tiktok\\.com|pinterest\\.[a-z.]{2,6}|reddit\\.com|whatsapp\\.com|wa\\.me|t\\.me|telegram\\.org|threads\\.net|threads\\.com|xing\\.com');
const BRANDS = [
  [/(?:^|\.)google\.|googlequicksearchbox/i, 'Google'],
  [/(?:^|\.)bing\.com$/i, 'Bing'],
  [/(?:^|\.)duckduckgo\.com$/i, 'DuckDuckGo'],
  [/(?:^|\.)yandex\./i, 'Yandex'],
  [/(?:^|\.)yahoo\./i, 'Yahoo'],
  [/(?:^|\.)(?:chatgpt\.com|openai\.com)$/i, 'ChatGPT'],
  [/(?:^|\.)perplexity\.ai$/i, 'Perplexity'],
  [/(?:^|\.)copilot\.microsoft\.com$/i, 'Microsoft Copilot'],
  [/(?:^|\.)claude\.ai$/i, 'Claude'],
  [/(?:^|\.)(?:facebook|fb)\.com$/i, 'Facebook'],
  [/(?:^|\.)instagram\.com$/i, 'Instagram'],
  [/(?:^|\.)(?:t\.co|twitter\.com|x\.com)$/i, 'X (Twitter)'],
  [/(?:^|\.)(?:linkedin\.com|lnkd\.in)$/i, 'LinkedIn'],
  [/(?:^|\.)(?:youtube\.com|youtu\.be)$/i, 'YouTube'],
  [/(?:^|\.)(?:whatsapp\.com|wa\.me)$/i, 'WhatsApp'],
];

/** Yönlendiren adres (veya utm_source) → { source, ref }. Site içi geçişlerde source 'internal'. */
export function classifySource(referrer, utm, ownHost) {
  let host = '';
  try {
    const u = new URL(String(referrer || ''));
    host = (u.hostname || u.pathname || '').toLowerCase();
  } catch {
    // boş veya geçersiz yönlendiren
  }
  host = host.replace(/^(?:www|m|l|lm|mobile)\./, '');
  const own = String(ownHost || '').toLowerCase().replace(/^www\./, '').replace(/:\d+$/, '');
  if (host && host === own) return { source: 'internal', ref: null };
  // Yönlendiren bilgisi olmayan gelişlerde (uygulamalar, ChatGPT bağlantıları) utm_source kullanılır.
  if (!host && /^[a-z0-9][a-z0-9.-]{1,40}$/i.test(String(utm || ''))) host = String(utm).toLowerCase();
  if (!host) return { source: 'direct', ref: null };
  // Gemini google.com alan adında olduğu için yapay zekâ listesi arama motorlarından önce denenir.
  const source = AI_HOSTS.test(host) ? 'ai' : SEARCH_HOSTS.test(host) ? 'search' : SOCIAL_HOSTS.test(host) ? 'social' : 'other';
  const ref = (source === 'ai' && /google\.com$/.test(host) ? 'Gemini' : BRANDS.find(([re]) => re.test(host))?.[1]) || host.slice(0, 60);
  return { source, ref };
}

/* ------------------------------ kayıt ------------------------------ */

let salt = null;
/** Günün karma anahtarı; gün değişince eskisinin üzerine yazılır. */
function dailySalt(day) {
  if (salt?.day === day) return salt.value;
  const stored = getSetting('stat_salt');
  if (stored?.startsWith(day + ':')) {
    salt = { day, value: stored.slice(day.length + 1) };
  } else {
    salt = { day, value: crypto.randomBytes(24).toString('hex') };
    setSetting('stat_salt', `${day}:${salt.value}`);
  }
  return salt.value;
}

const insertView = db.prepare(
  `INSERT INTO pageviews (vid, ts, day, hour, path, lang, kind, source, ref, country, device, browser, visitor)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);

/**
 * Bir sayfa görüntülemesini kaydeder. Sayfa sitede yoksa veya istek bir robottan geliyorsa kaydetmez.
 * @returns {boolean} kaydedildiyse true
 */
export function recordView({ vid, pathname, referrer, utm, ua, ip, country, host }) {
  const path = normalizePath(pathname);
  const page = describePage(path);
  if (!page || botName(ua)) return false;
  const now = new Date();
  const { day, hour } = localParts(now);
  const visitor = crypto.createHash('sha256').update(`${dailySalt(day)}|${ip}|${ua}`).digest('hex').slice(0, 16);
  const { source, ref } = classifySource(referrer, utm, host);
  insertView.run(
    /^[a-f0-9]{16}$/.test(vid || '') ? vid : null,
    now.toISOString(),
    day,
    hour,
    path,
    page.lang,
    page.kind,
    source,
    ref,
    /^[A-Z]{2}$/.test(country || '') && country !== 'XX' ? country : null,
    deviceOf(ua),
    browserOf(ua),
    visitor,
  );
  return true;
}

const updateEngagement = db.prepare('UPDATE pageviews SET seconds = MAX(seconds, ?), scroll = MAX(scroll, ?) WHERE vid = ? AND ts >= ?');

/** Görüntülemenin süresini ve kaydırma oranını günceller (sayfa gizlenince tarayıcı bildirir). */
export function recordEngagement(vid, seconds, scroll) {
  if (!/^[a-f0-9]{16}$/.test(vid || '')) return;
  const s = Math.min(1800, Math.max(0, Math.round(Number(seconds)) || 0));
  const d = Math.min(100, Math.max(0, Math.round(Number(scroll)) || 0));
  updateEngagement.run(s, d, vid, new Date(Date.now() - 6 * 3600_000).toISOString());
}

const bump = db.prepare('INSERT INTO stat_counts (day, name, n) VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET n = n + 1');
const botNamesToday = { day: '', names: new Set() };

/** Günlük sayacı bir artırır (ör. 'randevu', 'mesaj'). */
export const count = (name) => bump.run(today(), name);

/** Bir robotun sayfa isteğini sayar. Günde en çok 150 farklı ad tutulur; fazlası "Diğer robotlar"a yazılır. */
export function countBot(name) {
  const day = today();
  if (botNamesToday.day !== day) {
    botNamesToday.day = day;
    botNamesToday.names = new Set(db.prepare("SELECT name FROM stat_counts WHERE day = ? AND name LIKE 'bot:%'").all(day).map((r) => r.name.slice(4)));
  }
  const key = botNamesToday.names.has(name) || botNamesToday.names.size < 150 ? name : 'Diğer robotlar';
  botNamesToday.names.add(key);
  bump.run(day, 'bot:' + key);
}

/** Saklama süresi dolan ölçüm kayıtlarını siler. */
export function purgeStats() {
  const cutoff = addDays(today(), -RETENTION_DAYS);
  db.prepare('DELETE FROM pageviews WHERE day < ?').run(cutoff);
  db.prepare('DELETE FROM stat_counts WHERE day < ?').run(cutoff);
}

/* ------------------------------ sorgular ------------------------------ */

const scope = (lang, extra = '') => ({
  where: `day BETWEEN ? AND ?${lang ? ' AND lang = ?' : ''}${extra ? ` AND ${extra}` : ''}`,
  args: (from, to) => (lang ? [from, to, lang] : [from, to]),
});

// Okuma süresi ve okuma oranı yalnızca süre bildirimi gelmiş görüntülemelerden hesaplanır.
const ENGAGED = 'seconds > 0';
export const READ_KINDS = ['makale', 'mevzuat', 'madde'];
const inList = (list) => list.map((k) => `'${k}'`).join(',');

export function totals(from, to, lang) {
  const s = scope(lang);
  const r = db
    .prepare(
      `SELECT COUNT(*) views, COUNT(DISTINCT visitor) visitors,
        AVG(CASE WHEN ${ENGAGED} AND kind IN (${inList(READ_KINDS)}) THEN seconds END) avgSeconds,
        SUM(CASE WHEN source != 'internal' THEN 1 ELSE 0 END) entries
       FROM pageviews WHERE ${s.where}`,
    )
    .get(...s.args(from, to));
  return { views: r.views, visitors: r.visitors, avgSeconds: r.avgSeconds || 0, entries: r.entries || 0 };
}

/** bucket: 'day' | 'hour' | 'month' → [{ key, views, visitors }] (boş dilimler dâhil değil). */
export function series(from, to, lang, bucket) {
  const s = scope(lang);
  const key = bucket === 'hour' ? 'hour' : bucket === 'month' ? 'substr(day, 1, 7)' : 'day';
  return db.prepare(`SELECT ${key} key, COUNT(*) views, COUNT(DISTINCT visitor) visitors FROM pageviews WHERE ${s.where} GROUP BY 1 ORDER BY 1`).all(...s.args(from, to));
}

export function topPages(from, to, lang, kinds, limit = 15) {
  const s = scope(lang, kinds ? `kind IN (${inList(kinds)})` : '');
  return db
    .prepare(
      `SELECT path, MAX(lang) lang, MAX(kind) kind, COUNT(*) views, COUNT(DISTINCT visitor) visitors,
        AVG(CASE WHEN ${ENGAGED} THEN seconds END) avgSeconds,
        SUM(CASE WHEN ${ENGAGED} AND scroll >= 90 THEN 1 ELSE 0 END) * 1.0 / NULLIF(SUM(CASE WHEN ${ENGAGED} THEN 1 ELSE 0 END), 0) readRate
       FROM pageviews WHERE ${s.where} GROUP BY path ORDER BY views DESC, path LIMIT ?`,
    )
    .all(...s.args(from, to), limit);
}

/** Ziyaretlerin başladığı sayfalar (site dışından veya doğrudan gelinen görüntülemeler). */
export function entryPages(from, to, lang, limit = 10) {
  const s = scope(lang, "source != 'internal'");
  return db.prepare(`SELECT path, MAX(lang) lang, COUNT(*) n FROM pageviews WHERE ${s.where} GROUP BY path ORDER BY n DESC, path LIMIT ?`).all(...s.args(from, to), limit);
}

const BREAKDOWN_COLS = ['lang', 'country', 'device', 'browser', 'hour', 'kind'];
/** Görüntülemelerin bir sütuna göre dağılımı → [{ key, n, visitors }]. */
export function breakdown(col, from, to, lang, limit = 12) {
  if (!BREAKDOWN_COLS.includes(col)) throw new Error('geçersiz sütun');
  const s = scope(lang);
  return db
    .prepare(`SELECT ${col} key, COUNT(*) n, COUNT(DISTINCT visitor) visitors FROM pageviews WHERE ${s.where} GROUP BY 1 ORDER BY ${col === 'hour' ? '1' : 'n DESC'} LIMIT ?`)
    .all(...s.args(from, to), limit);
}

/** Siteye gelişlerin kanallara ve kaynaklara göre dağılımı. */
export function sources(from, to, lang) {
  const s = scope(lang, "source != 'internal'");
  const channels = db.prepare(`SELECT source key, COUNT(*) n FROM pageviews WHERE ${s.where} GROUP BY 1 ORDER BY n DESC`).all(...s.args(from, to));
  const refs = db
    .prepare(`SELECT ref key, MAX(source) source, COUNT(*) n FROM pageviews WHERE ${s.where} AND ref IS NOT NULL GROUP BY 1 ORDER BY n DESC, 1 LIMIT 12`)
    .all(...s.args(from, to));
  return { channels, refs };
}

export const counter = (name, from, to) => db.prepare('SELECT COALESCE(SUM(n), 0) n FROM stat_counts WHERE name = ? AND day BETWEEN ? AND ?').get(name, from, to).n;

export const bots = (from, to) =>
  db
    .prepare("SELECT substr(name, 5) name, SUM(n) n FROM stat_counts WHERE name LIKE 'bot:%' AND day BETWEEN ? AND ? GROUP BY 1 ORDER BY n DESC, 1 LIMIT 25")
    .all(from, to);

/** Son birkaç dakikada sitede olan ziyaretçi sayısı. */
export const liveVisitors = (minutes = 5) =>
  db.prepare('SELECT COUNT(DISTINCT visitor) n FROM pageviews WHERE ts >= ?').get(new Date(Date.now() - minutes * 60_000).toISOString()).n;

/** Belirli bir sayfayı görüntüleyen ziyaretçi sayısı (dönüşüm oranı için). */
export function kindVisitors(kind, from, to, lang) {
  const s = scope(lang, 'kind = ?');
  return db.prepare(`SELECT COUNT(DISTINCT visitor) n FROM pageviews WHERE ${s.where}`).get(...s.args(from, to), kind).n;
}

export const firstDay = () => db.prepare('SELECT MIN(day) d FROM pageviews').get().d;
