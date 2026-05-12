// Fetch all 444 Standard-variant SVGs from the Figma MCP asset URLs that the
// 4 sub-agents harvested, wrap each inner glyph into a clean 24×24 viewBox
// using the placement data, and overwrite site/icons/standard/<name>.svg.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const standardDir = path.join(root, 'site/icons/standard');
fs.mkdirSync(standardDir, { recursive: true });

const targets = JSON.parse(fs.readFileSync(path.join(root, 'data/standard_fetch_meta.json'), 'utf8'));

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

// --- Run with bounded parallelism (12 in flight) -----------------------------
const conc = 12;
let cursor = 0, ok = 0;
const failed = [];

async function worker() {
  while (cursor < targets.length) {
    const idx = cursor++;
    const t = targets[idx];
    try {
      const res = await fetch(t.url);
      const svg = await res.text();
      if (!svg.startsWith('<svg')) {
        failed.push(`${t.name}: not SVG (status ${res.status})`);
        continue;
      }
      const { vx, vy, vw, vh, inner } = extractInner(svg);
      const rect = placeRect(t.place);
      // Normalise inner colours to currentColor so theme tokens flow through.
      const normInner = inner
        .replace(/fill="var\(--fill-[0-9]+, ?#[0-9a-fA-F]+\)"/g, 'fill="currentColor"')
        .replace(/stroke="var\(--stroke-[0-9]+, ?#[0-9a-fA-F]+\)"/g, 'stroke="currentColor"');
      const wrapped = buildWrapped(rect, normInner, vx, vy, vw, vh);
      fs.writeFileSync(path.join(standardDir, `${t.name}.svg`), wrapped);
      ok++;
      if (ok % 50 === 0) console.log(`  ${ok}/${targets.length}`);
    } catch (err) {
      failed.push(`${t.name}: ${err.message}`);
    }
  }
}

const workers = Array.from({ length: conc }, () => worker());
await Promise.all(workers);

console.log(`\n${ok}/${targets.length} Standard SVGs saved to site/icons/standard/`);
if (failed.length) {
  console.log(`\nFailures (${failed.length}):`);
  failed.forEach(f => console.log('  -', f));
}
