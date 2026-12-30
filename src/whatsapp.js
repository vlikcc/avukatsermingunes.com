// WhatsApp bildirimleri: open-wa (Easy API) sunucusuna HTTP ile mesaj gönderir.
// OPENWA_URL tanımlı değilse ya da site.config.js içinde notify.whatsapp boşsa
// mesaj gönderilmez, yalnızca sunucu konsoluna kısa bir not düşülür.
// Gönderim hatası siteyi hiçbir zaman etkilemez; form yine kaydedilir.
//
// Bildirim önce kuyruğa (wa_outbox) yazılır, sonra gönderilir. open-wa o an cevap vermezse
// (yeniden başlıyor, WhatsApp oturumu kopmuş vb.) bildirim kaybolmaz; RETRY_MINUTES aralıklarıyla
// yaklaşık bir gün boyunca yeniden denenir. Son hata ve oturum durumu yönetim panelinde görünür
// (/yonetim/bildirim) ve durum bozulduğunda NOTIFY_EMAIL adresine bir kez e-posta gider.

import config from '../site.config.js';
import { db, getSetting, setSetting } from './db.js';
import { formatWhen } from './booking.js';
import { whatsappFailed } from './mail.js';

const RETRY_MINUTES = [1, 2, 5, 15, 30, 60, 120, 240, 480, 720];
const HEALTH_EVERY_MS = 5 * 60_000;

let warned = false;

// "0536 715 10 45", "+90 536 715 10 45" → "905367151045@c.us"
export function chatId(number) {
  let d = String(number || '').replace(/\D/g, '');
  if (!d) return null;
  if (d.startsWith('00')) d = d.slice(2);
  else if (d.startsWith('0')) d = '90' + d.slice(1);
  return `${d}@c.us`;
}

const base = () => process.env.PUBLIC_URL || config.siteUrl || 'http://localhost:' + (process.env.PORT || 3000);
const apiUrl = () => String(process.env.OPENWA_URL || '').replace(/\/+$/, '');
const recipient = () => chatId(process.env.WHATSAPP_NOTIFY_NUMBER || config.notify?.whatsapp);
export const configured = () => Boolean(apiUrl() && recipient());

/* ------------------------------ durum ------------------------------ */

// sendError: son gönderim denemesinin hatası; sessionError: open-wa /health denetiminin hatası.
const readState = () => {
  try {
    return JSON.parse(getSetting('wa_status') || '{}');
  } catch {
    return {};
  }
};

function update(patch) {
  const before = readState();
  const s = { ...before, ...patch };
  const failing = Boolean(s.sendError || s.sessionError);
  // Durum bozulduğunda bir kez haber verilir; düzelip yeniden bozulursa tekrar.
  if (failing && !s.alerted) {
    s.alerted = true;
    whatsappFailed(s.sendError || s.sessionError);
  }
  if (!failing) s.alerted = false;
  setSetting('wa_status', JSON.stringify(s));
}

/** Yönetim paneli için özet. */
export function status() {
  const s = readState();
  return {
    configured: configured(),
    sendError: s.sendError || null,
    sessionError: s.sessionError || null,
    okAt: s.okAt || null,
    failAt: s.failAt || null,
    pending: db.prepare('SELECT COUNT(*) n FROM wa_outbox').get().n,
  };
}

// Hatanın panelde gösterilecek açıklaması. Ham metin konsola ayrıca yazılır.
function explain(httpStatus, text) {
  if (!httpStatus) return `open-wa sunucusuna ulaşılamıyor (${text}). Konteyner kapalı olabilir ya da OPENWA_URL yanlış.`;
  if (/license/i.test(text))
    return 'Bildirim numarası, gönderen WhatsApp hesabına daha önce hiç yazmamış; open-wa lisanssız olarak yeni bir sohbet başlatamıyor. Bildirim numarasından gönderen numaraya bir kez WhatsApp mesajı yazın.';
  if (httpStatus === 401 || httpStatus === 403) return 'open-wa API anahtarını kabul etmedi: sitedeki OPENWA_API_KEY ile open-wa tarafındaki WA_API_KEY aynı olmalı.';
  if (httpStatus === 503) return 'WhatsApp oturumu hazır değil: bağlantı kopmuş ya da QR kodun yeniden okutulması gerekiyor.';
  return `open-wa gönderimi reddetti (HTTP ${httpStatus}): ${text.slice(0, 200)}`;
}

/* ------------------------------ gönderim ------------------------------ */

/** Tek gönderim denemesi. Başarılıysa null, değilse hatanın açıklamasını döner. */
async function deliver(content, timeoutMs = 60_000) {
  try {
    const res = await fetch(apiUrl() + '/api/messages/sendText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': process.env.OPENWA_API_KEY || '' },
      body: JSON.stringify({ to: recipient(), content }),
      signal: AbortSignal.timeout(timeoutMs), // büyük hesaplarda gönderim uzun sürebilir; ziyaretçi beklemez
    });
    const text = await res.text();
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      // JSON olmayan cevap aşağıda durum koduna göre değerlendirilir.
    }
    // open-wa başarıda { success: true, data: "<mesaj kimliği>" } döner.
    if (res.ok && body?.success !== false && !body?.error) return null;
    console.error(`[whatsapp] gönderilemedi: HTTP ${res.status} ${text.slice(0, 300)}`);
    return explain(res.status, String(body?.error || text));
  } catch (err) {
    const why = err.name === 'TimeoutError' ? 'zaman aşımı' : err.cause?.code || err.message;
    console.error('[whatsapp] gönderilemedi:', why);
    return explain(0, why);
  }
}

