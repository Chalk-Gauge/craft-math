import { Calculator } from '../../calculator/calculator';
import { firstError, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';
import { ceilWhole } from '../../measure/rounding';
import { CROCHET_FACTOR, KNIT_YARDS_PER_SQ_IN, YarnWeightId } from '../../reference/yarn-yardage';

/**
 * How much yarn a flat piece (blanket, scarf, wrap) needs, two ways:
 *   swatch   : yarn per area = swatch grams ÷ swatch area; grams = project area × that; length = grams × label length ÷ label grams
 *   estimate : length = project area × published knitted yards per square inch for the yarn weight (× 1.3 for crochet)
 * Then: to buy = length × (1 + extra %), skeins = to buy ÷ label length, rounded up.
 * Inches give yards; centimeters give meters.
 */
export type YarnMethod = 'swatch' | 'estimate';
export type Technique = 'knit' | 'crochet';

export interface YarnInput {
  readonly unit: LengthUnit;
  readonly method: YarnMethod;
  readonly width: number;
  readonly length: number;
  /** Swatch method. */
  readonly swatchWidth: number;
  readonly swatchLength: number;
  readonly swatchGrams: number;
  /** Estimate method. */
  readonly yarnWeight: YarnWeightId;
  readonly technique: Technique;
  /** From the yarn label: length (yd or m) and grams per skein. */
  readonly skeinLength: number;
  readonly skeinGrams: number;
  /** Safety margin in percent. */
  readonly extra: number;
}

export interface YarnResult {
  readonly unit: LengthUnit;
  readonly lengthUnit: 'yd' | 'm';
  readonly method: YarnMethod;
  readonly area: number;
  /** Yarn per unit of area (yd per sq in, or m per sq cm). */
  readonly perArea: number;
  readonly baseLength: number;
  readonly baseGrams: number;
  readonly totalLength: number;
  readonly totalGrams: number;
  readonly skeins: number;
}

export type YarnDefaults = Pick<YarnInput, 'swatchWidth' | 'swatchLength' | 'swatchGrams' | 'skeinLength' | 'skeinGrams' | 'extra'>;

export const YARN_DEFAULTS: Record<LengthUnit, YarnDefaults> = {
  in: { swatchWidth: 6, swatchLength: 6, swatchGrams: 12, skeinLength: 220, skeinGrams: 100, extra: 10 },
  cm: { swatchWidth: 15, swatchLength: 15, swatchGrams: 12, skeinLength: 200, skeinGrams: 100, extra: 10 },
};

const METERS_PER_YARD = 0.9144;
const SQ_CM_PER_SQ_IN = 6.4516;
const MAX_SIDE: Record<LengthUnit, number> = { in: 400, cm: 1000 };
const round2 = (n: number) => +n.toFixed(2);

export class YarnCalculator extends Calculator<YarnInput, YarnResult> {
  readonly id = 'yarn';

  protected validate(i: YarnInput): string | null {
    const swatch = i.method === 'swatch'
      ? [positive('swatch width', i.swatchWidth), positive('swatch length', i.swatchLength), positive('swatch weight in grams', i.swatchGrams)]
      : [];
    return firstError(
      positive('project width', i.width),
      positive('project length', i.length),
      () => (Math.max(i.width, i.length) <= MAX_SIDE[i.unit] ? null : `That project is larger than any blanket (max ${MAX_SIDE[i.unit]} ${i.unit}).`),
      ...swatch,
      positive('skein length from the label', i.skeinLength),
      positive('skein weight from the label', i.skeinGrams),
      () => (Number.isFinite(i.extra) && i.extra >= 0 && i.extra <= 100 ? null : 'Enter extra yarn between 0 and 100 percent.'),
    );
  }

  protected compute(i: YarnInput): YarnResult {
    const area = i.width * i.length;
    const perGram = i.skeinLength / i.skeinGrams;
    let baseLength: number;
    let perArea: number;
    if (i.method === 'swatch') {
      const gramsPerArea = i.swatchGrams / (i.swatchWidth * i.swatchLength);
      perArea = gramsPerArea * perGram;
      baseLength = area * perArea;
    } else {
      const yardsPerSqIn = KNIT_YARDS_PER_SQ_IN[i.yarnWeight] * (i.technique === 'crochet' ? CROCHET_FACTOR : 1);
      perArea = i.unit === 'in' ? yardsPerSqIn : (yardsPerSqIn * METERS_PER_YARD) / SQ_CM_PER_SQ_IN;
      baseLength = area * perArea;
    }
    const totalLength = baseLength * (1 + i.extra / 100);
    return {
      unit: i.unit, lengthUnit: i.unit === 'in' ? 'yd' : 'm', method: i.method,
      area: round2(area), perArea: +perArea.toFixed(4),
      baseLength: ceilWhole(baseLength), baseGrams: ceilWhole(baseLength / perGram),
      totalLength: ceilWhole(totalLength), totalGrams: ceilWhole(totalLength / perGram),
      skeins: ceilWhole(totalLength / i.skeinLength),
    };
  }
}
