// Mouse-and-keyboard computers get desktop wording ("click", "Spațiu") instead
// of touch wording ("atinge"). Base.astro sets html.is-desk before first paint.
export const isDesk = (): boolean => document.documentElement.classList.contains('is-desk');
/** Picks the touch or the desktop wording. */
export const say = (touch: string, desk: string): string => (isDesk() ? desk : touch);
