import { Calculator } from '../../calculator/calculator';
import { atMost, firstError, notNegative, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';
import { ceilTo, ceilWhole } from '../../measure/rounding';

/**
 * Straight-grain, double-fold binding cut across the width of fabric (WOF).
 *   binding length = 2 × (width + length) + extra for corners and the joining seams
 *   strips         = ceil(binding length ÷ usable width of fabric)
 *   fabric needed  = strips × strip width
 *   to buy         = fabric needed, rounded UP to the next 1/8 yd (inches) or 0.1 m (centimeters)
 */
export interface BindingInput {
  readonly unit: LengthUnit;
  readonly width: number;
  readonly length: number;
  readonly stripWidth: number;
  readonly usableWidth: number;
  readonly extra: number;
}

export interface BindingResult {
  readonly unit: LengthUnit;
  readonly perimeter: number;
  readonly bindingLength: number;
  readonly strips: number;
  readonly stripWidth: number;
  readonly usableWidth: number;
  /** Total strip width to cut, in the input unit. */
  readonly fabricLength: number;
  /** What to buy: yards (in) or meters (cm), already rounded up. */
  readonly buy: number;
  readonly buyUnit: 'yd' | 'm';
  /** Leftover length of the last strip, in the input unit. */
  readonly leftover: number;
}

export type BindingDefaults = Pick<BindingInput, 'stripWidth' | 'usableWidth' | 'extra'>;

export const BINDING_DEFAULTS: Record<LengthUnit, BindingDefaults> = {
  in: { stripWidth: 2.5, usableWidth: 40, extra: 10 },
  cm: { stripWidth: 6.5, usableWidth: 102, extra: 25 },
};

/** Common strip widths offered as one-tap choices. */
export const STRIP_WIDTH_CHOICES: Record<LengthUnit, readonly number[]> = {
  in: [2.25, 2.5],
  cm: [6, 6.5],
};

const MAX_SIDE: Record<LengthUnit, number> = { in: 1000, cm: 2500 };
const INCHES_PER_YARD = 36;
const CM_PER_METER = 100;

export class QuiltBindingCalculator extends Calculator<BindingInput, BindingResult> {
  readonly id = 'quilt-binding';

  protected validate(i: BindingInput): string | null {
    return firstError(
      positive('quilt width', i.width),
      positive('quilt length', i.length),
      positive('strip width', i.stripWidth),
      positive('usable fabric width', i.usableWidth),
      notNegative('extra length', i.extra),
      atMost('quilt', Math.max(i.width, i.length), MAX_SIDE[i.unit], i.unit),
    );
  }

  protected compute(i: BindingInput): BindingResult {
    const perimeter = 2 * (i.width + i.length);
    const bindingLength = perimeter + i.extra;
    const strips = ceilWhole(bindingLength / i.usableWidth);
    const fabricLength = strips * i.stripWidth;
    const imperial = i.unit === 'in';
    const buy = imperial ? ceilTo(fabricLength / INCHES_PER_YARD, 0.125) : ceilTo(fabricLength / CM_PER_METER, 0.1);
    return {
      unit: i.unit, perimeter, bindingLength, strips, stripWidth: i.stripWidth, usableWidth: i.usableWidth, fabricLength,
      buy, buyUnit: imperial ? 'yd' : 'm', leftover: strips * i.usableWidth - bindingLength,
    };
  }
}
