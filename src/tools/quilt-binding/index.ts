// Pipeline contract (pipeline/test-tools.mjs): export `meta` and a pure `calculate(input)` that takes loose
// form-like values and returns a flat object or { error }. The Angular page uses QuiltBindingCalculator directly.
import { isLengthUnit } from '../../measure/length-unit';
import { formatFraction, parseMeasurement } from '../../measure/fraction';
import { BINDING_DEFAULTS, QuiltBindingCalculator } from './quilt-binding.calculator';

export { BINDING_DEFAULTS, QuiltBindingCalculator, STRIP_WIDTH_CHOICES } from './quilt-binding.calculator';
export type { BindingInput, BindingResult } from './quilt-binding.calculator';

export const meta = { id: 'quilt-binding', units: ['in', 'cm'], inputs: ['width', 'length', 'unit', 'stripWidth', 'usableWidth', 'extra'] } as const;

const calculator = new QuiltBindingCalculator();

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = BINDING_DEFAULTS[unit];
  const read = (key: string, fallback: number) => (raw[key] === undefined || raw[key] === null || raw[key] === '' ? fallback : parseMeasurement(raw[key]) ?? NaN);
  const outcome = calculator.calculate({
    unit, width: read('width', NaN), length: read('length', NaN),
    stripWidth: read('stripWidth', d.stripWidth), usableWidth: read('usableWidth', d.usableWidth), extra: read('extra', d.extra),
  });
  if (!outcome.ok) return { error: outcome.error };
  const r = outcome.value;
  return {
    ...r,
    ...(unit === 'in'
      ? { yards: +(r.fabricLength / 36).toFixed(3), buyYards: r.buy, buyLabel: `${formatFraction(r.buy)} yd` }
      : { meters: +(r.fabricLength / 100).toFixed(3), buyMeters: r.buy, buyLabel: `${r.buy} m` }),
  };
}
