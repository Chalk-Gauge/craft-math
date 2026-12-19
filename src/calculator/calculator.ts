export type Outcome<R> = { readonly ok: true; readonly value: R } | { readonly ok: false; readonly error: string };

/**
 * Template for every calculator: validate, then compute. Subclasses supply the rules and the math;
 * the base class guarantees that compute() only ever sees valid input and never throws to the UI.
 */
export abstract class Calculator<I, R> {
  abstract readonly id: string;

  calculate(input: I): Outcome<R> {
    const error = this.validate(input);
    if (error) return { ok: false, error };
    return { ok: true, value: this.compute(input) };
  }

  protected abstract validate(input: I): string | null;
  protected abstract compute(input: I): R;
}
