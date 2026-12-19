import { Calculator } from '../../calculator/calculator';
import { firstError, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';
import { ceilWhole } from '../../measure/rounding';

/**
 * Stitches to cast on for a knitted piece.
 *   target width  = measurement (finished width, or head / foot / chest for pieces in the round) + ease
 *                   (negative ease for a snug hat or sock, positive for a relaxed sweater)
 *   raw stitches  = target width × stitch gauge ÷ gauge span (4 in or 10 cm)
 *   pattern count = raw stitches rounded UP to multiple × repeats + extra, never fewer than one repeat
 *   cast on       = pattern count + selvedge (edge) stitches, which only flat pieces get
 * The actual width is what the pattern count measures at the gauge.
 */
export type Worked = 'flat' | 'round';

export interface CastOnInput {
  readonly unit: LengthUnit;
  readonly worked: Worked;
  readonly measurement: number;
  /** Added to the measurement; negative for a snug fit. */
  readonly ease: number;
  /** Stitches in one gauge span (4 in or 10 cm). */
  readonly stitchGauge: number;
  readonly multiple: number;
  readonly extra: number;
  /** Edge stitches for the whole row (both sides together); flat pieces only. */
  readonly selvedge: number;
}

export interface CastOnResult {
  readonly unit: LengthUnit;
  readonly worked: Worked;
  readonly targetWidth: number;
  readonly rawStitches: number;
  readonly repeats: number;
  readonly patternStitches: number;
  readonly selvedge: number;
  readonly castOn: number;
  readonly actualWidth: number;
}

export type CastOnDefaults = Pick<CastOnInput, 'ease' | 'stitchGauge' | 'multiple' | 'extra' | 'selvedge'>;

export const CAST_ON_DEFAULTS: Record<LengthUnit, CastOnDefaults> = {
  in: { ease: 0, stitchGauge: 18, multiple: 1, extra: 0, selvedge: 4 },
  cm: { ease: 0, stitchGauge: 18, multiple: 1, extra: 0, selvedge: 4 },
};

/** Swatch span the gauge is counted over. */
export const CAST_ON_SPAN: Record<LengthUnit, number> = { in: 4, cm: 10 };

const MAX_SIDE: Record<LengthUnit, number> = { in: 200, cm: 500 };
const round2 = (n: number) => +n.toFixed(2);
const wholeAtLeast = (label: string, value: number, min: number) => () =>
  Number.isInteger(value) && value >= min ? null : `Enter a whole number of at least ${min} for the ${label}.`;

export class CastOnCalculator extends Calculator<CastOnInput, CastOnResult> {
  readonly id = 'cast-on';

  protected validate(i: CastOnInput): string | null {
    return firstError(
      positive(i.worked === 'round' ? 'circumference' : 'finished width', i.measurement),
      () => (i.measurement <= MAX_SIDE[i.unit] ? null : `That is wider than any knitted piece (max ${MAX_SIDE[i.unit]} ${i.unit}).`),
      () => (Number.isFinite(i.ease) ? null : 'Enter the ease as a number, for example -2 or 0.'),
      () => (i.measurement + i.ease > 0 ? null : 'The negative ease is larger than the measurement. Enter a smaller ease.'),
      positive('stitch gauge', i.stitchGauge),
      wholeAtLeast('stitch multiple', i.multiple, 1),
      wholeAtLeast('extra stitches', i.extra, 0),
      wholeAtLeast('edge stitches', i.selvedge, 0),
    );
  }

  protected compute(i: CastOnInput): CastOnResult {
    const perUnit = i.stitchGauge / CAST_ON_SPAN[i.unit];
    const targetWidth = i.measurement + i.ease;
    const rawStitches = targetWidth * perUnit;
    const repeats = Math.max(1, ceilWhole((rawStitches - i.extra) / i.multiple));
    const patternStitches = repeats * i.multiple + i.extra;
    const selvedge = i.worked === 'flat' ? i.selvedge : 0;
    return {
      unit: i.unit, worked: i.worked, targetWidth: round2(targetWidth), rawStitches: round2(rawStitches),
      repeats, patternStitches, selvedge, castOn: patternStitches + selvedge,
      actualWidth: round2(patternStitches / perUnit),
    };
  }
}
