import { Calculator } from '../../calculator/calculator';
import { atMost, firstError, notNegative, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';
import { ceilWhole } from '../../measure/rounding';

/**
 * Plans a crochet blanket worked in rows from a foundation chain, or joined from granny squares.
 * Gauge is counted over a 4 in (or 10 cm) swatch. A border, if any, is part of the finished size:
 *   body             = finished size − 2 × border width
 *   stitches across  = body width × stitches per unit, rounded UP to the next count that fits the stitch
 *                      multiple (multiple × repeats + extra), so the blanket is never narrower than asked
 *   foundation chain = stitches across + the turning chain for the stitch (sc 1, hdc 2, dc 3, tr 4)
 *   rows             = body length × rows per unit, rounded up to a whole row
 *   border rounds    = border width × rows per unit, rounded up to a whole round
 *   granny squares   = body width ÷ square size and body length ÷ square size, each to the nearest whole square
 * Each "actual" size is what those whole counts really measure at your gauge.
 */
export type CrochetStitch = 'sc' | 'hdc' | 'dc' | 'tr';

export const TURNING_CHAIN: Record<CrochetStitch, number> = { sc: 1, hdc: 2, dc: 3, tr: 4 };
export const STITCH_NAMES: Record<CrochetStitch, string> = { sc: 'single crochet', hdc: 'half double crochet', dc: 'double crochet', tr: 'treble crochet' };
/** Swatch span the gauge is counted over. */
export const GAUGE_SPAN: Record<LengthUnit, number> = { in: 4, cm: 10 };

export interface BlanketInput {
  readonly unit: LengthUnit;
  /** Finished blanket, border included. */
  readonly width: number;
  readonly length: number;
  readonly stitch: CrochetStitch;
  /** Stitches and rows in one gauge span (4 in or 10 cm). */
  readonly stitchGauge: number;
  readonly rowGauge: number;
  /** Pattern repeat: stitch count must be multiple × n + extra. 1 and 0 for a plain stitch. */
  readonly multiple: number;
  readonly extra: number;
  /** Border width on each side; 0 for none. */
  readonly border: number;
  /** Finished granny square size. */
  readonly squareSize: number;
}

export interface BlanketResult {
  readonly unit: LengthUnit;
  readonly stitch: CrochetStitch;
  readonly turningChain: number;
  readonly bodyWidth: number;
  readonly bodyLength: number;
  readonly stitches: number;
  readonly repeats: number;
  readonly foundationChain: number;
  readonly rows: number;
  readonly actualBodyWidth: number;
  readonly actualBodyLength: number;
  readonly borderRounds: number;
  /** What those whole rounds measure on each side. */
  readonly actualBorder: number;
  readonly actualWidth: number;
  readonly actualLength: number;
  readonly squaresAcross: number;
  readonly squaresDown: number;
  readonly squares: number;
  readonly squaresWidth: number;
  readonly squaresLength: number;
}

export type BlanketDefaults = Pick<BlanketInput, 'stitch' | 'stitchGauge' | 'rowGauge' | 'multiple' | 'extra' | 'border' | 'squareSize'>;

export const BLANKET_DEFAULTS: Record<LengthUnit, BlanketDefaults> = {
  in: { stitch: 'sc', stitchGauge: 14, rowGauge: 16, multiple: 1, extra: 0, border: 0, squareSize: 6 },
  cm: { stitch: 'sc', stitchGauge: 14, rowGauge: 16, multiple: 1, extra: 0, border: 0, squareSize: 15 },
};

const MAX_SIDE: Record<LengthUnit, number> = { in: 200, cm: 500 };
const round2 = (n: number) => +n.toFixed(2);
const wholeAtLeast = (label: string, value: number, min: number) => () =>
  Number.isInteger(value) && value >= min ? null : `Enter a whole number of at least ${min} for the ${label}.`;

export class CrochetBlanketCalculator extends Calculator<BlanketInput, BlanketResult> {
  readonly id = 'crochet-blanket';

  protected validate(i: BlanketInput): string | null {
    return firstError(
      positive('blanket width', i.width),
      positive('blanket length', i.length),
      atMost('blanket', Math.max(i.width, i.length), MAX_SIDE[i.unit], i.unit),
      positive('stitch gauge', i.stitchGauge),
      positive('row gauge', i.rowGauge),
      wholeAtLeast('stitch multiple', i.multiple, 1),
      wholeAtLeast('extra stitches', i.extra, 0),
      notNegative('border width', i.border),
      () => (2 * i.border < Math.min(i.width, i.length) ? null : 'The border is wider than half the blanket. Enter a narrower border.'),
      positive('granny square size', i.squareSize),
    );
  }

  protected compute(i: BlanketInput): BlanketResult {
    const span = GAUGE_SPAN[i.unit];
    const perUnit = i.stitchGauge / span;
    const rowsPerUnit = i.rowGauge / span;
    const bodyWidth = i.width - 2 * i.border;
    const bodyLength = i.length - 2 * i.border;

    const repeats = Math.max(1, ceilWhole((bodyWidth * perUnit - i.extra) / i.multiple));
    const stitches = repeats * i.multiple + i.extra;
    const rows = Math.max(1, ceilWhole(bodyLength * rowsPerUnit));
    const borderRounds = ceilWhole(i.border * rowsPerUnit);
    const borderActual = borderRounds / rowsPerUnit;
    const actualBodyWidth = stitches / perUnit;
    const actualBodyLength = rows / rowsPerUnit;

    const squaresAcross = Math.max(1, Math.round(bodyWidth / i.squareSize));
    const squaresDown = Math.max(1, Math.round(bodyLength / i.squareSize));

    return {
      unit: i.unit, stitch: i.stitch, turningChain: TURNING_CHAIN[i.stitch],
      bodyWidth: round2(bodyWidth), bodyLength: round2(bodyLength),
      stitches, repeats, foundationChain: stitches + TURNING_CHAIN[i.stitch], rows,
      actualBodyWidth: round2(actualBodyWidth), actualBodyLength: round2(actualBodyLength),
      borderRounds, actualBorder: round2(borderActual),
      actualWidth: round2(actualBodyWidth + 2 * borderActual), actualLength: round2(actualBodyLength + 2 * borderActual),
      squaresAcross, squaresDown, squares: squaresAcross * squaresDown,
      squaresWidth: round2(squaresAcross * i.squareSize + 2 * borderActual),
      squaresLength: round2(squaresDown * i.squareSize + 2 * borderActual),
    };
  }
}
