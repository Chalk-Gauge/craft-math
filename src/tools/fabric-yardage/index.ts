// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning the flat result or { error }.
import { formatFraction, parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { FABRIC_DEFAULTS, FabricDefaults, FabricYardageCalculator } from './fabric-yardage.calculator';

export { FABRIC_DEFAULTS, FabricYardageCalculator, FULLNESS_CHOICES } from './fabric-yardage.calculator';
export type { FabricInput, FabricMode, FabricResult } from './fabric-yardage.calculator';

const FIELDS = Object.keys(FABRIC_DEFAULTS.in) as (keyof FabricDefaults)[];
export const meta = { id: 'fabric-yardage', units: ['in', 'cm'], inputs: ['unit', 'mode', 'directional', ...FIELDS] } as const;

const calculator = new FabricYardageCalculator();

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = FABRIC_DEFAULTS[unit];
  const read = (k: keyof FabricDefaults) => {
    const v = raw[k];
    return v === undefined || v === null || v === '' ? d[k] : parseMeasurement(v) ?? NaN;
  };
  const outcome = calculator.calculate({
    unit, mode: raw['mode'] === 'curtains' ? 'curtains' : 'pieces',
    directional: raw['directional'] === true || raw['directional'] === 'true',
    ...(Object.fromEntries(FIELDS.map(k => [k, read(k)])) as FabricDefaults),
  });
  if (!outcome.ok) return { error: outcome.error };
  const r = outcome.value;
  return { ...r, buyLabel: unit === 'in' ? `${formatFraction(r.buy)} yd` : `${r.buy} m` };
}
