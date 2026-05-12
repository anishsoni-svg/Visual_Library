// bump-version.mjs
// Auto-increments the patch portion of the version by 0.01 on every commit.
//
// Version format: X.YY (e.g. 0.01, 0.12, 1.00)
//   - Major (X): MANUAL ONLY. 1.00, 2.00, 3.00 mark major releases.
//     Set manually in package.json — this script never touches the major digit.
//   - Minor (YY): auto-incremented by this script on every commit.
//     Range: .01 → .99. Stops at .99 — does NOT roll over to next major.
//     When you see .99, it is a signal to cut a major release manually.
//
// Usage:
//   node scripts/bump-version.mjs          → bumps patch, prints new version
//   node scripts/bump-version.mjs --dry    → prints what would happen, no write

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgPath   = path.resolve(__dirname, '..', 'package.json');
const dry       = process.argv.includes('--dry');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const raw = pkg.version;                   // e.g. "0.12"

// Parse: split on '.', major is the integer part, minor is the two-digit patch.
const dotIdx = raw.indexOf('.');
if (dotIdx === -1) {
  console.error(`Unexpected version format: "${raw}". Expected X.YY (e.g. 0.01).`);
  process.exit(1);
}

const major = parseInt(raw.slice(0, dotIdx), 10);
const minor = parseInt(raw.slice(dotIdx + 1), 10);

if (minor >= 99) {
  console.log(`Version is already at ${major}.99 — bump the major digit manually for a major release.`);
  process.exit(0);
}

const newMinor   = minor + 1;
const newVersion = `${major}.${String(newMinor).padStart(2, '0')}`;

console.log(`Version: ${raw} → ${newVersion}`);

if (!dry) {
  pkg.version = newVersion;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  console.log(`Updated package.json`);
}
