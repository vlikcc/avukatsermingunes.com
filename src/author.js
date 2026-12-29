// Yazar kimliği: profil sayfasının (Hakkımda) ek bölümleri, makalelerdeki AuthorCard bileşeni ve
// schema.org Person kaydı. Bilgiler site.config.js dosyasından gelir; burada yeni bilgi üretilmez.
import config from '../site.config.js';
import { areas } from './content/areas.js';
import { paths, isForeign, proTitle } from './i18n.js';
import { h, absUrl, asset, attorneyId, personId, formatDate } from './layout.js';

const L = config.lawyer;
const pick = (lang) => (o) => o[lang];

/** Sayfada görünen ad: "Av. …" ya da "Avukat (Türkei) …" */
export const authorName = (lang) => `${isForeign(lang) ? proTitle[lang] : 'Av.'} ${L.name}`;

// Yalnızca https adresi girilmiş hesaplar gösterilir; null bırakılanlar sitede ve yapısal veride yer almaz.
const SOCIAL_LABEL = { instagram: 'Instagram', linkedin: 'LinkedIn', substack: 'Substack' };
export const socialLinks = () =>
  Object.entries(SOCIAL_LABEL)
    .map(([key, label]) => ({ key, label, url: config.social?.[key] }))
    .filter((x) => /^https:\/\//.test(x.url || ''));

/* --------------------------- yapısal veri --------------------------- */

/** Yazı sayfalarındaki kısa Person kaydı; tam kayıt profil sayfasındadır (aynı @id). */
export function authorRef(lang) {
  return {
    '@type': 'Person',
    '@id': personId(),
    name: L.name,
    jobTitle: proTitle[lang],
    url: absUrl(paths.about[lang]),
    image: absUrl('/img/portre-ana.jpg'),
    ...(socialLinks().length ? { sameAs: socialLinks().map((x) => x.url) } : {}),
  };
}

/** Yayıncı: sitenin sahibi olan büro kaydı (Attorney). */
export const publisherRef = (lang) => ({
  '@type': 'Attorney',
  '@id': attorneyId(),
  name: `${proTitle[lang]} ${L.name}`,
  url: absUrl(paths.home[lang]),
  logo: { '@type': 'ImageObject', url: absUrl('/img/logo-720.png') },
});

/** Profil sayfası: ProfilePage + tam Person kaydı. */
export function profilePageLd(lang, { title, modified }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${absUrl(paths.about[lang])}#profil`,
    url: absUrl(paths.about[lang]),
    name: `${title} – ${authorName(lang)}`,
    inLanguage: lang,
    dateModified: modified,
    mainEntity: {
      ...authorRef(lang),
      description: bio[lang],
      worksFor: { '@id': attorneyId() },
      affiliation: { '@type': 'Organization', name: L.office, foundingDate: String(L.officeFounded) },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Dokuz Eylül Üniversitesi' },
      memberOf: [
        { '@type': 'Organization', name: L.barTr.name, url: L.barTr.url },
        { '@type': 'Organization', name: L.barDe.name, url: L.barDe.url },
      ],
      knowsLanguage: ['tr', 'de'],
      knowsAbout: areas.map((a) => a.title[lang]),
    },
  };
}

/**
 * Hukuki inceleme kaydı yalnızca ad ve tarih birlikte girilmişse vardır; aksi hâlde null.
 * @returns {{ name: string, date: string } | null}
 */
export const reviewOf = (name, date) => (name && /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? { name, date } : null);

/** Makalenin WebPage kaydı; inceleme yapılmışsa inceleyen kişi ve gerçek tarih eklenir. */
export const webPageLd = (lang, url, review) => ({
  '@type': 'WebPage',
  '@id': url,
  ...(review ? { lastReviewed: review.date, reviewedBy: isAuthor(review.name) ? { '@id': personId() } : { '@type': 'Person', name: review.name } } : {}),
});

const bare = (name) => name.replace(/^(Av\.|Avukat(?: \(Türkei\))?)\s+/i, '').trim();
const isAuthor = (name) => bare(name) === L.name;

/* ----------------------------- bileşenler ----------------------------- */

