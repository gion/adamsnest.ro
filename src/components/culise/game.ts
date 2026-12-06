// "Culise": a top-down backstage maze in low-res black and white. Gion runs
// the corridors with a red jack cable trailing behind, picking up the band's
// guitar picks. Each of the five zones, once cleared, brings one member's
// stem of "Mai mult" in. Three sound techs patrol from the FOH desk in the
// middle; Gabi (former bassist, now on sound) is the quickest. A setlist sheet
// sends them off to soundcheck for a few seconds, and then you can catch them.
import { u } from '../../scripts/url';
import { MAP, W, H, ZONES, zoneOf, cell, openForPlayer, openForTech, PLAYER_START, DESK, DESK_EXIT } from './maze';
import { createCuliseAudio } from './audio';

const T = 12; // art pixels per tile
const BW = W * T;
const BH = H * T;

const INK = '#0b0b0a';
const PAPER = '#ecebe6';
const LIGHT = '#a9a8a2';
const MID = '#55544f';
const DARK = '#1a1a18';
const RED = '#c8452c';

type Dir = 0 | 1 | 2 | 3; // up, left, down, right
const DX = [0, -1, 0, 1];
const DY = [-1, 0, 1, 0];
const rev = (d: Dir): Dir => ((d + 2) % 4) as Dir;

interface Mover { x: number; y: number; dir: Dir | null; p: number }
type Mode = 'wait' | 'exit' | 'chase' | 'scared' | 'home';
interface Tech extends Mover {
  name: string;
  line: string;
  mode: Mode;
  releaseAt: number;
  start: { x: number; y: number };
  releaseDelay: number;
  sprite: HTMLCanvasElement;
  kind: 0 | 1 | 2;
}

// ---------- sprites ----------

const PAL: Record<string, string> = { k: INK, w: PAPER, l: LIGHT, m: MID, r: RED };

function fromRows(rows: string[]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d')!;
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x, y, 1, 1); }
  }));
  return c;
}

// Sound techs: 16×16, headphones on, no real faces (Gabi gets his own photo).
const pad = (rows: string[]) => rows.map((r) => r.padEnd(16, '.').slice(0, 16));
const TECH_ROWS: Record<0 | 1 | 2, string[]> = {
  // Gabi, until we have his photo: red headphones, white tee.
  0: pad([
    '.....rrrrrr.....',
    '....r......r....',
    '...r.mmmmmm.r...',
    '..r.mmmmmmmm.r..',
    '.rr.llllllll.rr.',
    'rrr.lkkllkkl.rrr',
    'rrr.llllllll.rrr',
    '.rr.llmmmmll.rr.',
    '....lmmkkmml....',
    '.....mmmmmm.....',
    '......llll......',
    '...wwwwwwwwww...',
    '..wwwwwwwwwwww..',
    '.wwwwwwwwwwwwww.',
    '.wwwwwwwwwwwwww.',
    '.wwwwwwwwwwwwww.',
  ]),
  // Monitor engineer: white headphones, dark tee.
  1: pad([
    '.....wwwwww.....',
    '....w......w....',
    '...w.kkkkkk.w...',
    '..w.kkkkkkkk.w..',
    '.ww.llllllll.ww.',
    'www.lkkllkkl.www',
    'www.llllllll.www',
    '.ww.llllllll.ww.',
    '....lllkklll....',
    '.....llllll.....',
    '......llll......',
    '...mmmmmmmmmm...',
    '..mmmmmmmmmmmm..',
    '.mmmmmmmmmmmmmm.',
    '.mmmmmmmmmmmmmm.',
    '.mmmmmmmmmmmmmm.',
  ]),
  // Cable guy: cap, a red cable coil on the shoulder.
  2: pad([
    '................',
    '....kkkkkkkk....',
    '...kkkkkkkkkkk..',
    '...llllllllll...',
    '..wllllllllllw..',
    '.wwlkklllkklww..',
    '.wwllllllllllww.',
    '..wllllllllllw..',
    '...llllkkllll...',
    '....llllllll....',
    '.....llllll.....',
    '...llllllllll...',
    '..lllrrrrrrlll..',
    '.lllr......rlll.',
    '.lllr......rlll.',
    '.llllrrrrrrllll.',
  ]),
};

const techSprite = (kind: 0 | 1 | 2) => fromRows(TECH_ROWS[kind]);

