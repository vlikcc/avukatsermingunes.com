// Yasal metinler: Yasal bilgiler / Impressum / Legal notice / Colofon, gizlilik ve çerez politikası.
// ÖNEMLİ: Bu metinler taslaktır ve yayından önce hukuki incelemeden geçirilmelidir.

import config from '../site.config.js';
import { paths, scopeNotice } from './i18n.js';
import { layout, h, missing } from './layout.js';

const L = config.lawyer;
const C = config.contact;
const P = config.privacy;

const val = (v, lang) => (v ? h(v) : missing(lang));
const addrDe = `${h(C.addressDe.street)}<br>${h(C.addressDe.city)}<br>${h(C.addressDe.country)}`;

const tel = (v) => `<a href="tel:${h(v.replace(/\s/g, ''))}">${h(v)}</a>`;

function contactLines(lang) {
  const [email, phone] = { tr: ['E-posta', 'Telefon'], de: ['E-Mail', 'Telefon'], en: ['Email', 'Telephone'], nl: ['E-mail', 'Telefoon'] }[lang];
  const phones = [C.phoneDe, C.phoneTr].filter(Boolean).map(tel).join('<br>') || missing(lang);
  return `${email}: ${C.email ? `<a href="mailto:${h(C.email)}">${h(C.email)}</a>` : missing(lang)}<br>
    ${phone}: ${phones}`;
}

// İngilizce ve Felemenkçe yasal metinler çeviridir; bağlayıcı olan Almanca metindir.
const translationNote = (lang, kind) =>
  ({
    en: `<p class="muted small">This is an English translation provided for convenience. The <a href="${paths[kind].de}" hreflang="de" lang="de">German version</a> is legally binding.</p>`,
    nl: `<p class="muted small">Dit is een Nederlandse vertaling, uitsluitend ter informatie. De <a href="${paths[kind].de}" hreflang="de" lang="de">Duitse versie</a> is juridisch bindend.</p>`,
  })[lang] || '';

// Resmî kaynaklar: meslek kurallarına doğrudan bağlantılar (§ 5 Abs. 1 Nr. 5 lit. c DDG).
const RULES = {
  brao: 'https://www.gesetze-im-internet.de/brao/',
  bora: 'https://www.brak.de/fileadmin/02_fuer_anwaelte/berufsrecht/033-BORA_Stand_01.12.2025.pdf',
  rvg: 'https://www.gesetze-im-internet.de/rvg/',
  avukatlik: 'https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=1136&MevzuatTur=1&MevzuatTertip=5',
  tbb: 'https://www.barobirlik.org.tr',
};
const SCHLICHTUNG = 'https://www.schlichtungsstelle-der-rechtsanwaltschaft.de';

