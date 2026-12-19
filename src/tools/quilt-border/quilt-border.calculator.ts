import { Calculator } from '../../calculator/calculator';
import { atMost, firstError, notNegative, positive, Rule } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';
import { ceilTo, ceilWhole } from '../../measure/rounding';

/**
 * Borders sewn around a quilt top, one layer at a time, from strips cut across the width of fabric (WOF).
 * For each layer:
 *   cut width     = finished width + 2 × seam allowance
 *   squared       : 2 side strips as long as the current top, then top and bottom strips as wide as the top plus both side borders
 *   mitered       : 4 strips, each as long as its side plus 2 × cut width so the corners can be sewn at 45°
 *   strips to cut = ceil(total strip length ÷ usable width of fabric), joined end to end as needed
 *   to buy        = strips × cut width, rounded UP to 1/8 yd (inches) or 0.1 m (centimeters)
 *   lengthwise    = the longest strip cut along the grain with no joins: buy that length, rounded up the same way
 * Each finished layer adds 2 × its finished width to the quilt's width and length.
 */
export type CornerStyle = 'squared' | 'mitered';

export interface BorderInput {
  readonly unit: LengthUnit;
  /** Quilt top before these borders. */
  readonly width: number;
  readonly length: number;
  /** Finished width of each border, innermost first. */
  readonly borders: readonly number[];
  readonly corners: CornerStyle;
  readonly seamAllowance: number;
  readonly usableWidth: number;
}

export interface BorderLayer {
  readonly index: number;
  readonly finishedWidth: number;
  readonly cutWidth: number;
  /** Quilt size this layer is sewn onto. */
  readonly innerWidth: number;
  readonly innerLength: number;
  readonly sideStrip: number;
  readonly endStrip: number;
  readonly totalLength: number;
  readonly strips: number;
  readonly fabricLength: number;
  readonly buy: number;
  /** Yardage for unpieced strips cut along the length of the fabric. */
  readonly buyLengthwise: number;
  /** Quilt size once this layer is on. */
  readonly outerWidth: number;
  readonly outerLength: number;
}

export interface BorderResult {
  readonly unit: LengthUnit;
  readonly buyUnit: 'yd' | 'm';
  readonly corners: CornerStyle;
  readonly layers: readonly BorderLayer[];
  readonly finalWidth: number;
  readonly finalLength: number;
  readonly totalStrips: number;
  readonly totalBuy: number;
}

export type BorderDefaults = Pick<BorderInput, 'seamAllowance' | 'usableWidth'>;

export const BORDER_DEFAULTS: Record<LengthUnit, BorderDefaults> = {
  in: { seamAllowance: 0.25, usableWidth: 40 },
  cm: { seamAllowance: 0.75, usableWidth: 102 },
};

export const MAX_BORDERS = 3;
const MAX_SIDE: Record<LengthUnit, number> = { in: 1000, cm: 2500 };
const STEP = { in: { per: 36, round: 0.125 }, cm: { per: 100, round: 0.1 } } as const;

export class QuiltBorderCalculator extends Calculator<BorderInput, BorderResult> {
  readonly id = 'quilt-border';

  protected validate(i: BorderInput): string | null {
    const layerRules: Rule[] = i.borders.map((w, n) => positive(`width for border ${n + 1}`, w));
    return firstError(
      positive('quilt top width', i.width),
      positive('quilt top length', i.length),
      () => (i.borders.length ? null : 'Add at least one border.'),
      () => (i.borders.length <= MAX_BORDERS ? null : `Up to ${MAX_BORDERS} borders at a time.`),
      ...layerRules,
      notNegative('seam allowance', i.seamAllowance),
      positive('usable fabric width', i.usableWidth),
      atMost('quilt top', Math.max(i.width, i.length), MAX_SIDE[i.unit], i.unit),
    );
  }

  protected compute(i: BorderInput): BorderResult {
    const step = STEP[i.unit];
    let width = i.width;
    let length = i.length;
    const layers = i.borders.map((finished, index) => {
      const cutWidth = finished + 2 * i.seamAllowance;
      const [sideStrip, endStrip] = i.corners === 'mitered'
        ? [length + 2 * cutWidth, width + 2 * cutWidth]
        : [length, width + 2 * finished];
      const totalLength = 2 * sideStrip + 2 * endStrip;
      const strips = ceilWhole(totalLength / i.usableWidth);
      const fabricLength = strips * cutWidth;
      const layer: BorderLayer = {
        index: index + 1, finishedWidth: finished, cutWidth, innerWidth: width, innerLength: length,
        sideStrip, endStrip, totalLength, strips, fabricLength,
        buy: ceilTo(fabricLength / step.per, step.round),
        buyLengthwise: ceilTo(Math.max(sideStrip, endStrip) / step.per, step.round),
        outerWidth: width + 2 * finished, outerLength: length + 2 * finished,
      };
      width = layer.outerWidth;
      length = layer.outerLength;
      return layer;
    });
    return {
      unit: i.unit, buyUnit: i.unit === 'in' ? 'yd' : 'm', corners: i.corners, layers,
      finalWidth: width, finalLength: length,
      totalStrips: layers.reduce((sum, l) => sum + l.strips, 0),
      totalBuy: +layers.reduce((sum, l) => sum + l.buy, 0).toFixed(3),
    };
  }
}
