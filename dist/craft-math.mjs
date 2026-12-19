// src/measure/length-unit.ts
function isLengthUnit(value) {
  return value === "in" || value === "cm";
}

// src/measure/fraction.ts
var UNICODE_FRACTIONS = { "\xBC": "1/4", "\xBD": "1/2", "\xBE": "3/4", "\u215B": "1/8", "\u215C": "3/8", "\u215D": "5/8", "\u215E": "7/8", "\u2153": "1/3", "\u2154": "2/3" };
var MIXED = /^(\d+(?:\.\d+)?)?(?:[\s-]+)?(?:(\d+)\/(\d+))?$/;
function parseMeasurement(raw) {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== "string") return null;
  const text = raw.trim().replace(/[¼½¾⅛⅜⅝⅞⅓⅔]/g, (m) => ` ${UNICODE_FRACTIONS[m]}`).replace(/,/g, ".").trim();
  if (!text) return null;
  const match = MIXED.exec(text);
  if (!match || match[1] === void 0 && match[2] === void 0) return null;
  const whole = match[1] !== void 0 ? Number(match[1]) : 0;
  if (match[2] === void 0) return whole;
  const denominator = Number(match[3]);
  if (!denominator || match[1]?.includes(".")) return null;
  return whole + Number(match[2]) / denominator;
}
function toFractionParts(value, denominator = 8) {
  let whole = Math.floor(value + 1e-9);
  let numerator = Math.round((value - whole) * denominator);
  if (numerator === denominator) {
    whole += 1;
    numerator = 0;
  }
  if (!numerator) return { whole, fraction: "" };
  const divisor = gcd(numerator, denominator);
  return { whole, fraction: `${numerator / divisor}/${denominator / divisor}` };
}
function formatFraction(value, denominator = 8) {
  const { whole, fraction } = toFractionParts(value, denominator);
  if (!fraction) return String(whole);
  return whole ? `${whole} ${fraction}` : fraction;
}
function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

// src/calculator/calculator.ts
var Calculator = class {
  calculate(input) {
    const error = this.validate(input);
    if (error) return { ok: false, error };
    return { ok: true, value: this.compute(input) };
  }
};

// src/calculator/validation.ts
var positive = (label, value) => () => Number.isFinite(value) && value > 0 ? null : `Enter a ${label} greater than 0.`;
var notNegative = (label, value) => () => Number.isFinite(value) && value >= 0 ? null : `${capitalize(label)} cannot be negative.`;
var atMost = (label, value, max, unit) => () => value <= max ? null : `That ${label} is larger than any quilt (max ${max} ${unit}).`;
function firstError(...rules) {
  for (const rule of rules) {
    const error = rule();
    if (error) return error;
  }
  return null;
}
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// src/measure/rounding.ts
var EPSILON = 1e-9;
function ceilTo(value, step) {
  return +(Math.ceil(value / step - EPSILON) * step).toFixed(6);
}
function ceilWhole(value) {
  return Math.ceil(value - EPSILON);
}

// src/tools/quilt-binding/quilt-binding.calculator.ts
var BINDING_DEFAULTS = {
  in: { stripWidth: 2.5, usableWidth: 40, extra: 10 },
  cm: { stripWidth: 6.5, usableWidth: 102, extra: 25 }
};
var MAX_SIDE = { in: 1e3, cm: 2500 };
var INCHES_PER_YARD = 36;
var CM_PER_METER = 100;
var QuiltBindingCalculator = class extends Calculator {
  id = "quilt-binding";
  validate(i) {
    return firstError(
      positive("quilt width", i.width),
      positive("quilt length", i.length),
      positive("strip width", i.stripWidth),
      positive("usable fabric width", i.usableWidth),
      notNegative("extra length", i.extra),
      atMost("quilt", Math.max(i.width, i.length), MAX_SIDE[i.unit], i.unit)
    );
  }
  compute(i) {
    const perimeter = 2 * (i.width + i.length);
    const bindingLength = perimeter + i.extra;
    const strips = ceilWhole(bindingLength / i.usableWidth);
    const fabricLength = strips * i.stripWidth;
    const imperial = i.unit === "in";
    const buy = imperial ? ceilTo(fabricLength / INCHES_PER_YARD, 0.125) : ceilTo(fabricLength / CM_PER_METER, 0.1);
    return {
      unit: i.unit,
      perimeter,
      bindingLength,
      strips,
      stripWidth: i.stripWidth,
      usableWidth: i.usableWidth,
      fabricLength,
      buy,
      buyUnit: imperial ? "yd" : "m",
      leftover: strips * i.usableWidth - bindingLength
    };
  }
};

