// Fetch BOTH variants for any list of icon pairs from Figma asset URLs.
//
// Usage: node scripts/fetch-pairs.mjs [data/test_pairs.json]
//
// Pair-data file shape:
// [
//   {
//     "name": "icon-name",
//     "standard": { "nodeId": "...", "url": "...", "place": {...}, "figmaType": "Standard" },
//     "rounded":  { "nodeId": "...", "url": "...", "place": {...}, "figmaType": "Rounded"  }
//   },
//   ...
// ]
//
// Convention enforced by this script:
//   - The `standard` entry of each pair → site/icons/standard/<name>.svg
//   - The `rounded`  entry of each pair → site/icons/rounded/<name>.svg
//
// In the Figma library at file CJJaQtz4CTxkwEQ4fzecTe, icons are arranged in
// pairs across two columns: LEFT column = Standard, RIGHT column = Rounded.
// Caller is responsible for putting the LEFT (lowX) node under `standard`
// and the RIGHT (highX) node under `rounded`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const roundedDir = path.join(root, 'site/icons/rounded');
const standardDir = path.join(root, 'site/icons/standard');
fs.mkdirSync(roundedDir, { recursive: true });
fs.mkdirSync(standardDir, { recursive: true });

const pairFile = process.argv[2] || path.join(root, 'data/test_pairs.json');
const pairs = JSON.parse(fs.readFileSync(pairFile, 'utf8'));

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

// Build the wrapper. If `rotation` (degrees) is provided on the place spec,
// the source content is rotated about its own centre before being scaled into
// the target rect. Used for arrow-* icons whose Figma rounded variants apply a
// `-rotate-90 -scale-x-100` (or arbitrary-angle) transform on a parent div —
// the asset URL gives us the un-rotated source, so we re-apply the rotation
// here. After rotation, the source bounding box swaps width<->height for the
// 90/270 cases, which is why the unrotated scale would squish/stretch it.
function buildWrapped(rect, inner, vx, vy, vw, vh, rotation = 0, flipX = false) {
  // Centre of source in source coords (after translate(-vx,-vy) is applied).
  const cx = vw / 2;
  const cy = vh / 2;
  const rad = (rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  // Post-rotation bounding box. flipX leaves the bbox unchanged.
  const bw = vw * cos + vh * sin;
  const bh = vw * sin + vh * cos;
  const sx = rect.w / bw;
  const sy = rect.h / bh;
  const tx = rect.x + rect.w / 2;
  const ty = rect.y + rect.h / 2;
  // SVG transforms apply right-to-left to coords, so the order below mirrors
  // CSS `transform: rotate(angle) scaleX(flip)`:
  //   1) translate source-centre to origin
  //   2) flipX  (if any)
  //   3) rotate
  //   4) scale to fit rect
  //   5) translate to target centre
  const xform = [
    `translate(${tx.toFixed(4)} ${ty.toFixed(4)})`,
    `scale(${sx.toFixed(6)} ${sy.toFixed(6)})`,
    rotation ? `rotate(${rotation})` : null,
    flipX ? `scale(-1 1)` : null,
    `translate(${(-cx - vx).toFixed(4)} ${(-cy - vy).toFixed(4)})`,
  ].filter(Boolean).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" color="currentColor"><g transform="${xform}">${inner}</g></svg>`;
}

// Sanitiser for fill="..." / stroke="..." attributes. The earlier version only
// caught `var(--fill-N, #hex)` / `var(--stroke-N, #hex)`, so it missed:
//   - fill referencing a stroke-* variable (Figma quirk on shrink-dot)
//   - raw `fill="#353839"` (grid-02)
// Now: any non-`none`, non-`currentColor`, non-`url(...)` value -> currentColor.
// `url(#...)` is preserved (gradient/pattern fills) and `none` is preserved.
function sanitiseColors(svg) {
  return svg.replace(/(fill|stroke)="([^"]*)"/g, (m, attr, val) => {
    const v = val.trim();
    if (v === 'none' || v === 'currentColor' || v === 'transparent') return m;
    if (v.startsWith('url(')) return m;
    return `${attr}="currentColor"`;
  });
}

async function fetchVariant(name, spec, outDir) {
  const res = await fetch(spec.url);
  const svg = await res.text();
  if (!svg.startsWith('<svg')) throw new Error(`not SVG (status ${res.status})`);
  const { vx, vy, vw, vh, inner } = extractInner(svg);
  const rect = placeRect(spec.place);
  const rotation = spec.place.rotation || 0;
  const flipX = spec.place.flipX || false;
  const normInner = sanitiseColors(inner);
  const wrapped = buildWrapped(rect, normInner, vx, vy, vw, vh, rotation, flipX);
  fs.writeFileSync(path.join(outDir, `${name}.svg`), wrapped);
}

let ok = 0;
const failed = [];

for (const entry of pairs) {
  for (const variant of ['standard', 'rounded']) {
    const outDir = variant === 'rounded' ? roundedDir : standardDir;
    try {
      await fetchVariant(entry.name, entry[variant], outDir);
      ok++;
      console.log(`✓ ${entry.name.padEnd(24)} [${variant}]`);
    } catch (err) {
      failed.push(`${entry.name} [${variant}]: ${err.message}`);
    }
  }
}

console.log(`\n${ok}/${pairs.length * 2} variants saved.`);
if (failed.length) {
  console.log('Failures:');
  failed.forEach(f => console.log('  -', f));
  process.exitCode = 1;
}
