// Generate icon fonts for BOTH variants.
// Outputs:
//   site/fonts/rounded/  groww-huge-rounded.{ttf,otf,woff,woff2,eot,css,svg,symbol.svg}
//   site/fonts/standard/ groww-huge-standard.{ttf,otf,woff,woff2,eot,css,svg,symbol.svg}
//   site/fonts/info-rounded.json  (icon-name → unicode map)
//   site/fonts/info-standard.json
//
// OTF is generated post-svgtofont via fontTools (Python), which must be on PATH.

import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import svgtofont from 'svgtofont';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const variants = [
  { name: 'rounded',  src: path.join(root, 'site/icons/rounded'),  dist: path.join(root, 'site/fonts/rounded')  },
  { name: 'standard', src: path.join(root, 'site/icons/standard'), dist: path.join(root, 'site/fonts/standard') },
];

for (const v of variants) {
  fs.mkdirSync(v.dist, { recursive: true });
  await svgtofont({
    src: v.src,
    dist: v.dist,
    fontName: `groww-huge-${v.name}`,
    classNamePrefix: `gh-${v.name}`,
    css: { output: v.dist, cssPath: '', fontSize: '1em', include: /\.css$/ },
    emptyDist: true,
    generateInfoData: true,
    outSVGPath: false,
    outSVGReact: false,
    outSVGReactNative: false,
    website: null,
    svgicons2svgfont: { fontHeight: 1000, normalize: true, centerHorizontally: true },
  });

  // Move info.json to a more obvious filename in the parent fonts dir
  fs.copyFileSync(path.join(v.dist, 'info.json'), path.join(root, `site/fonts/info-${v.name}.json`));

  // Generate OTF from TTF (svgtofont doesn't ship OTF directly)
  const ttf = path.join(v.dist, `groww-huge-${v.name}.ttf`);
  const otf = path.join(v.dist, `groww-huge-${v.name}.otf`);
  execSync(`python3 -c "from fontTools.ttLib import TTFont; f=TTFont(r'${ttf}'); f.flavor=None; f.save(r'${otf}')"`);
  console.log(`✓ ${v.name}: built TTF/OTF/WOFF/WOFF2/CSS in site/fonts/${v.name}/`);
}

console.log('\nFont build complete. Variants:');
for (const v of variants) {
  console.log(`\n  ${v.name}/`);
  for (const f of fs.readdirSync(v.dist).sort()) {
    const s = fs.statSync(path.join(v.dist, f));
    if (s.isFile()) console.log(`    ${f.padEnd(40)} ${(s.size / 1024).toFixed(1)} kB`);
  }
}
