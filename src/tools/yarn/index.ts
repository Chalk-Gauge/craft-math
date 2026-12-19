// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning the flat result or { error }.
import { parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { YARN_WEIGHTS, YarnWeightId } from '../../reference/yarn-yardage';
import { YARN_DEFAULTS, YarnCalculator } from './yarn.calculator';

export { YARN_DEFAULTS, YarnCalculator } from './yarn.calculator';
export type { Technique, YarnInput, YarnMethod, YarnResult } from './yarn.calculator';

export const meta = {
  id: 'yarn', units: ['in', 'cm'],
  inputs: ['unit', 'method', 'width', 'length', 'swatchWidth', 'swatchLength', 'swatchGrams', 'yarnWeight', 'technique', 'skeinLength', 'skeinGrams', 'extra'],
} as const;

const calculator = new YarnCalculator();

export const isYarnWeight = (value: unknown): value is YarnWeightId => YARN_WEIGHTS.some(w => w.id === value);

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = YARN_DEFAULTS[unit];
  const read = (value: unknown, fallback: number) => (value === undefined || value === null || value === '' ? fallback : parseMeasurement(value) ?? NaN);
  const outcome = calculator.calculate({
    unit,
    method: raw['method'] === 'swatch' ? 'swatch' : 'estimate',
    width: read(raw['width'], NaN), length: read(raw['length'], NaN),
    swatchWidth: read(raw['swatchWidth'], d.swatchWidth), swatchLength: read(raw['swatchLength'], d.swatchLength), swatchGrams: read(raw['swatchGrams'], d.swatchGrams),
    yarnWeight: isYarnWeight(raw['yarnWeight']) ? raw['yarnWeight'] : 'worsted',
    technique: raw['technique'] === 'crochet' ? 'crochet' : 'knit',
    skeinLength: read(raw['skeinLength'], d.skeinLength), skeinGrams: read(raw['skeinGrams'], d.skeinGrams),
    extra: read(raw['extra'], d.extra),
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}
