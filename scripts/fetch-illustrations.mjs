// Fetch illustrations (light + dark SVGs) from Figma REST API.
//
// Usage:
//   FIGMA_TOKEN=figd_... node scripts/fetch-illustrations.mjs [pairs.json]
//
// Pair-definition shape — either a flat array (legacy) or an object header:
//   {
//     "fileKey": "<figma file key>",   // optional, falls back to FIGMA_FILE_KEY env / default
//     "category": "hero" | "spot-hero" | "spot",  // determines output subfolder
//     "items": [{ "name": "...", "light": "<nodeId>", "dark": "<nodeId>" }, ...]
//   }
// or
//   [{ name, light, dark }, ...]   // older 'hero' pair files
//
// Writes:
//   site/illustrations/<category>/light/<name>.svg
//   site/illustrations/<category>/dark/<name>.svg

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const TOKEN = process.env.FIGMA_TOKEN;
if (!TOKEN) {
  console.error('FIGMA_TOKEN env var is required');
  process.exit(1);
}

const pairsPath = process.argv[2] || path.join(root, 'data/illustration_pairs.json');
const raw = JSON.parse(fs.readFileSync(pairsPath, 'utf8'));
const pairs = Array.isArray(raw) ? raw : raw.items;
const category = (Array.isArray(raw) ? null : raw.category) || 'hero';
const FILE_KEY = (Array.isArray(raw) ? null : raw.fileKey) || process.env.FIGMA_FILE_KEY || '0gDgPDKldgekcXUajo4MFx';

const lightDir = path.join(root, `site/illustrations/${category}/light`);
const darkDir  = path.join(root, `site/illustrations/${category}/dark`);
fs.mkdirSync(lightDir, { recursive: true });
fs.mkdirSync(darkDir, { recursive: true });

console.log(`Category: ${category} → ${path.relative(root, path.dirname(lightDir))}`);
console.log(`File key: ${FILE_KEY}`);

// Build the (nodeId → { name, mode }) map so we can correlate the response.
const lookup = new Map();
const ids = [];
for (const p of pairs) {
  lookup.set(p.light, { name: p.name, mode: 'light' });
  lookup.set(p.dark, { name: p.name, mode: 'dark' });
  ids.push(p.light, p.dark);
}

// Figma's /v1/images endpoint accepts up to ~100 ids per request comfortably.
async function getImageUrls(idChunk) {
  const url = `https://api.figma.com/v1/images/${FILE_KEY}` +
    `?ids=${idChunk.join(',')}&format=svg&svg_simplify_stroke=false`;
  const res = await fetch(url, { headers: { 'X-Figma-Token': TOKEN } });
  const text = await res.text();
  if (!res.ok) throw new Error(`images endpoint ${res.status}: ${text.slice(0, 300)}`);
  const data = JSON.parse(text);
  if (data.err) throw new Error(`figma error: ${data.err}`);
  return data.images || {};
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

console.log(`Requesting ${ids.length} SVG renders from Figma…`);
const allUrls = {};
for (const part of chunk(ids, 50)) {
  const got = await getImageUrls(part);
  Object.assign(allUrls, got);
}

const missing = ids.filter(id => !allUrls[id]);
if (missing.length) {
  console.warn(`! ${missing.length} ids missing in response (might still be rendering, retry once):`, missing);
  // One retry pass.
  await new Promise(r => setTimeout(r, 1500));
  const got = await getImageUrls(missing);
  Object.assign(allUrls, got);
}

let ok = 0;
const failed = [];
const conc = 8;
let cursor = 0;
async function worker() {
  while (cursor < ids.length) {
    const id = ids[cursor++];
    const url = allUrls[id];
    const meta = lookup.get(id);
    if (!url) { failed.push(`${meta.name}/${meta.mode}: no render URL`); continue; }
    try {
      const r = await fetch(url);
      const svg = await r.text();
      if (!svg.trim().startsWith('<svg')) throw new Error(`not SVG (status ${r.status})`);
      const outDir = meta.mode === 'light' ? lightDir : darkDir;
      fs.writeFileSync(path.join(outDir, `${meta.name}.svg`), svg);
      ok++;
      if (ok % 8 === 0) console.log(`  ${ok}/${ids.length}`);
    } catch (err) {
      failed.push(`${meta.name}/${meta.mode}: ${err.message}`);
    }
  }
}
await Promise.all(Array.from({ length: conc }, () => worker()));

console.log(`\n${ok}/${ids.length} SVGs saved.`);
if (failed.length) {
  console.log('Failures:');
  failed.forEach(f => console.log('  -', f));
  process.exitCode = 1;
}
