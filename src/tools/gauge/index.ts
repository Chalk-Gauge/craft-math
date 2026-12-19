// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning the flat result or { error }.
import { parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { GAUGE_DEFAULTS, GaugeCalculator, GaugeDefaults } from './gauge.calculator';

export { GAUGE_DEFAULTS, GAUGE_SPAN, GaugeCalculator, ON_GAUGE_TOLERANCE } from './gauge.calculator';
export type { GaugeInput, GaugeResult, NeedleAdvice } from './gauge.calculator';

const FIELDS = Object.keys(GAUGE_DEFAULTS.in) as (keyof GaugeDefaults)[];
export const meta = { id: 'gauge', units: ['in', 'cm'], inputs: ['unit', ...FIELDS] } as const;

const calculator = new GaugeCalculator();

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = GAUGE_DEFAULTS[unit];
  const read = (key: keyof GaugeDefaults) => {
    const value = raw[key];
    return value === undefined || value === null || value === '' ? d[key] : parseMeasurement(value) ?? NaN;
  };
  const outcome = calculator.calculate({ unit, ...(Object.fromEntries(FIELDS.map(k => [k, read(k)])) as GaugeDefaults) });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}
