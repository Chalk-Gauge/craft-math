// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning the flat result or { error }.
import { parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { CAST_ON_DEFAULTS, CastOnCalculator } from './cast-on.calculator';

export { CAST_ON_DEFAULTS, CAST_ON_SPAN, CastOnCalculator } from './cast-on.calculator';
export type { CastOnInput, CastOnResult, Worked } from './cast-on.calculator';

export const meta = { id: 'cast-on', units: ['in', 'cm'], inputs: ['unit', 'worked', 'measurement', 'ease', 'stitchGauge', 'multiple', 'extra', 'selvedge'] } as const;

const calculator = new CastOnCalculator();

/** Ease may be negative; parseMeasurement reads only the size, so the sign is handled here. */
export function parseSigned(value: unknown): number | null {
  const text = String(value ?? '').trim().replace(/^[−–]/, '-');
  const negative = text.startsWith('-');
  const size = parseMeasurement(negative ? text.slice(1) : text.replace(/^\+/, ''));
  return size === null ? null : negative ? -size : size;
}

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = CAST_ON_DEFAULTS[unit];
  const blank = (value: unknown) => value === undefined || value === null || value === '';
  const read = (value: unknown, fallback: number) => (blank(value) ? fallback : parseMeasurement(value) ?? NaN);
  const outcome = calculator.calculate({
    unit, worked: raw['worked'] === 'round' ? 'round' : 'flat',
    measurement: read(raw['measurement'], NaN),
    ease: blank(raw['ease']) ? d.ease : parseSigned(raw['ease']) ?? NaN,
    stitchGauge: read(raw['stitchGauge'], d.stitchGauge),
    multiple: read(raw['multiple'], d.multiple), extra: read(raw['extra'], d.extra), selvedge: read(raw['selvedge'], d.selvedge),
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}