// src/tools/quilt-binding/index.ts
var meta = { id: "quilt-binding", units: ["in", "cm"], inputs: ["width", "length", "unit", "stripWidth", "usableWidth", "extra"] };
var calculator = new QuiltBindingCalculator();
function calculate(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = BINDING_DEFAULTS[unit];
  const read = (key, fallback) => raw[key] === void 0 || raw[key] === null || raw[key] === "" ? fallback : parseMeasurement(raw[key]) ?? NaN;
  const outcome = calculator.calculate({
    unit,
    width: read("width", NaN),
    length: read("length", NaN),
    stripWidth: read("stripWidth", d.stripWidth),
    usableWidth: read("usableWidth", d.usableWidth),
    extra: read("extra", d.extra)
  });
  if (!outcome.ok) return { error: outcome.error };
  const r = outcome.value;
  return {
    ...r,
    ...unit === "in" ? { yards: +(r.fabricLength / 36).toFixed(3), buyYards: r.buy, buyLabel: `${formatFraction(r.buy)} yd` } : { meters: +(r.fabricLength / 100).toFixed(3), buyMeters: r.buy, buyLabel: `${r.buy} m` }
  };
}

// src/tools/quilt-border/quilt-border.calculator.ts
var BORDER_DEFAULTS = {
  in: { seamAllowance: 0.25, usableWidth: 40 },
  cm: { seamAllowance: 0.75, usableWidth: 102 }
};
var MAX_BORDERS = 3;
var MAX_SIDE2 = { in: 1e3, cm: 2500 };
var STEP = { in: { per: 36, round: 0.125 }, cm: { per: 100, round: 0.1 } };
var QuiltBorderCalculator = class extends Calculator {
  id = "quilt-border";
  validate(i) {
    const layerRules = i.borders.map((w, n) => positive(`width for border ${n + 1}`, w));
    return firstError(
      positive("quilt top width", i.width),
      positive("quilt top length", i.length),
      () => i.borders.length ? null : "Add at least one border.",
      () => i.borders.length <= MAX_BORDERS ? null : `Up to ${MAX_BORDERS} borders at a time.`,
      ...layerRules,
      notNegative("seam allowance", i.seamAllowance),
      positive("usable fabric width", i.usableWidth),
      atMost("quilt top", Math.max(i.width, i.length), MAX_SIDE2[i.unit], i.unit)
    );
  }
  compute(i) {
    const step = STEP[i.unit];
    let width = i.width;
    let length = i.length;
    const layers = i.borders.map((finished, index) => {
      const cutWidth = finished + 2 * i.seamAllowance;
      const [sideStrip, endStrip] = i.corners === "mitered" ? [length + 2 * cutWidth, width + 2 * cutWidth] : [length, width + 2 * finished];
      const totalLength = 2 * sideStrip + 2 * endStrip;
      const strips = ceilWhole(totalLength / i.usableWidth);
      const fabricLength = strips * cutWidth;
      const layer = {
        index: index + 1,
        finishedWidth: finished,
        cutWidth,
        innerWidth: width,
        innerLength: length,
        sideStrip,
        endStrip,
        totalLength,
        strips,
        fabricLength,
        buy: ceilTo(fabricLength / step.per, step.round),
        buyLengthwise: ceilTo(Math.max(sideStrip, endStrip) / step.per, step.round),
        outerWidth: width + 2 * finished,
        outerLength: length + 2 * finished
      };
      width = layer.outerWidth;
      length = layer.outerLength;
      return layer;
    });
    return {
      unit: i.unit,
      buyUnit: i.unit === "in" ? "yd" : "m",
      corners: i.corners,
      layers,
      finalWidth: width,
      finalLength: length,
      totalStrips: layers.reduce((sum, l) => sum + l.strips, 0),
      totalBuy: +layers.reduce((sum, l) => sum + l.buy, 0).toFixed(3)
    };
  }
};

