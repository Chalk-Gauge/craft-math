// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning the flat result or { error }.
import { parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { MATTRESSES } from '../../reference/mattress-sizes';
import { CM_PER_INCH } from '../../reference/quilt-sizes';
import { QUILT_SIZE_DEFAULTS, QuiltSizeCalculator, sizeForBed } from './quilt-size.calculator';

export { QUILT_SIZE_DEFAULTS, QuiltSizeCalculator, sizeForBed } from './quilt-size.calculator';
export type { QuiltSizeInput, QuiltSizeResult } from './quilt-size.calculator';

export const meta = { id: 'quilt-size', units: ['in', 'cm'], inputs: ['unit', 'bed', 'drop', 'pillowTuck', 'width', 'length', 'blockSize', 'sashing', 'border'] } as const;

const calculator = new QuiltSizeCalculator();

/** `bed` picks a mattress (its size converted to cm when needed); otherwise `width` and `length` are the target. */
export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = QUILT_SIZE_DEFAULTS[unit];
  const read = (value: unknown, fallback: number) => (value === undefined || value === null || value === '' ? fallback : parseMeasurement(value) ?? NaN);
  const bed = MATTRESSES.find(m => m.id === raw['bed']);
  const factor = unit === 'cm' ? CM_PER_INCH : 1;
  const mattress = bed ? { width: bed.widthIn * factor, length: bed.lengthIn * factor, pillowTuck: read(raw['pillowTuck'], d.pillowTuck) } : undefined;
  const target = mattress ? sizeForBed(mattress, read(raw['drop'], d.drop), mattress.pillowTuck) : { width: read(raw['width'], NaN), length: read(raw['length'], NaN) };
  const outcome = calculator.calculate({
    unit, ...target, mattress,
    blockSize: read(raw['blockSize'], d.blockSize), sashing: read(raw['sashing'], d.sashing), border: read(raw['border'], d.border),
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}
