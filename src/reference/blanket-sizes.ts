/**
 * Common finished crochet blanket sizes, used as one-tap presets. There is no single standard; these are
 * editable starting points.
 *  - Lovey 12x12, baby 30x36 and throw 50x60: the sizes shared by the ranking calculators
 *    (stitchmath.com, crochetpatterngen.com).
 *  - Crib, twin, full, queen and king: The Crochet Crowd's "mattress sizes with drape" chart
 *    (thecrochetcrowd.com/afghan-sizes/), so a bed blanket hangs over the sides.
 */
export interface BlanketSize {
  readonly id: string;
  readonly name: string;
  readonly widthIn: number;
  readonly lengthIn: number;
  readonly use: string;
}

export const BLANKET_SIZES: readonly BlanketSize[] = [
  { id: 'lovey', name: 'Lovey', widthIn: 12, lengthIn: 12, use: 'comfort square for a baby' },
  { id: 'baby', name: 'Baby', widthIn: 30, lengthIn: 36, use: 'stroller and car seat' },
  { id: 'crib', name: 'Crib', widthIn: 36, lengthIn: 54, use: 'crib mattress with drape' },
  { id: 'throw', name: 'Throw', widthIn: 50, lengthIn: 60, use: 'sofa and lap' },
  { id: 'twin', name: 'Twin', widthIn: 69, lengthIn: 90, use: 'twin bed with drape' },
  { id: 'full', name: 'Full', widthIn: 84, lengthIn: 90, use: 'full or double bed with drape' },
  { id: 'queen', name: 'Queen', widthIn: 90, lengthIn: 95, use: 'queen bed with drape' },
  { id: 'king', name: 'King', widthIn: 106, lengthIn: 95, use: 'king bed with drape' },
];
