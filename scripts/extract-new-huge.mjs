// Extract glyphs from hugeicons SVG font → individual SVGs + new-huge.json
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const fontPath = '/Users/anish.soni/Downloads/hugeicons-font (1)/fonts/stroke-standard/hugeicons-stroke-standard.svg';
const outDir  = path.join(root, 'site/icons/new-huge');
const outJson = path.join(root, 'site/new-huge.json');

fs.mkdirSync(outDir, { recursive: true });

// ---------- parse font -------------------------------------------------
const raw = fs.readFileSync(fontPath, 'utf8');

// Each glyph spans multiple lines; join into one string then match per glyph
const glyphRx = /<glyph\b([\s\S]*?)\/>/g;
const glyphs = [];
let m;
while ((m = glyphRx.exec(raw)) !== null) {
  const attrs = m[1];
  const nameM    = /glyph-name="([^"]+)"/.exec(attrs);
  const unicodeM = /unicode="([^"]+)"/.exec(attrs);
  const dM       = /\bd="([^"]+)"/.exec(attrs);
  if (!nameM || !unicodeM || !dM) continue;

  const unicode = unicodeM[1];
  // Keep only PUA single-codepoint glyphs: unicode is a single &#xFxxxx; entity
  if (!(/^&#x[Ff][0-9a-fA-F]+;$/.test(unicode))) continue;

  glyphs.push({ name: nameM[1], unicode, d: dM[1] });
}

console.log(`Found ${glyphs.length} unique PUA glyphs`);

// ---------- category rules (mirrors build-manifest.mjs) ---------------
const categoryRules = [
  ['Arrows',          /^arrow|^chevron|expand|shrink|unfold|drag/i],
  ['Charts',          /chart|analytics|activity-spark|adjust-position|trend|spark/i],
  ['Money',           /money|wallet|invoice|receipt|coin|dollar|currency|bank|atm|payment|gold|tax/i],
  ['Communication',   /chat|message|mail|email|envelope|phone|call|notification|bell|share/i],
  ['Devices',         /mobile|phone|laptop|tablet|computer|monitor|watch|headphone|headset|tv|device|screen|battery|charging|signal|wifi|bluetooth|nfc|usb|gps/i],
  ['Time & Calendar', /clock|alarm|time|calendar|date|hour|moon|sun-/i],
  ['Files & Folders', /file|folder|document|attachment|cloud|upload|download|drive|directory|archive/i],
  ['Layout',          /layout|grid|menu|sidebar|view|column|row|split|frame|window|tab/i],
  ['Edit & Tools',    /edit|pencil|brush|eraser|crop|cut|copy|paste|stamp|tool|preference|adjust|settings|filter|sort|search|magic|api/i],
  ['Users',           /user|profile|account|team|group|person|customer|family|address-book|identity/i],
  ['Security',        /lock|unlock|security|safe|shield|eye|view-off|password|verify/i],
  ['Status',          /alert|warning|error|success|info|tick|check|cross|cancel|stop|pause|play|loading|spinner|status/i],
  ['Shapes',          /circle|square|triangle|polygon|line|dot|shape|border|move|rotate|scale/i],
  ['Symbols',         /at\b|hash|ampersand|percent|plus|minus|equal|asterisk|slash|bracket|symbol/i],
  ['Travel',          /restaurant|food|travel|location|map|navigation|destination|globe|flag|car|home/i],
  ['Misc',            /./],
];
function categorize(name) {
  for (const [cat, rx] of categoryRules) if (rx.test(name)) return cat;
  return 'Misc';
}
function tagsFor(name) {
  return Array.from(new Set(
    name.toLowerCase().replace(/[_-]/g, ' ').split(/\s+/).filter(Boolean)
  ));
}

// ---------- SVG transform: font (0-1000, y-up) → SVG (0-24, y-down) --
// translate(0,24) scale(0.024,-0.024)
const TRANSFORM = 'translate(0,24) scale(0.024,-0.024)';

// ---------- write SVGs + build manifest entries -----------------------
const icons = [];
let written = 0;

for (const g of glyphs) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" color="currentColor"><path transform="${TRANSFORM}" d="${g.d}" fill="currentColor"/></svg>`;
  const svgPath = path.join(outDir, `${g.name}.svg`);
  fs.writeFileSync(svgPath, svg);
  written++;

  icons.push({
    name:     g.name,
    category: categorize(g.name),
    tags:     tagsFor(g.name),
    source:   'hugeicons',
    svgPath:  `icons/new-huge/${g.name}.svg`,
  });
}

const manifest = {
  version: '1.0',
  generatedAt: new Date().toISOString(),
  total: icons.length,
  categories: Array.from(new Set(icons.map(e => e.category))).sort(),
  icons,
};

fs.writeFileSync(outJson, JSON.stringify(manifest, null, 2));
console.log(`Written ${written} SVGs → site/icons/new-huge/`);
console.log(`Manifest → site/new-huge.json (${icons.length} icons)`);