// src/tools/quilt-border/index.ts
var meta2 = { id: "quilt-border", units: ["in", "cm"], inputs: ["width", "length", "unit", "borders", "corners", "seamAllowance", "usableWidth"] };
var calculator2 = new QuiltBorderCalculator();
function calculate2(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = BORDER_DEFAULTS[unit];
  const read = (value, fallback) => value === void 0 || value === null || value === "" ? fallback : parseMeasurement(value) ?? NaN;
  const list = Array.isArray(raw["borders"]) ? raw["borders"] : String(raw["borders"] ?? "").split(",").filter((s) => s.trim());
  const corners = raw["corners"] === "mitered" ? "mitered" : "squared";
  const outcome = calculator2.calculate({
    unit,
    corners,
    width: read(raw["width"], NaN),
    length: read(raw["length"], NaN),
    borders: list.map((b) => read(b, NaN)),
    seamAllowance: read(raw["seamAllowance"], d.seamAllowance),
    usableWidth: read(raw["usableWidth"], d.usableWidth)
  });
  if (!outcome.ok) return { error: outcome.error };
  const r = outcome.value;
  const flat = { unit, corners, finalWidth: r.finalWidth, finalLength: r.finalLength, totalStrips: r.totalStrips };
  for (const l of r.layers) {
    const n = l.index;
    Object.assign(flat, {
      [`cutWidth_${n}`]: l.cutWidth,
      [`sideStrip_${n}`]: l.sideStrip,
      [`endStrip_${n}`]: l.endStrip,
      [`totalLength_${n}`]: l.totalLength,
      [`strips_${n}`]: l.strips,
      [`fabricLength_${n}`]: l.fabricLength,
      ...unit === "in" ? { [`buyYards_${n}`]: l.buy, [`buyLabel_${n}`]: `${formatFraction(l.buy)} yd`, [`lengthwiseYards_${n}`]: l.buyLengthwise } : { [`buyMeters_${n}`]: l.buy, [`buyLabel_${n}`]: `${l.buy} m`, [`lengthwiseMeters_${n}`]: l.buyLengthwise }
    });
  }
  return flat;
}

// src/reference/mattress-sizes.ts
var MATTRESSES = [
  { id: "crib", name: "Crib", widthIn: 28, lengthIn: 52 },
  { id: "twin", name: "Twin", widthIn: 38, lengthIn: 75 },
  { id: "twin-xl", name: "Twin XL", widthIn: 38, lengthIn: 80 },
  { id: "full", name: "Full", widthIn: 54, lengthIn: 75 },
  { id: "queen", name: "Queen", widthIn: 60, lengthIn: 80 },
  { id: "king", name: "King", widthIn: 76, lengthIn: 80 },
  { id: "cal-king", name: "Cal King", widthIn: 72, lengthIn: 84 }
];
var BED_MATTRESSES = MATTRESSES.filter((m) => m.id !== "crib");

// src/reference/quilt-sizes.ts
var CM_PER_INCH = 2.54;

// src/tools/quilt-size/quilt-size.calculator.ts
var QUILT_SIZE_DEFAULTS = {
  in: { drop: 12, pillowTuck: 10, blockSize: 12, sashing: 0, border: 6 },
  cm: { drop: 30, pillowTuck: 25, blockSize: 30, sashing: 0, border: 15 }
};
function sizeForBed(mattress, drop, pillowTuck) {
  return { width: mattress.width + 2 * drop, length: mattress.length + drop + pillowTuck };
}
var MAX_SIDE3 = { in: 200, cm: 500 };
var round2 = (n) => +n.toFixed(2);
var nearestWhole = (n) => Math.max(1, Math.round(n + 1e-9));
var QuiltSizeCalculator = class extends Calculator {
  id = "quilt-size";
  validate(i) {
    return firstError(
      positive("quilt width", i.width),
      positive("quilt length", i.length),
      () => Math.max(i.width, i.length) <= MAX_SIDE3[i.unit] ? null : `That is larger than any bed quilt (max ${MAX_SIDE3[i.unit]} ${i.unit}).`,
      positive("finished block size", i.blockSize),
      notNegative("sashing width", i.sashing),
      notNegative("border width", i.border),
      () => 2 * i.border + i.blockSize <= Math.min(i.width, i.length) ? null : "The borders and one block are wider than the quilt. Use a smaller border or block."
    );
  }
  compute(i) {
    const fit = (side) => nearestWhole((side - 2 * i.border + i.sashing) / (i.blockSize + i.sashing));
    const across = fit(i.width);
    const down = fit(i.length);
    const span = (n) => n * i.blockSize + (n - 1) * i.sashing;
    const centerWidth = span(across);
    const centerLength = span(down);
    const actualWidth = centerWidth + 2 * i.border;
    const actualLength = centerLength + 2 * i.border;
    const sashed = i.sashing > 0;
    const m = i.mattress;
    return {
      unit: i.unit,
      targetWidth: round2(i.width),
      targetLength: round2(i.length),
      across,
      down,
      blocks: across * down,
      sashingPieces: sashed ? (across - 1) * down + across * (down - 1) : 0,
      cornerstones: sashed ? (across - 1) * (down - 1) : 0,
      centerWidth: round2(centerWidth),
      centerLength: round2(centerLength),
      actualWidth: round2(actualWidth),
      actualLength: round2(actualLength),
      sideDrop: m ? round2((actualWidth - m.width) / 2) : null,
      footDrop: m ? round2(actualLength - m.length - m.pillowTuck) : null
    };
  }
};

