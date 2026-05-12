# CLAUDE.md — Groww Huge Icons project rules

Loaded automatically at the start of every session in this directory.

---

## VERSION RULE — run on EVERY commit and push

This project uses a `X.YY` version format (e.g. `0.01`, `0.12`, `1.00`).

### Logic

| Change type | Action |
|---|---|
| Any commit (bug fix, new icon, content update, keyword edit) | Auto-increment patch: run `node scripts/bump-version.mjs` |
| Major release (new icon category, breaking font change, site redesign) | MANUAL: edit `package.json` version to `(X+1).00` — never done automatically |

### Patch rules
- Patch range: `.01` to `.99`
- Increment by `0.01` per commit (e.g. `0.03` → `0.04`)
- When patch reaches `.99`, do NOT auto-roll to the next major. Stop and flag it.
- Example sequence: `0.01 → 0.02 → ... → 0.12 → ... → 1.00` (1.00 is manual only)

### What to update on every commit

Run these steps IN ORDER before `git commit`:

1. `node scripts/bump-version.mjs`
   - Updates `version` in `package.json`
   - Prints the new version (e.g. `0.03 → 0.04`)

2. `npm run manifest`
   - Regenerates `site/manifest.json` with the new version embedded at `manifest.version`
   - The browser and all download filenames read version from here at runtime — no further edits needed

3. Stage both files:
   ```
   git add package.json site/manifest.json
   ```

4. Update `README.md` version badge/line if it contains a hardcoded version string:
   - Find: `version: X.YY` or `v0.XX` in README.md
   - Replace with the new version
   - Stage: `git add README.md`

5. Complete the commit as normal.

### Where version appears in the codebase

| File | How version is used |
|---|---|
| `package.json` | Single source of truth — edit only here (or via bump script) |
| `site/manifest.json` | Embedded at build time from `package.json` by `build-manifest.mjs` |
| `site/app.js` | Reads `manifest.version` at runtime; injects into download filenames |
| `README.md` | Hardcoded badge/line — update manually as part of step 4 above |

### Download filenames (auto-versioned via manifest.version)

- Bulk selection: `groww-huge-icons-v{version}-{count}-{kind}.zip`
- Full library: `groww-huge-icons-v{version}-full-{tag}.zip`
- Individual SVG/JSON: no version (name is already the identifier)
- `rules.md`: no version in filename (it's a living doc, not a release artifact)

### Never do this

- Never manually edit `site/manifest.json` version
- Never bump the major digit automatically
- Never skip the bump step on a commit, even for typo fixes
- Never use semver `X.Y.Z` format — this project uses `X.YY` only

---

## Keywords rule — run when adding or editing icons

When any icon is added, renamed, or its metadata changes:
1. Add the icon's `ICON_OVERRIDES` entry in `scripts/gen-keywords.mjs` (3-8 specific fintech terms)
2. Run `npm run keywords` — regenerates `data/icon_keywords.json` (489 × 20 keywords) + `data/icon_rules.md`
3. Run `npm run manifest` — picks up new keywords into `site/manifest.json`
4. Bump version (per above) — keyword updates count as a commit

**Never edit `data/icon_keywords.json` manually.** Always regenerate via `npm run keywords`.

---

## Build commands reference

```bash
node scripts/bump-version.mjs --dry  # preview version bump without writing
node scripts/bump-version.mjs        # increment patch version in package.json
npm run keywords                     # regenerate icon_keywords.json + icon_rules.md
npm run manifest                     # rebuild manifest.json (version + icons + keywords)
npm run build                        # full rebuild: SVGs + fonts + manifest
npm run serve                        # dev server at localhost:7878
```
