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
  venue: { name: string; street?: string; city: string; postalCode?: string; country: string; /** [lat, lng]; defaults to the city (see CITY_GEO). */ geo?: [number, number] };
  tickets?: string;
  /** Short Romanian description (1–2 sentences). */
  ro: string;
  /** Short English description (1–2 sentences). Empty = not translated yet. */
  en: string;
  /** How precise `start` is. Past shows found online often have only a month or a year. Default 'day'. */
  precision?: 'day' | 'month' | 'year';
  /** What kind of evening it was; shown on /istoric. */
  kind?: 'concert' | 'lansare' | 'festival' | 'deschidere' | 'radio' | 'acustic';
  /** Played as the original duo (two guitars, voices), whatever the year. */
  duo?: boolean;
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
    id: 'lansare-irezistibil-2020-08-02', name: 'Lansarea albumului Irezistibil', start: '2020-08-02T17:00:00+03:00',
    venue: ACAJU, kind: 'lansare',
    ro: 'Două reprezentații în aceeași zi, la mese distanțate, în vara pandemiei. A doua s-a vândut complet.',
    en: 'Two shows on the same day, at spaced-out tables, in the pandemic summer. The second one sold out.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CDf89vrJVKU/" }, 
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
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Cy9YPLNNlsp/" }, { label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-sinestezia-2023-90642/' }],
  },
  {
    id: 'control-2024-02-06', name: "ctrl Brutus live: Adam's Nest", start: '2024-02-06T20:00:00+02:00',
    venue: { name: 'Control Club', street: 'Strada Constantin Mille 4', city: 'București', country: 'RO' }, kind: 'concert',
    ro: 'Concert la Control, în București, în seria ctrl Brutus live.',
    en: 'A show at Control in Bucharest, in the ctrl Brutus live series.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/C3AgcwroVwc/" }, 
      { label: 'ZaTurk', url: 'https://zaturk.ro/adams-nest-live-in-control-club/' },
    ],
  },
  {
    id: 'helix-2024-12-07', name: 'Lansarea single-ului „Mai mult”', start: '2024-12-07T20:00:00+02:00',
    venue: { name: 'Helix Pub', city: 'Iași', country: 'RO' }, kind: 'lansare',
    ro: 'Prima piesă de pe albumul care urma, cântată live în seara lansării.',
    en: 'The first song from the upcoming album, played live on release night.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DDMNVBrouKN/" }, { label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-concert-adam-s-nest-lansare-single-mai-mult-104722/' }],
  },
  {
    id: 'lansare-plecari-2025-02-13', name: 'Lansarea albumului Plecări', start: '2025-02-13T19:00:00+02:00',
    venue: ACAJU, kind: 'lansare',
    ro: 'Al doilea album, cântat întreg, acasă, la Acaju.',
    en: 'The second album, played in full, at home at Acaju.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DGOIEEbIfT9/" }, 
      { label: 'Zile și Nopți', url: 'https://zilesinopti.ro/evenimente-romania/?zi=2025-02-13' },
      { label: 'Iașul nostru', url: 'https://www.iasulnostru.ro/p/aici-sunt-banii-dumneavoastra' },
    ],
  },
  {
    id: 'urbana-2025-12-19', name: "Adam's Nest + San Mitch", start: '2025-12-19T21:00:00+02:00',
    venue: { name: 'Urbana Club', city: 'Iași', country: 'RO' }, kind: 'concert', with: ['San Mitch'],
    ro: 'Prima seară împreună cu San Mitch, la Urbana.',
    en: 'The first night together with San Mitch, at Urbana.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DSc0DP7jAc4/" }, { label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-concert-adam-s-nest-with-special-guests-san-mitch-119714/' }],
  },
  {
    id: 'negru-zi-2026-02-06', name: 'Electro-acustic, seara', start: '2026-02-06T19:00:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Primul concert electro-acustic la Negru Zi. A doua zi dimineață, încă unul.',
    en: 'The first electro-acoustic show at Negru Zi. Another one the next morning.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DUbZhgfDXFk/" }, 
      { label: 'iabilet', url: 'https://m.iabilet.ro/bilete-iasi-adam-s-nest-electro-acustic-night-121521/' },
      { label: 'AR7E', url: 'https://www.ar7e.org/toate-evenimentele/cm9t8eq7bnt9zpzz9kgt0jwup29xre-rb5xc-abfzd-hdg2d-km4e5-5w6ea-ynp8j-rej45-29gxk-c7a57-8gxdb' },
    ],
  },
  {
    id: 'negru-zi-2026-02-07', name: 'Electro-acustic, dimineața', start: '2026-02-07T09:30:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Concert la cafeaua de dimineață.',
    en: 'A concert with the morning coffee.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DUbZhgfDXFk/" }, { label: 'AR7E', url: 'https://www.ar7e.org/toate-evenimentele/cm9t8eq7bnt9zpzz9kgt0jwup29xre-rb5xc-abfzd-hdg2d-km4e5-5w6ea-ynp8j-rej45-29gxk-c7a57-8gxdb' }],
  },
  {
    id: 'negru-zi-2026-03-20', name: 'Electro-acustic, seara', start: '2026-03-20T19:00:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Înapoi la Negru Zi, tot electro-acustic. Prima seară cu Gion la clape.',
    en: 'Back at Negru Zi, electro-acoustic again. Gion’s first night on keys.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DWLeNYIDeDn/" }, { label: 'Hoinar printre litere', url: 'https://hoinarprintrelitere.com/2026/03/06/18124/' }],
  },
  {
    id: 'negru-zi-2026-03-21', name: 'Electro-acustic, dimineața', start: '2026-03-21T09:30:00+02:00',
    venue: NEGRU_ZI, kind: 'acustic',
    ro: 'Concert la cafeaua de sâmbătă dimineață.',
    en: 'A Saturday-morning coffee concert.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DWLeNYIDeDn/" }, { label: 'Hoinar printre litere', url: 'https://hoinarprintrelitere.com/2026/03/06/18124/' }],
  },
  {
    id: 'tramhaus-2026-04-15', name: 'Tramhaus [NL] + Adam’s Nest', start: '2026-04-15T19:00:00+03:00',
    venue: ACAJU, kind: 'deschidere', with: ['Tramhaus'],
    ro: 'Invitați speciali în seara trupei post-punk olandeze Tramhaus.',
    en: 'Special guests for Dutch post-punk band Tramhaus.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DXGuPw1DZc1/" }, 
      { label: 'LiveTickets', url: 'https://www.livetickets.ro/bilete/tramhaus-nl-live-special-guests-adams-nest' },
      { label: 'Acaju', url: 'https://la-acaju.ro/evenimentele-lunii-aprilie-la-acaju-iasi/' },
    ],
  },
  {
    id: 'rocanotherworld-2026-06-19', name: 'Rocanotherworld 2026', start: '2026-06-19T19:00:00+03:00',
    venue: { name: 'Rocanotherworld, Gramma Wines', city: 'Iași', country: 'RO' }, kind: 'festival',
    ro: 'Pe scena mare a festivalului Rocanotherworld, vineri seara.',
    en: 'On the main stage of Rocanotherworld festival, on Friday.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DZxnDFDI3c6/" }, { label: 'Rocanotherworld', url: 'https://rocanotherworld.com/en/schedule-2026/' }],
  },
  {
    id: 'q-fest-2026-10-01', name: 'Q Fest', start: '2026-10-01T20:00:00+03:00',
    venue: { name: 'Quantic', city: 'București', country: 'RO' }, kind: 'festival',
    ro: 'Ziua a patra a Q Fest, la Quantic, cu „Manifest” în setlist.',
    en: 'Day four of Q Fest at Quantic, with "Manifest" in the setlist.',
    sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Dd8nyr7tUuU/" }],
  },
  { id: "focsani-2017", name: "Concert în Focșani", start: "2017-11-28T21:00:00+02:00", precision: "month", venue: {"name": "Focșani", "city": "Focșani", "country": "RO"}, kind: "concert", ro: "O noapte „explozivă” în Focșani, înainte de prima trecere pe la Radio Guerrilla.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BcEp22oH1B4/" }] },
  { id: "radio-guerrilla-2017-11-29", name: "Live la Radio Guerrilla", start: "2017-11-29T18:00:00+02:00", venue: {"name": "Radio Guerrilla", "city": "București", "country": "RO"}, kind: "radio", ro: "Prima trecere pe la Radio Guerrilla, în emisiunea Nesemnații.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BcEp22oH1B4/" }] },
  { id: "sofar-iasi-2018", name: "Sofar Sounds", start: "2018-01-26T20:00:00+02:00", precision: "month", venue: {"name": "Sofar Sounds Iași", "city": "Iași", "country": "RO"}, kind: "acustic", ro: "Concert Sofar, într-o sufragerie, cu publicul pe jos.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Becd3ljhsfK/" }] },
  { id: "underland-2018-02-17", name: "Underland Wine & Music Fest", start: "2018-02-17T20:00:00+02:00", venue: {"name": "Underland Wine & Music Fest, Cricova", "city": "Cricova", "country": "MD"}, kind: "festival", ro: "„Primul nostru concert”, cum îi zic ei: un festival de vin, în beciurile de la Cricova, în Moldova.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BfWWbgqB4Y1/" }] },
  { id: "acaju-2018-04-19", name: "Concert înaintea lansării", start: "2018-04-19T20:00:00+03:00", venue: {"name": "Iași", "city": "Iași", "country": "RO"}, kind: "concert", ro: "Seara de dinaintea lansării EP-ului.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Bhwzq-Igsrf/" }] },
  { id: "lansare-ep-2018", name: "Lansarea EP-ului Adam's Nest", start: "2018-04-21T20:00:00+03:00", venue: ACAJU, kind: "lansare", ro: "Seara de lansare a primului EP, acasă, la Acaju.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Bh1Xma9gN-0/" }] },
  { id: "clubul-taranului-2018", name: "Deschidere pentru We Singing Colours", start: "2018-04-28T20:00:00+03:00", venue: {"name": "Clubul Țăranului", "city": "București", "country": "RO"}, kind: "deschidere", with: ["We Singing Colours"], ro: "Invitați de We Singing Colours, la București.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BiJmeWQAp-d/" }, { label: "interviu Prognotes", url: "https://prognotes.ro/2019/04/12/interviu-adams-nest/" }] },
  { id: "gala-bucuresti-2018", name: "Gală, set acustic", start: "2018-05-31T20:00:00+03:00", venue: {"name": "București", "city": "București", "country": "RO"}, kind: "acustic", ro: "Set acustic la o gală în București.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BjO4NCEgTDc/" }] },
  { id: "street-delivery-2018", name: "Street Delivery Iași", start: "2018-06-16T20:30:00+03:00", venue: {"name": "Street Delivery Iași", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Sâmbătă seara, în stradă.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BkAjU5QAAz0/" }] },
  { id: "acaju-10-ani", name: "10 ani de Acaju", start: "2018-08-11T20:00:00+03:00", venue: ACAJU, kind: "concert", ro: "La petrecerea de 10 ani a casei lor.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BmTazV6h7n0/" }] },
  { id: "folkever-siret", name: "Folkever", start: "2018-09-23T18:00:00+03:00", venue: {"name": "Folkever", "city": "Siret", "country": "RO"}, kind: "festival", with: ["We Singing Colours"], ro: "Primul concert după care niște necunoscuți le-au cerut autografe.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Bn-u8mRBhnO/" }, { label: "interviu Prognotes", url: "https://prognotes.ro/2019/04/12/interviu-adams-nest/" }] },
  { id: "filit", name: "FILIT", start: "2018-10-12T20:00:00+03:00", precision: "month", venue: {"name": "FILIT", "city": "Iași", "country": "RO"}, kind: "festival", ro: "La Festivalul Internațional de Literatură și Traducere. Jón Kalman Stefánsson i-a întrebat pe organizatori cine e trupa.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Bo6uKANB5ia/" }, { label: "interviu Prognotes", url: "https://prognotes.ro/2019/04/12/interviu-adams-nest/" }] },
  { id: "londohome-2019-03-09", name: "Superheroes tour", start: "2019-03-09T20:00:00+02:00", venue: {"name": "Londohome", "city": "Iași", "country": "RO"}, kind: "concert", ro: "Concert în trei, cu Gabriel Belcescu la bas.", en: '', sources: [{ label: "interviu Prognotes", url: "https://prognotes.ro/2019/04/12/interviu-adams-nest/" }] },
  { id: "radio-guerrilla-2019-03-11", name: "Sesiune live", start: "2019-03-11T18:00:00+02:00", venue: {"name": "Radio Guerrilla", "city": "București", "country": "RO"}, kind: "radio", ro: "Prima dată în patru, în direct la radio.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Bu6GYzjl3vW/" }, { label: "interviu Prognotes", url: "https://prognotes.ro/2019/04/12/interviu-adams-nest/" }] },
  { id: "byron-2019-03-15", name: "Deschidere pentru Byron", start: "2019-03-15T20:00:00+02:00", venue: ACAJU, kind: "deschidere", with: ["Byron"], ro: "Primul concert în patru, pe scena de acasă.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BvE6Ws-lxH0/" }, { label: "interviu Prognotes", url: "https://prognotes.ro/2019/04/12/interviu-adams-nest/" }] },
  { id: "vorbe-cluj-2019", name: "Concert la Cluj", start: "2019-05-11T20:00:00+03:00", venue: {"name": "Vorbe", "city": "Cluj-Napoca", "country": "RO"}, kind: "concert", ro: "Primul drum până la Cluj.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BxW0PiYnHDH/" }] },
  { id: "underground-pinholes-2019", name: "Cu Pinholes", start: "2019-05-20T21:00:00+03:00", precision: "month", venue: {"name": "Underground Pub", "city": "Iași", "country": "RO"}, kind: "concert", with: ["Pinholes"], ro: "Seară împărțită cu Pinholes.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Byw72n6oCXK/" }] },
  { id: "girafe-2019", name: "Festivalul Girafelor", start: "2019-06-07T20:00:00+03:00", precision: "month", venue: {"name": "Festivalul Girafelor", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Printre sute de pahare, la Palas.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BysAVlOIILW/" }] },
  { id: "street-delivery-2019", name: "Street Delivery Iași", start: "2019-06-16T20:00:00+03:00", venue: {"name": "Street Delivery Iași", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Al doilea an la Street Delivery.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/BynQOUYIc6Z/" }] },
  { id: "rocanotherworld-2019", name: "Rocanotherworld 2019", start: "2019-06-22T18:30:00+03:00", venue: {"name": "Rocanotherworld", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Pe ploaie, fără toboșar, plecat cu treaba. Și totuși, un concert mare.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/By4VxwFokR2/" }] },
  { id: "youth-fest-2019", name: "Youth Fest", start: "2019-08-20T20:00:00+03:00", precision: "month", venue: {"name": "Youth Fest", "city": "—", "country": "RO"}, kind: "festival", ro: "Vara festivalurilor.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/B1gOJsdoXBB/" }] },
  { id: "awake-2019", name: "Awake", start: "2019-08-24T20:00:00+03:00", precision: "month", venue: {"name": "Awake Festival", "city": "Gornești", "country": "RO"}, kind: "festival", ro: "Pe scena de la Awake.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/B1nfe5Xo2LM/" }] },
  { id: "control-2019-12-03", name: "Concert la Control", start: "2019-12-03T20:00:00+02:00", venue: {"name": "Control Club", "city": "București", "country": "RO", "street": "Strada Constantin Mille 4"}, kind: "concert", ro: "Prima oară la Control, în patru.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/B5WN6A4nu1n/" }] },
  { id: "munchen-2019-12-14", name: "Concert în München", start: "2019-12-14T20:00:00+02:00", venue: {"name": "München", "city": "München", "country": "DE"}, kind: "concert", ro: "Primul concert în străinătate, în Germania.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/B6GPQ7Vp9IB/" }] },
  { id: "zilele-nordului-2020", name: "Zilele Nordului", start: "2020-08-01T20:00:00+03:00", precision: "year", venue: {"name": "Zilele Nordului", "city": "Darabani", "country": "RO"}, kind: "festival", with: ["Om la Lună", "Mădălina Pavăl"], ro: "Alături de Om la Lună și Mădălina Pavăl, în nordul țării.", en: '', sources: [{ label: "Matca Literară", url: "https://matcaliterara.ro/adams-nest-daca-formatia-asta-ar-fi-corporatie-am-lucra-la-ea-si-peste-program/" }] },
  { id: "radio-guerrilla-2020-12-14", name: "Programul de sărbători", start: "2020-12-14T17:00:00+02:00", venue: {"name": "Radio Guerrilla", "city": "București", "country": "RO"}, kind: "radio", ro: "Live, în programul de sărbători de la Radio Guerrilla.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CIxY11qpeXb/" }] },
  { id: "acaju-2021-07-01", name: "Concert de vară", start: "2021-07-01T20:00:00+03:00", venue: ACAJU, kind: "concert", ro: "Primul concert după iarna pandemiei.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CQTrFtSHYnX/" }] },
  { id: "palas-om-la-luna-2021", name: "Deschidere pentru Om la Lună", start: "2021-07-06T20:00:00+03:00", venue: {"name": "Amfiteatrul Palas", "city": "Iași", "country": "RO"}, kind: "deschidere", with: ["Om la Lună"], ro: "În amfiteatrul de la Palas, înaintea unor prieteni dragi.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CQ62JtaJXU8/" }] },
  { id: "expirat-2021-07-08", name: "Cu Blue Velvet", start: "2021-07-08T20:00:00+03:00", venue: {"name": "Expirat", "city": "București", "country": "RO"}, kind: "concert", with: ["Blue Velvet"], ro: "Înapoi la Expirat, cu Blue Velvet.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CRGoFkHpOBE/" }] },
  { id: "galati-2021-08-27", duo: true, name: "Pepiniera, în duo", start: "2021-08-27T20:00:00+03:00", venue: {"name": "Daily Pub", "city": "Galați", "country": "RO"}, kind: "acustic", ro: "Mini-turneu în doi, ca la început: Galați, Bacău, Chișinău.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CS_c7D1jprs/" }, { label: "Viața Liberă", url: "https://www.viata-libera.ro/prima-pagina/169182-adam-s-nest-in-daily-pub" }] },
  { id: "bacau-2021-08-28", duo: true, name: "Pepiniera, în duo", start: "2021-08-28T20:00:00+03:00", venue: {"name": "Bacău", "city": "Bacău", "country": "RO"}, kind: "acustic", ro: "A doua oprire din mini-turneu.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CS_c7D1jprs/" }] },
  { id: "chisinau-2021-08-29", duo: true, name: "Pepiniera, în duo", start: "2021-08-29T19:00:00+03:00", venue: {"name": "Artcor", "city": "Chișinău", "country": "MD", "street": "str. 31 August 1989, 137"}, kind: "acustic", ro: "Vlad și Răzvan, în duo, la Chișinău.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CS_c7D1jprs/" }, { label: "fest.md", url: "https://www.fest.md/ro/evenimente/concerte/adams-nest-ro" }] },
  { id: "sofar-iasi-2021-12-19", name: "Sofar Sounds", start: "2021-12-19T19:00:00+02:00", venue: {"name": "Sofar Sounds Iași", "city": "Iași", "country": "RO"}, kind: "acustic", ro: "Din nou la Sofar.", en: '', sources: [] },
  { id: "expirat-concrete-2022-02-27", duo: true, name: "CONCRETE Series: Acustic Duo", start: "2022-02-27T20:00:00+02:00", venue: {"name": "Expirat", "city": "București", "country": "RO"}, kind: "acustic", with: ["Swanboy"], ro: "Seară intimă, în doi, cu un preview din albumul care urma.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CaZsEQZsBuj/" }] },
  { id: "la-noi-2022-03-19", name: "La cafea", start: "2022-03-19T14:00:00+02:00", venue: {"name": "Bistro La Noi", "city": "Iași", "country": "RO"}, kind: "acustic", ro: "Sâmbătă la prânz, cu puține instrumente, mai încet.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CbKPE6uM1YF/" }] },
  { id: "rocanotherworld-2022", name: "Rocanotherworld 2022", start: "2022-06-26T20:00:00+03:00", venue: {"name": "Rocanotherworld", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Înapoi pe scena Rocanotherworld.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CfT37_7KXz1/" }] },
  { id: "gist-2023-02-03", name: "2 ani de GIST", start: "2023-02-03T20:00:00+02:00", venue: {"name": "GIST Coffee", "city": "Iași", "country": "RO"}, kind: "acustic", ro: "La aniversarea unei cafenele prietene.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Cob8sQNIwyH/" }] },
  { id: "acaju-2023-04-30", duo: true, name: "Pe terasă, de 1 Mai", start: "2023-04-30T19:00:00+03:00", venue: ACAJU, kind: "acustic", ro: "Două chitare, pe terasa de la Acaju.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/Cri4fSQoRQU/" }] },
  { id: "music-gallery-2023-06-15", name: "Music Gallery Iași", start: "2023-06-15T20:00:00+03:00", venue: {"name": "Music Gallery, Acaju", "city": "Iași", "country": "RO", "street": "Strada Anastasie Fătu 2A"}, kind: "concert", ro: "Ultimul concert din seria Music Gallery.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CtYbj0vIC9P/" }, { label: "Acaju", url: "https://la-acaju.ro/concert-adams-nest-music-gallery/" }] },
  { id: "zilele-nordului-2023", name: "Zilele Nordului", start: "2023-08-03T20:00:00+03:00", venue: {"name": "Zilele Nordului", "city": "Darabani", "country": "RO"}, kind: "festival", ro: "A doua oară la Darabani.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CvWljLKowL1/" }] },
  { id: "underground-2024-02-10", name: "Concert în Underground", start: "2024-02-10T20:00:00+02:00", venue: {"name": "Underground Pub", "city": "Iași", "country": "RO"}, kind: "concert", ro: "Iași, la patru zile după Control.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/C3Cybd_Izr5/" }] },
  { id: "carturesti-vaslui-2024", name: "Deschiderea Cărturești Vaslui", start: "2024-02-14T19:00:00+02:00", venue: {"name": "Cărturești Vaslui", "city": "Vaslui", "country": "RO"}, kind: "acustic", ro: "De Valentine’s Day, la deschiderea librăriei.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/C3XBaWjtBqm/" }] },
  { id: "short-2024", name: "SHORT, festival de proză scurtă", start: "2024-04-11T19:00:00+03:00", venue: {"name": "Cărturești Iași", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Muzică la un festival de literatură.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/C52qZoaIzO_/" }] },
  { id: "legend-2024-06-07", name: "10 ani de Legend", start: "2024-06-07T21:00:00+03:00", venue: {"name": "Legend", "city": "Iași", "country": "RO"}, kind: "concert", with: ["Missed Call", "Trupă și suflet"], ro: "Aniversarea Legend, cu intrare liberă.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/C71NVRhtHRD/" }] },
  { id: "acaju-16-ani", name: "16 ani de Acaju", start: "2024-08-02T19:00:00+03:00", venue: ACAJU, kind: "acustic", ro: "Set acustic printre copaci, cu o piesă nouă.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/C-Pj-CNI6sR/" }] },
  { id: "control-2025-02-11", name: "Lansarea Plecări la București", start: "2025-02-11T20:00:00+02:00", venue: {"name": "Control Club", "city": "București", "country": "RO", "street": "Strada Constantin Mille 4"}, kind: "lansare", ro: "Plecări a pornit de la Control.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DF8QFVKotj5/" }] },
  { id: "periplu-sonor-2025", name: "Periplu Sonor", start: "2025-03-29T20:00:00+02:00", venue: ACAJU, kind: "concert", with: ["Ana-Maria Ursu"], ro: "Cover-uri după Bonobo, Massive Attack și Portishead.", en: '', sources: [] },
  { id: "studio-2025-06-13", name: "Concert acasă, în studio", start: "2025-06-13T20:00:00+03:00", venue: {"name": "Studioul de Bază", "city": "Iași", "country": "RO"}, kind: "concert", ro: "Ediția pilot a concertelor din studioul trupei.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DK6cZagIPyb/" }] },
  { id: "studio-2025-06-27", name: "Concert acasă, în studio", start: "2025-06-27T20:00:00+03:00", venue: {"name": "Studioul de Bază", "city": "Iași", "country": "RO"}, kind: "concert", ro: "Al doilea concert din studio.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DLecPFaI3FB/" }] },
  { id: "radio-iasi-2025-09-19", name: "Matinalul Radio Iași", start: "2025-09-19T08:00:00+03:00", venue: {"name": "Radio Iași", "city": "Iași", "country": "RO"}, kind: "radio", ro: "Live dimineața, la radio.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DO0aNYRDbrS/" }] },
  { id: "control-2026-02-10", name: "ctrl Brutus live: Adam's Nest", start: "2026-02-10T20:00:00+02:00", venue: {"name": "Control Club", "city": "București", "country": "RO", "street": "Strada Constantin Mille 4"}, kind: "concert", ro: "Concert la Control, în seria Brutus Live.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DUhu-IjDVn8/" }, { label: "Zile și Nopți", url: "https://zilesinopti.ro/evenimente/ctrl-brutus-live-adams-nest-control-club" }] },
  { id: "suceava-2026-02", name: "Concert la Suceava", start: "2026-02-14T20:00:00+02:00", precision: "month", venue: {"name": "Suceava", "city": "Suceava", "country": "RO"}, kind: "concert", ro: "Turneul de iarnă: Iași, București, Suceava.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DVDV3cpDTe0/" }] },
  { id: "trumpets-2020-02-16", name: "Duminică seara la The Trumpets", start: "2020-02-16T20:00:00+02:00", venue: {"name": "The Trumpets", "city": "Iași", "country": "RO"}, kind: "concert", ro: "Duminică seara, de la 20:00, într-un pub din Iași.", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/B8iwbbbJKBZ/" }] },
  { id: "pandemic-fest-2020-10-11", name: "Munteanu Pandemic Fest", start: "2020-10-11T18:00:00+03:00", venue: {"name": "Munteanu Pandemic Fest", "city": "Iași", "country": "RO"}, kind: "festival", ro: "Concert sub cort, în toamna pandemiei: „Luați pături cu voi!”", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/CGChriPpoR2/" }] },
  { id: "botosani-2026-06", name: "Concert la Botoșani", start: "2026-06-14T20:00:00+03:00", precision: "month", venue: {"name": "Botoșani", "city": "Botoșani", "country": "RO"}, kind: "concert", ro: "La Botoșani, la jumătatea lui iunie. „A fost frumos!”", en: '', sources: [{ label: "Instagram", url: "https://www.instagram.com/p/DZo_HSUjZf8/" }] },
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

/** City centres for the map on /istoric. A venue can override with venue.geo. */
export const CITY_GEO: Record<string, [number, number]> = {
  'Iași': [47.1585, 27.6014],
  'București': [44.4268, 26.1025],
  'Focșani': [45.6966, 27.1865],
  'Cricova': [47.1386, 28.8617],
  'Siret': [47.9535, 26.0627],
  'Cluj-Napoca': [46.7712, 23.6236],
  'Gornești': [46.6667, 24.6500],
  'Darabani': [48.1886, 26.5878],
  'Galați': [45.4353, 28.0080],
  'Bacău': [46.5670, 26.9146],
  'Chișinău': [47.0105, 28.8638],
  'Vaslui': [46.6407, 27.7276],
  'Suceava': [47.6514, 26.2556],
  'Botoșani': [47.7486, 26.6694],
  'München': [48.1351, 11.5820],
};
export const geoOf = (c: Concert): [number, number] | null => c.venue.geo ?? CITY_GEO[c.venue.city] ?? null;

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
