# Av. Sermin Güneş Keçeci — web sitesi ve randevu sistemi

Türkçe (ana dil), Almanca, İngilizce ve Hollandaca (Felemenkçe) mesleki web sitesi; online randevu sistemi, iletişim formu, hukuki yayınlar ve yönetim paneli.

- Node.js 22.13 veya üzeri (yerleşik SQLite kullanılır, ayrı veritabanı kurulumu gerekmez)
- Harici takip ve analiz hizmeti, Google Fonts veya üçüncü taraf betiği yok; yazı tipleri sitenin kendi sunucusundan yüklenir (DSGVO). Ziyaretler sitenin kendi sunucusunda, çerezsiz ölçülür.

## Çalıştırma

```bash
npm install
```

```bash
cp .env.example .env
```

`.env` içinde en az `ADMIN_PASSWORD` ve `SESSION_SECRET` değerlerini doldurun, ardından:

```bash
npm start
```

- Site: http://localhost:3000 — Almanca: /de/, İngilizce: /en/, Hollandaca: /nl/
- Yönetim paneli: http://localhost:3000/yonetim

## Klasör yapısı

| Yol | İçerik |
| --- | --- |
| `site.config.js` | Avukat, baro, iletişim, sigorta ve randevu ayarları — **tek yapılandırma dosyası** |
| `src/i18n.js` | Dil listesi, sayfa yolları ve arayüz metinleri (TR/DE/EN/NL) |
| `src/content/areas.js` | Çalışma alanları (TR/DE/EN/NL) |
| `src/content/crossborder.js` | Türkiye–Almanya başlıkları ve mesleki değerler |
| `src/pages.js` | Sayfa şablonları |
| `src/legal.js` | Impressum, gizlilik/KVKK ve çerez metinleri |
| `src/stats.js`, `src/admin-stats.js` | Çerezsiz ziyaret ölçümü ve yönetim panelindeki İstatistik sayfası |
| `content/posts/{tr,de,en,nl}` | Veritabanına aktarılan yazılar (Markdown; yayın rutini buraya ekler) |
| `content/RUTIN.md`, `content/yayin-plani.md` | Yayın rutininin kuralları, mevzuat sırası ve kayıtları |
| `public/` | CSS, JavaScript, logo, yazı tipleri |
| `data/site.db` | Randevular, mesajlar, blog yazıları, ziyaret ölçümü ve yönetim şifresi (yedekleyin; paylaşmayın) |

## Randevu sistemi

1. Ziyaretçi görüşme türünü (online, telefon, Düsseldorf’ta yüz yüze) ve konuyu seçer.
2. Takvimde boş günleri ve saatleri görür. Saatler Almanya saatiyle, yanında Türkiye saatiyle gösterilir.
3. Bilgilerini girip talep gönderir; talep “onay bekliyor” durumunda kaydedilir ve o saat başkasına kapanır.
4. Yönetim panelinden talep **onaylanır** veya **iptal edilir**; SMTP tanımlıysa müvekkile e-posta (onayda takvim dosyasıyla) gider.
5. Müvekkil, aldığı iptal bağlantısıyla randevuyu kendisi iptal edebilir.

Ayarlar `site.config.js` → `booking`: haftalık çalışma saatleri, görüşme süresi, en az kaç saat önceden randevu alınabileceği, kaç gün ileriye randevu verileceği, görüşme türleri. İzmir’de yüz yüze görüşme türü hazırdır; `enabled: true` yapılarak açılabilir.

Tatil, duruşma veya seyahat günleri yönetim panelindeki **Kapalı günler** sayfasından kapatılır.

Randevu ve mesaj kayıtları, `privacy.retentionDays` (varsayılan 180 gün) sonunda otomatik silinir.

## E-posta bildirimleri

`.env` içinde `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` ve `NOTIFY_EMAIL` doldurulduğunda:
- müvekkile talep alındı / onaylandı / iptal edildi e-postaları,
- size yeni randevu ve yeni mesaj bildirimleri gönderilir.

