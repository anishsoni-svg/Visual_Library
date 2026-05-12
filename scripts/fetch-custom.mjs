// Fetch BOTH variants (Standard + Rounded) for each Groww-custom huge icon
// from Figma asset URLs harvested via the figma MCP, then re-wrap each inner
// SVG into a clean 24×24 viewBox at the correct position, and write directly
// into site/icons/{rounded,standard}/<name>.svg.
//
// Pair data lives in data/custom_pairs.json — regenerate it (and the asset
// URLs inside) with `mcp__figma__get_design_context` whenever you need fresh
// URLs (Figma asset URLs expire after ~7 days).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const roundedDir = path.join(root, 'site/icons/rounded');
const standardDir = path.join(root, 'site/icons/standard');
fs.mkdirSync(roundedDir, { recursive: true });
fs.mkdirSync(standardDir, { recursive: true });

const pairs = JSON.parse(
  fs.readFileSync(path.join(root, 'data/custom_pairs.json'), 'utf8')
);

function placeRect(p) {
  if (p.type === 'full') return { x: 0, y: 0, w: 24, h: 24 };
  if (p.type === 'inset') {
    const x = (p.left / 100) * 24;
    const y = (p.top / 100) * 24;
    const w = 24 - x - (p.right / 100) * 24;
    const h = 24 - y - (p.bottom / 100) * 24;
    return { x, y, w, h };
  }
  if (p.type === 'aspect-centered') {
    const w = 24 - (p.leftRight / 100) * 24 * 2;
    const h = w * (p.aspectH / p.aspectW);
    const x = (p.leftRight / 100) * 24;
    const y = (24 - h) / 2;
    return { x, y, w, h };
  }
  throw new Error('unknown placement: ' + p.type);
}

function extractInner(svg) {
  const vbMatch = svg.match(/viewBox=["']([\d.\-\s]+)["']/);
  if (!vbMatch) throw new Error('no viewBox');
  const [vx, vy, vw, vh] = vbMatch[1].trim().split(/\s+/).map(Number);
  const open = svg.indexOf('>') + 1;
  const close = svg.lastIndexOf('</svg>');
  const inner = svg.slice(open, close).trim();
  return { vx, vy, vw, vh, inner };
}

function buildWrapped(rect, inner, vx, vy, vw, vh) {
  const sx = rect.w / vw;
  const sy = rect.h / vh;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" color="currentColor"><g transform="translate(${rect.x.toFixed(4)} ${rect.y.toFixed(4)}) scale(${sx.toFixed(6)} ${sy.toFixed(6)}) translate(${(-vx).toFixed(4)} ${(-vy).toFixed(4)})">${inner}</g></svg>`;
}

async function fetchVariant(name, variant, spec, outDir) {
  const res = await fetch(spec.url);
  const svg = await res.text();
  if (!svg.startsWith('<svg')) {
    throw new Error(`not SVG (status ${res.status})`);
  }
  const { vx, vy, vw, vh, inner } = extractInner(svg);
  const rect = placeRect(spec.place);
  const normInner = inner
    .replace(/fill="var\(--fill-[0-9]+, ?#[0-9a-fA-F]+\)"/g, 'fill="currentColor"')
    .replace(/stroke="var\(--stroke-[0-9]+, ?#[0-9a-fA-F]+\)"/g, 'stroke="currentColor"');
  const wrapped = buildWrapped(rect, normInner, vx, vy, vw, vh);
  fs.writeFileSync(path.join(outDir, `${name}.svg`), wrapped);
}

let ok = 0;
const failed = [];

for (const entry of pairs) {
  for (const variant of ['rounded', 'standard']) {
    const outDir = variant === 'rounded' ? roundedDir : standardDir;
    try {
      await fetchVariant(entry.name, variant, entry[variant], outDir);
      ok++;
      console.log(`✓ ${entry.name}  [${variant}]`);
    } catch (err) {
      failed.push(`${entry.name} [${variant}]: ${err.message}`);
    }
  }
}

console.log(`\n${ok}/${pairs.length * 2} custom variants saved.`);
if (failed.length) {
  console.log('Failures:');
  failed.forEach(f => console.log('  -', f));
  process.exitCode = 1;
}
