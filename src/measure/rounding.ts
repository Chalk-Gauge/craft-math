/** Floating-point slack so 7.000000001 strips is still 7. */
const EPSILON = 1e-9;

export function ceilTo(value: number, step: number): number {
  return +(Math.ceil(value / step - EPSILON) * step).toFixed(6);
}

export function ceilWhole(value: number): number {
  return Math.ceil(value - EPSILON);
}
