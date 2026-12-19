/**
 * Measurement text <-> numbers. Quilters type 2½, "2 1/2", "2-1/2" or 2.5; all mean the same.
 * Display uses plain-text fractions ("2 1/2"); the UI styles only the "1/2" part (design spec §2).
 */
const UNICODE_FRACTIONS: Record<string, string> = { '¼': '1/4', '½': '1/2', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8', '⅓': '1/3', '⅔': '2/3' };
const MIXED = /^(\d+(?:\.\d+)?)?(?:[\s-]+)?(?:(\d+)\/(\d+))?$/;

export function parseMeasurement(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;
  const text = raw.trim().replace(/[¼½¾⅛⅜⅝⅞⅓⅔]/g, m => ` ${UNICODE_FRACTIONS[m]}`).replace(/,/g, '.').trim();
  if (!text) return null;
  const match = MIXED.exec(text);
  if (!match || (match[1] === undefined && match[2] === undefined)) return null;
  const whole = match[1] !== undefined ? Number(match[1]) : 0;
  if (match[2] === undefined) return whole;
  const denominator = Number(match[3]);
  if (!denominator || match[1]?.includes('.')) return null;
  return whole + Number(match[2]) / denominator;
}

export interface FractionParts {
  readonly whole: number;
  /** "1/2", or "" when the value is a whole number. */
  readonly fraction: string;
}

/** Splits a value into a whole number and the nearest 1/denominator, reduced (0.625 -> 0 + "5/8"). */
export function toFractionParts(value: number, denominator = 8): FractionParts {
  let whole = Math.floor(value + 1e-9);
  let numerator = Math.round((value - whole) * denominator);
  if (numerator === denominator) { whole += 1; numerator = 0; }
  if (!numerator) return { whole, fraction: '' };
  const divisor = gcd(numerator, denominator);
  return { whole, fraction: `${numerator / divisor}/${denominator / divisor}` };
}

/** Plain text, e.g. "2 1/2", "5/8", "3". */
export function formatFraction(value: number, denominator = 8): string {
  const { whole, fraction } = toFractionParts(value, denominator);
  if (!fraction) return String(whole);
  return whole ? `${whole} ${fraction}` : fraction;
}

/** Decimals for metric display: at most `digits` places, no trailing zeros. */
export function formatDecimal(value: number, digits = 1): string {
  return String(+value.toFixed(digits));
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}
