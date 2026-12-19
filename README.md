# craft-math

Quilting, knitting and crochet calculators as small, pure JavaScript functions: binding, borders, quilt size, fabric yardage, crochet blanket size, yarn amount, cast-on and gauge.

This is the same code that runs the free calculators on **[Chalk & Gauge](https://chalkandgauge.com)**, checked by the same 94 test cases. If you just want an answer for your project, use the website: it shows the working step by step and prints a cutting sheet.

```js
import { quiltBinding, yarn, castOn, crochetBlanket } from './dist/craft-math.mjs';

quiltBinding({ width: 60, length: 80 });
// → { bindingLength: 290, strips: 8, buyLabel: '5/8 yd', ... }

yarn({ width: 50, length: 60, yarnWeight: 'worsted', technique: 'crochet' });
// → { totalLength: 3672, skeins: 17, ... }   (yards, 10% extra, 220 yd skeins)

castOn({ worked: 'round', measurement: 21, ease: -2, stitchGauge: 20 });
// → { castOn: 95, actualWidth: 19, ... }

crochetBlanket({ width: 50, length: 60 });
// → { foundationChain: 176, rows: 240, ... }   (single crochet, 14 sts × 16 rows per 4 in)
```

Every function takes loose, form-like input (numbers or strings such as `"2 1/2"`), fills in sensible defaults, and returns a flat result object, or `{ error }` with a plain-English message. Pass `unit: 'cm'` for metric.

## The calculators and their formulas

| Function | Formula (short version) | Try it online |
|---|---|---|
| `quiltBinding` | binding = 2 × (width + length) + 10 in for joins and corners; strips = binding ÷ usable fabric width (40 in), rounded up; fabric = strips × strip width (2½ in), rounded up to ⅛ yd | [Quilt binding calculator](https://chalkandgauge.com/quilting/binding-calculator/) |
| `quiltBorder` | per border: cut width = finished + 2 × seam; squared corners use side strips the length of the top and end strips the width plus both borders; mitered strips add 2 × cut width; strips and yardage rounded up | [Quilt border calculator](https://chalkandgauge.com/quilting/border-calculator/) |
| `quiltSize` | bed quilt = mattress + drop on both sides and the foot + pillow tuck; blocks across = (width − 2 × border + sashing) ÷ (block + sashing), to the nearest whole block | [Quilt size calculator](https://chalkandgauge.com/quilting/quilt-size-calculator/) |
| `fabricYardage` | pieces: how many fit across the usable width, rows × piece length (tries the piece turned 90° unless the print is one-way); curtains: widths × cut length rounded up to the pattern repeat; + extra %, rounded up to ⅛ yd | [Fabric yardage calculator](https://chalkandgauge.com/sewing/fabric-yardage-calculator/) |
| `crochetBlanket` | stitches = body width × gauge, rounded up to the stitch multiple; chain = stitches + turning chain; rows = body length × row gauge; or granny squares = size ÷ square size | [Crochet blanket size calculator](https://chalkandgauge.com/crochet/blanket-size-calculator/) |
| `yarn` | swatch: grams per square inch × project area; or estimate from published knitted yardage by yarn weight (× 1.3 for crochet); + extra %, skeins rounded up | [Yarn calculator](https://chalkandgauge.com/yarn-calculator/) |
| `castOn` | stitches = (measurement + ease) × stitch gauge, rounded up to the pattern repeat, + edge stitches for flat pieces | [Knitting cast-on calculator](https://chalkandgauge.com/knitting/cast-on-calculator/) |
| `gauge` | your gauge = stitches ÷ width × 4 in; compare with the pattern; rework the pattern's stitch and row counts for your gauge | [Knitting gauge calculator](https://chalkandgauge.com/knitting/gauge-calculator/) |

The full formula for each calculator is written at the top of its source file in [`src/tools/`](src/tools/). Reference data (quilt, mattress and blanket sizes, published yarn yardage) is in [`src/reference/`](src/reference/), with sources noted.

## Run the tests

```bash
npm test
```

The tests read [`test/cases/`](test/cases/): the same cases the website must pass before a calculator goes live. They include worked examples, metric cases, edge cases, and spot checks against published charts.

## Build from source

The source is TypeScript in [`src/`](src/). To rebuild `dist/craft-math.mjs`:

```bash
npm install
npm run build
```

## Notes

- Results are planning estimates. Fabric widths, seam allowances, tension and yarn vary, so measure your own swatch and fabric when it matters.
- The website is the source of truth. If a formula changes there, this repository is updated to match.

## License

MIT © 2026 Chalk & Gauge. See [LICENSE](LICENSE).
