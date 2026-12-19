/**
 * Published knitted-blanket yardage by gauge, used for the yarn calculator's no-swatch estimate.
 * Source: NobleKnits, "Baby Blanket Ultimate Guide" (Knitter's Guide PDF), "Baby Blanket Guide to Sizes,
 * Gauge, and Yardage". Yards per blanket, rows = blanket sizes in inches, columns = stitches per inch.
 * The carrier size (24 × 24 in) is left out: its rows run about 15% lighter per square inch than the three
 * larger sizes, which agree with each other to within 1%.
 */
export const NOBLEKNITS_SOURCE = 'https://static1.squarespace.com/static/543bf675e4b08a84cfe5ef60/t/56305d01e4b09c44ac922072/1446010113267/BabyBlanketKnittingGuide-2.pdf';

export type YarnWeightId = 'dk' | 'worsted' | 'chunky' | 'bulky';

export interface YarnWeightRow {
  readonly id: YarnWeightId;
  readonly name: string;
  readonly stitchesPerInch: number;
}

export const YARN_WEIGHTS: readonly YarnWeightRow[] = [
  { id: 'dk', name: 'DK', stitchesPerInch: 6 },
  { id: 'worsted', name: 'Worsted', stitchesPerInch: 5 },
  { id: 'chunky', name: 'Chunky', stitchesPerInch: 4 },
  { id: 'bulky', name: 'Bulky', stitchesPerInch: 3 },
];

export const NOBLEKNITS_TABLE: readonly { readonly widthIn: number; readonly lengthIn: number; readonly yards: Record<YarnWeightId, number> }[] = [
  { widthIn: 30, lengthIn: 30, yards: { bulky: 428, chunky: 610, worsted: 770, dk: 1090 } },
  { widthIn: 34, lengthIn: 36, yards: { bulky: 580, chunky: 830, worsted: 1050, dk: 1480 } },
  { widthIn: 36, lengthIn: 52, yards: { bulky: 890, chunky: 1270, worsted: 1600, dk: 2260 } },
];

/** Knitted yards per square inch for each weight: total yards ÷ total area across the table. */
export const KNIT_YARDS_PER_SQ_IN: Record<YarnWeightId, number> = Object.fromEntries(
  YARN_WEIGHTS.map(w => {
    const yards = NOBLEKNITS_TABLE.reduce((sum, row) => sum + row.yards[w.id], 0);
    const area = NOBLEKNITS_TABLE.reduce((sum, row) => sum + row.widthIn * row.lengthIn, 0);
    return [w.id, yards / area];
  }),
) as Record<YarnWeightId, number>;

/**
 * Crochet allowance over knitting for the same area. Guides put crochet at 25-30% more yarn than knitting
 * (e.g. sarahmaker.com/knitting-vs-crochet/); the estimate uses the top of that range so it errs toward enough.
 */
export const CROCHET_FACTOR = 1.3;
export const CROCHET_FACTOR_SOURCE = 'https://sarahmaker.com/knitting-vs-crochet/';
