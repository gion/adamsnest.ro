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
  venue: { name: string; street: string; city: string; postalCode?: string; country: string };
  tickets?: string;
  /** Short Romanian description (1–2 sentences). */
  ro: string;
  /** Short English description (1–2 sentences). */
  en: string;
}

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
  },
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
  `${c.venue.name}, ${c.venue.street}, ${c.venue.city}${c.venue.postalCode ? ' ' + c.venue.postalCode : ''}, România`;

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
