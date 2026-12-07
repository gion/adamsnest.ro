// All games, in the order they appear on /cuibul-de-joaca and the homepage.
// One entry per game: add a new game here and it shows up everywhere.
export interface Game {
  id: string;
  path: string;
  title: string;
  /** Short kind label, shown in mono above the title. */
  kind: string;
  /** One short line. Keep it under ~45 characters. */
  line: string;
  cta: string;
  /** Photo under src/assets/media (see Photo.astro). */
  photo: string;
  alt: string;
  contest?: { path: string; line: string };
}

export const GAMES: Game[] = [
  {
    id: 'flappy-viktoria', path: '/flappy-viktoria/', title: 'Viktoria, în zbor', kind: 'Concurs',
    line: 'Ține rola de film în aer.', cta: 'Intră în joc',
    photo: 'viktoria/wide', alt: 'Adam’s Nest cântând „Viktoria” la TVR Iași',
    contest: { path: '/flappy-viktoria/cum-participi/', line: 'Primii 5 câștigă câte 2 invitații la concertul din 13 decembrie.' },
  },
  {
    id: 'angry-manifest', path: '/angry-manifest/', title: 'Angry Manifest', kind: 'Praștie',
    line: 'Aruncă trupa pe scenă, om cu om.', cta: 'Joacă',
    photo: 'manifest/stage', alt: 'Adam’s Nest pe scena de la Q-Fest',
  },
  {
    id: 'nest-run', path: '/nest-run/', title: 'Spre scenă', kind: 'Alergare',
    line: 'Fugi prin culise și adună trupa.', cta: 'Aleargă',
    photo: 'band/street', alt: 'Adam’s Nest, noaptea, pe o stradă din Iași',
  },
  {
    id: 'say-cheese', path: '/say-cheese/', title: 'Poza perfectă', kind: 'Foto',
    line: 'Prinde-ne pe toți cinci în cadru.', cta: 'Fă poza',
    photo: 'fotograf/phope', alt: 'Andrei, fotograful trupei',
  },
  {
    id: 'piano-tiles-mai-mult', path: '/piano-tiles-mai-mult/', title: 'Mai mult', kind: 'Ritm',
    line: 'Prinde notele fiecărui instrument.', cta: 'Joacă',
    photo: 'mai-mult/wide', alt: 'Adam’s Nest cântând „Mai mult” la TVR Iași',
  },
  {
    id: 'mixer-mania', path: '/mixer-mania/', title: 'Soundcheck', kind: 'Mixaj',
    line: 'Ești Gabi. Ține mixul în picioare.', cta: 'Ia pupitrul',
    photo: 'soundcheck/gabi-bg', alt: 'Gabi, inginerul de sunet, la laptop',
  },
  {
    id: 'paduri-mixtape', path: '/paduri-mixtape/', title: 'Păduri', kind: 'Casetă',
    line: 'Piesa merge doar cât dai scroll.', cta: 'Dă scroll',
    photo: 'band/wall', alt: 'Adam’s Nest, cei cinci membri sprijiniți de un zid',
  },
  {
    id: 'chord-hero', path: '/chord-hero/', title: 'Găsește armonia', kind: 'Armonie',
    line: 'Alege acordurile lui Gion peste piesă.', cta: 'Ajută-l pe Gion',
    photo: 'armonie/uita', alt: 'Adam’s Nest cântând „Uită tot ce știi” la Studioul de Bază',
  },
];
