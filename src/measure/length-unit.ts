export type LengthUnit = 'in' | 'cm';

export const LENGTH_UNITS: readonly LengthUnit[] = ['in', 'cm'];

export function isLengthUnit(value: unknown): value is LengthUnit {
  return value === 'in' || value === 'cm';
}

export const UNIT_LABEL: Record<LengthUnit, string> = { in: 'Inches', cm: 'Centimeters' };
