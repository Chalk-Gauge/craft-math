import { Calculator } from '../../calculator/calculator';
import { firstError, notNegative, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';

/**
 * Plans a quilt's size and block layout (all sizes finished, no seam allowance):
 *   size for a bed : width  = mattress width + 2 × drop (both sides)
 *                    length = mattress length + drop (foot) + pillow tuck
 *   blocks across  = (width − 2 × border + sashing) ÷ (block + sashing), to the nearest whole block (at least 1)
 *   blocks down    = the same with the length
 *   actual width   = across × block + (across − 1) × sashing + 2 × border   (sashing between blocks only;
 *                    sashing around the outside counts as a border)
 * With sashing it also counts the sashing strips (block-length pieces between blocks) and the cornerstones where
 * they cross. For a bed, it reports the drop the actual quilt gives on the sides and at the foot.
 */
export interface QuiltSizeInput {
  readonly unit: LengthUnit;
  /** Target finished size, before rounding to whole blocks. */
  readonly width: number;
  readonly length: number;
  readonly blockSize: number;
  readonly sashing: number;
  /** Total finished border width on each side. */
  readonly border: number;
  /** When planning for a bed: the mattress and pillow tuck, to report the actual drop. */
  readonly mattress?: { readonly width: number; readonly length: number; readonly pillowTuck: number };
}

export interface QuiltSizeResult {
  readonly unit: LengthUnit;
  readonly targetWidth: number;
  readonly targetLength: number;
  readonly across: number;
  readonly down: number;
  readonly blocks: number;
  readonly sashingPieces: number;
  readonly cornerstones: number;
  readonly centerWidth: number;
  readonly centerLength: number;
  readonly actualWidth: number;
  readonly actualLength: number;
  /** Bed only: drop on each side and at the foot with the actual quilt. */
  readonly sideDrop: number | null;
  readonly footDrop: number | null;
}

export type QuiltSizeDefaults = { readonly drop: number; readonly pillowTuck: number; readonly blockSize: number; readonly sashing: number; readonly border: number };

export const QUILT_SIZE_DEFAULTS: Record<LengthUnit, QuiltSizeDefaults> = {
  in: { drop: 12, pillowTuck: 10, blockSize: 12, sashing: 0, border: 6 },
  cm: { drop: 30, pillowTuck: 25, blockSize: 30, sashing: 0, border: 15 },
};

/** Quilt size for a mattress: drop on both sides and the foot, plus the pillow tuck at the head. */
export function sizeForBed(mattress: { width: number; length: number }, drop: number, pillowTuck: number) {
  return { width: mattress.width + 2 * drop, length: mattress.length + drop + pillowTuck };
}

const MAX_SIDE: Record<LengthUnit, number> = { in: 200, cm: 500 };
const round2 = (n: number) => +n.toFixed(2);
const nearestWhole = (n: number) => Math.max(1, Math.round(n + 1e-9));

export class QuiltSizeCalculator extends Calculator<QuiltSizeInput, QuiltSizeResult> {
  readonly id = 'quilt-size';

  protected validate(i: QuiltSizeInput): string | null {
    return firstError(
      positive('quilt width', i.width),
      positive('quilt length', i.length),
      () => (Math.max(i.width, i.length) <= MAX_SIDE[i.unit] ? null : `That is larger than any bed quilt (max ${MAX_SIDE[i.unit]} ${i.unit}).`),
      positive('finished block size', i.blockSize),
      notNegative('sashing width', i.sashing),
      notNegative('border width', i.border),
      () => (2 * i.border + i.blockSize <= Math.min(i.width, i.length) ? null : 'The borders and one block are wider than the quilt. Use a smaller border or block.'),
    );
  }

  protected compute(i: QuiltSizeInput): QuiltSizeResult {
    const fit = (side: number) => nearestWhole((side - 2 * i.border + i.sashing) / (i.blockSize + i.sashing));
    const across = fit(i.width);
    const down = fit(i.length);
    const span = (n: number) => n * i.blockSize + (n - 1) * i.sashing;
    const centerWidth = span(across);
    const centerLength = span(down);
    const actualWidth = centerWidth + 2 * i.border;
    const actualLength = centerLength + 2 * i.border;
    const sashed = i.sashing > 0;
    const m = i.mattress;
    return {
      unit: i.unit, targetWidth: round2(i.width), targetLength: round2(i.length),
      across, down, blocks: across * down,
      sashingPieces: sashed ? (across - 1) * down + across * (down - 1) : 0,
      cornerstones: sashed ? (across - 1) * (down - 1) : 0,
      centerWidth: round2(centerWidth), centerLength: round2(centerLength),
      actualWidth: round2(actualWidth), actualLength: round2(actualLength),
      sideDrop: m ? round2((actualWidth - m.width) / 2) : null,
      footDrop: m ? round2(actualLength - m.length - m.pillowTuck) : null,
    };
  }
}
