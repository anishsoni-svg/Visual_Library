// Build site/manifest.json with BOTH variants per icon. Each entry has
// svgRounded + svgStandard, plus per-variant unicode/className from the
// per-variant font infos.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

// Pull version from package.json — single source of truth.
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const roundedDir = path.join(root, 'site/icons/rounded');
const standardDir = path.join(root, 'site/icons/standard');
const fontInfoRounded = JSON.parse(fs.readFileSync(path.join(root, 'site/fonts/info-rounded.json'), 'utf8'));
const fontInfoStandard = JSON.parse(fs.readFileSync(path.join(root, 'site/fonts/info-standard.json'), 'utf8'));
const customNames = new Set(
  fs.readFileSync(path.join(root, 'data/huge_custom.txt'), 'utf8').trim().split('\n')
);

// Optional per-icon Mint-name + keywords lookup. Missing icons just get
// auto-derived tags from their filename.
const keywordsPath = path.join(root, 'data/icon_keywords.json');
const keywordsLookup = fs.existsSync(keywordsPath)
  ? JSON.parse(fs.readFileSync(keywordsPath, 'utf8'))
  : {};

const categoryRules = [
  ['Arrows',          /^arrow|^chevron|expand|shrink|unfold|drag/i],
  ['Charts',          /chart|analytics|activity-spark|adjust-position|trend|spark/i],
  ['Money',           /money|wallet|invoice|receipt|coin|dollar|currency|bank|atm|payment|gold|tax/i],
  ['Products',        /^mds_ic_huge_product|^stocks?$|sip|bonds|^buy|^sell|gold|trading|portfolio|holdings|order/i],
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
    name.toLowerCase().replace(/^mds_ic_huge_/, '').replace(/[_-]/g, ' ').split(/\s+/).filter(Boolean)
  ));
}
function decimalFromHtml(html) { return parseInt(html.replace(/[^0-9]/g, ''), 10); }
function unicodeBlock(info) {
  const decimal = decimalFromHtml(info.unicode);
  const hex = decimal.toString(16).toUpperCase().padStart(4, '0');
  return { decimal, hex, html: info.unicode, css: `\\${hex.toLowerCase()}` };
}

const names = fs.readdirSync(roundedDir).filter(f => f.endsWith('.svg')).map(f => f.replace(/\.svg$/, '')).sort();

const entries = names.map(name => {
  const ir = fontInfoRounded[name];
  const is = fontInfoStandard[name];
  if (!ir || !is) {
    console.warn('Missing font info for', name);
    return null;
  }
  const roundedSvg = fs.readFileSync(path.join(roundedDir, `${name}.svg`), 'utf8');
  const standardSvg = fs.readFileSync(path.join(standardDir, `${name}.svg`), 'utf8');
  const kw = keywordsLookup[name] || {};
  const baseTags = tagsFor(name);
  const extraTags = [
    ...(kw.mintName ? [kw.mintName] : []),
    ...(Array.isArray(kw.keywords) ? kw.keywords : []),
  ].map(s => s.toLowerCase());
  const tags = Array.from(new Set([...baseTags, ...extraTags]));
  return {
    name,
    category: categorize(name),
    tags,
    mintName: kw.mintName || null,
    source: customNames.has(name) ? 'groww-custom' : 'hugeicons',
    singleVariant: roundedSvg === standardSvg,
    rounded: {
      className: ir.className,
      unicode: unicodeBlock(ir),
      svg: roundedSvg,
    },
    standard: {
      className: is.className,
      unicode: unicodeBlock(is),
      svg: standardSvg,
    },
  };
}).filter(Boolean);

const manifest = {
  version,
  generatedAt: new Date().toISOString(),
  fontFamilies: { rounded: 'groww-huge-rounded', standard: 'groww-huge-standard' },
  classNamePrefixes: { rounded: 'gh-rounded', standard: 'gh-standard' },
  total: entries.length,
  categories: Array.from(new Set(entries.map(e => e.category))).sort(),
  icons: entries,
};

fs.writeFileSync(path.join(root, 'site/manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Manifest: ${entries.length} icons × 2 variants → site/manifest.json`);

// Copy rules.md into site/ so the dev server can serve it as a download.
const rulesSrc  = path.join(root, 'rules.md');
const rulesDest = path.join(root, 'site/rules.md');
if (fs.existsSync(rulesSrc)) {
  fs.copyFileSync(rulesSrc, rulesDest);
  console.log(`rules.md → site/rules.md (served as Groww_huge_icon_v${version}.md)`);
}