const bio = {
  tr: 'Avrupa’da yaşayan Türkler için Türkiye’deki hukuki süreçler ve sınır ötesi hukuki konular hakkında bilgilendirici yazılar yayımlar. İzmir Barosu ve § 206 BRAO kapsamında Rechtsanwaltskammer Düsseldorf üyesidir.',
  de: 'Veröffentlicht verständliche Informationen zu rechtlichen Verfahren in der Türkei und zu grenzüberschreitenden Rechtsfragen für in Europa lebende Türkinnen und Türken. Mitglied der İzmir Barosu und, gemäß § 206 BRAO, der Rechtsanwaltskammer Düsseldorf.',
  en: 'Publishes accessible information on legal procedures in Türkiye and cross-border legal matters for Turkish people living in Europe. Member of the İzmir Barosu and, under § 206 BRAO, of the Rechtsanwaltskammer Düsseldorf.',
  nl: 'Publiceert begrijpelijke informatie over juridische procedures in Turkije en grensoverschrijdende juridische kwesties voor Turken in Europa. Lid van de İzmir Barosu en, op grond van § 206 BRAO, van de Rechtsanwaltskammer Düsseldorf.',
};

/** Başlığın altındaki yazar adı; profil sayfasına bağlanır. */
export const authorByline = (lang) => `<a class="byline" rel="author" href="${paths.about[lang]}">${h(authorName(lang))}</a>`;