/** Pixelates a face out of a real photo into n×n with four grays. */
function faceSprite(img: HTMLImageElement, crop: [number, number, number, number], frame: string, n = 18): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = n;
  c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const [cx, cy, cw, ch] = crop;
  g.imageSmoothingEnabled = true;
  g.drawImage(img, cx * img.naturalWidth, cy * img.naturalHeight, cw * img.naturalWidth, ch * img.naturalHeight, 1, 1, n - 2, n - 2);
  const d = g.getImageData(0, 0, n, n);
  const levels = [[11, 11, 10], [85, 84, 79], [169, 168, 162], [236, 235, 230]];
  const bayer = [[0, 2], [3, 1]];
  const lum = (i: number) => 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
  let lo = 255, hi = 0;
  for (let i = 0; i < d.data.length; i += 4) { lo = Math.min(lo, lum(i)); hi = Math.max(hi, lum(i)); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    const k = Math.min(3, Math.max(0, Math.floor(((lum(i) - lo) / Math.max(1, hi - lo)) * 3 + (bayer[y % 2][x % 2] + 0.5) / 4)));
    d.data.set([...levels[k], 255], i);
  }
  g.putImageData(d, 0, 0);
  g.fillStyle = frame;
  g.fillRect(0, 0, n, 1); g.fillRect(0, n - 1, n, 1); g.fillRect(0, 0, 1, n); g.fillRect(n - 1, 0, 1, n);
  return c;
}

/** Headphone band and cups drawn over a face sprite. */
function withHeadphones(face: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const n = face.width;
  const c = document.createElement('canvas');
  c.width = n + 4; c.height = n + 3;
  const g = c.getContext('2d')!;
  g.drawImage(face, 2, 3);
  g.fillStyle = color;
  g.fillRect(4, 0, n - 4, 1); g.fillRect(3, 1, 1, 1); g.fillRect(n, 1, 1, 1);
  g.fillRect(2, 2, 1, 4); g.fillRect(n + 1, 2, 1, 4);
  g.fillRect(0, 6, 3, 7); g.fillRect(n + 1, 6, 3, 7);
  return c;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

/** Hollow version of a sprite: techs on their way to soundcheck. */
function outline(sprite: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = sprite.width; c.height = sprite.height;
  const g = c.getContext('2d')!;
  const src = sprite.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < c.width && y < c.height && src[(y * c.width + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1))) g.fillRect(x, y, 1, 1);
  }
  return c;
}

// 3×5 pixel letters for the name tags above the sprites.
const FONT: Record<string, string[]> = {
  G: ['###', '#..', '#.#', '#.#', '###'],
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
};
function tag(g: CanvasRenderingContext2D, text: string, cx: number, top: number, color: string) {
  const w = text.length * 4 - 1;
  const x0 = Math.round(cx - w / 2);
  g.fillStyle = INK;
  g.fillRect(x0 - 1, top - 1, w + 2, 7);
  g.fillStyle = color;
  [...text].forEach((ch, i) => FONT[ch]?.forEach((row, y) => [...row].forEach((b, x) => {
    if (b === '#') g.fillRect(x0 + i * 4 + x, top + y, 1, 1);
  })));
}

// ---------- game ----------

