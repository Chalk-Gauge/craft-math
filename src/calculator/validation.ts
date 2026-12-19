/** Small reusable input rules. Each returns an error message, or null when the value is fine. */
export type Rule = () => string | null;

export const positive = (label: string, value: number): Rule => () =>
  Number.isFinite(value) && value > 0 ? null : `Enter a ${label} greater than 0.`;

export const notNegative = (label: string, value: number): Rule => () =>
  Number.isFinite(value) && value >= 0 ? null : `${capitalize(label)} cannot be negative.`;

export const atMost = (label: string, value: number, max: number, unit: string): Rule => () =>
  value <= max ? null : `That ${label} is larger than any quilt (max ${max} ${unit}).`;

/** First failing rule wins, so the user fixes one thing at a time. */
export function firstError(...rules: Rule[]): string | null {
  for (const rule of rules) {
    const error = rule();
    if (error) return error;
  }
  return null;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
