// /istoric: scroll through the years; the mixer (and the music, once started)
// follows the year you're reading. Eras come from src/data/history.ts.
import { withBand, getBand, playSong, MEMBER_IDS, type MemberId } from '../../scripts/band';
import { DUO, eraAt } from '../../data/history';
import { track } from '../../scripts/analytics';
import { reducedMotion } from '../../scripts/scroll';

const root = document.querySelector<HTMLElement>('[data-ist]')!;
const yearEl = root.querySelector<HTMLElement>('[data-year]')!;
const eraEl = root.querySelector<HTMLElement>('[data-era]')!;
const toggle = root.querySelector<HTMLButtonElement>('[data-toggle]')!;
const strips = new Map([...root.querySelectorAll<HTMLElement>('[data-strip]')].map((el) => [el.dataset.strip as MemberId, el]));
const meters = new Map([...root.querySelectorAll<HTMLElement>('[data-meter]')].map((el) => [el.dataset.meter as MemberId, el]));
const marks = [...root.querySelectorAll<HTMLElement>('[data-at]')];
const placeEl = root.querySelector<HTMLElement>('[data-place]')!;

// ---------- map: route drawn up to the show you're reading ----------
// (the page runs newest first, so scrolling down rewinds the route)
const maps = [...root.querySelectorAll<HTMLElement>('[data-map]')].map((m) => ({
  route: m.querySelector<SVGPathElement>('[data-route]')!,
  total: Number(m.dataset.total),
  lens: m.dataset.lens!.split(',').map(Number),
  ids: m.dataset.ids!.split(','),
  cityOf: m.dataset.cities!.split('|'),
  cities: new Map([...m.querySelectorAll<SVGGElement>('[data-city]')].map((g) => [g.dataset.city!, g])),
}));
let shown: string | null | undefined;
function showMap(id: string | null) {
  if (id === shown) return;
  shown = id;
  for (const m of maps) {
    // No ticket read yet (top of the page = today): the whole route so far.
    const i = id ? m.ids.indexOf(id) : m.ids.length - 1;
    if (id && i < 0) continue; // a show without a place: keep the last state
    m.route.style.strokeDashoffset = String(m.total - m.lens[i]);
    const been = new Set(m.cityOf.slice(0, i + 1));
    for (const [city, g] of m.cities) {
      g.classList.toggle('is-been', been.has(city));
      g.classList.toggle('is-here', !!id && m.cityOf[i] === city);
    }
  }
}

// ---------- which year are we reading? ----------
// The page reads newest first, so before the first ticket we're "now".
const now = marks[0]?.dataset.at ?? '2017-01-01';
let era = eraAt(now);
let year = '';
function applyEra(next: typeof era) {
  const prev = era;
  era = next;
  eraEl.textContent = next.label;
  for (const [id, el] of strips) {
    const on = next.on.includes(id);
    el.classList.toggle('is-on', on);
    el.classList.toggle('is-new', on && !prev.on.includes(id) && prev !== next);
  }
  mix(1.2);
  clearTimeout(newTimer);
  newTimer = window.setTimeout(() => strips.forEach((el) => el.classList.remove('is-new')), 2500);
}
let newTimer = 0;

function update() {
  const line = window.innerHeight * 0.45;
  let at = now;
  let show: HTMLElement | null = null;
  for (const el of marks) {
    if (el.hidden || (el.parentElement as HTMLElement).hidden) continue; // filtered out
    if (el.getBoundingClientRect().top < line) { at = el.dataset.at!; if (el.classList.contains('ist__t')) show = el; }
    else break;
  }
  showMap(show?.id ?? null);
  const where = show ? `${show.dataset.city} · ${show.dataset.venue}` : '';
  if (placeEl.textContent !== where) placeEl.textContent = where;
  const y = at.slice(0, 4);
  if (y !== year) { year = y; yearEl.textContent = y; }
  const e = show && 'duo' in show.dataset ? DUO : eraAt(at);
  if (e !== era) applyEra(e);
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; update(); });
}, { passive: true });
addEventListener('resize', update);
update();

// ---------- filters: concerts, away from Iași, releases/media, lineup ----------
const filterBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
const years = [...root.querySelectorAll<HTMLElement>('[data-yr]')];
function applyFilter(id: string) {
  for (const b of filterBtns) b.setAttribute('aria-pressed', String(b.dataset.filter === id));
  for (const el of marks) el.hidden = id !== 'all' && !(el.dataset.tags ?? '').split(' ').includes(id);
  for (const y of years) y.hidden = ![...y.querySelectorAll<HTMLElement>('[data-at]')].some((el) => !el.hidden);
  root.querySelectorAll('.ist__t').forEach((el) => el.classList.add('is-in'));
  shown = undefined;
  update();
  track('istoric_filter', { filter: id });
}
for (const b of filterBtns) b.addEventListener('click', () => applyFilter(b.dataset.filter!));

// ---------- tickets tear into place ----------
if (!reducedMotion && 'IntersectionObserver' in window) {
  root.classList.add('is-anim');
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -10% 0px' });
  root.querySelectorAll('.ist__t').forEach((el) => io.observe(el));
}

// ---------- music ----------
let playing = false;
function mix(ramp = 0.4) {
  const b = getBand();
  if (!b) return;
  for (const id of MEMBER_IDS) b.setLevel(id, era.on.includes(id) ? 1 : 0, ramp);
}
function setLabel() {
  toggle.innerHTML = playing ? '❚❚ pauză' : '▶ <span class="t-touch">atinge</span><span class="t-desk">apasă</span> ca să asculți';
  toggle.setAttribute('aria-label', playing ? 'Pauză' : 'Redă');
}
function start() {
  if (!getBand()) {
    playSong();
    withBand((b) => { mix(0.05); b.start(); playing = true; setLabel(); loop(); });
  } else {
    getBand()!.start();
    playing = true;
    setLabel();
  }
  track('music_playback_changed', { song: 'viktoria', playing: true, page: 'istoric' });
}
function stop() {
  getBand()?.stop();
  playing = false;
  setLabel();
}
root.querySelectorAll('[data-play]').forEach((el) => el.addEventListener('click', () => {
  start();
  // Take the listener to where the story begins.
  root.querySelector('[data-yr]')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}));
toggle.addEventListener('click', () => (playing ? stop() : start()));

// Meters follow the real stems once the band is loaded.
function loop() {
  const b = getBand();
  if (b) {
    for (const [id, el] of meters) {
      const v = playing && era.on.includes(id) ? Math.min(1, (b.meters[id].getValue() as number) * 2.2) : 0;
      el.style.height = `${Math.max(era.on.includes(id) ? 8 : 0, v * 100)}%`;
    }
  }
  requestAnimationFrame(loop);
}
