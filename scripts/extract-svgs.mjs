// Extract SVGs from @hugeicons/core-free-icons for the 444 standard
// huge icons used by Groww's Mint→Huge mapping. Writes each icon as a
// standalone .svg into site/icons/.
//
// The hugeicons package exports React-style arrays:
//   [["path", { d, stroke, strokeWidth, ... }], ...]
// We rebuild these as plain SVG markup with currentColor.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const iconsDir = path.join(root, 'site/icons');
fs.mkdirSync(iconsDir, { recursive: true });

const standardNames = fs
  .readFileSync(path.join(root, 'data/huge_standard.txt'), 'utf8')
  .trim()
  .split('\n');

// --- Build kebab → PascalCase resolver from the loader file ----------------
const loaderSrc = fs.readFileSync(
  path.join(root, 'node_modules/@hugeicons/core-free-icons/dist/esm/loader.web.js'),
  'utf8'
);
const loaderKeys = [...loaderSrc.matchAll(/^\s*([A-Za-z0-9]+Icon):/gm)].map(m => m[1]);

const digitWords = {
  zero: '0', one: '1', two: '2', three: '3', four: '4',
  five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  ten: '10', eleven: '11', twelve: '12',
};

function pascalToKebab(p) {
  // "ThreeDViewIcon" → "three-d-view"; strip Icon suffix first
  const base = p.replace(/Icon$/, '');
  return base
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([A-Za-z])(\d)/g, '$1-$2')
    .replace(/(\d)([A-Za-z])/g, '$1-$2')
    .toLowerCase();
}

function digitVariant(kebab) {
  // "three-d-view" → "3-d-view"; "twenty-four-hours-clock" → no change unless
  // leading multi-word number — handle the simple leading single-word digit case.
  const parts = kebab.split('-');
  if (digitWords[parts[0]]) {
    parts[0] = digitWords[parts[0]];
    return parts.join('-');
  }
  return null;
}

const kebabToPascal = new Map();
for (const k of loaderKeys) {
  const kebab = pascalToKebab(k);
  if (!kebabToPascal.has(kebab)) kebabToPascal.set(kebab, k);
  const dv = digitVariant(kebab);
  if (dv && !kebabToPascal.has(dv)) kebabToPascal.set(dv, k);
}

// Manual aliases for edge cases where Groww's name doesn't match the
// package's auto-generated kebab form.
const manualAliases = {
  'full-screen': 'FullscreenIcon',
  'layout-3-column': 'LayoutThreeColumnIcon',
  // Mistyped Mint name that landed in the huge column — map to its
  // Hugeicons equivalent (no signal, all-dashes → "no internet").
  // Mistyped Mint name in the huge column — closest match.
  'signal_cellular_connected_no_internet_0_bar': 'NoSignalIcon',
};
for (const [k, v] of Object.entries(manualAliases)) kebabToPascal.set(k, v);

// --- Convert icon-data array → SVG markup ----------------------------------
function attrsToString(attrs) {
  return Object.entries(attrs)
    .filter(([k]) => k !== 'key')
    .map(([k, v]) => {
      const a = k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
      return `${a}="${String(v).replace(/"/g, '&quot;')}"`;
    })
    .join(' ');
}

function buildSvg(iconArray) {
  const inner = iconArray.map(([tag, attrs]) => `<${tag} ${attrsToString(attrs)}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" color="currentColor">${inner}</svg>`;
}

// --- Walk the list ---------------------------------------------------------
const missing = [];
const found = [];
let count = 0;

for (const name of standardNames) {
  const pascal = kebabToPascal.get(name);
  if (!pascal) {
    missing.push(name);
    continue;
  }
  try {
    const mod = await import(`@hugeicons/core-free-icons/dist/esm/${pascal}`);
    const data = mod.default;
    if (!Array.isArray(data)) {
      missing.push(`${name} (bad data)`);
      continue;
    }
    const svg = buildSvg(data);
    fs.writeFileSync(path.join(iconsDir, `${name}.svg`), svg);
    found.push({ name, pascal });
    count++;
  } catch (err) {
    missing.push(`${name} (${err.code || err.message})`);
  }
}

console.log(`Extracted ${count} / ${standardNames.length} standard icons.`);
if (missing.length) {
  console.log(`\nMissing (${missing.length}):`);
  missing.forEach(m => console.log('  -', m));
}

fs.writeFileSync(
  path.join(root, 'data/extract-report.json'),
  JSON.stringify({ found, missing }, null, 2)
);