let busy = false;

// Sırası gelen bildirimleri gönderir. Biri başarısız olursa kalanlar da beklemeye alınır.
async function flush() {
  if (busy || !configured()) return;
  busy = true;
  try {
    const now = () => new Date().toISOString();
    const due = db.prepare('SELECT * FROM wa_outbox WHERE next_try <= ? ORDER BY id LIMIT 20').all(now());
    for (let i = 0; i < due.length; i++) {
      const error = await deliver(due[i].content);
      if (!error) {
        db.prepare('DELETE FROM wa_outbox WHERE id = ?').run(due[i].id);
        update({ sendError: null, sessionError: null, okAt: now() }); // gönderim başarılıysa oturum da ayaktadır
        continue;
      }
      for (const row of due.slice(i)) {
        const wait = RETRY_MINUTES[row.attempts];
        if (wait == null) {
          db.prepare('DELETE FROM wa_outbox WHERE id = ?').run(row.id);
          console.error(`[whatsapp] ${row.created_at} tarihli bildirim ${row.attempts + 1} denemeden sonra bırakıldı.`);
        } else {
          db.prepare('UPDATE wa_outbox SET attempts = attempts + 1, next_try = ? WHERE id = ?').run(new Date(Date.now() + wait * 60_000).toISOString(), row.id);
        }
      }
      update({ sendError: error, failAt: now() });
      break;
    }
  } catch (err) {
    console.error('[whatsapp] kuyruk işlenemedi:', err.message);
  } finally {
    busy = false;
  }
}

function send(content) {
  if (!configured()) {
    if (!warned) {
      console.warn('[whatsapp] OPENWA_URL veya bildirim numarası tanımlı değil; WhatsApp bildirimleri gönderilmiyor.');
      warned = true;
    }
    return Promise.resolve();
  }
  db.prepare('INSERT INTO wa_outbox (content, next_try) VALUES (?, ?)').run(content, new Date().toISOString());
  return flush();
}

/* ------------------------------ oturum denetimi ------------------------------ */

// open-wa ayakta mı ve WhatsApp oturumu bağlı mı? Böylece kopukluk, bir mesaj gelmeden önce fark edilir.
// Kısa süreli yeniden başlatmalar uyarı üretmesin diye hata ancak art arda iki denetimde görülürse kaydedilir;
// panelden yapılan denemede (now = true) hemen kaydedilir.
let healthFails = 0;
export async function checkSession(now = false) {
  if (!configured()) return;
  let error = null;
  try {
    const res = await fetch(apiUrl() + '/health', { signal: AbortSignal.timeout(10_000) });
    const h = res.ok ? await res.json() : null;
    if (!h) error = explain(res.status, 'health');
    else if (h.connected === false) error = h.qr ? 'WhatsApp oturumu kapanmış: QR kodun yeniden okutulması gerekiyor (WhatsApp › Bağlı cihazlar).' : explain(503, '');
  } catch (err) {
    error = explain(0, err.name === 'TimeoutError' ? 'zaman aşımı' : err.cause?.code || err.message);
  }
  healthFails = error ? healthFails + 1 : 0;
  if (error && healthFails < 2 && !now) return;
  if (error && readState().sessionError !== error) console.error('[whatsapp] oturum denetimi:', error);
  update({ sessionError: error });
}

/** Panelden gönderilen deneme bildirimi. Başarılıysa null, değilse hatanın açıklamasını döner. */
export async function sendTest() {
  if (!configured()) return 'OPENWA_URL veya bildirim numarası tanımlı değil.';
  await checkSession(true);
  const error = await deliver('*Deneme bildirimi*\n\nSitenin WhatsApp bildirimleri çalışıyor.', 25_000);
  const now = new Date().toISOString();
  update(error ? { sendError: error, failAt: now } : { sendError: null, sessionError: null, okAt: now });
  if (!error) flush(); // bekleyen bildirimler de hemen gönderilsin
  return error;
}

/** Sunucu açılınca çağrılır: bekleyen bildirimleri ve oturum durumunu düzenli olarak yoklar. */
export function start() {
  if (!configured()) return;
  setInterval(flush, 60_000).unref();
  setInterval(checkSession, HEALTH_EVERY_MS).unref();
  checkSession(true).then(flush);
}

/* ------------------------------ bildirim metinleri ------------------------------ */

// Meslek sırrı ve veri minimizasyonu (§ 43a Abs. 2 ve § 43e BRAO, § 203 StGB, DSGVO m. 5): WhatsApp'a ad, iletişim
// bilgisi, konu veya mesaj içeriği GÖNDERİLMEZ; ayrıntılar yalnızca yönetim panelinde ve e-postada görülür.
// İçerik değişirse gizlilik metni de güncellenmelidir (src/legal.js → whatsappText).
export function bookingReceived(a) {
  return send(`*Yeni randevu talebi* ${a.ref}\n${formatWhen(a.start_utc, 'tr')} (Almanya saati)\n\nAyrıntılar: ${base()}/yonetim`);
}

export function bookingCancelledByClient(a) {
  return send(`*Randevu iptal edildi* ${a.ref}\n${formatWhen(a.start_utc, 'tr')} (Almanya saati)\n\nAyrıntılar: ${base()}/yonetim`);
}

export function contactReceived() {
  return send(`*Yeni iletişim mesajı*\n\nAyrıntılar: ${base()}/yonetim/mesajlar`);
}