const ext = (url, label) => `<a href="${h(url)}" rel="noopener" target="_blank">${h(label)}</a>`;
const site = (url) => ext(url, url.replace(/^https:\/\//, ''));

// Baro bilgileri (site.config.js → lawyer.barDe / barTr)
function chamber(bar, lang, extra) {
  const l = { tr: ['Telefon', 'Faks', 'E-posta'], de: ['Telefon', 'Telefax', 'E-Mail'], en: ['Telephone', 'Fax', 'Email'], nl: ['Telefoon', 'Fax', 'E-mail'] }[lang];
  return [
    val(bar.address, lang),
    bar.phone && `${l[0]}: ${tel(bar.phone)}`,
    bar.fax && `${l[1]}: ${h(bar.fax)}`,
    bar.email && `${l[2]}: <a href="mailto:${h(bar.email)}">${h(bar.email)}</a>`,
    site(bar.url),
    extra,
  ]
    .filter(Boolean)
    .join('<br>');
}

const eur = (n, lang) => `${n.toLocaleString({ tr: 'tr-TR', de: 'de-DE', en: 'en-GB', nl: 'nl-NL' }[lang])} EUR`;

function insuranceText(lang) {
  const I = config.insurance;
  const sums = [eur(I.sumPerClaim, lang), eur(I.sumPerYear, lang)];
  const text = {
    de: [
      `Versicherungssumme: ${sums[0]} je Versicherungsfall; Jahreshöchstleistung: ${sums[1]}.`,
      `Räumlicher Geltungsbereich: Der Versicherungsschutz umfasst die versicherte Berufstätigkeit als Avukat auf den Gebieten des türkischen Rechts und des Völkerrechts nach Maßgabe der Versicherungsbedingungen ${I.conditions}. Ausgeschlossen sind insbesondere Tätigkeiten über in anderen Staaten eingerichtete oder unterhaltene Kanzleien oder Büros. Bei einer Inanspruchnahme vor außereuropäischen Gerichten besteht Versicherungsschutz nur im Bereich der gesetzlichen Mindestversicherungssumme.`,
    ],
    en: [
      `Sum insured: ${sums[0]} per insured event; maximum annual benefit: ${sums[1]}.`,
      `Territorial scope: The cover extends to the insured professional activity as an Avukat in the fields of Turkish law and public international law in accordance with the insurance conditions ${I.conditions}. In particular, activities carried out through law firms or offices established or maintained in other countries are excluded. For claims brought before courts outside Europe, cover is limited to the statutory minimum sum insured.`,
    ],
    nl: [
      `Verzekerde som: ${sums[0]} per verzekerde gebeurtenis; maximale uitkering per jaar: ${sums[1]}.`,
      `Territoriale dekking: De dekking omvat de verzekerde beroepsactiviteit als Avukat op het gebied van het Turkse recht en het volkenrecht, overeenkomstig de verzekeringsvoorwaarden ${I.conditions}. Uitgesloten zijn met name werkzaamheden via kantoren die in andere staten zijn gevestigd of worden aangehouden. Bij vorderingen voor gerechten buiten Europa geldt de dekking slechts tot de wettelijke minimale verzekerde som.`,
    ],
    tr: [
      `Sigorta bedeli: her sigorta olayı için ${sums[0]}; yıllık azami teminat: ${sums[1]}.`,
      `Coğrafi kapsam: Sigorta, ${I.conditions} sigorta şartları çerçevesinde, avukat sıfatıyla Türk hukuku ve devletler genel hukuku alanlarında yürütülen sigortalı mesleki faaliyeti kapsar. Özellikle başka ülkelerde kurulan veya sürdürülen hukuk büroları üzerinden yürütülen faaliyetler kapsam dışındadır. Avrupa dışındaki mahkemeler önünde ileri sürülen taleplerde sigorta koruması yasal asgari sigorta bedeliyle sınırlıdır.`,
    ],
  }[lang];
  return `<p>${val(I.insurer, lang)}<br>${val(I.street, lang)}<br>${val(I.city, lang)}</p>
${text.map((x) => `<p>${h(x)}</p>`).join('\n')}`;
}

const taxIds = (labels) =>
  [
    [config.vatId, labels[0]],
    [config.wIdNr, labels[1]],
  ]
    .filter(([v]) => v)
    .map(([v, label]) => `<h2>${label}</h2><p>${h(v)}</p>`)
    .join('\n');

function imprint(lang) {
  const reg = (label) => (L.barTr.registryNo ? `${label}: ${h(L.barTr.registryNo)}` : '');
  if (lang === 'de') {
    return {
      title: 'Impressum',
      body: `
<h2>Angaben gemäß § 5 DDG</h2>
<p>${h(L.name)}<br>Avukat (Türkei)<br>${addrDe}</p>
<h2>Kontakt</h2>
<p>${contactLines(lang)}</p>
<h2>Berufsbezeichnung und Tätigkeitsumfang</h2>
<p>Berufsbezeichnung: <strong>Avukat (Türkei)</strong>. Die Berufsbezeichnung wurde in der Republik Türkei verliehen.</p>
<p>${h(scopeNotice.de)}</p>
<h2>Kammerzugehörigkeit</h2>
<h3>Zuständige Kammer und Aufsichtsbehörde in Deutschland</h3>
<p>Rechtsanwaltskammer Düsseldorf<br>${chamber(L.barDe, lang, `Mitgliedsnummer: ${h(L.barDe.memberNo)}`)}</p>
<h3>Kammer in der Türkei</h3>
<p>İzmir Barosu – Rechtsanwaltskammer İzmir<br>${chamber(L.barTr, lang, reg('Registernummer'))}</p>
<h2>Berufsrechtliche Regelungen</h2>
<p>In Deutschland gelten insbesondere:</p>
<ul>
<li>${ext(RULES.brao, 'Bundesrechtsanwaltsordnung (BRAO)')}</li>
<li>${ext(RULES.bora, 'Berufsordnung für Rechtsanwälte (BORA), Stand 01.12.2025')}</li>
<li>${ext(RULES.rvg, 'Rechtsanwaltsvergütungsgesetz (RVG)')}</li>
</ul>
<p>In der Türkei gelten insbesondere:</p>
<ul>
<li>${ext(RULES.avukatlik, 'Avukatlık Kanunu (Gesetz Nr. 1136 über die Anwaltschaft)')}</li>
<li>${ext(RULES.tbb, 'Berufsregeln und Werbeverbotsverordnung der Union der türkischen Anwaltskammern (Türkiye Barolar Birliği)')}</li>
</ul>
<h2>Berufshaftpflichtversicherung</h2>
${insuranceText(lang)}
${taxIds(['Umsatzsteuer-Identifikationsnummer', 'Wirtschafts-Identifikationsnummer'])}
<h2>Verbraucherstreitbeilegung</h2>
<p>Für vermögensrechtliche Streitigkeiten zwischen Mitgliedern von Rechtsanwaltskammern und ihren Auftraggebern besteht nach § 191f BRAO die Schlichtungsstelle der Rechtsanwaltschaft (${site(SCHLICHTUNG)}). Die Teilnahme an einem Schlichtungsverfahren ist freiwillig. Dieser Hinweis enthält keine Erklärung, an einem solchen Verfahren teilzunehmen.</p>
<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
<p>${h(L.name)}, Anschrift wie oben.</p>
<h2>Haftung für Inhalte</h2>
<p>Die Inhalte dieser Website dienen der allgemeinen Information und stellen keine Rechtsberatung dar. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte wird trotz sorgfältiger Prüfung keine Gewähr übernommen. Für Inhalte externer Links sind ausschließlich deren Betreiber verantwortlich.</p>`,
    };
  }
  if (lang === 'en') {
    return {
      title: 'Legal Notice (Impressum)',
      body: `${translationNote(lang, 'imprint')}
<h2>Information pursuant to § 5 DDG (German Digital Services Act)</h2>
<p>${h(L.name)}<br>Avukat (Türkei)<br>${addrDe}</p>
<h2>Contact</h2>
<p>${contactLines(lang)}</p>
<h2>Professional title and scope of practice</h2>
<p>Professional title: <strong>Avukat (Türkei)</strong>. The professional title was conferred in the Republic of Türkiye.</p>
<p>${h(scopeNotice.en)}</p>
<h2>Bar memberships</h2>
<h3>Competent bar and supervisory authority in Germany</h3>
<p>Rechtsanwaltskammer Düsseldorf (Düsseldorf Bar)<br>${chamber(L.barDe, lang, `Membership no.: ${h(L.barDe.memberNo)}`)}</p>
<h3>Bar in Türkiye</h3>
<p>İzmir Barosu (İzmir Bar Association)<br>${chamber(L.barTr, lang, reg('Registration no.'))}</p>
<h2>Professional rules</h2>
<p>In Germany, in particular:</p>
<ul>
<li>${ext(RULES.brao, 'Federal Lawyers’ Act (Bundesrechtsanwaltsordnung, BRAO)')}</li>
<li>${ext(RULES.bora, 'Professional Code for Lawyers (Berufsordnung für Rechtsanwälte, BORA), as of 01.12.2025')}</li>
<li>${ext(RULES.rvg, 'Lawyers’ Remuneration Act (Rechtsanwaltsvergütungsgesetz, RVG)')}</li>
</ul>
<p>In Türkiye, in particular:</p>
<ul>
<li>${ext(RULES.avukatlik, 'Avukatlık Kanunu (Attorneys’ Act No. 1136)')}</li>
<li>${ext(RULES.tbb, 'Professional rules and advertising ban regulation of the Union of Turkish Bar Associations (Türkiye Barolar Birliği)')}</li>
</ul>
<h2>Professional liability insurance</h2>
${insuranceText(lang)}
${taxIds(['VAT identification number', 'Business identification number (W-IdNr.)'])}
<h2>Consumer dispute resolution</h2>
<p>Under § 191f BRAO, the Arbitration Board of the German Bar (Schlichtungsstelle der Rechtsanwaltschaft, ${site(SCHLICHTUNG)}) exists for disputes over financial matters between members of German bars and their clients. Participation in its proceedings is voluntary. This notice does not constitute a declaration of willingness to take part in such proceedings.</p>
<h2>Responsible for content under § 18(2) MStV</h2>
<p>${h(L.name)}, address as above.</p>
<h2>Liability for content</h2>
<p>The content of this website is for general information only and does not constitute legal advice. Despite careful review, no guarantee is given that the content is accurate, complete or up to date. The operators of linked external websites are solely responsible for their content.</p>`,
    };
  }
  if (lang === 'nl') {
    return {
      title: 'Colofon (Impressum)',
      body: `${translationNote(lang, 'imprint')}
<h2>Gegevens volgens § 5 DDG (Duitse wet digitale diensten)</h2>
<p>${h(L.name)}<br>Avukat (Türkei)<br>${addrDe}</p>
<h2>Contact</h2>
<p>${contactLines(lang)}</p>
<h2>Beroepstitel en reikwijdte van de praktijk</h2>
<p>Beroepstitel: <strong>Avukat (Türkei)</strong>. De beroepstitel is verleend in de Republiek Turkije.</p>
<p>${h(scopeNotice.nl)}</p>
<h2>Lidmaatschap van ordes</h2>
<h3>Bevoegde orde en toezichthouder in Duitsland</h3>
<p>Rechtsanwaltskammer Düsseldorf (Orde van Advocaten Düsseldorf)<br>${chamber(L.barDe, lang, `Lidmaatschapsnummer: ${h(L.barDe.memberNo)}`)}</p>
<h3>Orde in Turkije</h3>
<p>İzmir Barosu (Orde van Advocaten İzmir)<br>${chamber(L.barTr, lang, reg('Registratienummer'))}</p>
<h2>Beroepsregels</h2>
<p>In Duitsland gelden met name:</p>
<ul>
<li>${ext(RULES.brao, 'Duitse advocatenwet (Bundesrechtsanwaltsordnung, BRAO)')}</li>
<li>${ext(RULES.bora, 'Duitse gedragsregels voor advocaten (Berufsordnung für Rechtsanwälte, BORA), stand 01.12.2025')}</li>
<li>${ext(RULES.rvg, 'Duitse wet op de vergoeding van advocaten (Rechtsanwaltsvergütungsgesetz, RVG)')}</li>
</ul>
<p>In Turkije gelden met name:</p>
<ul>
<li>${ext(RULES.avukatlik, 'Avukatlık Kanunu (advocatenwet nr. 1136)')}</li>
<li>${ext(RULES.tbb, 'Beroepsregels en reclameverbod van de Unie van Turkse Ordes van Advocaten (Türkiye Barolar Birliği)')}</li>
</ul>
<h2>Beroepsaansprakelijkheidsverzekering</h2>
${insuranceText(lang)}
${taxIds(['Btw-identificatienummer', 'Bedrijfsidentificatienummer (W-IdNr.)'])}
<h2>Geschillenbeslechting voor consumenten</h2>
<p>Voor vermogensrechtelijke geschillen tussen leden van Duitse ordes van advocaten en hun opdrachtgevers bestaat op grond van § 191f BRAO de geschillencommissie van de Duitse advocatuur (Schlichtungsstelle der Rechtsanwaltschaft, ${site(SCHLICHTUNG)}). Deelname aan een procedure is vrijwillig. Deze vermelding houdt geen verklaring van bereidheid tot deelname in.</p>
<h2>Verantwoordelijk voor de inhoud volgens § 18 lid 2 MStV</h2>
<p>${h(L.name)}, adres zoals hierboven.</p>
<h2>Aansprakelijkheid voor de inhoud</h2>
<p>De inhoud van deze website is uitsluitend bedoeld als algemene informatie en vormt geen juridisch advies. Ondanks zorgvuldige controle wordt niet ingestaan voor de juistheid, volledigheid en actualiteit van de inhoud. Voor de inhoud van externe links zijn uitsluitend de beheerders daarvan verantwoordelijk.</p>`,
    };
  }
  return {
    title: 'Yasal Bilgiler (Impressum)',
    body: `
<p class="muted small">Bu metin Türkçe bilgilendirme amacı taşır; § 5 DDG kapsamındaki <a href="${paths.imprint.de}" hreflang="de">Almanca Impressum</a> esas alınır.</p>
<h2>Avukat bilgileri</h2>
<p>${h(L.name)}<br>Avukat (Türkei)<br>${addrDe}</p>
<h2>İletişim</h2>
<p>${contactLines(lang)}</p>
<h2>Mesleki unvan ve faaliyet kapsamı</h2>
<p>Mesleki unvan: <strong>Avukat (Türkei)</strong>. Unvan Türkiye Cumhuriyeti’nde kazanılmıştır.</p>
<p>${h(scopeNotice.tr)}</p>
<h2>Baro kayıtları</h2>
<h3>Almanya’daki yetkili baro ve denetim makamı</h3>
<p>Rechtsanwaltskammer Düsseldorf<br>${chamber(L.barDe, lang, `Üyelik no.: ${h(L.barDe.memberNo)}, kayıt tarihi 31.10.2024`)}</p>
<h3>Türkiye’deki baro</h3>
<p>İzmir Barosu<br>${chamber(L.barTr, lang, reg('Sicil no.'))}<br>Ruhsat tarihi: 30.01.2018<br>Hukuk bürosu: ${h(L.office)}${C.addressTr ? `, ${h(C.addressTr.street)}, ${h(C.addressTr.city)}` : ''}</p>
<h2>Meslek kuralları</h2>
<p>Almanya’da başlıca:</p>
<ul>
<li>${ext(RULES.brao, 'Federal Avukatlık Kanunu (Bundesrechtsanwaltsordnung, BRAO)')}</li>
<li>${ext(RULES.bora, 'Avukatlık Meslek Kuralları (Berufsordnung für Rechtsanwälte, BORA), 01.12.2025 tarihli metin')}</li>
<li>${ext(RULES.rvg, 'Avukatlık Ücret Kanunu (Rechtsanwaltsvergütungsgesetz, RVG)')}</li>
</ul>
<p>Türkiye’de başlıca:</p>
<ul>
<li>${ext(RULES.avukatlik, '1136 sayılı Avukatlık Kanunu')}</li>
<li>${ext(RULES.tbb, 'Türkiye Barolar Birliği Meslek Kuralları ve Reklam Yasağı Yönetmeliği')}</li>
</ul>
<h2>Mesleki sorumluluk sigortası</h2>
${insuranceText(lang)}
${taxIds(['KDV kimlik numarası (USt-IdNr.)', 'Ekonomik kimlik numarası (W-IdNr.)'])}
<h2>Tüketici uyuşmazlıklarının çözümü</h2>
<p>Almanya’daki baro üyeleri ile müvekkilleri arasındaki malvarlığına ilişkin uyuşmazlıklar için § 191f BRAO uyarınca Schlichtungsstelle der Rechtsanwaltschaft (${site(SCHLICHTUNG)}) bulunmaktadır. Bu sürece katılım gönüllüdür. Bu bilgilendirme, sürece katılma beyanı içermez.</p>
<h2>§ 18 Abs. 2 MStV uyarınca içerikten sorumlu kişi</h2>
<p>${h(L.name)}, adres yukarıdaki gibidir.</p>
<h2>Sorumluluk</h2>
<p>Bu sitedeki içerikler genel bilgilendirme amacı taşır, reklam niteliğinde değildir ve hukuki danışmanlık yerine geçmez. Site aracılığıyla iletilen mesaj veya randevu talepleri avukat–müvekkil ilişkisi kurmaz.</p>`,
  };
}

// Cloudflare: site bu ağ üzerinden sunulur; form içerikleri de buradan geçer.
function cdnText(lang) {
  if (!P.cdnProvider) return '';
  const c = h(P.cdnProvider);
  return `<p>${
    {
      de: `<strong>Auslieferung über Cloudflare.</strong> Die Website wird über das Netzwerk von ${c} ausgeliefert. Cloudflare nimmt alle Anfragen entgegen und leitet sie an den Server weiter; dabei werden IP-Adresse, technische Verbindungsdaten und die übertragenen Inhalte einschließlich Ihrer Formulareingaben verarbeitet. Zweck ist die schnelle und sichere Auslieferung und die Abwehr von Angriffen; Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Eine Verarbeitung in den USA ist möglich. Cloudflare ist nach eigenen Angaben nach dem EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO) und verwendet ergänzend die Standardvertragsklauseln der EU-Kommission (Art. 46 DSGVO).`,
      en: `<strong>Delivery via Cloudflare.</strong> The website is delivered via the network of ${c}. Cloudflare receives all requests and forwards them to the server; in doing so, it processes the IP address, technical connection data and the transmitted content, including what you enter in the forms. The purpose is fast and secure delivery and protection against attacks; the legal basis is Art. 6(1)(f) GDPR. Processing in the USA is possible. Cloudflare states that it is certified under the EU-US Data Privacy Framework (Art. 45 GDPR) and additionally uses the European Commission’s standard contractual clauses (Art. 46 GDPR).`,
      nl: `<strong>Levering via Cloudflare.</strong> De website wordt geleverd via het netwerk van ${c}. Cloudflare ontvangt alle verzoeken en stuurt ze door naar de server; daarbij worden het IP-adres, technische verbindingsgegevens en de verzonden inhoud, inclusief wat u in de formulieren invult, verwerkt. Het doel is een snelle en veilige levering en bescherming tegen aanvallen; de rechtsgrondslag is art. 6 lid 1 sub f AVG. Verwerking in de VS is mogelijk. Cloudflare is naar eigen zeggen gecertificeerd onder het EU-US Data Privacy Framework (art. 45 AVG) en gebruikt aanvullend de standaardcontractbepalingen van de Europese Commissie (art. 46 AVG).`,
      tr: `<strong>Cloudflare üzerinden sunum.</strong> Site, ${c} ağı üzerinden sunulur. Cloudflare bütün istekleri karşılayıp sunucuya iletir; bu sırada IP adresi, teknik bağlantı verileri ve formlara yazdıklarınız dâhil iletilen içerik işlenir. Amaç sitenin hızlı ve güvenli sunulması ve saldırılara karşı korunmasıdır; işleme meşru menfaate dayanır (GDPR m. 6/1-f, KVKK m. 5/2-f). Verilerin ABD’de işlenmesi mümkündür. Cloudflare, kendi beyanına göre AB–ABD Veri Gizliliği Çerçevesi (Data Privacy Framework) kapsamında sertifikalıdır ve ayrıca AB Komisyonunun standart sözleşme maddelerini kullanır.`,
    }[lang]
  }</p>`;
}

// WhatsApp bildirimi yalnızca sunucuda gerçekten açıksa (OPENWA_URL) metinde yer alır.
// İçeriği src/whatsapp.js belirler; orada bir şey değişirse bu metin de güncellenmelidir.
function whatsappText(lang) {
  if (!process.env.OPENWA_URL) return '';
  return `<p>${
    {
      de: 'Zusätzlich erhält die Kanzlei über WhatsApp (WhatsApp Ireland Limited) einen internen Hinweis auf neue Anfragen. Er enthält nur die Referenznummer und den Zeitpunkt des Termins bzw. den Hinweis, dass eine Nachricht eingegangen ist, nicht aber Ihren Namen, Ihre Kontaktdaten oder den Inhalt Ihrer Anfrage.',
      en: 'In addition, the law office receives an internal alert about new enquiries via WhatsApp (WhatsApp Ireland Limited). It contains only the reference number and the time of the appointment, or a note that a message has arrived, but not your name, contact details or the content of your enquiry.',
      nl: 'Daarnaast ontvangt het kantoor via WhatsApp (WhatsApp Ireland Limited) een interne melding van nieuwe aanvragen. Die bevat alleen het referentienummer en het tijdstip van de afspraak, of de vermelding dat er een bericht is binnengekomen, maar niet uw naam, contactgegevens of de inhoud van uw vraag.',
      tr: 'Yeni talepler avukata ayrıca WhatsApp (WhatsApp Ireland Limited) üzerinden kısa bir iç bildirimle haber verilir. Bu bildirimde yalnızca referans numarası ve randevu zamanı ya da yeni bir mesaj geldiği bilgisi bulunur; adınız, iletişim bilgileriniz ve talebinizin içeriği yer almaz.',
    }[lang]
  }</p>\n`;
}

function privacy(lang) {
  const days = P.retentionDays;
  const statDays = config.stats?.retentionDays ?? 400;
  if (lang === 'de') {
    return {
      title: 'Datenschutzerklärung',
      body: `
<h2>1. Verantwortliche</h2>
<p>${h(L.name)}, Avukat (Türkei)<br>${addrDe}<br>${contactLines(lang)}</p>
<h2>2. Grundsätze</h2>
<p>Diese Website kommt ohne Analyse- und Trackingdienste Dritter, ohne Social-Media-Plugins und ohne eingebettete Inhalte Dritter aus. Schriftarten werden vom eigenen Server geladen; es wird dafür keine Verbindung zu Google Fonts aufgebaut. Um zu erkennen, welche Seiten gelesen werden, wird ausschließlich eine eigene, cookielose Reichweitenmessung auf dem Server dieser Website eingesetzt (siehe Abschnitt 3).</p>
<h2>3. Hosting und Server-Logfiles</h2>
<p>Die Website wird gehostet bei: ${val(P.hostingProvider, lang)} (Serverstandort: ${val(P.hostingLocation, lang)}). Beim Aufruf der Website verarbeitet der Server technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browsertyp), um die Website auszuliefern und ihre Sicherheit zu gewährleisten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Abgesehen von der nachfolgend beschriebenen Reichweitenmessung speichert die Anwendung selbst keine Zugriffsprotokolle; IP-Adressen werden zur Missbrauchsabwehr ausschließlich kurzzeitig im Arbeitsspeicher gehalten.</p>
${cdnText(lang)}
<p><strong>Reichweitenmessung.</strong> Beim Aufruf einer Seite wird ohne Cookies und ohne Speicherung von Informationen in Ihrem Browser eine kurze Messmeldung an den Server dieser Website gesendet. Gespeichert werden die aufgerufene Seite, Datum und Uhrzeit, der Domainname der verweisenden Website, das Land, der Gerätetyp und die Browserfamilie sowie Verweildauer und Scrolltiefe. Ihre IP-Adresse wird nicht gespeichert. Aus IP-Adresse und Browsertyp wird mit einem täglich wechselnden Zufallsschlüssel ein nicht umkehrbarer Kurzwert (Hash) gebildet, der allein dazu dient, Besuche innerhalb eines Tages zu zählen. Der Schlüssel wird täglich verworfen; eine Wiedererkennung über mehrere Tage oder eine Identifizierung ist damit nicht möglich. Die Daten werden nicht an Dritte weitergegeben, nicht mit anderen Daten zusammengeführt und spätestens nach ${statDays} Tagen gelöscht. Sendet Ihr Browser das Signal „Do Not Track“ oder „Global Privacy Control“, wird Ihr Besuch nicht gemessen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer bedarfsgerechten Gestaltung des Informationsangebots). Zugriffe automatisierter Programme (Suchmaschinen- und KI-Crawler) werden lediglich als Tagessumme je Programm gezählt.</p>
<h2>4. Kontaktformular und Terminbuchung</h2>
<p>Wenn Sie das Kontaktformular oder die Terminbuchung nutzen, verarbeiten wir die von Ihnen angegebenen Daten (Name, E-Mail-Adresse, Telefonnummer, Rechtsgebiet, gewünschter Termin, Gesprächsart, Ihre Nachricht bzw. Kurzbeschreibung). Zweck ist die Bearbeitung Ihrer Anfrage und die Vereinbarung eines Gesprächstermins.</p>
<p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen auf Ihre Anfrage). Eine Einwilligung wird für das Absenden der Formulare nicht verlangt. Die Pflichtangaben sind weder gesetzlich noch vertraglich vorgeschrieben; ohne sie kann die Anfrage jedoch nicht bearbeitet werden. Die Bestätigung des Hinweises, dass die Rechtsberatung kostenpflichtig ist, dient nur der Information und wird nicht gespeichert.</p>
<p>Bitte übermitteln Sie über die Website keine vertraulichen Einzelheiten, keine besonderen Kategorien personenbezogener Daten (z. B. Gesundheitsdaten) und keine Angaben zu strafrechtlichen Verurteilungen oder Straftaten. Teilen Sie solche Daten dennoch mit, werden sie nur verarbeitet, soweit dies zur Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen erforderlich ist (Art. 9 Abs. 2 lit. f DSGVO) bzw. soweit Art. 10 DSGVO dies zulässt.</p>
<p>Die Daten werden in einer Datenbank auf dem Server der Website gespeichert und automatisch ${days} Tage nach dem Termin bzw. nach Eingang der Nachricht gelöscht, sofern kein Mandat zustande kommt. Kommt ein Mandat zustande, gelten die berufsrechtlichen Aufbewahrungspflichten.</p>
<p>Ihre Angaben werden der Kanzlei zusätzlich per E-Mail gemeldet; Sie selbst erhalten bei Terminanfragen E-Mails zum Stand der Anfrage. Der Versand erfolgt über: ${val(P.mailProvider, lang)}. Kopien im E-Mail-Postfach werden von der automatischen Löschung nicht erfasst; sie werden gelöscht, sobald sie für die genannten Zwecke nicht mehr erforderlich sind und keine Aufbewahrungspflichten bestehen.</p>
${whatsappText(lang)}<p>Eine automatisierte Entscheidungsfindung einschließlich Profiling (Art. 22 DSGVO) findet nicht statt.</p>
<h2>5. Cookies</h2>
<p>Für Besucherinnen und Besucher setzt diese Website keine Cookies. Lediglich für den passwortgeschützten Verwaltungsbereich wird ein technisch notwendiges Sitzungscookie verwendet (§ 25 Abs. 2 Nr. 2 TDDDG). Siehe <a href="${paths.cookies.de}">Cookie-Richtlinie</a>.</p>
<h2>6. Ihre Rechte</h2>
<p>Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21). Eine erteilte Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen.</p>
<p><strong>Widerspruchsrecht (Art. 21 DSGVO): Soweit die Verarbeitung auf Art. 6 Abs. 1 lit. f DSGVO beruht, können Sie ihr aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit widersprechen.</strong></p>
<p>Sie haben zudem das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren. Zuständig ist die Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen (<a href="https://www.ldi.nrw.de" rel="noopener" target="_blank">ldi.nrw.de</a>).</p>
<h2>7. Verschwiegenheit</h2>
<p>Alle Angaben unterliegen der anwaltlichen Verschwiegenheitspflicht (§ 43a Abs. 2 BRAO, § 2 BORA, § 203 StGB).</p>
<p class="muted small">Stand: ${P.updated}</p>`,
    };
  }
  if (lang === 'en') {
    return {
      title: 'Privacy Policy',
      body: `${translationNote(lang, 'privacy')}
<h2>1. Controller</h2>
<p>${h(L.name)}, Avukat (Türkei)<br>${addrDe}<br>${contactLines(lang)}</p>
<h2>2. Principles</h2>
<p>This website does not use third-party analytics or tracking services, social media plugins or embedded third-party content. Fonts are loaded from our own server; no connection to Google Fonts is made for this purpose. To see which pages are read, the website uses only its own cookieless audience measurement, which runs on the website’s server (see section 3).</p>
<h2>3. Hosting and server log files</h2>
<p>The website is hosted by: ${val(P.hostingProvider, lang)} (server location: ${val(P.hostingLocation, lang)}). When you visit the website, the server processes technically necessary data (IP address, date and time, page requested, browser type) in order to deliver the website and ensure its security. The legal basis is Art. 6(1)(f) GDPR. Apart from the audience measurement described below, the application itself does not store access logs; IP addresses are held only briefly in memory to prevent misuse.</p>
${cdnText(lang)}
<p><strong>Audience measurement.</strong> When you open a page, a short measurement message is sent to the website’s own server without cookies and without storing any information in your browser. The following is recorded: the page viewed, date and time, the domain name of the referring website, the country, the device type and browser family, and the time spent on the page and scroll depth. Your IP address is not stored. A non-reversible short value (hash) is generated from the IP address and browser type using a random key that changes every day; it serves only to count visits within a single day. The key is discarded daily, so you cannot be recognised across several days or identified. The data is not passed on to third parties, is not combined with other data and is deleted after ${statDays} days at the latest. If your browser sends a “Do Not Track” or “Global Privacy Control” signal, your visit is not measured. The legal basis is Art. 6(1)(f) GDPR (legitimate interest in designing the information on this website according to readers’ needs). Requests from automated programs (search engine and AI crawlers) are counted only as a daily total per program.</p>
<h2>4. Contact form and appointment booking</h2>
<p>If you use the contact form or appointment booking, we process the data you provide (name, email address, telephone number, practice area, requested appointment, type of consultation, your message or brief description). The purpose is to handle your enquiry and arrange a consultation.</p>
<p>The legal basis is Art. 6(1)(b) GDPR (pre-contractual measures taken at your request). Consent is not required in order to submit the forms. Providing the mandatory details is neither a statutory nor a contractual requirement, but your enquiry cannot be handled without them. The confirmation that you have been informed that legal consultation is a paid service is for information only and is not stored.</p>
<p>Please do not send confidential details, special categories of personal data (e.g. health data) or information on criminal convictions or offences through the website. If you nevertheless provide such data, it is processed only where necessary for the establishment, exercise or defence of legal claims (Art. 9(2)(f) GDPR) or where Art. 10 GDPR permits.</p>
<p>The data is stored in a database on the website’s server and automatically deleted ${days} days after the appointment or after receipt of the message, unless a lawyer–client relationship is established. If a relationship is established, the statutory professional retention obligations apply.</p>
<p>Your details are also reported to the law office by email; if you request an appointment, you receive emails about the status of your request. Emails are sent via: ${val(P.mailProvider, lang)}. Copies in the mailbox are not covered by the automatic deletion; they are deleted as soon as they are no longer needed for these purposes and no retention obligations apply.</p>
${whatsappText(lang)}<p>There is no automated decision-making, including profiling (Art. 22 GDPR).</p>
<h2>5. Cookies</h2>
<p>This website does not set any cookies for visitors. A technically necessary session cookie is used only in the password-protected administration area (§ 25(2) no. 2 TDDDG). See the <a href="${paths.cookies.en}">cookie policy</a>.</p>
<h2>6. Your rights</h2>
<p>You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of processing (Art. 18), data portability (Art. 20) and objection (Art. 21). You may withdraw any consent you have given at any time with effect for the future.</p>
<p><strong>Right to object (Art. 21 GDPR): Where processing is based on Art. 6(1)(f) GDPR, you may object to it at any time on grounds relating to your particular situation.</strong></p>
<p>You also have the right to lodge a complaint with a data protection supervisory authority, in particular in the EU member state of your habitual residence. The authority responsible for us is the Data Protection and Freedom of Information Commissioner of North Rhine-Westphalia (Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen, <a href="https://www.ldi.nrw.de" rel="noopener" target="_blank">ldi.nrw.de</a>).</p>
<h2>7. Confidentiality</h2>
<p>All information is subject to the lawyer’s duty of professional confidentiality (§ 43a(2) BRAO, § 2 BORA, § 203 of the German Criminal Code).</p>
<p class="muted small">Last updated: ${P.updated}</p>`,
    };
  }
  if (lang === 'nl') {
    return {
      title: 'Privacyverklaring',
      body: `${translationNote(lang, 'privacy')}
<h2>1. Verwerkingsverantwoordelijke</h2>
<p>${h(L.name)}, Avukat (Türkei)<br>${addrDe}<br>${contactLines(lang)}</p>
<h2>2. Uitgangspunten</h2>
<p>Deze website gebruikt geen analyse- of trackingdiensten van derden, geen social-media-plug-ins en geen ingesloten inhoud van derden. Lettertypen worden vanaf onze eigen server geladen; er wordt daarvoor geen verbinding gemaakt met Google Fonts. Om te zien welke pagina’s worden gelezen, gebruikt de website uitsluitend een eigen bereikmeting zonder cookies, die op de server van de website draait (zie onderdeel 3).</p>
<h2>3. Hosting en serverlogbestanden</h2>
<p>De website wordt gehost door: ${val(P.hostingProvider, lang)} (serverlocatie: ${val(P.hostingLocation, lang)}). Bij een bezoek aan de website verwerkt de server technisch noodzakelijke gegevens (IP-adres, datum en tijd, opgevraagde pagina, browsertype) om de website te leveren en de beveiliging ervan te waarborgen. De rechtsgrondslag is art. 6 lid 1 sub f AVG. Afgezien van de hierna beschreven bereikmeting slaat de applicatie zelf geen toegangslogs op; IP-adressen worden ter voorkoming van misbruik alleen kortstondig in het werkgeheugen bewaard.</p>
${cdnText(lang)}
<p><strong>Bereikmeting.</strong> Wanneer u een pagina opent, wordt zonder cookies en zonder opslag van informatie in uw browser een korte meetmelding naar de eigen server van de website gestuurd. Vastgelegd worden: de bekeken pagina, datum en tijd, de domeinnaam van de verwijzende website, het land, het soort apparaat en de browserfamilie, en de tijd op de pagina en de scrolldiepte. Uw IP-adres wordt niet opgeslagen. Uit het IP-adres en het browsertype wordt met een willekeurige sleutel die dagelijks wisselt een niet-omkeerbare korte waarde (hash) berekend, die alleen dient om bezoeken binnen één dag te tellen. De sleutel wordt dagelijks weggegooid; herkenning over meerdere dagen of identificatie is daardoor niet mogelijk. De gegevens worden niet aan derden doorgegeven, niet met andere gegevens gecombineerd en uiterlijk na ${statDays} dagen verwijderd. Stuurt uw browser het signaal „Do Not Track” of „Global Privacy Control”, dan wordt uw bezoek niet gemeten. De rechtsgrondslag is art. 6 lid 1 sub f AVG (gerechtvaardigd belang bij het afstemmen van de informatie op deze website op de behoefte van lezers). Verzoeken van geautomatiseerde programma’s (crawlers van zoekmachines en AI-diensten) worden alleen als dagtotaal per programma geteld.</p>
<h2>4. Contactformulier en afspraken</h2>
<p>Als u het contactformulier of de afsprakenmodule gebruikt, verwerken wij de gegevens die u opgeeft (naam, e-mailadres, telefoonnummer, rechtsgebied, gewenste afspraak, soort gesprek, uw bericht of korte omschrijving). Het doel is de behandeling van uw vraag en het plannen van een gesprek.</p>
<p>De rechtsgrondslag is art. 6 lid 1 sub b AVG (precontractuele maatregelen op uw verzoek). Voor het versturen van de formulieren is geen toestemming vereist. Het verstrekken van de verplichte gegevens is niet wettelijk of contractueel voorgeschreven, maar zonder die gegevens kan uw vraag niet worden behandeld. De bevestiging dat u erover bent geïnformeerd dat aan juridisch advies kosten zijn verbonden, dient alleen ter informatie en wordt niet opgeslagen.</p>
<p>Stuur via de website geen vertrouwelijke details, bijzondere categorieën van persoonsgegevens (bijvoorbeeld gezondheidsgegevens) of gegevens over strafrechtelijke veroordelingen of strafbare feiten. Verstrekt u zulke gegevens toch, dan worden ze alleen verwerkt voor zover dat nodig is voor de instelling, uitoefening of onderbouwing van een rechtsvordering (art. 9 lid 2 sub f AVG) of voor zover art. 10 AVG dat toestaat.</p>
<p>De gegevens worden opgeslagen in een database op de server van de website en automatisch ${days} dagen na de afspraak of na ontvangst van het bericht verwijderd, tenzij er een opdrachtrelatie tot stand komt. In dat geval gelden de beroepsrechtelijke bewaarplichten.</p>
<p>Uw gegevens worden daarnaast per e-mail aan het kantoor gemeld; bij een afspraakaanvraag ontvangt u zelf e-mails over de status. De verzending verloopt via: ${val(P.mailProvider, lang)}. Kopieën in de mailbox vallen niet onder de automatische verwijdering; ze worden verwijderd zodra ze voor deze doeleinden niet meer nodig zijn en er geen bewaarplicht geldt.</p>
${whatsappText(lang)}<p>Er vindt geen geautomatiseerde besluitvorming plaats, ook geen profilering (art. 22 AVG).</p>
<h2>5. Cookies</h2>
<p>Deze website plaatst geen cookies bij bezoekers. Alleen in het met een wachtwoord beveiligde beheergedeelte wordt een technisch noodzakelijke sessiecookie gebruikt (§ 25 lid 2 nr. 2 TDDDG). Zie het <a href="${paths.cookies.nl}">cookiebeleid</a>.</p>
<h2>6. Uw rechten</h2>
<p>U hebt recht op inzage (art. 15 AVG), rectificatie (art. 16), wissing (art. 17), beperking van de verwerking (art. 18), overdraagbaarheid van gegevens (art. 20) en bezwaar (art. 21). Een gegeven toestemming kunt u op elk moment met werking voor de toekomst intrekken.</p>
<p><strong>Recht van bezwaar (art. 21 AVG): Voor zover de verwerking berust op art. 6 lid 1 sub f AVG, kunt u daartegen op elk moment bezwaar maken om redenen die verband houden met uw specifieke situatie.</strong></p>
<p>U hebt bovendien het recht een klacht in te dienen bij een toezichthoudende autoriteit, met name in de EU-lidstaat waar u woont; in Nederland is dat de Autoriteit Persoonsgegevens (<a href="https://www.autoriteitpersoonsgegevens.nl" rel="noopener" target="_blank">autoriteitpersoonsgegevens.nl</a>). Voor ons bevoegd is de toezichthouder van Noordrijn-Westfalen (Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen, <a href="https://www.ldi.nrw.de" rel="noopener" target="_blank">ldi.nrw.de</a>).</p>
<h2>7. Geheimhouding</h2>
<p>Alle gegevens vallen onder de beroepsgeheimhoudingsplicht van de advocaat (§ 43a lid 2 BRAO, § 2 BORA, § 203 van het Duitse Wetboek van Strafrecht).</p>
<p class="muted small">Bijgewerkt: ${P.updated}</p>`,
    };
  }
  return {
    title: 'Gizlilik ve KVKK Aydınlatma Metni',
    body: `
<h2>1. Veri sorumlusu</h2>
<p>Av. ${h(L.name)}<br>${addrDe}<br>${contactLines(lang)}</p>
<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) m. 10 ve AB Genel Veri Koruma Tüzüğü (GDPR / DSGVO) kapsamında hazırlanmıştır.</p>
<h2>2. Genel ilkeler</h2>
<p>Bu sitede üçüncü taraflara ait analiz veya takip araçları, sosyal medya eklentileri ya da gömülü içerikler kullanılmaz. Yazı tipleri sitenin kendi sunucusundan yüklenir. Hangi sayfaların okunduğunu görebilmek için yalnızca sitenin kendi sunucusunda çalışan, çerez kullanmayan bir erişim ölçümü yapılır (bkz. 3. bölüm).</p>
<h2>3. İşlenen kişisel veriler ve amaçlar</h2>
<p>İletişim formu veya randevu sistemi aracılığıyla ilettiğiniz ad soyad, e-posta adresi, telefon numarası, hukuki konu, görüşme türü ve tarihi ile kısa açıklamanız; talebinizin yanıtlanması ve görüşme randevusunun planlanması amacıyla işlenir.</p>
<p>Siteye erişim sırasında sunucu tarafından teknik olarak gerekli veriler (IP adresi, tarih ve saat, ziyaret edilen sayfa, tarayıcı türü) sitenin sunulması ve güvenliği amacıyla işlenir. Uygulama, aşağıda açıklanan erişim ölçümü dışında erişim kaydı tutmaz; IP adresleri kötüye kullanımı önlemek amacıyla yalnızca kısa süreli olarak bellekte tutulur.</p>
${cdnText(lang)}
<p><strong>Erişim ölçümü.</strong> Bir sayfayı açtığınızda, çerez kullanılmadan ve tarayıcınıza herhangi bir bilgi kaydedilmeden sitenin kendi sunucusuna kısa bir ölçüm bildirimi gönderilir. Kaydedilenler şunlardır: açılan sayfa, tarih ve saat, sizi siteye yönlendiren sitenin alan adı, ülke, cihaz türü ve tarayıcı ailesi, sayfada geçirilen süre ve kaydırma oranı. IP adresiniz kaydedilmez. IP adresi ve tarayıcı türünden, her gün değişen rastgele bir anahtarla geri döndürülemeyen kısa bir değer (özet) üretilir; bu değer yalnızca aynı gün içindeki ziyaretleri saymaya yarar. Anahtar her gün silindiği için günler arasında tanınmanız veya kimliğinizin belirlenmesi mümkün değildir. Veriler üçüncü kişilere aktarılmaz, başka verilerle birleştirilmez ve en geç ${statDays} gün sonra silinir. Tarayıcınız “izlenmek istemiyorum” sinyali (Do Not Track veya Global Privacy Control) gönderiyorsa ziyaretiniz ölçülmez. Otomatik programların (arama motoru ve yapay zekâ tarayıcıları) istekleri yalnızca programın adına göre günlük toplam olarak sayılır.</p>
<h2>4. Hukuki sebepler</h2>
<p>Kişisel verileriniz KVKK m. 5/2-c (bir sözleşmenin kurulmasıyla doğrudan ilgili olması) ve m. 5/2-f (meşru menfaat) ile GDPR m. 6/1-b ve 6/1-f hükümlerine dayanılarak işlenir. Erişim ölçümü, site içeriğinin okur ilgisine göre düzenlenmesindeki meşru menfaate dayanır. Formların gönderilmesi için açık rıza istenmez. Zorunlu alanların doldurulması kanuni veya sözleşmesel bir yükümlülük değildir; ancak bu bilgiler olmadan talebiniz yanıtlanamaz. Danışmanlığın ücretli olduğu konusunda bilgilendirildiğinize ilişkin onay yalnızca bilgilendirme amaçlıdır ve kaydedilmez.</p>
<p>Lütfen site üzerinden gizli ayrıntı, sağlık bilgisi gibi özel nitelikli kişisel veri veya ceza mahkûmiyetine ve suçlara ilişkin bilgi paylaşmayın. Bu tür verileri yine de iletirseniz, bunlar yalnızca bir hakkın tesisi, kullanılması veya korunması için zorunlu olduğu ölçüde işlenir (KVKK m. 6/3-d, GDPR m. 9/2-f; ceza mahkûmiyeti ve suçlara ilişkin veriler bakımından GDPR m. 10). Otomatik karar verme veya profilleme yapılmaz.</p>
<h2>5. Aktarım ve saklama</h2>
<p>Site ${val(P.hostingProvider, lang)} tarafından barındırılmaktadır (sunucu konumu: ${val(P.hostingLocation, lang)}). Form bilgileriniz avukata ayrıca e-posta ile bildirilir; randevu taleplerinde size de talebin durumuna ilişkin e-posta gönderilir. E-postalar ${val(P.mailProvider, lang)} üzerinden iletilir. Sunucu ve hizmet sağlayıcıları Türkiye dışında bulunabilir; kişisel verilerin yurt dışına aktarılması KVKK m. 9’daki şartlara tabidir.</p>
${whatsappText(lang)}
<p>Veriler, sitenin sunucusundaki veritabanında saklanır ve vekâlet ilişkisi kurulmadığı takdirde randevu tarihinden veya mesajın alınmasından ${days} gün sonra otomatik olarak silinir. E-posta kutusundaki kopyalar otomatik silmeye dâhil değildir; bu amaçlar için gerekli olmaktan çıktığında ve saklama yükümlülüğü bulunmadığında silinir. Vekâlet ilişkisi kurulması hâlinde mevzuattaki saklama yükümlülükleri uygulanır.</p>
<h2>6. Çerezler</h2>
<p>Site ziyaretçiler için çerez kullanmaz. Yalnızca şifre korumalı yönetim alanında teknik olarak zorunlu bir oturum çerezi kullanılır. Ayrıntılar: <a href="${paths.cookies.tr}">Çerez politikası</a>.</p>
<h2>7. Haklarınız</h2>
<p>KVKK m. 11 uyarınca kişisel verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, işlemeye itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. GDPR kapsamında da erişim, düzeltme, silme, işlemeyi kısıtlama, veri taşınabilirliği ve itiraz haklarınız bulunmaktadır. <strong>Meşru menfaate dayanan işlemelere, özel durumunuzdan kaynaklanan sebeplerle her zaman itiraz edebilirsiniz (GDPR m. 21).</strong></p>
<p>Başvurularınızı yukarıdaki iletişim bilgileri aracılığıyla iletebilirsiniz. Ayrıca Kişisel Verileri Koruma Kurulu’na veya Almanya’da yetkili denetim makamı olan Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen’e şikâyette bulunabilirsiniz.</p>
<h2>8. Sır saklama yükümlülüğü</h2>
<p>İletilen tüm bilgiler avukatlık mesleğinin sır saklama yükümlülüğü kapsamındadır (Avukatlık Kanunu m. 36; § 43a Abs. 2 BRAO, § 2 BORA, § 203 StGB).</p>
<p class="muted small">Güncelleme: ${P.updated}</p>`,
  };
}

function cookies(lang) {
  if (lang === 'de') {
    return {
      title: 'Cookie-Richtlinie',
      body: `
<p class="lead">Diese Website setzt für Besucherinnen und Besucher keine Cookies und verwendet keine vergleichbaren Speichertechniken zu Analyse- oder Werbezwecken.</p>
<h2>Technisch notwendige Cookies</h2>
<p>Nur im passwortgeschützten Verwaltungsbereich wird nach der Anmeldung das Sitzungscookie <code>sid</code> gesetzt. Es dient ausschließlich der Anmeldung, ist mit den Attributen HttpOnly und SameSite=Strict versehen und läuft nach spätestens 8 Stunden ab. Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG; eine Einwilligung ist nicht erforderlich. Mit derselben Anmeldung wird das Cookie <code>olcme</code> gesetzt (Laufzeit ein Jahr); es bewirkt lediglich, dass Seitenaufrufe aus dem Browser der Verwalterin nicht in die Reichweitenmessung eingehen.</p>
<h2>Reichweitenmessung ohne Cookies</h2>
<p>Die in der <a href="${paths.privacy.de}">Datenschutzerklärung</a> beschriebene Reichweitenmessung setzt keine Cookies und speichert keine Informationen in Ihrem Browser.</p>
<h2>Kein Cookie-Banner</h2>
<p>Da keine einwilligungspflichtigen Cookies verwendet werden, wird kein Cookie-Banner angezeigt. Sollte sich dies ändern, wird diese Richtlinie angepasst und vorab Ihre Einwilligung eingeholt.</p>`,
    };
  }
  if (lang === 'en') {
    return {
      title: 'Cookie Policy',
      body: `${translationNote(lang, 'cookies')}
<p class="lead">This website does not set any cookies for visitors and does not use comparable storage technologies for analytics or advertising.</p>
<h2>Technically necessary cookies</h2>
<p>Only in the password-protected administration area is the session cookie <code>sid</code> set after login. It is used solely for authentication, carries the HttpOnly and SameSite=Strict attributes and expires after 8 hours at the latest. The legal basis is § 25(2) no. 2 TDDDG; consent is not required. The same login also sets the cookie <code>olcme</code> (valid for one year); its only effect is that page views from the administrator’s browser are left out of the audience measurement.</p>
<h2>Audience measurement without cookies</h2>
<p>The audience measurement described in the <a href="${paths.privacy.en}">privacy policy</a> sets no cookies and stores no information in your browser.</p>
<h2>No cookie banner</h2>
<p>As no cookies requiring consent are used, no cookie banner is shown. Should this change, this policy will be updated and your consent obtained in advance.</p>`,
    };
  }
  if (lang === 'nl') {
    return {
      title: 'Cookiebeleid',
      body: `${translationNote(lang, 'cookies')}
<p class="lead">Deze website plaatst geen cookies bij bezoekers en gebruikt geen vergelijkbare opslagtechnieken voor analyse- of advertentiedoeleinden.</p>
<h2>Technisch noodzakelijke cookies</h2>
<p>Alleen in het met een wachtwoord beveiligde beheergedeelte wordt na het inloggen de sessiecookie <code>sid</code> geplaatst. Deze dient uitsluitend voor het inloggen, heeft de kenmerken HttpOnly en SameSite=Strict en verloopt uiterlijk na 8 uur. De rechtsgrondslag is § 25 lid 2 nr. 2 TDDDG; toestemming is niet vereist. Bij dezelfde aanmelding wordt ook de cookie <code>olcme</code> geplaatst (geldig gedurende één jaar); deze zorgt er alleen voor dat paginaweergaven vanuit de browser van de beheerder niet in de bereikmeting worden meegeteld.</p>
<h2>Bereikmeting zonder cookies</h2>
<p>De in de <a href="${paths.privacy.nl}">privacyverklaring</a> beschreven bereikmeting plaatst geen cookies en slaat geen informatie op in uw browser.</p>
<h2>Geen cookiemelding</h2>
<p>Omdat er geen cookies worden gebruikt waarvoor toestemming nodig is, wordt geen cookiemelding getoond. Mocht dit veranderen, dan wordt dit beleid aangepast en vooraf uw toestemming gevraagd.</p>`,
    };
  }
  return {
    title: 'Çerez Politikası',
    body: `
<p class="lead">Bu site, ziyaretçiler için çerez veya analiz ve reklam amaçlı benzeri depolama teknolojileri kullanmaz.</p>
<h2>Zorunlu çerezler</h2>
<p>Yalnızca şifre korumalı yönetim alanında, giriş yapıldıktan sonra <code>sid</code> adlı oturum çerezi kullanılır. Bu çerez yalnızca oturumun sürdürülmesine hizmet eder, HttpOnly ve SameSite=Strict özellikleriyle tanımlanır ve en geç 8 saat sonra geçerliliğini yitirir. Aynı girişte <code>olcme</code> adlı ikinci bir çerez de yerleştirilir (bir yıl geçerlidir); tek işlevi, yöneticinin tarayıcısından yapılan sayfa görüntülemelerinin erişim ölçümüne katılmamasıdır.</p>
<h2>Çerezsiz erişim ölçümü</h2>
<p><a href="${paths.privacy.tr}">Gizlilik metninde</a> açıklanan erişim ölçümü çerez kullanmaz ve tarayıcınıza herhangi bir bilgi kaydetmez.</p>
<h2>Çerez bildirimi</h2>
<p>Onaya tabi çerez kullanılmadığından çerez bildirimi gösterilmez. Bu durum değişirse politika güncellenir ve önceden onayınız alınır.</p>`,
  };
}

const builders = { imprint, privacy, cookies };

// Yasal sayfaların arama sonuçlarında görünen kısa açıklamaları.
const descriptions = {
  imprint: {
    tr: 'Av. Sermin Güneş Keçeci künye bilgileri: mesleki unvan, baro kayıtları, Düsseldorf adresi, mesleki düzenlemeler ve § 206 BRAO kapsamı.',
    de: 'Impressum von Avukat (Türkei) Sermin Güneş Keçeci: Berufsbezeichnung, Kammerzugehörigkeit, Anschrift in Düsseldorf und berufsrechtliche Regelungen.',
    en: 'Legal notice of Sermin Güneş Keçeci: professional title, bar memberships, address in Düsseldorf and applicable professional rules.',
    nl: 'Colofon van Sermin Güneş Keçeci: beroepstitel, lidmaatschap van de orde, adres in Düsseldorf en toepasselijke beroepsregels.',
  },
  privacy: {
    tr: 'Randevu ve iletişim formlarıyla gönderilen kişisel verilerin nasıl işlendiği, ne kadar saklandığı ve KVKK ile DSGVO kapsamındaki haklarınız.',
    de: 'Wie personenbezogene Daten aus Terminanfragen und dem Kontaktformular verarbeitet und gespeichert werden und welche Rechte Sie nach der DSGVO haben.',
    en: 'How personal data from appointment requests and the contact form is processed and stored, and your rights under the GDPR.',
    nl: 'Hoe persoonsgegevens uit afspraakaanvragen en het contactformulier worden verwerkt en bewaard, en welke rechten u hebt op grond van de AVG.',
  },
  cookies: {
    tr: 'Bu site ziyaretçiler için çerez kullanmaz ve reklam amaçlı takip yapmaz; yalnızca yönetim paneli girişinde zorunlu çerezler bulunur.',
    de: 'Diese Website setzt keine Tracking- oder Marketing-Cookies ein; nur die Anmeldung zum Verwaltungsbereich nutzt ein technisch notwendiges Sitzungscookie.',
    en: 'This website uses no tracking or marketing cookies; only the login to the administration area uses a strictly necessary session cookie.',
    nl: 'Deze website gebruikt geen tracking- of marketingcookies; alleen het inloggen op het beheergedeelte gebruikt een strikt noodzakelijk sessiecookie.',
  },
};

export function legalPage(kind, lang) {
  const { title, body } = builders[kind](lang);
  return layout({
    lang,
    title,
    description: descriptions[kind][lang],
    path: paths[kind][lang],
    alt: paths[kind],
    active: kind,
    body: `<header class="page-head"><div class="wrap"><h1>${h(title)}</h1></div></header>
      <section class="section section-tight"><div class="wrap wrap-narrow prose prose-legal">${body}</div></section>`,
  });
}