// src/tools/quilt-size/index.ts
var meta3 = { id: "quilt-size", units: ["in", "cm"], inputs: ["unit", "bed", "drop", "pillowTuck", "width", "length", "blockSize", "sashing", "border"] };
var calculator3 = new QuiltSizeCalculator();
function calculate3(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = QUILT_SIZE_DEFAULTS[unit];
  const read = (value, fallback) => value === void 0 || value === null || value === "" ? fallback : parseMeasurement(value) ?? NaN;
  const bed = MATTRESSES.find((m) => m.id === raw["bed"]);
  const factor = unit === "cm" ? CM_PER_INCH : 1;
  const mattress = bed ? { width: bed.widthIn * factor, length: bed.lengthIn * factor, pillowTuck: read(raw["pillowTuck"], d.pillowTuck) } : void 0;
  const target = mattress ? sizeForBed(mattress, read(raw["drop"], d.drop), mattress.pillowTuck) : { width: read(raw["width"], NaN), length: read(raw["length"], NaN) };
  const outcome = calculator3.calculate({
    unit,
    ...target,
    mattress,
    blockSize: read(raw["blockSize"], d.blockSize),
    sashing: read(raw["sashing"], d.sashing),
    border: read(raw["border"], d.border)
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}

// src/tools/fabric-yardage/fabric-yardage.calculator.ts
var FABRIC_DEFAULTS = {
  in: { fabricWidth: 40, extra: 0, pieceWidth: 10, pieceLength: 10, pieces: 30, coverWidth: 60, fullness: 2, finishedLength: 84, hems: 12, repeat: 0 },
  cm: { fabricWidth: 102, extra: 0, pieceWidth: 25, pieceLength: 25, pieces: 30, coverWidth: 150, fullness: 2, finishedLength: 213, hems: 30, repeat: 0 }
};
var STEP2 = { in: { per: 36, round: 0.125 }, cm: { per: 100, round: 0.1 } };
var r2 = (n) => +n.toFixed(2);
var FabricYardageCalculator = class extends Calculator {
  id = "fabric-yardage";
  validate(i) {
    const common = [positive("usable fabric width", i.fabricWidth), () => Number.isFinite(i.extra) && i.extra >= 0 && i.extra <= 100 ? null : "Enter extra fabric between 0 and 100 percent."];
    if (i.mode === "pieces") {
      return firstError(
        ...common,
        positive("piece width", i.pieceWidth),
        positive("piece length", i.pieceLength),
        () => Number.isInteger(i.pieces) && i.pieces >= 1 ? null : "Enter a whole number of pieces, 1 or more.",
        () => Math.min(i.pieceWidth, i.directional ? i.pieceWidth : i.pieceLength) <= i.fabricWidth ? null : "The piece is wider than the fabric. Use wider fabric or piece it."
      );
    }
    return firstError(
      ...common,
      positive("width to cover", i.coverWidth),
      positive("fullness", i.fullness),
      positive("finished length", i.finishedLength),
      notNegative("hem allowance", i.hems),
      notNegative("pattern repeat", i.repeat)
    );
  }
  compute(i) {
    const step = STEP2[i.unit];
    const base = { unit: i.unit, buyUnit: i.unit === "in" ? "yd" : "m", mode: i.mode };
    const finish = (fabricLength) => {
      const withExtra = fabricLength * (1 + i.extra / 100);
      return { fabricLength: r2(fabricLength), withExtra: r2(withExtra), buy: ceilTo(withExtra / step.per, step.round) };
    };
    if (i.mode === "curtains") {
      const widths = ceilWhole(i.coverWidth * i.fullness / i.fabricWidth);
      const raw = i.finishedLength + i.hems;
      const cutLength = i.repeat > 0 ? ceilWhole(raw / i.repeat) * i.repeat : raw;
      return {
        ...base,
        across: 0,
        rows: 0,
        turned: false,
        widths,
        cutLength: r2(cutLength),
        ...finish(widths * cutLength),
        leftoverWidth: r2(widths * i.fabricWidth - i.coverWidth * i.fullness)
      };
    }
    const layout = (w, l) => {
      const across = Math.floor(i.fabricWidth / w + 1e-9);
      if (across < 1) return null;
      const rows = ceilWhole(i.pieces / across);
      return { across, rows, length: rows * l, leftover: i.fabricWidth - Math.min(across, i.pieces) * w };
    };
    const upright = layout(i.pieceWidth, i.pieceLength);
    const turned = i.directional ? null : layout(i.pieceLength, i.pieceWidth);
    const useTurned = !!turned && (!upright || turned.length < upright.length);
    const best = useTurned ? turned : upright;
    return { ...base, across: best.across, rows: best.rows, turned: useTurned, widths: 0, cutLength: 0, ...finish(best.length), leftoverWidth: r2(best.leftover) };
  }
};

// src/tools/fabric-yardage/index.ts
var FIELDS = Object.keys(FABRIC_DEFAULTS.in);
var meta4 = { id: "fabric-yardage", units: ["in", "cm"], inputs: ["unit", "mode", "directional", ...FIELDS] };
var calculator4 = new FabricYardageCalculator();
function calculate4(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = FABRIC_DEFAULTS[unit];
  const read = (k) => {
    const v = raw[k];
    return v === void 0 || v === null || v === "" ? d[k] : parseMeasurement(v) ?? NaN;
  };
  const outcome = calculator4.calculate({
    unit,
    mode: raw["mode"] === "curtains" ? "curtains" : "pieces",
    directional: raw["directional"] === true || raw["directional"] === "true",
    ...Object.fromEntries(FIELDS.map((k) => [k, read(k)]))
  });
  if (!outcome.ok) return { error: outcome.error };
  const r = outcome.value;
  return { ...r, buyLabel: unit === "in" ? `${formatFraction(r.buy)} yd` : `${r.buy} m` };
}

// src/tools/crochet-blanket/crochet-blanket.calculator.ts
var TURNING_CHAIN = { sc: 1, hdc: 2, dc: 3, tr: 4 };
var GAUGE_SPAN = { in: 4, cm: 10 };
var BLANKET_DEFAULTS = {
  in: { stitch: "sc", stitchGauge: 14, rowGauge: 16, multiple: 1, extra: 0, border: 0, squareSize: 6 },
  cm: { stitch: "sc", stitchGauge: 14, rowGauge: 16, multiple: 1, extra: 0, border: 0, squareSize: 15 }
};
var MAX_SIDE4 = { in: 200, cm: 500 };
var round22 = (n) => +n.toFixed(2);
var wholeAtLeast = (label, value, min) => () => Number.isInteger(value) && value >= min ? null : `Enter a whole number of at least ${min} for the ${label}.`;
var CrochetBlanketCalculator = class extends Calculator {
  id = "crochet-blanket";
  validate(i) {
    return firstError(
      positive("blanket width", i.width),
      positive("blanket length", i.length),
      atMost("blanket", Math.max(i.width, i.length), MAX_SIDE4[i.unit], i.unit),
      positive("stitch gauge", i.stitchGauge),
      positive("row gauge", i.rowGauge),
      wholeAtLeast("stitch multiple", i.multiple, 1),
      wholeAtLeast("extra stitches", i.extra, 0),
      notNegative("border width", i.border),
      () => 2 * i.border < Math.min(i.width, i.length) ? null : "The border is wider than half the blanket. Enter a narrower border.",
      positive("granny square size", i.squareSize)
    );
  }
  compute(i) {
    const span = GAUGE_SPAN[i.unit];
    const perUnit = i.stitchGauge / span;
    const rowsPerUnit = i.rowGauge / span;
    const bodyWidth = i.width - 2 * i.border;
    const bodyLength = i.length - 2 * i.border;
    const repeats = Math.max(1, ceilWhole((bodyWidth * perUnit - i.extra) / i.multiple));
    const stitches = repeats * i.multiple + i.extra;
    const rows = Math.max(1, ceilWhole(bodyLength * rowsPerUnit));
    const borderRounds = ceilWhole(i.border * rowsPerUnit);
    const borderActual = borderRounds / rowsPerUnit;
    const actualBodyWidth = stitches / perUnit;
    const actualBodyLength = rows / rowsPerUnit;
    const squaresAcross = Math.max(1, Math.round(bodyWidth / i.squareSize));
    const squaresDown = Math.max(1, Math.round(bodyLength / i.squareSize));
    return {
      unit: i.unit,
      stitch: i.stitch,
      turningChain: TURNING_CHAIN[i.stitch],
      bodyWidth: round22(bodyWidth),
      bodyLength: round22(bodyLength),
      stitches,
      repeats,
      foundationChain: stitches + TURNING_CHAIN[i.stitch],
      rows,
      actualBodyWidth: round22(actualBodyWidth),
      actualBodyLength: round22(actualBodyLength),
      borderRounds,
      actualBorder: round22(borderActual),
      actualWidth: round22(actualBodyWidth + 2 * borderActual),
      actualLength: round22(actualBodyLength + 2 * borderActual),
      squaresAcross,
      squaresDown,
      squares: squaresAcross * squaresDown,
      squaresWidth: round22(squaresAcross * i.squareSize + 2 * borderActual),
      squaresLength: round22(squaresDown * i.squareSize + 2 * borderActual)
    };
  }
};

// src/tools/crochet-blanket/index.ts
var meta5 = {
  id: "crochet-blanket",
  units: ["in", "cm"],
  inputs: ["width", "length", "unit", "stitch", "stitchGauge", "rowGauge", "multiple", "extra", "border", "squareSize"]
};
var calculator5 = new CrochetBlanketCalculator();
var isCrochetStitch = (value) => typeof value === "string" && value in TURNING_CHAIN;
function calculate5(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = BLANKET_DEFAULTS[unit];
  const read = (value, fallback) => value === void 0 || value === null || value === "" ? fallback : parseMeasurement(value) ?? NaN;
  const outcome = calculator5.calculate({
    unit,
    width: read(raw["width"], NaN),
    length: read(raw["length"], NaN),
    stitch: isCrochetStitch(raw["stitch"]) ? raw["stitch"] : d.stitch,
    stitchGauge: read(raw["stitchGauge"], d.stitchGauge),
    rowGauge: read(raw["rowGauge"], d.rowGauge),
    multiple: read(raw["multiple"], d.multiple),
    extra: read(raw["extra"], d.extra),
    border: read(raw["border"], d.border),
    squareSize: read(raw["squareSize"], d.squareSize)
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}

// src/reference/yarn-yardage.ts
var YARN_WEIGHTS = [
  { id: "dk", name: "DK", stitchesPerInch: 6 },
  { id: "worsted", name: "Worsted", stitchesPerInch: 5 },
  { id: "chunky", name: "Chunky", stitchesPerInch: 4 },
  { id: "bulky", name: "Bulky", stitchesPerInch: 3 }
];
var NOBLEKNITS_TABLE = [
  { widthIn: 30, lengthIn: 30, yards: { bulky: 428, chunky: 610, worsted: 770, dk: 1090 } },
  { widthIn: 34, lengthIn: 36, yards: { bulky: 580, chunky: 830, worsted: 1050, dk: 1480 } },
  { widthIn: 36, lengthIn: 52, yards: { bulky: 890, chunky: 1270, worsted: 1600, dk: 2260 } }
];
var KNIT_YARDS_PER_SQ_IN = Object.fromEntries(
  YARN_WEIGHTS.map((w) => {
    const yards = NOBLEKNITS_TABLE.reduce((sum, row) => sum + row.yards[w.id], 0);
    const area = NOBLEKNITS_TABLE.reduce((sum, row) => sum + row.widthIn * row.lengthIn, 0);
    return [w.id, yards / area];
  })
);
var CROCHET_FACTOR = 1.3;

// src/tools/yarn/yarn.calculator.ts
var YARN_DEFAULTS = {
  in: { swatchWidth: 6, swatchLength: 6, swatchGrams: 12, skeinLength: 220, skeinGrams: 100, extra: 10 },
  cm: { swatchWidth: 15, swatchLength: 15, swatchGrams: 12, skeinLength: 200, skeinGrams: 100, extra: 10 }
};
var METERS_PER_YARD = 0.9144;
var SQ_CM_PER_SQ_IN = 6.4516;
var MAX_SIDE5 = { in: 400, cm: 1e3 };
var round23 = (n) => +n.toFixed(2);
var YarnCalculator = class extends Calculator {
  id = "yarn";
  validate(i) {
    const swatch = i.method === "swatch" ? [positive("swatch width", i.swatchWidth), positive("swatch length", i.swatchLength), positive("swatch weight in grams", i.swatchGrams)] : [];
    return firstError(
      positive("project width", i.width),
      positive("project length", i.length),
      () => Math.max(i.width, i.length) <= MAX_SIDE5[i.unit] ? null : `That project is larger than any blanket (max ${MAX_SIDE5[i.unit]} ${i.unit}).`,
      ...swatch,
      positive("skein length from the label", i.skeinLength),
      positive("skein weight from the label", i.skeinGrams),
      () => Number.isFinite(i.extra) && i.extra >= 0 && i.extra <= 100 ? null : "Enter extra yarn between 0 and 100 percent."
    );
  }
  compute(i) {
    const area = i.width * i.length;
    const perGram = i.skeinLength / i.skeinGrams;
    let baseLength;
    let perArea;
    if (i.method === "swatch") {
      const gramsPerArea = i.swatchGrams / (i.swatchWidth * i.swatchLength);
      perArea = gramsPerArea * perGram;
      baseLength = area * perArea;
    } else {
      const yardsPerSqIn = KNIT_YARDS_PER_SQ_IN[i.yarnWeight] * (i.technique === "crochet" ? CROCHET_FACTOR : 1);
      perArea = i.unit === "in" ? yardsPerSqIn : yardsPerSqIn * METERS_PER_YARD / SQ_CM_PER_SQ_IN;
      baseLength = area * perArea;
    }
    const totalLength = baseLength * (1 + i.extra / 100);
    return {
      unit: i.unit,
      lengthUnit: i.unit === "in" ? "yd" : "m",
      method: i.method,
      area: round23(area),
      perArea: +perArea.toFixed(4),
      baseLength: ceilWhole(baseLength),
      baseGrams: ceilWhole(baseLength / perGram),
      totalLength: ceilWhole(totalLength),
      totalGrams: ceilWhole(totalLength / perGram),
      skeins: ceilWhole(totalLength / i.skeinLength)
    };
  }
};

// src/tools/yarn/index.ts
var meta6 = {
  id: "yarn",
  units: ["in", "cm"],
  inputs: ["unit", "method", "width", "length", "swatchWidth", "swatchLength", "swatchGrams", "yarnWeight", "technique", "skeinLength", "skeinGrams", "extra"]
};
var calculator6 = new YarnCalculator();
var isYarnWeight = (value) => YARN_WEIGHTS.some((w) => w.id === value);
function calculate6(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = YARN_DEFAULTS[unit];
  const read = (value, fallback) => value === void 0 || value === null || value === "" ? fallback : parseMeasurement(value) ?? NaN;
  const outcome = calculator6.calculate({
    unit,
    method: raw["method"] === "swatch" ? "swatch" : "estimate",
    width: read(raw["width"], NaN),
    length: read(raw["length"], NaN),
    swatchWidth: read(raw["swatchWidth"], d.swatchWidth),
    swatchLength: read(raw["swatchLength"], d.swatchLength),
    swatchGrams: read(raw["swatchGrams"], d.swatchGrams),
    yarnWeight: isYarnWeight(raw["yarnWeight"]) ? raw["yarnWeight"] : "worsted",
    technique: raw["technique"] === "crochet" ? "crochet" : "knit",
    skeinLength: read(raw["skeinLength"], d.skeinLength),
    skeinGrams: read(raw["skeinGrams"], d.skeinGrams),
    extra: read(raw["extra"], d.extra)
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}

// src/tools/cast-on/cast-on.calculator.ts
var CAST_ON_DEFAULTS = {
  in: { ease: 0, stitchGauge: 18, multiple: 1, extra: 0, selvedge: 4 },
  cm: { ease: 0, stitchGauge: 18, multiple: 1, extra: 0, selvedge: 4 }
};
var CAST_ON_SPAN = { in: 4, cm: 10 };
var MAX_SIDE6 = { in: 200, cm: 500 };
var round24 = (n) => +n.toFixed(2);
var wholeAtLeast2 = (label, value, min) => () => Number.isInteger(value) && value >= min ? null : `Enter a whole number of at least ${min} for the ${label}.`;
var CastOnCalculator = class extends Calculator {
  id = "cast-on";
  validate(i) {
    return firstError(
      positive(i.worked === "round" ? "circumference" : "finished width", i.measurement),
      () => i.measurement <= MAX_SIDE6[i.unit] ? null : `That is wider than any knitted piece (max ${MAX_SIDE6[i.unit]} ${i.unit}).`,
      () => Number.isFinite(i.ease) ? null : "Enter the ease as a number, for example -2 or 0.",
      () => i.measurement + i.ease > 0 ? null : "The negative ease is larger than the measurement. Enter a smaller ease.",
      positive("stitch gauge", i.stitchGauge),
      wholeAtLeast2("stitch multiple", i.multiple, 1),
      wholeAtLeast2("extra stitches", i.extra, 0),
      wholeAtLeast2("edge stitches", i.selvedge, 0)
    );
  }
  compute(i) {
    const perUnit = i.stitchGauge / CAST_ON_SPAN[i.unit];
    const targetWidth = i.measurement + i.ease;
    const rawStitches = targetWidth * perUnit;
    const repeats = Math.max(1, ceilWhole((rawStitches - i.extra) / i.multiple));
    const patternStitches = repeats * i.multiple + i.extra;
    const selvedge = i.worked === "flat" ? i.selvedge : 0;
    return {
      unit: i.unit,
      worked: i.worked,
      targetWidth: round24(targetWidth),
      rawStitches: round24(rawStitches),
      repeats,
      patternStitches,
      selvedge,
      castOn: patternStitches + selvedge,
      actualWidth: round24(patternStitches / perUnit)
    };
  }
};

// src/tools/cast-on/index.ts
var meta7 = { id: "cast-on", units: ["in", "cm"], inputs: ["unit", "worked", "measurement", "ease", "stitchGauge", "multiple", "extra", "selvedge"] };
var calculator7 = new CastOnCalculator();
function parseSigned(value) {
  const text = String(value ?? "").trim().replace(/^[−–]/, "-");
  const negative = text.startsWith("-");
  const size = parseMeasurement(negative ? text.slice(1) : text.replace(/^\+/, ""));
  return size === null ? null : negative ? -size : size;
}
function calculate7(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = CAST_ON_DEFAULTS[unit];
  const blank = (value) => value === void 0 || value === null || value === "";
  const read = (value, fallback) => blank(value) ? fallback : parseMeasurement(value) ?? NaN;
  const outcome = calculator7.calculate({
    unit,
    worked: raw["worked"] === "round" ? "round" : "flat",
    measurement: read(raw["measurement"], NaN),
    ease: blank(raw["ease"]) ? d.ease : parseSigned(raw["ease"]) ?? NaN,
    stitchGauge: read(raw["stitchGauge"], d.stitchGauge),
    multiple: read(raw["multiple"], d.multiple),
    extra: read(raw["extra"], d.extra),
    selvedge: read(raw["selvedge"], d.selvedge)
  });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}

// src/tools/gauge/gauge.calculator.ts
var GAUGE_DEFAULTS = {
  in: { swatchStitches: 21, swatchWidth: 4, swatchRows: 30, swatchHeight: 4, patternStitchGauge: 22, patternRowGauge: 30, patternStitches: 110, patternRows: 120 },
  cm: { swatchStitches: 21, swatchWidth: 10, swatchRows: 30, swatchHeight: 10, patternStitchGauge: 22, patternRowGauge: 30, patternStitches: 110, patternRows: 120 }
};
var GAUGE_SPAN2 = { in: 4, cm: 10 };
var ON_GAUGE_TOLERANCE = 0.5;
var r22 = (n) => +n.toFixed(2);
var GaugeCalculator = class extends Calculator {
  id = "gauge";
  validate(i) {
    return firstError(
      positive("number of stitches counted", i.swatchStitches),
      positive("swatch width measured", i.swatchWidth),
      positive("number of rows counted", i.swatchRows),
      positive("swatch height measured", i.swatchHeight),
      positive("pattern stitch gauge", i.patternStitchGauge),
      positive("pattern row gauge", i.patternRowGauge),
      positive("pattern stitch count", i.patternStitches),
      positive("pattern row count", i.patternRows)
    );
  }
  compute(i) {
    const span = GAUGE_SPAN2[i.unit];
    const stitchesPerUnit = i.swatchStitches / i.swatchWidth;
    const rowsPerUnit = i.swatchRows / i.swatchHeight;
    const stitchGauge = stitchesPerUnit * span;
    const difference = stitchGauge - i.patternStitchGauge;
    const patternWidth = i.patternStitches / (i.patternStitchGauge / span);
    const patternLength = i.patternRows / (i.patternRowGauge / span);
    const asWrittenWidth = i.patternStitches / stitchesPerUnit;
    return {
      unit: i.unit,
      span,
      stitchGauge: r22(stitchGauge),
      rowGauge: r22(rowsPerUnit * span),
      stitchesPerUnit: r22(stitchesPerUnit),
      rowsPerUnit: r22(rowsPerUnit),
      stitchDifference: r22(difference),
      needle: Math.abs(difference) <= ON_GAUGE_TOLERANCE + 1e-9 ? "on-gauge" : difference > 0 ? "larger" : "smaller",
      patternWidth: r22(patternWidth),
      patternLength: r22(patternLength),
      yourStitches: Math.max(1, Math.round(patternWidth * stitchesPerUnit + 1e-9)),
      yourRows: Math.max(1, Math.round(patternLength * rowsPerUnit + 1e-9)),
      asWrittenWidth: r22(asWrittenWidth),
      asWrittenLength: r22(i.patternRows / rowsPerUnit),
      widthChange: +((asWrittenWidth / patternWidth - 1) * 100).toFixed(1)
    };
  }
};

// src/tools/gauge/index.ts
var FIELDS2 = Object.keys(GAUGE_DEFAULTS.in);
var meta8 = { id: "gauge", units: ["in", "cm"], inputs: ["unit", ...FIELDS2] };
var calculator8 = new GaugeCalculator();
function calculate8(raw = {}) {
  const unit = isLengthUnit(raw["unit"]) ? raw["unit"] : "in";
  const d = GAUGE_DEFAULTS[unit];
  const read = (key) => {
    const value = raw[key];
    return value === void 0 || value === null || value === "" ? d[key] : parseMeasurement(value) ?? NaN;
  };
  const outcome = calculator8.calculate({ unit, ...Object.fromEntries(FIELDS2.map((k) => [k, read(k)])) });
  return outcome.ok ? { ...outcome.value } : { error: outcome.error };
}
export {
  calculate7 as castOn,
  meta7 as castOnMeta,
  calculate5 as crochetBlanket,
  meta5 as crochetBlanketMeta,
  calculate4 as fabricYardage,
  meta4 as fabricYardageMeta,
  calculate8 as gauge,
  meta8 as gaugeMeta,
  calculate as quiltBinding,
  meta as quiltBindingMeta,
  calculate2 as quiltBorder,
  meta2 as quiltBorderMeta,
  calculate3 as quiltSize,
  meta3 as quiltSizeMeta,
  calculate6 as yarn,
  meta6 as yarnMeta
};
