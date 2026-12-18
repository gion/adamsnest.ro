// Lines for the big end-of-game CTA. One new line each time the screen appears
// (rotation is kept in localStorage across games). With an announced show that
// sells tickets (src/data/concerts.ts) the block points to tickets; otherwise
// it points to the music.
export type CtaMode = 'concert' | 'listen';

export const CTA_LINES: Record<CtaMode, string[]> = {
  concert: [
    'Ne vedem la concert.',
    'Jocul s-a terminat. Concertul abia începe.',
    'Piesele sună mai bine live.',
    'Adu-ți prietenii la concert.',
    'Ai mâini bune. Bate din palme cu ele la concert.',
    'Trupa e completă. Mai lipsești tu.',
  ],
  listen: [
    'Jocul s-a terminat. Piesele rămân.',
    'Acum ascultă-le întregi.',
    'Piesele sună și mai bine în căști.',
    'Trupa e completă. Pune albumul.',
    'Ai prins ritmul. Ascultă-l de la capăt.',
    'Un joc scurt. Un album întreg.',
  ],
};

const KEY = 'an-end-cta';

/** Returns the next line in the rotation and advances it. */
export function nextCtaLine(mode: CtaMode = 'listen'): string {
  const lines = CTA_LINES[mode] ?? CTA_LINES.listen;
  let i = 0;
  try { i = (Number(localStorage.getItem(KEY)) || 0) % lines.length; localStorage.setItem(KEY, String(i + 1)); }
  catch { i = Math.floor(Math.random() * lines.length); }
  return lines[i];
}