SMTP tanımlı değilse sistem çalışmaya devam eder; talepler yalnızca yönetim panelinde görünür.

## WhatsApp bildirimleri (open-wa)

Yeni randevu talebi, müvekkilin randevu iptali ve iletişim formu mesajı, e-postaya ek olarak `site.config.js` içindeki `notify.whatsapp` numarasına (şu an 0536 715 10 45) WhatsApp’tan gönderilir. Gönderimi [open-wa](https://github.com/open-wa/wa-automate-nodejs) Easy API sunucusu yapar; site ona `POST /api/messages/sendText` isteği atar (`src/whatsapp.js`).

1. open-wa’yı çalıştırın: `openwa/` klasöründe `WA_API_KEY=uzun-rastgele-deger docker compose up -d`. İmaj `openwa/Dockerfile` ile derlenir; open-wa sürümü oradaki `WA_AUTOMATE_VERSION` ile sabitlenir (Docker Hub’daki hazır imaj eski ve güncel sürümle açılmıyor). Dokploy’da `sermin-openwa` uygulaması aynı Dockerfile’ı GitHub’dan derler; yalnızca `openwa/` klasörü değişince yeniden kurulur.
2. `docker compose logs -f openwa` çıktısındaki QR kodu, bildirimleri **gönderecek** WhatsApp hesabıyla okutun (WhatsApp › Bağlı cihazlar). Oturum `openwa/sessions/` klasöründe saklanır; konteyner yeniden başlasa da QR tekrar istenmez.
3. Sitenin `.env` dosyasına `OPENWA_URL` (ör. `http://127.0.0.1:8080` veya aynı Docker ağındaysa `http://openwa:8080`) ve `OPENWA_API_KEY` (= `WA_API_KEY`) yazın.

`OPENWA_URL` boşsa form yine kaydedilir ve bildirim gönderilmez. open-wa’ya ulaşılamazsa ya da WhatsApp oturumu kopmuşsa bildirim kaybolmaz: veritabanındaki kuyruğa (`wa_outbox`) yazılır ve yaklaşık bir gün boyunca artan aralıklarla yeniden denenir. Site ayrıca beş dakikada bir open-wa’nın `/health` adresini yoklar. Gönderim ya da oturum bozulduğunda yönetim panelinin her sayfasında nedeni yazan bir uyarı çıkar, `NOTIFY_EMAIL` adresine bir kez e-posta gider ve konsola `[whatsapp]` satırı düşer. **Bildirimler** sayfasından (`/yonetim/bildirim`) son başarılı gönderim görülür ve deneme bildirimi gönderilir.

open-wa, açılışta tarayıcıyı başlatamazsa (ör. sunucu yeniden açılırken Chrome 30 saniyede gelmezse: `Bootstrap failed`) API sunucusunu ayakta bırakır ama WhatsApp’ı bir daha denemez; konteyner sağlıklı görünürken her gönderim `HTTP 503` ile reddedilir. Bu yüzden imaj open-wa’yı `openwa/start.cjs` üzerinden çalıştırır: bu durumda süreç kapanır ve Docker konteyneri yeniden başlatır.

Bildirim gelmiyorsa sık görülen nedenler: WhatsApp oturumu kapanmıştır (QR kod yeniden okutulur), open-wa konteyneri çalışmıyordur, `OPENWA_API_KEY` ile `WA_API_KEY` farklıdır ya da bildirim numarası gönderen hesaba hiç yazmamıştır (open-wa lisanssız olarak yeni sohbet başlatamaz; bildirim numarasından gönderen numaraya bir kez mesaj yazmak yeter). open-wa resmî olmayan bir WhatsApp Web istemcisidir; bunun için ayrı bir numara kullanmak önerilir. Mesajlarda yalnızca referans numarası, randevu zamanı ve panel bağlantısı bulunur; ad, iletişim bilgisi ve mesaj içeriği gönderilmez. `OPENWA_URL` tanımlıysa gizlilik metinlerine WhatsApp bölümü kendiliğinden eklenir.

## Blog (Hukuki Yayınlar)

Yazılar yönetim panelindeki **Yazılar** sayfasından yazılır, düzenlenir ve silinir; veritabanında (`data/site.db`) saklanır.

- **Durum:** “Taslak” yazılar sitede görünmez, “Yayında” olanlar dilin yayınlar sayfasında listelenir. Taslaklar **Önizle** bağlantısıyla görülebilir.
- **Dil:** Her yazı tek bir dildedir (Türkçe, Almanca, İngilizce, Hollandaca).
- **Çevirisi olduğu yazı:** Aynı yazının başka dildeki hâli seçilirse sitedeki dil seçici bu yazıları birbirine bağlar.
- **Adres:** Boş bırakılırsa başlıktan üretilir. Yayındaki bir yazının adresini değiştirmek eski bağlantıları bozar.
- **Metin biçimi:** `##` ara başlık, `-` liste, `**kalın**`, `*italik*`, `[bağlantı](https://...)`. Editördeki “Biçimlendirme yardımı” bölümünde özet vardır.

- **Bölüm:** “Makale” yazıları `/yayinlar/makaleler`, “Mevzuat” yazıları (kanun maddesi açıklamaları) `/yayinlar/mevzuat` altında listelenir. `/yayinlar` sayfası iki bölümün son yazılarını alt alta gösterir.
- **Yazı bulucu:** `/yayinlar` sayfasındaki sohbet kutusuna ziyaretçi sorununu yazar; sitedeki makale ve mevzuat yazılarından uygun olanlar, ilgili çalışma alanı ve randevu bağlantısı önerilir. Arama sitenin kendi sunucusunda yapılır (harici yapay zekâ hizmeti yok), yazılanlar kaydedilmez. Eş anlamlı kelimeler (ör. miras, veraset, tereke; Erbe, Nachlass) `src/finder.js` içindeki `GROUPS` listesindedir; yeni konularda yazı yayımlandıkça bu liste genişletilebilir.
- **Yayın saati (Türkiye saati):** Doluysa yazı “Yayında” olsa bile o tarih ve saatten önce sitede görünmez.
- **Tüm dilleriyle yayınla:** Taslak listesindeki bu düğme, yazıyı ve bağlı çevirilerini birlikte yayına alır.

`content/posts/{tr,de,en,nl}/` klasörüne eklenen her yeni Markdown dosyası, sunucu açılırken bir kez veritabanına aktarılır (panelden silinen yazı geri gelmez). Aktarılan yeni yazılar `NOTIFY_EMAIL` adresine bildirilir.

### Yazar, inceleme ve tarih alanları

- **Yazar profili:** Hakkımda sayfası (dört dilde). Yazılardaki yazar adı ve sondaki yazar kartı buraya bağlanır; bileşenler ve `Person` / `ProfilePage` kayıtları `src/author.js` içindedir.
- **Sosyal medya:** `site.config.js` → `social`. Yalnızca doğrulanmış tam `https://` adresi yazın; `null` olan hesap sitede ve yapısal veride görünmez.
- **Hukuki inceleme:** Yazı düzenleme sayfasında inceleyen kişi ve tarih elle, birlikte girilir; her dil ayrı incelenir. Boşsa hiçbir inceleme bilgisi gösterilmez. Kanun maddesi sayfalarında aynı bilgi dosyanın ön bilgisine `inceleyen` ve `inceleme_tarihi` olarak yazılır.
- **Son güncelleme:** Yalnızca başlık, kısa açıklama veya metin gerçekten değişince yenilenir; durum ya da ayar kaydetmek tarihi değiştirmez. Madde sayfalarında metin değişirse `guncelleme: YYYY-MM-DD` eklenir.

### Yayın rutini

Her gün Türkiye saatiyle 18:00’de (ve eksikleri tamamlamak için 20:00’de) bulutta bir Claude rutini çalışır, ertesi gün için dört dilde (TR/DE/EN/NL) her gün beş mevzuat yazısı (sırayla MÖHUK, TMK, TCK), iki makale ve uygun bir Google Trends konusu varsa gündem makalesi hazırlar ve bunları `content/posts/` altına **taslak** olarak, 08:00 yayın saatiyle ekleyip `master` dalına gönderir. Site yeniden kurulur, taslaklar panele düşer ve e-posta gelir. Yazıları okuyup doğruladıktan sonra “Tüm dilleriyle yayınla” ile onaylayın; ertesi sabah 08:00’de görünürler.

- Kurallar (konu seçimi, doğruluk, reklam yasağı, SEO, kapanış bölümü, dosya biçimi): `content/RUTIN.md`
- Üslup: `.claude/skills/humanizer/SKILL.md` (yapay zekâ izlenimi veren kalıpları ayıklayan yazım becerisi)
- Onay bekleyen bir taslağın dosyası değişirse (ör. rutin ya da depo üzerinden düzeltme), site yeniden kurulduğunda paneldeki taslak da güncellenir. Panelden düzenlenmiş ya da yayımlanmış yazılara dokunulmaz.
- Mevzuat sırası ve yayın kayıtları: `content/yayin-plani.md`
- Rutinin kendisi: https://claude.ai/code/routines

## Yönetim şifresi

İlk giriş `.env` içindeki `ADMIN_PASSWORD` ile yapılır. Şifre panelin **Şifre** sayfasından değiştirilebilir; yeni şifre veritabanında özetlenmiş (scrypt) olarak saklanır ve diğer cihazlardaki oturumlar kapanır.

Şifre unutulursa sunucuda uygulama klasöründe şu komut çalıştırılır; giriş yeniden `ADMIN_PASSWORD` ile yapılır:

```bash
node scripts/sifre-sifirla.js
```

## Yayına almadan önce yapılacaklar

### 1. Eksik bilgiler (`site.config.js`)
Aşağıdaki bilgiler bende yoktu; uydurulmadı. Sitede sarı **[eklenecek]** işaretiyle görünürler:

- [ ] `siteUrl` — alan adı (canonical, hreflang, sitemap ve e-posta bağlantıları için)
- [ ] `contact.email` — Impressum için zorunlu
- [ ] `contact.addressTr` — İzmir büro adresi (varsa)
- [ ] `lawyer.barTr.registryNo` — İzmir Barosu sicil numarası
- [ ] `vatId`, `wIdNr` — USt-IdNr. ve Wirtschafts-IdNr. (varsa)
- [ ] `privacy.hostingProvider`, `privacy.hostingLocation`, `privacy.mailProvider`

### 2. Hukuki inceleme
Tüm metinler taslaktır ve **yayından önce hukuki incelemeden geçmelidir**. Özellikle:

- [ ] § 206 BRAO kapsam açıklaması ve “Avukat (Türkei)” unvan kullanımı (`src/i18n.js` → `scopeNotice`, Impressum)
- [ ] Impressum (§ 5 DDG), Schlichtungsstelle der Rechtsanwaltschaft ifadesi
- [ ] Datenschutzerklärung ve KVKK aydınlatma metni; Türkiye dışında barındırma hâlinde KVKK m. 9 yurt dışı aktarım değerlendirmesi
- [ ] TBB Reklam Yasağı Yönetmeliği’ne uygunluk (tüm sayfa metinleri)
- [ ] Örnek yayınlar (`content/posts/`): tanıma–tenfiz ve vekâletname yazılarındaki madde atıfları ve uygulama bilgileri
- [ ] İngilizce ve Hollandaca çeviriler (`src/i18n.js`, `src/pages.js`, `src/legal.js`, `src/content/`, `src/mail.js`): özellikle Hollandaca metinlerde unvan kullanımı (Hollanda’da “advocaat” korumalı unvandır; metinlerde “Avukat (Türkei)” ve “in Turkije toegelaten advocaat” ifadeleri kullanıldı)
- [ ] İngilizce ve Hollandaca yasal metinlerde “bağlayıcı olan Almanca metindir” notu bulunur; bu yaklaşımın uygunluğu
- [ ] Randevu sayfasındaki “görüşmenin kapsamı ve ücretine ilişkin bilgi, randevunuz kesinleşmeden önce yazılı olarak iletilir” ifadesi — uygulamanızla örtüşmüyorsa değiştirin (`src/pages.js`)

### 3. Diğer
- [ ] Haftalık çalışma saatlerini (`booking.weekly`) kendi takviminize göre ayarlayın
- [ ] Profesyonel portre fotoğrafı eklenecekse `public/img/` içine koyun; şu an logodaki illüstrasyon kullanılıyor

## SEO notları

- `www.` adresine gelen istekler `PUBLIC_URL` adresine 301 ile yönlendirilir.
- Sitemap’teki sabit sayfa tarihleri `src/lastmod.json` dosyasından gelir. Sayfa metinlerini değiştirdiğinizde commit’ten önce `npm run lastmod` çalıştırın. Yazıların tarihleri veritabanından gelir.
- `/llms.txt` yapay zekâ araçları için kısa bir site özeti sunar; `site.config.js` ve çalışma alanlarından üretilir.
- Site ziyaretçiler için çerez ve üçüncü taraf analiz hizmeti kullanmaz; ziyaretler sitenin kendi ölçümüyle sayılır (aşağıda “Ziyaret istatistikleri”). Cloudflare panelindeki **Web Analytics** kapalı tutulmalıdır; açık olursa Cloudflare sayfalara betik ekler, güvenlik politikası (CSP) bunu engeller ve gizlilik metinleriyle çelişir.

## Ziyaret istatistikleri

Yönetim panelindeki **İstatistik** sayfası (`/yonetim/istatistik`) ziyaretleri, en çok okunan makaleleri ve mevzuat yazılarını, ziyaretçilerin geldiği kaynakları (arama motoru, yapay zekâ asistanı, sosyal medya, doğrudan), ülkeleri, cihazları, günün saatlerini, randevu ve mesaj sayılarını ve siteyi tarayan robotları gösterir. Dönem (bugün, 7/30/90 gün, 12 ay) ve site dili seçilebilir.

- **Nasıl ölçülür:** Her sayfadaki küçük betik (`public/js/site.js`) sayfa açılınca sitenin kendi sunucusuna (`/api/olcum`) bir bildirim gönderir; sayfa kapanırken okuma süresini ve yazının ne kadarının görüldüğünü ekler. Betik çalıştırmayan robotlar sayılmaz, bu yüzden rakamlar Cloudflare’deki istek sayılarından çok düşüktür ve gerçek okura yakındır. Cloudflare önbelleğinden karşılanan sayfalar da sayılır.
- **Gizlilik:** Çerez veya tarayıcı depolaması kullanılmaz, IP adresi kaydedilmez. Tekil ziyaretçi sayısı için IP ve tarayıcı türünden, her gün değişen rastgele bir anahtarla karma değer üretilir; anahtar ertesi gün silinir. Tarayıcısı Do Not Track / Global Privacy Control sinyali gönderenler sayılmaz. Kayıtlar `site.config.js` → `stats.retentionDays` (400) gün sonra silinir. Bunlar gizlilik metinlerinde ve çerez politikasında dört dilde yazar (`src/legal.js`); ölçümde bir şeyi değiştirirseniz metinleri de güncelleyin.
- **Kendi ziyaretleriniz:** Yönetim paneline giriş yapılan tarayıcıya bir yıl geçerli `olcme` çerezi yerleştirilir; o tarayıcıdan yapılan site ziyaretleri sayılmaz.
- **Robotlar:** Sunucuya ulaşan sayfa istekleri robotun adına göre günlük toplam olarak tutulur (`src/stats.js` → `KNOWN_BOTS`).
- **Sınırlar:** Geçmişe dönük veri yoktur; sayım bu sürümün yayına alındığı gün başlar. Arama motorunda hangi sorgularla bulunduğunuzu göstermez, bunun için Google Search Console gerekir.

## Cloudflare ayarları

Site Cloudflare’in arkasındadır. Aşağıdaki üç ayar Cloudflare panelinden yapılır; kod tarafı hazırdır.

1. **Sayfaları önbelleğe alma (Caching → Cache Rules).** Herkese açık sayfalar `Cache-Control: public, max-age=0, s-maxage=600` ile gönderilir (`site.config.js` → `cache.edgeSeconds`). Cloudflare HTML’i kendiliğinden önbelleğe almaz; şu kural gerekir:
   - Eşleşme: `http.host eq "avukatsermingunes.com" and not starts_with(http.request.uri.path, "/yonetim") and not starts_with(http.request.uri.path, "/api/")`
   - Cache eligibility: **Eligible for cache**; Edge TTL: **Use cache-control header if present, bypass cache if not**.
   - Form cevapları, randevu iptal sayfaları ve yönetim paneli `no-store` gönderdiği için önbelleğe girmez. Yayımlanan ya da düzeltilen bir yazı en geç 10 dakika içinde görünür; hemen görünmesi için Caching → Configuration → **Purge Everything**.
2. **Yönetim panelini kapatma.** Tercih edilen yol Cloudflare **Zero Trust → Access**: `avukatsermingunes.com/yonetim` için bir uygulama tanımlayıp yalnızca kendi e-posta adreslerinize izin verin (girişte e-postaya tek kullanımlık kod gelir). Sabit bir IP adresiniz varsa bunun yerine ya da buna ek olarak `.env` içinde `ADMIN_ALLOWED_IPS` tanımlanabilir; panel diğer adreslere 404 döner.
3. **Robotlar.** Security → WAF → Rate limiting rules altında bir hız sınırı (ör. aynı IP’den 10 saniyede 20’den fazla istek → 10 saniye engelle) bot dalgalarını sunucuya ulaşmadan keser. Hangi yapay zekâ tarayıcılarına izin verileceği **AI Crawl Control** bölümünden seçilir. Sunucu ayrıca bir adresin 5 dakikada isteyebileceği sayfa sayısını sınırlar (`limits.pagesPer5Min`, varsayılan 60; aşan istemci 429 alır). Bir robotu robots.txt ile tümüyle uzak tutmak için adını `site.config.js` → `crawlers.disallow` listesine yazın.

`TRUST_PROXY=true` olmalıdır: ziyaretçinin adresi `CF-Connecting-IP`, ülkesi `CF-IPCountry` başlığından okunur. Bu ayar kapalıyken adres başına sınırlar ve ülke bilgisi çalışmaz.

## Sunucuya kurulum

Site, Node.js çalıştırabilen her sunucuda (ör. Almanya’da bir VPS) çalışır:

1. Dosyaları sunucuya kopyalayın (`node_modules`, `data`, `.env` hariç), `npm install --omit=dev` çalıştırın.
2. `.env` dosyasında `NODE_ENV=production`, `PUBLIC_URL`, `TRUST_PROXY=true` ve SMTP bilgilerini ayarlayın.
3. Uygulamayı bir süreç yöneticisiyle (systemd, pm2) başlatın: `node server.js`
4. Önüne HTTPS sertifikalı bir ters vekil sunucu (nginx, Caddy) koyun. Canlıda HTTPS zorunludur; yönetim çerezi yalnızca HTTPS üzerinden gönderilir.
5. `data/site.db` dosyasını düzenli olarak yedekleyin.
