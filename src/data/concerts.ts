// Single source of truth for concerts. Used by the /concerte page, the JSON-LD
// in Base.astro (MusicEvent), llms.txt and the sitemap. Add new shows here.
// Times are Europe/Bucharest local time; `start` must carry the UTC offset.

export interface Concert {
  id: string;
  name: string;
  /** ISO 8601 with offset, e.g. 2026-12-13T14:00:00+02:00 */
  start: string;
  /** Doors / access time, same format. Optional. */
  doors?: string;
  venue: { name: string; street?: string; city: string; postalCode?: string; country: string };
  tickets?: string;
  /** Short Romanian description (1–2 sentences). */
  ro: string;
  /** Short English description (1–2 sentences). */
  en: string;
  /** How precise `start` is. Past shows found online often have only a month or a year. Default 'day'. */
  precision?: 'day' | 'month' | 'year';
  /** What kind of evening it was; shown on /istoric. */
  kind?: 'concert' | 'lansare' | 'festival' | 'deschidere' | 'radio' | 'acustic';
  /** Other bands on the bill. */
  with?: string[];
  /** Where we found it (public pages), shown as small links on /istoric. */
  sources?: { label: string; url: string }[];
}

// Past shows, gathered from public pages (iabilet, Acaju, Zile și Nopți, press,
// a 2019 interview). Feed /istoric and the "Au fost" list on /concerte.
// Unknown times are set to 20:00 and never shown; `precision` says what we know.
const ACAJU = { name: 'Acaju', street: 'Strada Anastasie Fătu 2A', city: 'Iași', postalCode: '700128', country: 'RO' };
const NEGRU_ZI = { name: 'Negru Zi', street: 'Strada Costache Negruzzi 8', city: 'Iași', country: 'RO' };
const PAST_CONCERTS: Concert[] = [
  {
    id: 'lansare-ep-2018', name: "Lansarea EP-ului Adam's Nest", start: '2018-04-01T20:00:00+03:00', precision: 'month',
    venue: ACAJU, kind: 'lansare',
    ro: 'Seara de lansare a primului EP, acasă, la Acaju.',
    en: 'Release night for the first EP, at home at Acaju.',
    sources: [{ label: 'Acaju', url: 'https://la-acaju.ro/concert-adams-nest-lansare-album-irezistibil/' }],
  },
  {
    id: 'clubul-taranului-2018', name: 'Deschidere pentru We Singing Colours', start: '2018-06-01T20:00:00+03:00', precision: 'year',
    venue: { name: 'Clubul Țăranului', city: 'București', country: 'RO' }, kind: 'deschidere', with: ['We Singing Colours'],
    ro: 'După seara asta a urmat o pauză de șase luni.',
    en: 'A six-month break followed this show.',
    sources: [{ label: 'interviu Prognotes', url: 'https://prognotes.ro/2019/04/12/interviu-adams-nest/' }],
  },
  {
    id: 'folkever-siret', name: 'Folkever', start: '2018-08-01T20:00:00+03:00', precision: 'year',
    venue: { name: 'Folkever', city: 'Siret', country: 'RO' }, kind: 'festival', with: ['We Singing Colours'],
    ro: 'Primul concert după care niște necunoscuți le-au cerut autografe.',
    en: 'The first show after which strangers asked them for autographs.',
    sources: [{ label: 'interviu Prognotes', url: 'https://prognotes.ro/2019/04/12/interviu-adams-nest/' }],
  },
  {
    id: 'filit', name: 'FILIT', start: '2018-10-01T20:00:00+03:00', precision: 'year',
    venue: { name: 'FILIT', city: 'Iași', country: 'RO' }, kind: 'festival',
    ro: 'La Festivalul Internațional de Literatură și Traducere. Jón Kalman Stefánsson i-a întrebat pe organizatori cine e trupa.',
    en: 'At the International Festival of Literature and Translation. Jón Kalman Stefánsson asked the organisers who the band was.',
    sources: [{ label: 'interviu Prognotes', url: 'https://prognotes.ro/2019/04/12/interviu-adams-nest/' }],
  },
  {
    id: 'londohome-2019-03-09', name: 'Concert în trio', start: '2019-03-09T20:00:00+02:00',
    venue: { name: 'Londohome', city: 'Iași', country: 'RO' }, kind: 'concert',
    ro: 'Concert în trei, cu Gabriel Belcescu la bas.',
    en: 'A trio show, with Gabriel Belcescu on bass.',
    sources: [{ label: 'interviu Prognotes', url: 'https://prognotes.ro/2019/04/12/interviu-adams-nest/' }],
  },
  {
    id: 'radio-guerrilla-2019-03-11', name: 'Sesiune live', start: '2019-03-11T20:00:00+02:00',
    venue: { name: 'Radio Guerrilla', city: 'București', country: 'RO' }, kind: 'radio',
    ro: 'Cântat în direct, la radio.',
    en: 'A live session on air.',
    sources: [{ label: 'interviu Prognotes', url: 'https://prognotes.ro/2019/04/12/interviu-adams-nest/' }],
  },
  {
    id: 'byron-2019-03-15', name: 'Deschidere pentru Byron', start: '2019-03-15T20:00:00+02:00',
    venue: { name: 'Byron', city: 'Iași', country: 'RO' }, kind: 'deschidere', with: ['Byron'],
    ro: 'Primul concert în patru.',
    en: 'Opening for Byron. The first show as a four-piece.',
    sources: [{ label: 'interviu Prognotes', url: 'https://prognotes.ro/2019/04/12/interviu-adams-nest/' }],
  },
  {
    id: 'lansare-irezistibil-2020-08-02', name: 'Lansarea albumului Irezistibil', start: '2020-08-02T17:00:00+03:00',
    venue: ACAJU, kind: 'lansare',
    ro: 'Două reprezentații în aceeași zi, la mese distanțate, în vara pandemiei. A doua s-a vândut complet.',
    en: 'Two shows on the same day, at spaced-out tables, in the pandemic summer. The second one sold out.',
    sources: [
      { label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-concert-adam-s-nest-lansare-album-irezistibil-57551' },
      { label: 'Acaju', url: 'https://la-acaju.ro/concert-adams-nest-lansare-album-irezistibil/' },
    ],
  },
  {
    id: 'expirat-2020-09-08', name: ':umbra • Adam’s Nest', start: '2020-09-08T19:30:00+03:00',
    venue: { name: 'Expirat Halele Carol', street: 'Strada Constantin Istrati 1', city: 'București', country: 'RO' }, kind: 'concert', with: [':umbra'],
    ro: 'Fără scenă: muzicienii cântau printre mesele de pe terasă.',
    en: 'No stage: the musicians played among the tables on the terrace.',
    sources: [{ label: 'iabilet', url: 'https://m.iabilet.ro/bilete-umbra-o-adam-s-nest-o-expirat-o-08-09-58935/' }],
  },
  {
    id: 'acaju-2020-11-01', name: "Sunday Afternoon with Adam's Nest", start: '2020-11-01T15:00:00+02:00',
    venue: ACAJU, kind: 'concert',
    ro: 'Duminică după-amiază, înapoi pe terasa de la Acaju, cu piesele de pe Irezistibil.',
    en: 'A Sunday afternoon back on the Acaju terrace, with the songs from Irezistibil.',
    sources: [{ label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-sunday-afternoon-with-adam-s-nest-60757' }],
  },
  {
    id: 'sinestezia-2023-10-27', name: 'Sinestezia: concert silențios', start: '2023-10-27T19:00:00+03:00',
    venue: { name: 'Soft and Grace Garden', street: 'Strada Sărărie 168', city: 'Iași', country: 'RO' }, kind: 'festival',
    ro: 'Concert silențios la festivalul Sinestezia: publicul a ascultat în căști.',
    en: 'A silent concert at Sinestezia festival: the audience listened on headphones.',
    sources: [{ label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-sinestezia-2023-90642/' }],
  },
  {
    id: 'control-2024-02-06', name: "ctrl Brutus live: Adam's Nest", start: '2024-02-06T20:00:00+02:00',
    venue: { name: 'Control Club', street: 'Strada Constantin Mille 4', city: 'București', country: 'RO' }, kind: 'concert',
    ro: 'Concert la Control, în București, în seria ctrl Brutus live.',
    en: 'A show at Control in Bucharest, in the ctrl Brutus live series.',
    sources: [
      { label: 'ZaTurk', url: 'https://zaturk.ro/adams-nest-live-in-control-club/' },
      { label: 'Zile și Nopți', url: 'https://zilesinopti.ro/evenimente/ctrl-brutus-live-adams-nest-control-club' },
    ],
  },
  {
    id: 'helix-2024-12-07', name: 'Lansarea single-ului „Mai mult”', start: '2024-12-07T20:00:00+02:00',
    venue: { name: 'Helix Pub', city: 'Iași', country: 'RO' }, kind: 'lansare',
    ro: 'Prima piesă de pe albumul care urma, cântată live în seara lansării.',
    en: 'The first song from the upcoming album, played live on release night.',
    sources: [{ label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-concert-adam-s-nest-lansare-single-mai-mult-104722/' }],
  },
  {
    id: 'lansare-plecari-2025-02-13', name: 'Lansarea albumului Plecări', start: '2025-02-13T19:00:00+02:00',
    venue: ACAJU, kind: 'lansare',
    ro: 'Al doilea album, cântat întreg, acasă, la Acaju.',
    en: 'The second album, played in full, at home at Acaju.',
    sources: [
      { label: 'Zile și Nopți', url: 'https://zilesinopti.ro/evenimente-romania/?zi=2025-02-13' },
      { label: 'Iașul nostru', url: 'https://www.iasulnostru.ro/p/aici-sunt-banii-dumneavoastra' },
    ],
  },
  {
    id: 'urbana-2025-12-19', name: "Adam's Nest + San Mitch", start: '2025-12-19T21:00:00+02:00',
    venue: { name: 'Urbana Club', city: 'Iași', country: 'RO' }, kind: 'concert', with: ['San Mitch'],
    ro: 'Prima seară împreună cu San Mitch, la Urbana.',
    en: 'The first night together with San Mitch, at Urbana.',
    sources: [{ label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-concert-adam-s-nest-with-special-guests-san-mitch-119714/' }],
  },
  {
    id: 'negru-zi-2026-02-06', name: 'Electro-acustic, seara', start: '2026-02-06T19:00:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Primul concert electro-acustic la Negru Zi. A doua zi dimineață, încă unul.',
    en: 'The first electro-acoustic show at Negru Zi. Another one the next morning.',
    sources: [
      { label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-adam-s-nest-electro-acustic-night-121521/' },
      { label: 'AR7E', url: 'https://www.ar7e.org/toate-evenimentele/cm9t8eq7bnt9zpzz9kgt0jwup29xre-rb5xc-abfzd-hdg2d-km4e5-5w6ea-ynp8j-rej45-29gxk-c7a57-8gxdb' },
    ],
  },
  {
    id: 'negru-zi-2026-02-07', name: 'Electro-acustic, dimineața', start: '2026-02-07T09:30:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Concert la cafeaua de dimineață.',
    en: 'A concert with the morning coffee.',
    sources: [{ label: 'AR7E', url: 'https://www.ar7e.org/toate-evenimentele/cm9t8eq7bnt9zpzz9kgt0jwup29xre-rb5xc-abfzd-hdg2d-km4e5-5w6ea-ynp8j-rej45-29gxk-c7a57-8gxdb' }],
  },
  {
    id: 'negru-zi-2026-03-20', name: 'Electro-acustic, seara', start: '2026-03-20T19:00:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Înapoi la Negru Zi, tot electro-acustic, tot seara și dimineața.',
    en: 'Back at Negru Zi, electro-acoustic again, evening and morning.',
    sources: [{ label: 'Hoinar printre litere', url: 'https://hoinarprintrelitere.com/2026/03/06/18124/' }],
  },
  {
    id: 'negru-zi-2026-03-21', name: 'Electro-acustic, dimineața', start: '2026-03-21T09:30:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Concert la cafeaua de sâmbătă dimineață.',
    en: 'A Saturday-morning coffee concert.',
    sources: [{ label: 'Hoinar printre litere', url: 'https://hoinarprintrelitere.com/2026/03/06/18124/' }],
  },
  {
    id: 'tramhaus-2026-04-15', name: 'Tramhaus [NL] + Adam’s Nest', start: '2026-04-15T19:00:00+03:00',
    venue: ACAJU, kind: 'deschidere', with: ['Tramhaus'],
    ro: 'Invitați speciali în seara trupei post-punk olandeze Tramhaus.',
    en: 'Special guests for Dutch post-punk band Tramhaus.',
    sources: [
      { label: 'LiveTickets', url: 'https://www.livetickets.ro/bilete/tramhaus-nl-live-special-guests-adams-nest' },
      { label: 'Acaju', url: 'https://la-acaju.ro/evenimentele-lunii-aprilie-la-acaju-iasi/' },
    ],
  },
  {
    id: 'rocanotherworld-2026-06-19', name: 'Rocanotherworld 2026', start: '2026-06-19T19:00:00+03:00',
    venue: { name: 'Rocanotherworld, Gramma Wines', city: 'Iași', country: 'RO' }, kind: 'festival',
    ro: 'Pe scena mare a festivalului Rocanotherworld, vineri seara.',
    en: 'On the main stage of Rocanotherworld festival, on Friday.',
    sources: [{ label: 'Rocanotherworld', url: 'https://rocanotherworld.com/en/schedule-2026/' }],
  },
  {
    id: 'q-fest-2026-10-01', name: 'Q-Fest', start: '2026-10-01T20:00:00+03:00',
    venue: { name: 'Q-Fest', city: 'Iași', country: 'RO' }, kind: 'festival',
    ro: 'Pe scena Q-Fest, cu „Manifest” în setlist.',
    en: 'On the Q-Fest stage, with "Manifest" in the setlist.',
  },
];

export const CONCERTS: Concert[] = [
  {
    id: 'day-concert-2026-12-13',
    name: "Adam's Nest Day Concert",
    start: '2026-12-13T14:00:00+02:00',
    doors: '2026-12-13T13:00:00+02:00',
    venue: { name: 'Acaju Cafe', street: 'Strada Anastasie Fătu 2A', city: 'Iași', postalCode: '700128', country: 'RO' },
    tickets: 'https://www.iabilet.ro/bilete-iasi-adam-s-nest-day-concert-135414/',
    ro: "Concert de zi, un brunch muzical cu Adam's Nest la Acaju Cafe, în Iași. Accesul începe la 13:00, concertul la 14:00. Copiii până în 12 ani intră gratuit, însoțiți de un părinte cu bilet.",
    en: "A daytime show: a musical brunch with Adam's Nest at Acaju Cafe in Iași. Doors at 13:00, music at 14:00. Children up to 12 get in free with a parent holding a ticket.",
    kind: 'concert',
  },
  ...PAST_CONCERTS,
];

const now = () => Date.now();
const endOf = (c: Concert) => new Date(c.start).getTime() + 4 * 3600_000;

export const upcoming = (): Concert[] =>
  CONCERTS.filter((c) => endOf(c) > now()).sort((a, b) => a.start.localeCompare(b.start));
export const past = (): Concert[] =>
  CONCERTS.filter((c) => endOf(c) <= now()).sort((a, b) => b.start.localeCompare(a.start));

const TZ = 'Europe/Bucharest';
export const fmtDateRo = (iso: string) =>
  new Date(iso).toLocaleDateString('ro-RO', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDateEn = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('ro-RO', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
export const address = (c: Concert) =>
  `${c.venue.name}, ${c.venue.street ? c.venue.street + ', ' : ''}${c.venue.city}${c.venue.postalCode ? ' ' + c.venue.postalCode : ''}, România`;

/** Date as precisely as we know it: "2 august 2020", "aprilie 2018" or "2018". */
export const fmtWhenRo = (c: Concert) => {
  const d = new Date(c.start);
  if (c.precision === 'year') return String(d.getFullYear());
  if (c.precision === 'month') return d.toLocaleDateString('ro-RO', { timeZone: TZ, month: 'long', year: 'numeric' });
  return d.toLocaleDateString('ro-RO', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' });
};

/** schema.org MusicEvent for a concert. */
export function musicEvent(c: Concert, site: URL | string, pageUrl: string, image: string) {
  return {
    '@type': 'MusicEvent',
    '@id': `${pageUrl}#${c.id}`,
    name: c.name,
    description: c.ro,
    startDate: c.start,
    ...(c.doors ? { doorTime: c.doors } : {}),
    endDate: new Date(endOf(c)).toISOString().replace('.000Z', 'Z'),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    inLanguage: 'ro',
    image: [image],
    url: pageUrl,
    location: {
      '@type': 'Place',
      name: c.venue.name,
      address: {
        '@type': 'PostalAddress',
        streetAddress: c.venue.street,
        addressLocality: c.venue.city,
        ...(c.venue.postalCode ? { postalCode: c.venue.postalCode } : {}),
        addressCountry: c.venue.country,
      },
    },
    performer: { '@id': `${new URL('/', site)}#band` },
    organizer: { '@id': `${new URL('/', site)}#band` },
    ...(c.tickets
      ? { offers: { '@type': 'Offer', url: c.tickets, availability: 'https://schema.org/InStock', validFrom: '2026-11-01T00:00:00+02:00' } }
      : {}),
  };
}
