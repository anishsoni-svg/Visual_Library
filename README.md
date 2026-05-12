# Groww Huge Icons

**version: 0.01** · 489 icons · Standard + Rounded variants · SVG / Font / JSON

Browseable icon repository for Groww's Huge icon set. Used internally by designers and engineers for the Mint → Huge migration.

---

## What's inside

| | |
|---|---|
| Icons | 489 (441 hugeicons + 48 Groww-custom) |
| Variants | Standard (sharp) + Rounded (soft) per icon |
| Font families | `groww-huge-standard`, `groww-huge-rounded` |
| Font formats | TTF, OTF, WOFF, WOFF2, EOT |
| Downloads | SVG, JSON, Font zip, bulk multi-select zip |

## Run locally

```bash
npm install
npm run serve        # → localhost:7878
```

## Rebuild after Figma updates

```bash
npm run build        # SVGs + fonts + manifest
```

Custom icons (`mds_ic_*`) use Figma MCP asset URLs that expire in 7 days. If `fetch-custom` fails, re-run `get_design_context` in the Figma MCP to get fresh URLs.

## Versioning

Format: `X.YY` (e.g. `0.01`, `1.00`)

- **Patch** (`.01` increments): auto-bumped on every commit via `node scripts/bump-version.mjs`
- **Major** (`1.00`, `2.00`): manual only, for major releases

See `CLAUDE.md` for the full versioning protocol.

## Icon usage rules

See `rules.md` for guidelines on:
- Standard vs Rounded variant selection
- Sizing, color, and touch targets
- Surface mapping (nav, cards, modals, forms)
- Category-specific fintech rules
- Accessibility requirements

## Figma source

File: `CJJaQtz4CTxkwEQ4fzecTe` · Section: `7592:31190`
