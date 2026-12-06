// Merch catalogue. PLACEHOLDERS: prices, sizes, colours and photos are not
// confirmed by the band yet. Set `confirmed: true` once a product is final.
export interface Product {
  id: string;
  name: string;
  kind: string;
  /** Price in lei, or null while unknown. */
  price: number | null;
  sizes?: string[];
  colors?: string[];
  description: string;
  /** Site-relative photo path; null shows a typographic placeholder. */
  photo: string | null;
  confirmed: boolean;
}

export const PRODUCTS: Product[] = [
  {
    id: 'tricou',
    name: 'Tricou Adam’s Nest',
    kind: 'Tricou',
    price: null,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['negru'],
    description: 'Tricoul trupei. Bumbac, croială clasică.',
    photo: null,
    confirmed: false,
  },
  {
    id: 'sigla-3d',
    name: 'Sigla Adam’s Nest, printată 3D',
    kind: 'Obiect',
    price: null,
    colors: ['negru', 'alb'],
    description: 'Sigla trupei, printată 3D în ediție mică. Pentru raft, birou sau pupitru.',
    photo: null,
    confirmed: false,
  },
];

export const ORDER = {
  instagram: 'adams.nest',
  /** Opens a DM to the band on Instagram (app or web). */
  dm: 'https://ig.me/m/adams.nest',
  pickup: 'La concertul din 13 decembrie, Acaju Cafe, Iași',
};
