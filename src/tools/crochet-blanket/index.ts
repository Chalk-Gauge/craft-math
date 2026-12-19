// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning the flat result or { error }.
import { parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { BLANKET_DEFAULTS, CrochetBlanketCalculator, CrochetStitch, TURNING_CHAIN } from './crochet-blanket.calculator';

export { BLANKET_DEFAULTS, CrochetBlanketCalculator, GAUGE_SPAN, STITCH_NAMES, TURNING_CHAIN } from './crochet-blanket.calculator';
export type { BlanketInput, BlanketResult, CrochetStitch } from './crochet-blanket.calculator';

export const meta = {
  id: 'crochet-blanket', units: ['in', 'cm'],
  inputs: ['width', 'length', 'unit', 'stitch', 'stitchGauge', 'rowGauge', 'multiple', 'extra', 'border', 'squareSize'],
} as const;

const calculator = new CrochetBlanketCalculator();

export const isCrochetStitch = (value: unknown): value is CrochetStitch => typeof value === 'string' && value in TURNING_CHAIN;

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = BLANKET_DEFAULTS[unit];
  const read = (value: unknown, fallback: number) => (value === undefined || value === null || value === '' ? fallback : parseMeasurement(value) ?? NaN);
  const outcome = calculator.calculate({
    unit,
    width: read(raw['width'], NaN), length: read(raw['length'], NaN),
    stitch: isCrochetStitch(raw['stitch']) ? raw['stitch'] : d.stitch,
    stitchGauge: read(raw['stitchGauge'], d.stitchGauge), rowGauge: read(raw['rowGauge'], d.rowGauge),
    multiple: read(raw['multiple'], d.multiple), extra: read(raw['extra'], d.extra),
    border: read(raw['border'], d.border), squareSize: read(raw['squareSize'], d.squareSize),
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}
