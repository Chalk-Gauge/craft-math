// Pipeline contract (pipeline/test-tools.mjs): `meta` + a pure `calculate(input)` over loose form-like values,
// returning a flat object (per-layer values as strips_1, buyYards_1 ...) or { error }.
import { formatFraction, parseMeasurement } from '../../measure/fraction';
import { isLengthUnit } from '../../measure/length-unit';
import { BORDER_DEFAULTS, CornerStyle, QuiltBorderCalculator } from './quilt-border.calculator';

export { BORDER_DEFAULTS, MAX_BORDERS, QuiltBorderCalculator } from './quilt-border.calculator';
export type { BorderInput, BorderLayer, BorderResult, CornerStyle } from './quilt-border.calculator';

export const meta = { id: 'quilt-border', units: ['in', 'cm'], inputs: ['width', 'length', 'unit', 'borders', 'corners', 'seamAllowance', 'usableWidth'] } as const;

const calculator = new QuiltBorderCalculator();

export function calculate(raw: Record<string, unknown> = {}): Record<string, unknown> {
  const unit = isLengthUnit(raw['unit']) ? raw['unit'] : 'in';
  const d = BORDER_DEFAULTS[unit];
  const read = (value: unknown, fallback: number) => (value === undefined || value === null || value === '' ? fallback : parseMeasurement(value) ?? NaN);
  const list = Array.isArray(raw['borders']) ? raw['borders'] : String(raw['borders'] ?? '').split(',').filter(s => s.trim());
  const corners: CornerStyle = raw['corners'] === 'mitered' ? 'mitered' : 'squared';
  const outcome = calculator.calculate({
    unit, corners, width: read(raw['width'], NaN), length: read(raw['length'], NaN),
    borders: list.map(b => read(b, NaN)),
    seamAllowance: read(raw['seamAllowance'], d.seamAllowance), usableWidth: read(raw['usableWidth'], d.usableWidth),
  });
  if (!outcome.ok) return { error: outcome.error };
  const r = outcome.value;
  const flat: Record<string, unknown> = { unit, corners, finalWidth: r.finalWidth, finalLength: r.finalLength, totalStrips: r.totalStrips };
  for (const l of r.layers) {
    const n = l.index;
    Object.assign(flat, {
      [`cutWidth_${n}`]: l.cutWidth, [`sideStrip_${n}`]: l.sideStrip, [`endStrip_${n}`]: l.endStrip,
      [`totalLength_${n}`]: l.totalLength, [`strips_${n}`]: l.strips, [`fabricLength_${n}`]: l.fabricLength,
      ...(unit === 'in'
        ? { [`buyYards_${n}`]: l.buy, [`buyLabel_${n}`]: `${formatFraction(l.buy)} yd`, [`lengthwiseYards_${n}`]: l.buyLengthwise }
        : { [`buyMeters_${n}`]: l.buy, [`buyLabel_${n}`]: `${l.buy} m`, [`lengthwiseMeters_${n}`]: l.buyLengthwise }),
    });
  }
  return flat;
}
