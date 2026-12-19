// Runs every case from test/cases/*.cases.json (the same cases the website is tested with) against dist/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import * as cm from '../dist/craft-math.mjs';

const fn = {
  'quilt-binding': cm.quiltBinding, 'quilt-border': cm.quiltBorder, 'quilt-size': cm.quiltSize,
  'fabric-yardage': cm.fabricYardage, 'crochet-blanket': cm.crochetBlanket, yarn: cm.yarn,
  'cast-on': cm.castOn, gauge: cm.gauge,
};
const close = (a, e, tol = 0.01) => (typeof e === 'number' ? typeof a === 'number' && Math.abs(a - e) <= tol : a === e);
const dir = new URL('./cases/', import.meta.url);

for (const file of readdirSync(dir).filter(f => f.endsWith('.cases.json'))) {
  const id = file.replace('.cases.json', '');
  const { cases } = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
  for (const c of cases) {
    test(`${id}: ${c.name}`, () => {
      const out = fn[id](structuredClone(c.input));
      for (const [key, expected] of Object.entries(c.expect)) {
        assert.ok(close(out?.[key], expected, c.tolerance), `${key}: got ${JSON.stringify(out?.[key])}, expected ${JSON.stringify(expected)}`);
      }
    });
  }
}
