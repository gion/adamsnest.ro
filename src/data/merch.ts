// Set `confirmed: true` once the band has approved a product.
interface PreviewVariant {
  label: string;
  photo: string;
  alt: string;
}

export interface Product {
  id: string;
  name: string;
  kind: string;
  /** Price in lei, or null while unknown. */
  price: number | null;
  sizes?: string[];
  variants?: {
    kind: 'color' | 'model';
    options: [PreviewVariant, ...PreviewVariant[]];
  };
  description: string;
  /** Site-relative photo path; null shows a typographic placeholder. */
  photo: string | null;
  photoAlt?: string;
  confirmed: boolean;
}

export const PRODUCTS: Product[] = [
  {
    id: 'tricou',
    name: 'Tricou Adam’s Nest',
    kind: 'Tricou',
    price: null,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    description: 'Tricou negru cu numele trupei imprimat pe piept.',
    photo: '/merch/tricou-adams-nest.webp',
    photoAlt: 'Tricou negru cu inscripția albă „adam’s nest” pe piept',
    confirmed: false,
  },
  {
    id: 'tote-bag',
    name: 'Tote bag Adam’s Nest',
    kind: 'Sacoșă textilă',
    price: null,
    description: 'Sacoșă textilă în culoare natur, cu sigla Adam’s Nest imprimată.',
    photo: '/merch/tote-bag-adams-nest.webp',
    photoAlt: 'Sacoșă textilă de culoare natur cu sigla circulară Adam’s Nest, ținută în fața unei cortine roșii',
    confirmed: false,
  },
  {
    id: 'magnet-cuib',
    name: 'Magnet Cuib',
    kind: 'Print 3D',
    price: null,
    description: 'Magnet de frigider, Ø 58 mm, cu sigla Adam’s Nest în relief.',
    photo: null,
    confirmed: false,
    variants: {
      kind: 'color',
      options: [
        { label: 'Negru', photo: '/merch/magnet-cuib.webp', alt: 'Magnet rotund cu bază neagră și siglă albă în relief' },
        { label: 'Alb', photo: '/merch/magnet-cuib-fildes.webp', alt: 'Magnet rotund cu bază albă și siglă neagră în relief' },
      ],
    },
  },
  {
    id: 'breloc-cuib',
    name: 'Breloc Cuib',
    kind: 'Print 3D',
    price: null,
    description: 'Breloc rotund, Ø 42 mm, cu sigla Adam’s Nest în relief și inel metalic.',
    photo: null,
    confirmed: false,
    variants: {
      kind: 'color',
      options: [
        { label: 'Negru', photo: '/merch/breloc-cuib.webp', alt: 'Breloc cu inel metalic, bază neagră și siglă albă în relief' },
        { label: 'Alb', photo: '/merch/breloc-cuib-fildes.webp', alt: 'Breloc cu inel metalic, bază albă și siglă neagră în relief' },
      ],
    },
  },
  {
    id: 'pene-chitara',
    name: 'Pene de chitară',
    kind: 'Print 3D',
    price: null,
    description: 'Trei modele din PLA, cu muchii teșite și motive gravate. Alege grosimea care ți se potrivește.',
    photo: null,
    confirmed: false,
    variants: {
      kind: 'model',
      options: [
        { label: 'Cuib · 0,8 mm', photo: '/merch/pana-cuib.webp', alt: 'Pană neagră cu vârf rotunjit și sigla Cuib gravată' },
        { label: 'Puls · 1 mm', photo: '/merch/pana-puls.webp', alt: 'Pană albă cu o undă gravată' },
        { label: 'Monogramă · 1,2 mm', photo: '/merch/pana-monograma.webp', alt: 'Pană neagră cu vârf îngust și literele A N gravate' },
      ],
    },
  },
];

export const ORDER = {
  instagram: 'adams.nest',
  /** Opens a DM to the band on Instagram (app or web). */
  dm: 'https://ig.me/m/adams.nest',
  pickup: 'La concertul din 13 decembrie, Acaju Cafe, Iași',
};
