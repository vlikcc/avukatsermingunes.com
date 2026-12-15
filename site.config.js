// Sitenin tek yapılandırma dosyası.
// `null` bırakılan alanlar sitede gösterilmez; Impressum gibi yasal zorunlu
// alanlarda ise "eklenecek" uyarısı görünür. Yayından önce hepsini doldurun.
// Bilinmeyen bilgileri tahmin ederek doldurmayın.

export default {
  // Yayın adresi, ör. "https://www.ornek-alanadi.com" (sonda / olmadan).
  // Canonical, hreflang ve sitemap bağlantıları bu adresle üretilir.
  siteUrl: process.env.PUBLIC_URL || null,

  lawyer: {
    name: 'Sermin Güneş Keçeci',
    titleTr: 'Avukat',
    titleDe: 'Avukat (Türkei)',
    office: 'Güneş Hukuk Bürosu',
    officeFounded: 2018,
    university: 'Dokuz Eylül Üniversitesi Hukuk Fakültesi',
    universityDe: 'Juristische Fakultät der Dokuz-Eylül-Universität',
    graduated: 2016,
    barTr: {
      name: 'İzmir Barosu',
      nameDe: 'Rechtsanwaltskammer İzmir (İzmir Barosu)',
      licenseDate: '2018-01-30',
      registryNo: null, // İzmir Barosu sicil numarası
      url: 'https://www.izmirbarosu.org.tr',
    },
    barDe: {
      name: 'Rechtsanwaltskammer Düsseldorf',
      memberNo: '59669',
      registeredAt: '2024-10-31',
      address: 'Freiligrathstraße 25, 40479 Düsseldorf',
      url: 'https://www.rak-dus.de',
    },
  },

  contact: {
    email: null, // ör. "info@ornek-alanadi.com" — Impressum için zorunlu
    phoneDe: null, // ör. "+49 211 ..." — Impressum için zorunlu (veya başka hızlı iletişim yolu)
    phoneTr: null,
    addressDe: {
      street: 'Kaiserswerther Str. 239',
      city: '40474 Düsseldorf',
      country: 'Deutschland',
    },
    addressTr: null, // ör. { street: '...', city: '35... İzmir', country: 'Türkiye' }
  },

  // Impressum / mesleki sorumluluk sigortası (§ 2 DL-InfoV)
  insurance: {
    insurer: null, // Sigorta şirketinin adı
    address: null, // Sigorta şirketinin adresi
    scope: null, // Coğrafi kapsam, ör. "Deutschland und Türkei"
  },
  vatId: null, // USt-IdNr. varsa

  // Yeni randevu talebi, randevu iptali ve iletişim mesajı bildirimleri.
  // WhatsApp mesajları open-wa üzerinden bu numaraya gönderilir (.env: OPENWA_URL, OPENWA_API_KEY).
  // .env içindeki WHATSAPP_NOTIFY_NUMBER bu değeri geçersiz kılar.
  notify: {
    whatsapp: '05367151045',
  },

  // Gizlilik metinlerinde adı geçecek hizmet sağlayıcılar.
  privacy: {
    hostingProvider: null, // ör. "Hetzner Online GmbH, Industriestr. 25, 91710 Gunzenhausen"
    hostingLocation: null, // ör. "Almanya" / "Deutschland"
    mailProvider: null, // E-posta bildirimleri için kullanılan SMTP sağlayıcısı
    retentionDays: 180, // Randevu talepleri ve mesajların otomatik silinme süresi
  },

  // Ziyaret ölçümü (yönetim paneli → İstatistik). Çerez kullanmaz, IP adresi saklamaz.
  // Bu süre gizlilik metinlerinde de yazar.
  stats: {
    retentionDays: 400,
  },

  // Herkese açık sayfaların Cloudflare'de kaç saniye önbellekte kalacağı (0: önbelleğe alınmaz).
  // Yayımlanan ya da düzeltilen bir yazı sitede en geç bu süre sonunda görünür.
  cache: {
    edgeSeconds: 600,
  },

  // Bir adresin 5 dakikada isteyebileceği sayfa sayısı (0: sınır yok). Aşan istemci 429 alır.
  // Statik dosyalar sayılmaz; Googlebot ve Bingbot bu sınırın dışındadır.
  limits: {
    pagesPer5Min: 60,
  },

  // robots.txt ile siteden tümüyle uzak tutulacak robotlar, ör. ['Bytespider', 'CCBot'].
  // Boşken bütün arama motorları ve yapay zekâ araçları siteyi okuyabilir.
  crawlers: {
    disallow: [],
  },

  // Sosyal medya hesapları: yalnızca gerçek hesaplar eklenmeli. Boş bırakılırsa gösterilmez.
  social: [],

  booking: {
    // Randevu saatleri bu saat dilimine göre tanımlanır ve gösterilir.
    timezone: 'Europe/Berlin',
    // Ziyaretçiye ikinci saat olarak gösterilecek saat dilimi.
    secondaryTimezone: 'Europe/Istanbul',
    durationMinutes: 45,
    // Haftalık çalışma saatleri (timezone'a göre). Her gün için [başlangıç, bitiş] aralıkları.
    weekly: {
      mon: [['09:00', '12:00'], ['13:30', '17:00']],
      tue: [['09:00', '12:00'], ['13:30', '17:00']],
      wed: [['09:00', '12:00'], ['13:30', '17:00']],
      thu: [['09:00', '12:00'], ['13:30', '17:00']],
      fri: [['09:00', '12:00']],
      sat: [],
      sun: [],
    },
    slotStepMinutes: 60,
    minNoticeHours: 24,
    maxDaysAhead: 45,
    types: [
      { id: 'video', enabled: true, tr: 'Online görüntülü görüşme', de: 'Online-Videogespräch', en: 'Online video call', nl: 'Online videogesprek' },
      { id: 'phone', enabled: true, tr: 'Telefon görüşmesi', de: 'Telefongespräch', en: 'Telephone call', nl: 'Telefoongesprek' },
      { id: 'office-de', enabled: true, tr: 'Yüz yüze görüşme — Düsseldorf', de: 'Persönliches Gespräch — Düsseldorf', en: 'In-person meeting — Düsseldorf', nl: 'Persoonlijk gesprek — Düsseldorf' },
      { id: 'office-tr', enabled: false, tr: 'Yüz yüze görüşme — İzmir', de: 'Persönliches Gespräch — İzmir', en: 'In-person meeting — İzmir', nl: 'Persoonlijk gesprek — İzmir' },
    ],
  },
};
