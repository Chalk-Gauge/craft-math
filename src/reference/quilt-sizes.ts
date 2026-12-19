/**
 * Common finished quilt sizes used as one-tap presets. Sizes vary by pattern and maker; these are editable
 * starting points, and each value still needs its source check (design spec §3, tool-test 2-reference rule).
 * The full size chart has its home on the quilt size calculator (data/shared-explanations.json).
 */
export interface QuiltSize {
  readonly id: string;
  readonly name: string;
  readonly widthIn: number;
  readonly lengthIn: number;
}

export const QUILT_SIZES: readonly QuiltSize[] = [
  { id: 'crib', name: 'Crib', widthIn: 36, lengthIn: 52 },
  { id: 'throw', name: 'Throw', widthIn: 60, lengthIn: 80 },
  { id: 'twin', name: 'Twin', widthIn: 66, lengthIn: 86 },
  { id: 'queen', name: 'Queen', widthIn: 90, lengthIn: 108 },
  { id: 'king', name: 'King', widthIn: 108, lengthIn: 108 },
];

export const CM_PER_INCH = 2.54;