/** Son güncelleme ve hukuki inceleme satırı. İkisi de yoksa hiçbir şey yazılmaz. */
export function dateNotes(lang, { published, modified, review }) {
  const T = pick(lang);
  const day = (iso) => (iso.length > 10 ? new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' }) : iso);
  const time = (d) => `<time datetime="${d}">${h(formatDate(d, lang))}</time>`;
  const parts = [];
  if (modified && day(modified) > day(published)) parts.push(`${T({ tr: 'Son güncelleme', de: 'Zuletzt aktualisiert', en: 'Last updated', nl: 'Laatst bijgewerkt' })}: ${time(day(modified))}`);
  if (review) parts.push(`${T({ tr: 'Hukuki inceleme', de: 'Juristisch geprüft', en: 'Legally reviewed', nl: 'Juridisch gecontroleerd' })}: ${h(isAuthor(review.name) ? authorName(lang) : review.name)}, ${time(review.date)}`);
  return parts.length ? `<p class="post-meta post-dates">${parts.join(' <span aria-hidden="true">/</span> ')}</p>` : '';
}

/** AuthorCard: makale sonundaki yazar kartı. */
export function authorCard(lang) {
  const T = pick(lang);
  const facts = T({
    tr: ['İzmir Barosu, ruhsat tarihi 30.01.2018', 'Rechtsanwaltskammer Düsseldorf, 31.10.2024 — § 206 BRAO, Avukat (Türkei)', 'Dokuz Eylül Üniversitesi Hukuk Fakültesi, 2016'],
    de: ['İzmir Barosu, Zulassung am 30.01.2018', 'Rechtsanwaltskammer Düsseldorf, 31.10.2024 — § 206 BRAO, Avukat (Türkei)', 'Juristische Fakultät der Dokuz-Eylül-Universität, 2016'],
    en: ['İzmir Barosu, admitted on 30.01.2018', 'Rechtsanwaltskammer Düsseldorf, 31.10.2024 — § 206 BRAO, Avukat (Türkei)', 'Faculty of Law, Dokuz Eylül University, 2016'],
    nl: ['İzmir Barosu, toegelaten op 30.01.2018', 'Rechtsanwaltskammer Düsseldorf, 31.10.2024 — § 206 BRAO, Avukat (Türkei)', 'Juridische Faculteit van de Dokuz Eylül Universiteit, 2016'],
  });
  return `<aside class="author-card" aria-labelledby="author-card-title">
      <img src="${asset('/img/portre-ana.webp')}" width="689" height="900" alt="${h(authorName(lang))}" loading="lazy">
      <div class="author-card-body">
        <p class="author-card-kicker">${T({ tr: 'Yazar hakkında', de: 'Über die Autorin', en: 'About the author', nl: 'Over de auteur' })}</p>
        <p class="author-card-name" id="author-card-title"><a rel="author" href="${paths.about[lang]}">${h(authorName(lang))}</a></p>
        <p>${h(bio[lang])}</p>
        <ul class="author-card-facts">${facts.map((x) => `<li>${h(x)}</li>`).join('')}</ul>
        <p class="author-card-links"><a href="${paths.about[lang]}">${T({ tr: 'Yazar profili', de: 'Zum Autorenprofil', en: 'Author profile', nl: 'Auteursprofiel' })}</a>${socialLinks()
          .map((x) => `<a href="${h(x.url)}" rel="me noopener" target="_blank">${x.label}</a>`)
          .join('')}</p>
      </div>
    </aside>`;
}

/** Profil sayfası: baro kayıtlarını doğrulama ve sosyal medya bağlantıları. */
export function profileLinks(lang) {
  const T = pick(lang);
  const ext = (url, label, rel = 'noopener') => `<a href="${h(url)}" rel="${rel}" target="_blank">${h(label)}</a>`;
  const social = socialLinks();
  return `<div class="profile-links">
      <h3>${T({ tr: 'Baro kayıtlarını doğrulama', de: 'Eintragungen überprüfen', en: 'Verify the bar records', nl: 'Inschrijvingen controleren' })}</h3>
      <ul>
        <li>${ext(L.barTr.registerUrl, T({ tr: 'İzmir Barosu — Baro Levhası sorgulama', de: 'İzmir Barosu — Anwaltsverzeichnis (Baro Levhası)', en: 'İzmir Barosu — register of lawyers (Baro Levhası)', nl: 'İzmir Barosu — advocatenregister (Baro Levhası)' }))}</li>
        <li>${ext(L.barDe.registerUrl, T({ tr: 'Almanya resmî avukat sicili (Bundesweites Amtliches Anwaltsverzeichnis)', de: 'Bundesweites Amtliches Anwaltsverzeichnis der Bundesrechtsanwaltskammer', en: 'Official German register of lawyers (Bundesweites Amtliches Anwaltsverzeichnis)', nl: 'Officieel Duits advocatenregister (Bundesweites Amtliches Anwaltsverzeichnis)' }))}</li>
      </ul>
      <p class="muted small">${T({
        tr: 'Bağlantılar resmî sorgulama sayfalarını açar; arama ad ve soyadla yapılır.',
        de: 'Die Links führen zu den amtlichen Suchseiten; gesucht wird nach Vor- und Nachname.',
        en: 'The links open the official search pages; search by first name and surname.',
        nl: 'De links openen de officiële zoekpagina’s; zoek op voor- en achternaam.',
      })}</p>
      ${
        social.length
          ? `<h3>${T({ tr: 'Sosyal medya', de: 'Soziale Medien', en: 'Social media', nl: 'Sociale media' })}</h3>
      <ul>${social.map((x) => `<li>${ext(x.url, x.label, 'me noopener')}</li>`).join('')}</ul>`
          : ''
      }
    </div>`;
}

/* ------------------- mevzuat yazılarında kaynak ayrımı ------------------- */

// Mevzuat yazılarında hangi bölümün resmî metin, hangisinin özgün açıklama olduğu başlığın altında belirtilir.
const SECTION_KIND = [
  ['reason', /^(?:Madde(?:lerin)? gerekçe|Gesetzesbegründung|Gesetzesmaterialien|Legislative|Toelichting van de wetgever|Wetsgeschiedenis|Wetsmotivering|Memorie)/i],
  ['statute', /^(?:TMK|MÖHUK|TCK) .*metni$|^Art\. .*Wortlaut$|^(?:Article|Articles|Art\.) .*text$|^(?:Artikel|Artikelen|Art\.) .*tekst$|^(?:TMK|MÖHUK|TCK) (?:Article|Artikel|Art\.) .*(?:text|tekst|Wortlaut)$|^Text of (?:Article|Art\.)|^Tekst van artikel/i],
  ['original', /^(?:Açıklama|Erläuterung|Explanation|Commentary|Uitleg|Toelichting)(?:$|[ :])/i],
];
const KIND_LABEL = {
  statute: {
    tr: 'Resmî kanun metni',
    de: 'Gesetzestext — nichtamtliche Übersetzung',
    en: 'Statutory text — unofficial translation',
    nl: 'Wettekst — niet-officiële vertaling',
  },
  reason: {
    tr: 'Resmî madde gerekçesine dayanan bölüm',
    de: 'Nach der amtlichen Gesetzesbegründung',
    en: 'Based on the official legislative reasoning',
    nl: 'Gebaseerd op de officiële wetstoelichting',
  },
  original: {
    tr: 'Özgün hukuki açıklama — resmî metnin parçası değildir',
    de: 'Eigene rechtliche Erläuterung — nicht Teil des amtlichen Textes',
    en: 'Original legal commentary — not part of the official text',
    nl: 'Eigen juridische toelichting — geen deel van de officiële tekst',
  },
};
export const sectionKind = (title) => SECTION_KIND.find(([, re]) => re.test(title))?.[0] || null;
export const sourceLabel = (lang, kind) => `<p class="src-label src-${kind}">${KIND_LABEL[kind][lang]}</p>`;
export const labelSections = (lang, html) =>
  html.replace(/<h2 id="[^"]*">(.*?)<\/h2>/g, (m, title) => {
    const kind = sectionKind(title.replace(/<[^>]+>/g, ''));
    return kind ? `${m}\n${sourceLabel(lang, kind)}` : m;
  });
