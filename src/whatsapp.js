// WhatsApp bildirimleri: open-wa (Easy API) sunucusuna HTTP ile mesaj gönderir.
// OPENWA_URL tanımlı değilse ya da site.config.js içinde notify.whatsapp boşsa
// mesaj gönderilmez, yalnızca sunucu konsoluna kısa bir not düşülür.
// Gönderim hatası siteyi hiçbir zaman etkilemez; form yine kaydedilir.

import config from '../site.config.js';
import { formatWhen, typeLabel } from './booking.js';
import { topicLabel } from './mail.js';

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

async function send(content) {
  const url = process.env.OPENWA_URL;
  const to = chatId(process.env.WHATSAPP_NOTIFY_NUMBER || config.notify?.whatsapp);
  if (!url || !to) {
    if (!warned) {
      console.warn('[whatsapp] OPENWA_URL veya bildirim numarası tanımlı değil; WhatsApp bildirimleri gönderilmiyor.');
      warned = true;
    }
    return;
  }
  try {
    const res = await fetch(url.replace(/\/+$/, '') + '/api/messages/sendText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': process.env.OPENWA_API_KEY || '' },
      body: JSON.stringify({ to, content }),
      signal: AbortSignal.timeout(60_000), // büyük hesaplarda gönderim uzun sürebilir; ziyaretçi beklemez
    });
    if (!res.ok) console.error(`[whatsapp] gönderilemedi: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  } catch (err) {
    console.error('[whatsapp] gönderilemedi:', err.message);
  }
}

export function bookingReceived(a) {
  return send(
    `*Yeni randevu talebi* ${a.ref}\n\n` +
      `*Tarih:* ${formatWhen(a.start_utc, 'tr')} (Almanya saati)\n` +
      `*Tür:* ${typeLabel(a.type, 'tr')}\n` +
      `*Konu:* ${topicLabel(a.topic, 'tr')}\n` +
      `*Ad:* ${a.name}\n` +
      `*E-posta:* ${a.email}\n` +
      `*Telefon:* ${a.phone}\n\n` +
      `*Açıklama:*\n${a.note || '-'}\n\n` +
      `Yönetim: ${base()}/yonetim`,
  );
}

export function bookingCancelledByClient(a) {
  return send(
    `*Randevu iptal edildi* ${a.ref}\n\n` +
      `${a.name} (${a.email}) ${formatWhen(a.start_utc, 'tr')} tarihli randevuyu iptal etti.\n\n` +
      `Yönetim: ${base()}/yonetim`,
  );
}

export function contactReceived(m) {
  return send(
    `*Yeni iletişim mesajı*\n\n` +
      `*Ad:* ${m.name}\n` +
      `*E-posta:* ${m.email}\n` +
      `*Telefon:* ${m.phone || '-'}\n` +
      `*Konu:* ${topicLabel(m.subject, 'tr')}\n` +
      `*Dil:* ${m.lang}\n\n` +
      `${m.message}\n\n` +
      `Yönetim: ${base()}/yonetim/mesajlar`,
  );
}
