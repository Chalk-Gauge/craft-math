import { Calculator } from '../../calculator/calculator';
import { firstError, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';

/**
 * Knitting gauge from a swatch, compared with a pattern and used to rework the pattern's counts.
 *   your gauge      = stitches counted ÷ width measured × span (span = 4 in or 10 cm); rows the same way
 *   needle          = more stitches than the pattern per span means tighter fabric: try a larger needle;
 *                     fewer means looser: a smaller needle; within half a stitch per span counts as on gauge
 *   pattern size    = pattern stitches ÷ pattern stitches per unit (the width the designer intended)
 *   your stitches   = pattern size × your stitches per unit, to the nearest whole stitch; rows the same way
 *   as written      = pattern stitches ÷ your stitches per unit (what the piece measures if you knit the pattern unchanged)
 */
export type NeedleAdvice = 'larger' | 'smaller' | 'on-gauge';

export interface GaugeInput {
  readonly unit: LengthUnit;
  /** Your swatch: stitches counted across a measured width, rows counted down a measured height. */
  readonly swatchStitches: number;
  readonly swatchWidth: number;
  readonly swatchRows: number;
  readonly swatchHeight: number;
  /** The pattern's gauge, per span. */
  readonly patternStitchGauge: number;
  readonly patternRowGauge: number;
  /** A stitch count and a row count from the pattern to convert. */
  readonly patternStitches: number;
  readonly patternRows: number;
}

export interface GaugeResult {
  readonly unit: LengthUnit;
  readonly span: number;
  readonly stitchGauge: number;
  readonly rowGauge: number;
  readonly stitchesPerUnit: number;
  readonly rowsPerUnit: number;
  readonly stitchDifference: number;
  readonly needle: NeedleAdvice;
  readonly patternWidth: number;
  readonly patternLength: number;
  readonly yourStitches: number;
  readonly yourRows: number;
  readonly asWrittenWidth: number;
  readonly asWrittenLength: number;
  /** Percent the piece grows (+) or shrinks (−) in width if knit as written at your gauge. */
  readonly widthChange: number;
}

export type GaugeDefaults = Omit<GaugeInput, 'unit'>;

export const GAUGE_DEFAULTS: Record<LengthUnit, GaugeDefaults> = {
  in: { swatchStitches: 21, swatchWidth: 4, swatchRows: 30, swatchHeight: 4, patternStitchGauge: 22, patternRowGauge: 30, patternStitches: 110, patternRows: 120 },
  cm: { swatchStitches: 21, swatchWidth: 10, swatchRows: 30, swatchHeight: 10, patternStitchGauge: 22, patternRowGauge: 30, patternStitches: 110, patternRows: 120 },
};

export const GAUGE_SPAN: Record<LengthUnit, number> = { in: 4, cm: 10 };
/** Half a stitch per span either way still counts as on gauge; blocking absorbs that much. */
export const ON_GAUGE_TOLERANCE = 0.5;

const r2 = (n: number) => +n.toFixed(2);

export class GaugeCalculator extends Calculator<GaugeInput, GaugeResult> {
  readonly id = 'gauge';

  protected validate(i: GaugeInput): string | null {
    return firstError(
      positive('number of stitches counted', i.swatchStitches),
      positive('swatch width measured', i.swatchWidth),
      positive('number of rows counted', i.swatchRows),
      positive('swatch height measured', i.swatchHeight),
      positive('pattern stitch gauge', i.patternStitchGauge),
      positive('pattern row gauge', i.patternRowGauge),
      positive('pattern stitch count', i.patternStitches),
      positive('pattern row count', i.patternRows),
    );
  }

  protected compute(i: GaugeInput): GaugeResult {
    const span = GAUGE_SPAN[i.unit];
    const stitchesPerUnit = i.swatchStitches / i.swatchWidth;
    const rowsPerUnit = i.swatchRows / i.swatchHeight;
    const stitchGauge = stitchesPerUnit * span;
    const difference = stitchGauge - i.patternStitchGauge;
    const patternWidth = i.patternStitches / (i.patternStitchGauge / span);
    const patternLength = i.patternRows / (i.patternRowGauge / span);
    const asWrittenWidth = i.patternStitches / stitchesPerUnit;
    return {
      unit: i.unit, span,
      stitchGauge: r2(stitchGauge), rowGauge: r2(rowsPerUnit * span),
      stitchesPerUnit: r2(stitchesPerUnit), rowsPerUnit: r2(rowsPerUnit),
      stitchDifference: r2(difference),
      needle: Math.abs(difference) <= ON_GAUGE_TOLERANCE + 1e-9 ? 'on-gauge' : difference > 0 ? 'larger' : 'smaller',
      patternWidth: r2(patternWidth), patternLength: r2(patternLength),
      yourStitches: Math.max(1, Math.round(patternWidth * stitchesPerUnit + 1e-9)),
      yourRows: Math.max(1, Math.round(patternLength * rowsPerUnit + 1e-9)),
      asWrittenWidth: r2(asWrittenWidth), asWrittenLength: r2(i.patternRows / rowsPerUnit),
      widthChange: +((asWrittenWidth / patternWidth - 1) * 100).toFixed(1),
    };
  }
}
