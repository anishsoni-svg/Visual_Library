// Reorganize site/icons/*.svg into site/icons/rounded/ and generate
// site/icons/standard/ by swapping stroke caps/joins on each SVG.
// Hugeicons Rounded → Standard is exactly: round caps/joins → flat caps + mitre joins.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const iconsDir = path.join(root, 'site/icons');
const roundedDir = path.join(iconsDir, 'rounded');
const standardDir = path.join(iconsDir, 'standard');

fs.mkdirSync(roundedDir, { recursive: true });
fs.mkdirSync(standardDir, { recursive: true });

function toStandard(svg) {
  // Swap kebab-case attribute forms (what we wrote out via the extractor).
  return svg
    .replace(/stroke-linecap="round"/g, 'stroke-linecap="butt"')
    .replace(/stroke-linejoin="round"/g, 'stroke-linejoin="miter"');
}

const sourceFiles = fs.readdirSync(iconsDir).filter(f => f.endsWith('.svg'));

let moved = 0, generated = 0;
for (const f of sourceFiles) {
  const src = path.join(iconsDir, f);
  const rounded = fs.readFileSync(src, 'utf8');
  // Move (write) into rounded/
  fs.writeFileSync(path.join(roundedDir, f), rounded);
  moved++;
  // Derive standard
  fs.writeFileSync(path.join(standardDir, f), toStandard(rounded));
  generated++;
  // Remove the file from the iconsDir root (it's now in rounded/)
  fs.unlinkSync(src);
}

console.log(`Rounded:  ${moved} files → site/icons/rounded/`);
console.log(`Standard: ${generated} files → site/icons/standard/`);
