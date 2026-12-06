// Set `confirmed: true` once the band has approved a product.
interface PreviewVariant {
  label: string;
  photo: string;
  alt: string;
  swatches?: readonly [string, string, string];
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
    id: 'pene-chitara',
    name: 'Pene de chitară',
    kind: 'Print 3D',
    price: 20,
    description: 'Pene din PLA de 1,2 mm, cu muchii teșite și trei culori. Sigla Cuib pe față, Puls, Ecou sau Plecări pe verso.',
    photo: null,
    confirmed: false,
    variants: {
      kind: 'model',
      options: [
        {
          label: 'Puls · negru',
          photo: '/merch/pana-puls-negru.webp',
          alt: 'Ambele fețe ale penei negre, cu sigla Cuib fildeș și un puls roșu',
          swatches: ['#27282a', '#eee3ca', '#d95747'],
        },
        {
          label: 'Puls · fildeș',
          photo: '/merch/pana-puls-fildes.webp',
          alt: 'Ambele fețe ale penei fildeș, cu sigla Cuib neagră și un puls roșu',
          swatches: ['#eaddc1', '#252629', '#b83030'],
        },
        {
          label: 'Ecou · petrol',
          photo: '/merch/pana-ecou-petrol.webp',
          alt: 'Ambele fețe ale penei albastru petrol, cu sigla Cuib fildeș și cercuri verde mentă',
          swatches: ['#1d4d61', '#f1e7d0', '#87d5ba'],
        },
        {
          label: 'Ecou · vișiniu',
          photo: '/merch/pana-ecou-visiniu.webp',
          alt: 'Ambele fețe ale penei vișinii, cu sigla Cuib fildeș și cercuri roz',
          swatches: ['#633344', '#f2e4cc', '#eca6b0'],
        },
        {
          label: 'Plecări · verde',
          photo: '/merch/pana-plecari-verde.webp',
          alt: 'Ambele fețe ale penei verde închis, cu sigla Cuib fildeș și un avion de hârtie auriu',
          swatches: ['#263d33', '#eee6d0', '#e8af50'],
        },
        {
          label: 'Plecări · negru',
          photo: '/merch/pana-plecari-negru.webp',
          alt: 'Ambele fețe ale penei negre, cu sigla Cuib fildeș și un avion de hârtie auriu',
          swatches: ['#27282a', '#eee3ca', '#e8af50'],
        },
      ],
    },
  },
  {
    id: 'tricou',
    name: 'Tricou Adam’s Nest',
    kind: 'Tricou',
    price: null,
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    description: 'Tricou negru cu numele trupei imprimat pe piept.',
    photo: '/merch/tricou-adams-nest.webp',
    photoAlt: 'Andrei poartă un tricou negru cu inscripția albă „adam’s nest” pe piept',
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
];

export const ORDER = {
  instagram: 'adams.nest',
  /** Opens a DM to the band on Instagram (app or web). */
  dm: 'https://ig.me/m/adams.nest',
  pickup: 'La concertul din 13 decembrie, Acaju Cafe, Iași',
};
