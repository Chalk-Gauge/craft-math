import { Calculator } from '../../calculator/calculator';
import { firstError, notNegative, positive } from '../../calculator/validation';
import { LengthUnit } from '../../measure/length-unit';
import { ceilTo, ceilWhole } from '../../measure/rounding';

/**
 * Fabric to buy, two ways (all sizes are cut sizes, seam allowances included):
 *   pieces   : across = floor(usable width ÷ piece width), rows = ceil(pieces ÷ across), length = rows × piece length.
 *              When the fabric has no one-way print it also tries the piece turned 90° and keeps the shorter length.
 *   curtains : widths of fabric = ceil(width to cover × fullness ÷ usable width),
 *              cut length = finished length + hems, rounded up to the next whole pattern repeat,
 *              length = widths × cut length.
 * Then: + extra %, and buy rounded UP to 1/8 yd (inches) or 0.1 m (centimeters).
 */
export type FabricMode = 'pieces' | 'curtains';

export interface FabricInput {
  readonly unit: LengthUnit;
  readonly mode: FabricMode;
  /** Usable width after trimming selvages. */
  readonly fabricWidth: number;
  readonly extra: number;
  /** Pieces mode. */
  readonly pieceWidth: number;
  readonly pieceLength: number;
  readonly pieces: number;
  /** One-way print or nap: pieces may not be turned. */
  readonly directional: boolean;
  /** Curtains mode. */
  readonly coverWidth: number;
  readonly fullness: number;
  readonly finishedLength: number;
  readonly hems: number;
  readonly repeat: number;
}

export interface FabricResult {
  readonly unit: LengthUnit;
  readonly buyUnit: 'yd' | 'm';
  readonly mode: FabricMode;
  /** Pieces mode. */
  readonly across: number;
  readonly rows: number;
  readonly turned: boolean;
  /** Curtains mode. */
  readonly widths: number;
  readonly cutLength: number;
  /** Both. */
  readonly fabricLength: number;
  readonly withExtra: number;
  readonly buy: number;
  /** Width left unused beside the pieces or curtain widths in the last row. */
  readonly leftoverWidth: number;
}

export type FabricDefaults = Omit<FabricInput, 'unit' | 'mode' | 'directional'>;

export const FABRIC_DEFAULTS: Record<LengthUnit, FabricDefaults> = {
  in: { fabricWidth: 40, extra: 0, pieceWidth: 10, pieceLength: 10, pieces: 30, coverWidth: 60, fullness: 2, finishedLength: 84, hems: 12, repeat: 0 },
  cm: { fabricWidth: 102, extra: 0, pieceWidth: 25, pieceLength: 25, pieces: 30, coverWidth: 150, fullness: 2, finishedLength: 213, hems: 30, repeat: 0 },
};

export const FULLNESS_CHOICES = [1.5, 2, 2.5, 3] as const;
const STEP = { in: { per: 36, round: 0.125 }, cm: { per: 100, round: 0.1 } } as const;
const r2 = (n: number) => +n.toFixed(2);

export class FabricYardageCalculator extends Calculator<FabricInput, FabricResult> {
  readonly id = 'fabric-yardage';

  protected validate(i: FabricInput): string | null {
    const common = [positive('usable fabric width', i.fabricWidth), () => (Number.isFinite(i.extra) && i.extra >= 0 && i.extra <= 100 ? null : 'Enter extra fabric between 0 and 100 percent.')];
    if (i.mode === 'pieces') {
      return firstError(
        ...common,
        positive('piece width', i.pieceWidth),
        positive('piece length', i.pieceLength),
        () => (Number.isInteger(i.pieces) && i.pieces >= 1 ? null : 'Enter a whole number of pieces, 1 or more.'),
        () => (Math.min(i.pieceWidth, i.directional ? i.pieceWidth : i.pieceLength) <= i.fabricWidth ? null : 'The piece is wider than the fabric. Use wider fabric or piece it.'),
      );
    }
    return firstError(
      ...common,
      positive('width to cover', i.coverWidth),
      positive('fullness', i.fullness),
      positive('finished length', i.finishedLength),
      notNegative('hem allowance', i.hems),
      notNegative('pattern repeat', i.repeat),
    );
  }

  protected compute(i: FabricInput): FabricResult {
    const step = STEP[i.unit];
    const base = { unit: i.unit, buyUnit: (i.unit === 'in' ? 'yd' : 'm') as 'yd' | 'm', mode: i.mode };
    const finish = (fabricLength: number) => {
      const withExtra = fabricLength * (1 + i.extra / 100);
      return { fabricLength: r2(fabricLength), withExtra: r2(withExtra), buy: ceilTo(withExtra / step.per, step.round) };
    };

    if (i.mode === 'curtains') {
      const widths = ceilWhole((i.coverWidth * i.fullness) / i.fabricWidth);
      const raw = i.finishedLength + i.hems;
      const cutLength = i.repeat > 0 ? ceilWhole(raw / i.repeat) * i.repeat : raw;
      return { ...base, across: 0, rows: 0, turned: false, widths, cutLength: r2(cutLength), ...finish(widths * cutLength),
        leftoverWidth: r2(widths * i.fabricWidth - i.coverWidth * i.fullness) };
    }

    const layout = (w: number, l: number) => {
      const across = Math.floor(i.fabricWidth / w + 1e-9);
      if (across < 1) return null;
      const rows = ceilWhole(i.pieces / across);
      return { across, rows, length: rows * l, leftover: i.fabricWidth - Math.min(across, i.pieces) * w };
    };
    const upright = layout(i.pieceWidth, i.pieceLength);
    const turned = i.directional ? null : layout(i.pieceLength, i.pieceWidth);
    const useTurned = !!turned && (!upright || turned.length < upright.length);
    const best = (useTurned ? turned : upright)!;
    return { ...base, across: best.across, rows: best.rows, turned: useTurned, widths: 0, cutLength: 0, ...finish(best.length), leftoverWidth: r2(best.leftover) };
  }
}