export function initCulise(): void {
  const root = document.querySelector<HTMLElement>('.culise')!;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const ctx = canvas.getContext('2d')!;
  canvas.width = BW;
  canvas.height = BH;
  const $ = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!;
  const intro = $('[data-intro]');
  const done = $('[data-done]');
  const loading = $('[data-loading]');
  const msg = $('[data-msg]');
  const scoreEl = $('[data-score]');
  const livesEl = $('[data-lives]');
  const muteBtn = $<HTMLButtonElement>('[data-mute]');
  const chips = [...root.querySelectorAll<HTMLElement>('[data-chip]')];
  const auto = new URLSearchParams(location.search).has('autopilot');

  const audio = createCuliseAudio();

  // Sprites: Gion from his band photo, Gabi from his photo when we have one.
  let playerSprite: HTMLCanvasElement = fromRows(Array(18).fill('r'.repeat(18)));
  const techs: Tech[] = [
    { name: 'Gabi', line: 'Gabi te-a prins lângă pupitru.', kind: 0, start: { ...DESK_EXIT }, releaseDelay: 0 },
    { name: 'omul de la monitoare', line: 'Te-a prins omul de la monitoare: „Pe cine vrei mai tare în căști?”', kind: 1, start: { x: 9, y: 10 }, releaseDelay: 3 },
    { name: 'omul cu cablurile', line: 'Te-a prins omul cu cablurile: „Ai călcat pe XLR.”', kind: 2, start: { x: 11, y: 10 }, releaseDelay: 7 },
  ].map((t) => ({ ...t, x: t.start.x, y: t.start.y, dir: null, p: 0, mode: 'wait' as Mode, releaseAt: 0, sprite: techSprite(t.kind as 0 | 1 | 2) })) as Tech[];
  let scaredSprites = techs.map((t) => outline(t.sprite, LIGHT));

  // The same sprites in the intro legend and the top bar.
  function showSprites() {
    const set = (name: string, c: HTMLCanvasElement) => root.querySelectorAll<HTMLImageElement>(`[data-sprite="${name}"]`).forEach((im) => { im.src = c.toDataURL(); });
    set('gion', playerSprite);
    techs.forEach((t, i) => set(`tech${i}`, t.sprite));
  }
  showSprites();

  void loadImg(u('/media/band/gion.jpg')).then((img) => {
    if (img) playerSprite = faceSprite(img, [0.542, 0.158, 0.219, 0.175], RED);
    showSprites();
  });
  void loadImg(u('/media/culise/gabi.jpg')).then((img) => {
    // gabi.jpg is a square crop of his face.
    if (!img) return;
    techs[0].sprite = withHeadphones(faceSprite(img, [0, 0, 1, 1], PAPER, 16), RED);
    scaredSprites = techs.map((t) => outline(t.sprite, LIGHT));
    showSprites();
  });

  // ---------- state ----------
  type State = 'intro' | 'ready' | 'play' | 'caught' | 'won' | 'lost';
  let state: State = 'intro';
  let now = 0;
  let stateAt = 0;
  let picks: Set<number>;
  let sheets: Set<number>;
  let zoneTotal: number[];
  let zoneLeft: number[];
  let lit: boolean[];
  let score = 0;
  let lives = 3;
  let scaredUntil = 0;
  let combo = 0;
  let lastCatcher = techs[0];
  let startedAt = 0;
  let wanted: Dir | null = null;
  const player: Mover = { x: PLAYER_START.x, y: PLAYER_START.y, dir: null, p: 0 };
  let cable: { x: number; y: number }[] = [];
  let wallLayer: HTMLCanvasElement;

  const key = (x: number, y: number) => y * W + x;

  function resetBoard() {
    picks = new Set();
    sheets = new Set();
    zoneTotal = ZONES.map(() => 0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (MAP[y][x] === '.') { picks.add(key(x, y)); zoneTotal[zoneOf(x, y)]++; }
      if (MAP[y][x] === 'o') sheets.add(key(x, y));
    }
    zoneLeft = [...zoneTotal];
    lit = ZONES.map(() => false);
    score = 0;
    lives = 3;
    combo = 0;
    drawWalls();
    updateHud();
  }

  function resetActors() {
    Object.assign(player, { x: PLAYER_START.x, y: PLAYER_START.y, dir: null, p: 0 });
    wanted = null;
    cable = [];
    scaredUntil = 0;
    for (const t of techs) {
      Object.assign(t, { x: t.start.x, y: t.start.y, dir: null, p: 0 });
      t.mode = t.releaseDelay === 0 ? 'chase' : 'wait';
      t.releaseAt = now + 1.6 + t.releaseDelay;
    }
  }

  function updateHud() {
    scoreEl.textContent = String(score).padStart(5, '0');
    livesEl.textContent = '●'.repeat(lives) + '○'.repeat(Math.max(0, 3 - lives));
    const here = zoneOf(player.x, player.y);
    chips.forEach((c, i) => {
      c.classList.toggle('on', lit[i]);
      c.classList.toggle('here', !lit[i] && i === here && state === 'play');
      c.style.setProperty('--fill', String(1 - zoneLeft[i] / zoneTotal[i]));
    });
  }

  function say(html: string, tone: 'bad' | '' = '', ms = 1600) {
    msg.innerHTML = html;
    msg.dataset.tone = tone;
    msg.classList.remove('in');
    void msg.offsetWidth;
    msg.classList.add('in');
    msg.hidden = false;
    clearTimeout((say as unknown as { t?: number }).t);
    (say as unknown as { t?: number }).t = window.setTimeout(() => { msg.hidden = true; }, ms);
  }

  // ---------- drawing ----------

  function drawWalls() {
    const c = document.createElement('canvas');
    c.width = BW; c.height = BH;
    const g = c.getContext('2d')!;
    g.fillStyle = INK;
    g.fillRect(0, 0, BW, BH);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = MAP[y][x];
      const px = x * T, py = y * T;
      if (ch === 'C') {
        g.fillStyle = DARK;
        g.fillRect(px, py, T, T);
        // Mixing desk faders.
        g.fillStyle = MID;
        for (let i = 1; i < T; i += 2) g.fillRect(px + i, py + 1, 1, T - 2);
        g.fillStyle = LIGHT;
        for (let i = 1; i < T; i += 2) g.fillRect(px + i, py + 2 + ((x * 7 + y * 3 + i) % 4), 1, 1);
        continue;
      }
      if (ch === '-') {
        g.fillStyle = RED;
        g.fillRect(px, py + T / 2, T, 1);
        continue;
      }
      if (ch !== '#') continue;
      const on = lit[zoneOf(x, y)];
            g.fillStyle = on ? PAPER : '#3d3c38';
      const open = (dx: number, dy: number) => cell(x + dx, y + dy) !== '#' && cell(x + dx, y + dy) !== '-';
      if (open(0, -1)) g.fillRect(px, py, T, 1);
      if (open(0, 1)) g.fillRect(px, py + T - 1, T, 1);
      if (open(-1, 0)) g.fillRect(px, py, 1, T);
      if (open(1, 0)) g.fillRect(px + T - 1, py, 1, T);
      // Inner corners.
      if (!open(0, -1) && !open(-1, 0) && open(-1, -1)) g.fillRect(px, py, 1, 1);
      if (!open(0, -1) && !open(1, 0) && open(1, -1)) g.fillRect(px + T - 1, py, 1, 1);
      if (!open(0, 1) && !open(-1, 0) && open(-1, 1)) g.fillRect(px, py + T - 1, 1, 1);
      if (!open(0, 1) && !open(1, 0) && open(1, 1)) g.fillRect(px + T - 1, py + T - 1, 1, 1);
    }
    wallLayer = c;
  }

  const pos = (m: Mover) => ({
    x: m.x + (m.dir === null ? 0 : DX[m.dir] * m.p),
    y: m.y + (m.dir === null ? 0 : DY[m.dir] * m.p),
  });

  function draw() {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(wallLayer, 0, 0);
    // Picks: a tiny plectrum shape.
    for (const k of picks) {
      const x = (k % W) * T + 4, y = Math.floor(k / W) * T + 4;
      ctx.fillStyle = LIGHT;
      ctx.fillRect(x, y, 4, 2);
      ctx.fillRect(x + 1, y + 2, 2, 1);
    }
    // Setlist sheets.
    if (Math.floor(now * 3) % 2 === 0 || state !== 'play') {
      for (const k of sheets) {
        const x = (k % W) * T + 2, y = Math.floor(k / W) * T + 1;
        ctx.fillStyle = PAPER;
        ctx.fillRect(x, y, 8, 10);
        ctx.fillStyle = MID;
        for (let r = 2; r < 8; r += 2) ctx.fillRect(x + 1, y + r, 6, 1);
        ctx.fillStyle = RED;
        ctx.fillRect(x + 1, y + 8, 3, 1);
      }
    }
    // Jack cable trailing behind Gion.
    if (cable.length > 1) {
      ctx.fillStyle = RED;
      for (let i = 1; i < cable.length; i++) {
        const a = cable[i - 1], b = cable[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * T));
        for (let s = 0; s <= steps; s++) {
          const px = (a.x + (b.x - a.x) * (s / steps)) * T + T / 2;
          const py = (a.y + (b.y - a.y) * (s / steps)) * T + T / 2;
          ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
      }
    }
    // Techs.
    techs.forEach((t, i) => {
      const p = pos(t);
      let sprite = t.sprite;
      if (t.mode === 'scared') {
        const left = scaredUntil - now;
        sprite = left < 2 && Math.floor(now * 6) % 2 === 0 ? t.sprite : scaredSprites[i];
      } else if (t.mode === 'home') {
        sprite = scaredSprites[i];
        if (Math.floor(now * 10) % 2) return;
      }
      const bob = t.mode === 'wait' ? Math.round(Math.sin(now * 5 + i) * 1) : 0;
      const sx = Math.round(p.x * T + T / 2 - sprite.width / 2), sy = Math.round(p.y * T + T / 2 - sprite.height / 2) + bob;
      ctx.drawImage(sprite, sx, sy);
      if (t.kind === 0 && (t.mode === 'chase' || t.mode === 'exit')) tag(ctx, 'GABI', sx + sprite.width / 2, sy - 7, RED);
    });
    // Gion.
    const p = pos(player);
    const blink = state === 'caught' && Math.floor(now * 8) % 2 === 0;
    const px = Math.round(p.x * T + T / 2 - playerSprite.width / 2), py = Math.round(p.y * T + T / 2 - playerSprite.height / 2);
    if (!blink) ctx.drawImage(playerSprite, px, py);
    if (state === 'ready' || (state === 'play' && now - startedAt < 4)) tag(ctx, 'TU', px + playerSprite.width / 2, py - 7, PAPER);
  }

  // ---------- movement ----------

  function tryTurnPlayer(atTile = false) {
    if (wanted === null) return;
    if (player.dir !== null && wanted === rev(player.dir) && player.p > 0) {
      player.x += DX[player.dir];
      player.y += DY[player.dir];
      player.p = 1 - player.p;
      player.dir = wanted;
      return;
    }
    if ((atTile || player.p === 0) && openForPlayer(player.x + DX[wanted], player.y + DY[wanted])) player.dir = wanted;
  }

  function arrivePlayer() {
    const k = key(player.x, player.y);
    if (picks.delete(k)) {
      score += 10;
      const z = zoneOf(player.x, player.y);
      zoneLeft[z]--;
      audio.pick(z);
      audio.progress(ZONES[z].id, 1 - zoneLeft[z] / zoneTotal[z]);
      if (zoneLeft[z] === 0) {
        lit[z] = true;
        score += 500;
        drawWalls();
        audio.join(ZONES[z].id);
        const n = lit.filter(Boolean).length;
        say(`<p class="serif">${ZONES[z].name} intră</p><p class="mono">${ZONES[z].label} · ${n} din 5</p>`, '', 1900);
        for (const t of techs) if (t.mode === 'chase') t.p = Math.min(t.p, 0.99);
      }
      if (picks.size === 0) { state = 'won'; stateAt = now; }
      updateHud();
    }
    if (sheets.delete(k)) {
      score += 50;
      combo = 0;
      scaredUntil = now + 7;
      audio.sheet();
      for (const t of techs) {
        if (t.mode === 'chase' || t.mode === 'scared') {
          if (t.mode === 'chase' && t.dir !== null && t.p > 0) {
            t.x += DX[t.dir]; t.y += DY[t.dir]; t.p = 1 - t.p; t.dir = rev(t.dir);
          }
          t.mode = 'scared';
        }
      }
      say('<p class="serif">Probă de sunet</p><p class="mono">Acum îi prinzi tu</p>', '', 1500);
      updateHud();
    }
    if (auto) wanted = autopilot();
  }

  function stepPlayer(dt: number) {
    tryTurnPlayer();
    if (player.dir === null) return;
    if (player.p === 0 && !openForPlayer(player.x + DX[player.dir], player.y + DY[player.dir])) return;
    player.p += 6.4 * dt;
    while (player.p >= 1) {
      player.p -= 1;
      player.x += DX[player.dir];
      player.y += DY[player.dir];
      arrivePlayer();
      if (state !== 'play') return;
      if (wanted !== null && wanted !== rev(player.dir)) tryTurnPlayer(true);
      if (!openForPlayer(player.x + DX[player.dir], player.y + DY[player.dir])) { player.p = 0; break; }
    }
    const p = pos(player);
    const last = cable[cable.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 0.25) {
      cable.push(p);
      if (cable.length > 22) cable.shift();
    }
  }

  function techTarget(t: Tech): { x: number; y: number } {
    if (t.mode === 'home') return DESK;
    if (t.mode === 'exit') return DESK_EXIT;
    const d = player.dir ?? 0;
    if (t.kind === 0) return { x: player.x, y: player.y };
    if (t.kind === 1) return { x: player.x + DX[d] * 4, y: player.y + DY[d] * 4 };
    // The cable guy chases when far, patrols the bottom corners when close.
    const dist = Math.hypot(t.x - player.x, t.y - player.y);
    return dist > 7 ? { x: player.x, y: player.y } : { x: t.x < 10 ? 1 : 19, y: 20 };
  }

  function chooseDir(t: Tech) {
    const canDesk = t.mode === 'home' || t.mode === 'exit';
    const options: Dir[] = [];
    for (const d of [0, 1, 2, 3] as Dir[]) {
      const nx = t.x + DX[d], ny = t.y + DY[d];
      if (!openForTech(nx, ny)) continue;
      const c = cell(nx, ny);
      if (!canDesk && (c === '-' || c === 'C')) continue;
      if (t.dir !== null && d === rev(t.dir) && !canDesk) continue;
      options.push(d);
    }
    if (!options.length) { t.dir = t.dir === null ? null : rev(t.dir); return; }
    if (t.mode === 'scared') { t.dir = options[Math.floor(Math.random() * options.length)]; return; }
    const target = techTarget(t);
    let best = options[0], bestD = Infinity;
    for (const d of options) {
      const dd = (t.x + DX[d] - target.x) ** 2 + (t.y + DY[d] - target.y) ** 2;
      if (dd < bestD) { bestD = dd; best = d; }
    }
    t.dir = best;
  }

  function stepTech(t: Tech, dt: number) {
    if (t.mode === 'wait') {
      if (now >= t.releaseAt) { t.mode = 'exit'; chooseDir(t); }
      return;
    }
    if (t.mode === 'scared' && now >= scaredUntil) t.mode = 'chase';
    const zones = lit.filter(Boolean).length;
    const speed = t.mode === 'home' ? 11 : t.mode === 'scared' ? 3.4 : t.mode === 'exit' ? 4 : 4.9 + zones * 0.2 + (t.kind === 0 ? 0.35 : 0);
    if (t.dir === null) chooseDir(t);
    if (t.dir === null) return;
    t.p += speed * dt;
    while (t.p >= 1) {
      t.p -= 1;
      t.x += DX[t.dir!];
      t.y += DY[t.dir!];
      if (t.mode === 'exit' && t.x === DESK_EXIT.x && t.y === DESK_EXIT.y) t.mode = now < scaredUntil ? 'scared' : 'chase';
      if (t.mode === 'home' && t.x === DESK.x && t.y === DESK.y) {
        t.mode = 'wait';
        t.releaseAt = now + 1.5;
        t.p = 0;
        t.dir = null;
        return;
      }
      chooseDir(t);
      if (t.dir === null) { t.p = 0; return; }
    }
  }

  function collide() {
    const p = pos(player);
    for (const t of techs) {
      if (t.mode === 'home' || t.mode === 'wait') continue;
      const q = pos(t);
      if (Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 0.7) continue;
      if (t.mode === 'scared') {
        combo++;
        const pts = 200 * 2 ** (combo - 1);
        score += pts;
        t.mode = 'home';
        // Reward: the member closest to joining plays a short solo.
        const open = ZONES.map((_, i) => i).filter((i) => !lit[i]);
        const z = open.sort((a, b) => zoneLeft[a] / zoneTotal[a] - zoneLeft[b] / zoneTotal[b])[0];
        if (z !== undefined) {
          audio.solo(ZONES[z].id, 5);
          chips[z].classList.add('solo');
          setTimeout(() => chips[z].classList.remove('solo'), 5000);
          say(`<p class="serif">Solo: ${ZONES[z].name}</p><p class="mono">+${pts} · ${t.name === 'Gabi' ? 'Gabi' : 'tehnicianul'} pleacă la pupitru</p>`, '', 1800);
        } else {
          say(`<p class="serif">+${pts}</p><p class="mono">${t.name === 'Gabi' ? 'Gabi' : 'Tehnicianul'} pleacă la pupitru</p>`, '', 1200);
        }
        updateHud();
      } else if (!auto) {
        lives--;
        lastCatcher = t;
        audio.caught();
        audio.tapeStop();
        updateHud();
        say(`<p class="serif">${lives > 0 ? 'Stop!' : 'Afară din culise'}</p><p class="mono">${t.line}${lives > 0 ? ` Mai ai ${lives === 1 ? 'o viață' : `${lives} vieți`}.` : ''}</p>`, 'bad', 1800);
        state = 'caught';
        stateAt = now;
        return;
      }
    }
  }

  // Demo/test mode (?autopilot): walk to the nearest pick; can't be caught.
  function autopilot(): Dir | null {
    const prev = new Map<number, number>();
    const start = key(player.x, player.y);
    const q = [start];
    prev.set(start, -1);
    while (q.length) {
      const k = q.shift()!;
      if (k !== start && (picks.has(k) || sheets.has(k))) {
        let c = k;
        while (prev.get(c) !== start) c = prev.get(c)!;
        const cx = c % W, cy = Math.floor(c / W);
        return ([0, 1, 2, 3] as Dir[]).find((d) => player.x + DX[d] === cx && player.y + DY[d] === cy) ?? null;
      }
      const x = k % W, y = Math.floor(k / W);
      for (let d = 0; d < 4; d++) {
        const nx = x + DX[d], ny = y + DY[d], nk = key(nx, ny);
        if (!openForPlayer(nx, ny) || prev.has(nk)) continue;
        prev.set(nk, k);
        q.push(nk);
      }
    }
    const open = ([0, 1, 2, 3] as Dir[]).filter((d) => openForPlayer(player.x + DX[d], player.y + DY[d]));
    return open[Math.floor(Math.random() * open.length)] ?? null;
  }

  // ---------- loop ----------

  let last = performance.now();
  function frame(t: number) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    now += dt;
    if (state === 'ready' && now - stateAt > 1.6) { state = 'play'; if (auto) wanted = autopilot(); }
    if (state === 'play') {
      stepPlayer(dt);
      if (state === 'play') for (const tc of techs) stepTech(tc, dt);
      if (state === 'play') collide();
      updateHud();
    } else if (state === 'caught' && now - stateAt > 1.8) {
      if (lives <= 0) finish(false);
      else { resetActors(); state = 'ready'; stateAt = now; audio.resume(); }
    } else if (state === 'won' && now - stateAt > 1.2) {
      finish(true);
    }
    if (state !== 'intro') draw();
    requestAnimationFrame(frame);
  }

  function finish(won: boolean) {
    state = won ? 'won' : 'lost';
    stateAt = Infinity;
    const secs = Math.round(now - startedAt);
    const n = lit.filter(Boolean).length;
    $('[data-done-title]').innerHTML = won ? 'Trupa e <em>pe scenă</em>' : 'Afară din <em>culise</em>';
    $('[data-done-score]').textContent = String(score);
    $('[data-done-line]').textContent = won
      ? `Toate penele strânse în ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}. „Mai mult” cântă acum cu toată trupa.`
      : `${n} din 5 instrumente aduse pe scenă. Ultimul te-a prins ${lastCatcher.name}.`;
    done.hidden = false;
  }

  async function begin() {
    audio.unlock();
    intro.hidden = true;
    done.hidden = true;
    loading.hidden = false;
    await audio.load();
    loading.hidden = true;
    resetBoard();
    resetActors();
    audio.start();
    startedAt = now;
    state = 'ready';
    stateAt = now;
    say('<p class="serif">Gata?</p><p class="mono">Strânge penele</p>', '', 1500);
  }

  // ---------- input ----------

  const KEYS: Record<string, Dir> = { ArrowUp: 0, KeyW: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowRight: 3, KeyD: 3 };
  addEventListener('keydown', (e) => {
    if (e.code in KEYS) { wanted = KEYS[e.code]; e.preventDefault(); }
  });
  let touch: { x: number; y: number } | null = null;
  root.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    touch = { x: e.clientX, y: e.clientY };
  });
  root.addEventListener('pointermove', (e) => {
    if (!touch) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    wanted = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : (dy > 0 ? 2 : 0);
    touch = { x: e.clientX, y: e.clientY };
  });
  const end = () => { touch = null; };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);

  root.querySelectorAll('[data-start], [data-again]').forEach((b) => b.addEventListener('click', () => void begin()));
  muteBtn.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    muteBtn.textContent = audio.muted ? 'Sunet off' : 'Sunet on';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audio.muted) audio.setMuted(true), (muteBtn.textContent = 'Sunet off');
  });

  // Fit the low-res canvas into the space between the bars.
  function fit() {
    const box = $('[data-stage]').getBoundingClientRect();
    const s = Math.min(box.width / BW, box.height / BH);
    canvas.style.width = `${Math.floor(BW * s)}px`;
    canvas.style.height = `${Math.floor(BH * s)}px`;
  }
  addEventListener('resize', fit);
  fit();

  resetBoard();
  resetActors();
  draw();
  requestAnimationFrame(frame);
  if (auto) { void begin(); (window as unknown as { culise: unknown }).culise = { player, techs, get state() { return state; }, get wanted() { return wanted; }, get left() { return picks.size; } }; }
}
