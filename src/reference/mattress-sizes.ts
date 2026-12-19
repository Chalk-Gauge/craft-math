/**
 * US mattress sizes in inches, used to plan a quilt that covers a bed. Sources agree on these (Wayfair's bed size
 * guide, Homes & Gardens, Saatva); some brands make a twin 39 in wide or a crib 27 in wide, so the size is editable.
 */
export const MATTRESS_SOURCE = 'https://www.wayfair.com/sca/ideas-and-advice/guides/what-are-the-most-common-bed-sizes-T5593';

export interface Mattress {
  readonly id: string;
  readonly name: string;
  readonly widthIn: number;
  readonly lengthIn: number;
}

export const MATTRESSES: readonly Mattress[] = [
  { id: 'crib', name: 'Crib', widthIn: 28, lengthIn: 52 },
  { id: 'twin', name: 'Twin', widthIn: 38, lengthIn: 75 },
  { id: 'twin-xl', name: 'Twin XL', widthIn: 38, lengthIn: 80 },
  { id: 'full', name: 'Full', widthIn: 54, lengthIn: 75 },
  { id: 'queen', name: 'Queen', widthIn: 60, lengthIn: 80 },
  { id: 'king', name: 'King', widthIn: 76, lengthIn: 80 },
  { id: 'cal-king', name: 'Cal King', widthIn: 72, lengthIn: 84 },
];

/** Beds a quilt drapes over. A crib quilt lies inside the crib with little or no drop, so it is planned as a custom size. */
export const BED_MATTRESSES: readonly Mattress[] = MATTRESSES.filter(m => m.id !== 'crib');
