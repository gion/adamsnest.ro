// Concert call-to-action lines for the end-of-game screen. One new line each
// time the screen appears (rotation is kept in localStorage across games).
export const CONCERT = {
  event: 'Adam’s Nest Day',
  when: 'dum. 13 dec · 14:00',
  venue: 'Acaju Cafe, Iași',
  tickets: 'https://www.iabilet.ro/bilete-iasi-adam-s-nest-day-concert-135414/',
};

export const CTA_LINES: string[] = [
  'Ne vedem la concert pe 13.',
  'Cântăm în Acaju pe 13.',
  'Jocul s-a terminat. Concertul abia începe.',
  'Piesele sună mai bine live.',
  'Duminică, 13, la 14:00. Vii?',
  'Adu-ți prietenii la Acaju pe 13.',
  'Ai mâini bune. Bate din palme cu ele pe 13.',
  'Trupa e completă. Mai lipsești tu, pe 13.',
];

const KEY = 'an-end-cta';

/** Returns the next line in the rotation and advances it. */
export function nextCtaLine(): string {
  let i = 0;
  try { i = (Number(localStorage.getItem(KEY)) || 0) % CTA_LINES.length; localStorage.setItem(KEY, String(i + 1)); }
  catch { i = Math.floor(Math.random() * CTA_LINES.length); }
  return CTA_LINES[i];
}
