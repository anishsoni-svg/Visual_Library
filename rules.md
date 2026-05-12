# Groww Huge Icon Usage Rules

Guidelines for using the Groww Huge icon set in the Groww app. This covers variant selection, sizing, color, app surface mapping, category-specific rules, and accessibility. These rules apply to both the font implementation (`groww-huge-standard` / `groww-huge-rounded`) and direct SVG usage.

---

## 1. The Two Variants

Every icon ships in two variants. Choosing the right one shapes the emotional register of the screen.

| Variant | Character | Font family | Class prefix |
|---|---|---|---|
| **Standard** | Sharp, geometric, high-contrast, precise | `groww-huge-standard` | `gh-standard-{name}` |
| **Rounded** | Soft, approachable, friendly, calm | `groww-huge-rounded` | `gh-rounded-{name}` |

### 1.1 When to use Standard

- Data-dense screens: order books, P&L tables, market depth, watchlists
- Critical actions with irreversible outcomes (sell, withdraw, confirm transaction)
- Error states and alerts that must read as serious
- Charts, analytics, and technical indicators
- Trading interfaces (FnO, intraday)
- System-level UI: loading states, skeletons, empty states tied to errors
- Anywhere the user needs to feel in control and precise

### 1.2 When to use Rounded

- Onboarding, discovery, and first-run screens
- Bottom navigation and tab bars
- Positive reinforcement moments: success toasts, goal milestones, SIP confirmation
- Product discovery tiles (Mutual Funds, Bonds, US Stocks, ETFs)
- Profile, settings, and account management
- Empty states that are neutral or encouraging (no transactions yet, add a bank account)
- Notification banners and nudge cards
- Loans, Pay, and products aimed at newer investors

### 1.3 Never mix variants on the same surface

Pick one variant per screen and stick to it. The only legitimate mixed-variant pattern is a single accent icon used to highlight a focal action (e.g., a Rounded CTA icon inside an otherwise Standard data view). Even then, limit it to one icon.

---

## 2. Sizing

### 2.1 Standard sizes

All icons are designed on a 24x24 grid. Scale uniformly.

| Size | Use case |
|---|---|
| **16px** | Inline text labels, tag badges, fine-print indicators (e.g., verified checkmark beside a fund name) |
| **20px** | Secondary actions, list row accessories, form field adornments |
| **24px** | Default: navigation bars, list items, button icons, action sheet items |
| **28px** | Featured actions on cards (buy/sell CTAs, product tiles) |
| **32px** | Hero icon on confirmation screens, modal headers |
| **40px** | Large empty-state illustrations, onboarding feature callouts |
| **48px+** | Full-bleed product art only — use the Groww-custom product icons only at this scale |

### 2.2 Touch targets

Never place a bare 24px icon as a tap target. Always wrap it in a minimum **44x44px** touch area. This is a hard rule for all interactive icons.

For icon-only buttons in toolbars or navigation, the icon itself can be 24px but the tappable container must be 44x44.

### 2.3 Grid alignment

Icons must align to the 4px base grid. Never position at sub-pixel or odd-pixel offsets. At 16px and 20px sizes, optically center within the container — these sizes visually sit slightly high if mathematically centered.

---

## 3. Color

### 3.1 All icons use `currentColor`

Every SVG in this set has all `fill` and `stroke` values normalized to `currentColor`. Never override fill or stroke directly on the icon element. Always set color on the parent container.

```css
/* Correct */
.icon-container { color: var(--content-primary); }

/* Wrong */
.gh-standard-arrow-down { fill: #353839; }
```

### 3.2 Semantic color mapping

| Icon role | Light mode color | Dark mode color |
|---|---|---|
| Primary action / navigation active | `--brand-primary` (Groww green) | `--brand-primary` |
| Navigation inactive | `--content-tertiary` | `--content-tertiary` |
| Destructive / sell / alert | `--semantic-red` | `--semantic-red` |
| Positive / buy / success | `--semantic-green` | `--semantic-green` |
| Disabled state | `--content-disabled` | `--content-disabled` |
| Neutral / informational | `--content-secondary` | `--content-secondary` |
| On-colored backgrounds (e.g., filled buttons) | `--content-on-color` (white) | `--content-on-color` |

### 3.3 Never use hardcoded hex values on icons

Icons will appear across light mode, dark mode, and custom themes. Hardcoded colors break theming. If a token does not exist for a specific semantic meaning, request it from the design system before shipping.

### 3.4 Icons in colored containers

When an icon sits inside a tinted container (e.g., a green pill for "Invested"), let `currentColor` inherit from the container. Do not apply a separate color to the icon.

---

## 4. App Surface Mapping

### 4.1 Bottom Navigation

- Variant: **Rounded** for all nav items
- Size: 24px icon, 44px touch area
- Active state: `--brand-primary` color
- Inactive state: `--content-tertiary` color
- Label + icon: always paired; never icon-only at bottom nav level

### 4.2 Top App Bar / Toolbar

- Variant: Match the screen's primary variant (Standard on data screens, Rounded elsewhere)
- Size: 24px
- Recommended icons: `arrow-left-01` (back), `notification-01` (alerts), `search-01` (search), `more-vertical` (overflow), `cancel-01` (dismiss)

### 4.3 List Items and Table Rows

- Variant: Standard for data tables; Rounded for settings/profile lists
- Size: 20px or 24px for leading/trailing accessories
- Size: 16px for inline status indicators within text
- Pair with a label; never use standalone icons in lists without a label unless the meaning is universally obvious (checkmark = selected)

### 4.4 Action Sheets and Bottom Sheets

- Variant: **Rounded** (these are user-friendly moments, not critical data)
- Size: 24px leading icon, 28px for primary action at the top
- Always include a label alongside the icon

### 4.5 Cards and Tiles (Product Discovery)

- Variant: **Rounded**
- Size: 28px for feature icons; 24px for supporting actions
- Use the `mds_ic_huge_product_*` icons for product identification (Stocks, MF, ETF, Bonds, FnO, US Stocks, Loans, Pay, DLL)
- Never substitute a generic icon for a product icon when the product icon exists

### 4.6 Modals and Dialogs

- Variant: Match the severity (Rounded for informational/nudge; Standard for warnings/errors)
- Size: 32px for the modal header icon, 24px for actions within

### 4.7 Forms and Inputs

- Size: 20px for field adornments (trailing icons, clear buttons)
- Variant: Standard (forms are transactional)
- Recommended: `eye` / `eye-off` (password), `calendar-03` (date picker), `search-01` (search input), `cancel-circle` (clear)

### 4.8 Toasts and Snackbars

- Size: 20px
- Variant: Rounded for success/positive; Standard for error
- Use semantic status icons only (see section 6.5 below)

### 4.9 Empty States

- Size: 40px
- Variant: Rounded for encouraging empty states; Standard for error empty states
- Never use more than one large icon per empty state
- Pair with a headline and a CTA; never let the icon stand alone

---

## 5. Category-Specific Rules

### 5.1 Arrows (`Arrows` category, 31 icons)

- `arrow-down-01` / `arrow-up-01`: Price movement indicators. Color them semantically (green for up, red for down). Never use a neutral color for directional price icons.
- `arrow-left-01`: Back navigation only. Do not repurpose for "previous" in carousels (use `circle-arrow-left-right` or `arrow-left-02`).
- `mds_ic_huge_expand` / `mds_ic_huge_collapse`: Use exclusively for expandable rows (option chain, portfolio breakdown). Do not use generic chevrons here.
- `mds_ic_huge_expanded_chevron_double_optionchain`: Option chain specific. Do not use outside options context.
- `mds_ic_huge_product_unfold_more`: Disclosure/expand action on product cards only.
- `mds_ic_huge_expanded_layout`: Expanded layout toggle in options/depth views only.

### 5.2 Charts (`Charts` category, 12 icons)

- Reserve for analytics, portfolio performance, and charting surfaces
- `activity-spark`: Inline sparkline indicator in watchlists. Maximum size 20px in list context.
- `analytics-01` / `chart-01`..`chart-04`: Use in analytics module headers and charting type toggles
- `mds_ic_huge_product_marketdepth`: Exclusively for market depth feature entry points
- Do not use chart icons decoratively on generic screens

### 5.3 Money (`Money` category, 13 icons)

- `mds_ic_rupee`: The canonical rupee symbol for the Groww app. Use this wherever a rupee sign is needed as an icon (not within text; use the Unicode ₹ character in text). 
- `bank`: Bank account screens, payment method selection
- `coins-02`: SIP/recurring investment contexts
- `wallet-01` / `wallet-03`: Groww Pay / digital wallet contexts only
- `atm-02`: Withdrawal flows only
- Never use `dollar-01` / `dollar-square` / `dollar-circle` for INR-denominated UI. These are reserved for US Stocks module.

### 5.4 Products (`Products` category, 22 icons, all Groww-custom)

These icons uniquely identify Groww products. They are the primary visual identifiers in navigation, product tiles, and deep links.

| Icon | Product | Notes |
|---|---|---|
| `mds_ic_huge_product_stocks` | Equity / Stocks | |
| `mds_ic_huge_product__mf` | Mutual Funds | Double underscore in name |
| `mds_ic_huge_product_etf` | ETFs | |
| `mds_ic_huge_product_bonds` | Bonds / Fixed Income | |
| `mds_ic_huge_product_fno` | Futures & Options | Use Standard variant for FnO (high-risk product) |
| `mds_ic_huge_product_us_stocks` | US Stocks | Pair with dollar icons, not rupee |
| `mds_ic_huge_product_loans` | Loans / Credit | |
| `mds_ic_huge_product_pay` | Groww Pay | |
| `mds_ic_huge_product_dll` | DLL product | Use alongside `mds_ic_dll_fill` |
| `mds_ic_huge_product_strategy` | Strategy / Baskets | |
| `mds_ic_huge_product_unlisted_icon` | Unlisted Shares | |
| `mds_ic_huge_product_stocks_sip` | Stocks SIP | Also see `mds_ic_stocks_sip_v3` |
| `mds_ic_huge_product_buy` | Buy action (product context) | Standard variant only |
| `mds_ic_huge_product_sell` | Sell action (product context) | Standard variant only; color red |
| `mds_ic_huge_product_search` | Search within products | |

Rules:
- Never use a generic icon (e.g., `chart-01`) as a stand-in for a product icon. Product icons exist to build recognition.
- `mds_ic_huge_product_buy` and `mds_ic_huge_product_sell` must always appear in **Standard** variant and semantic color (green/red). They represent financial transactions.
- Product icons may be displayed at 40-48px on discovery screens; keep 24-28px in lists.

### 5.5 Status (`Status` category, 22 icons)

Strict semantic mapping. Do not repurpose status icons for decorative use.

| Semantic | Icons to use |
|---|---|
| Success / Confirmed | `checkmark-circle-01`, `checkmark-circle-02`, `tick-double-02` |
| Error / Failed | `alert-circle`, `cancel-circle`, `cancel-square` |
| Warning / Pending | `alert-02`, `security-warning` |
| Informational | `information-circle`, `information-square` |
| Cancelled | `cancel-01`, `cancel-circle` |
| Rejected | `cancel-square` |

- On transaction result screens: 40px, centered, no other large icon competing
- Color must reflect status semantics (green success, red error, amber warning) regardless of brand color context

### 5.6 Security (`Security` category, 6 icons)

- Reserve strictly for security-related flows: KYC, 2FA, login, PIN/biometrics, nominee
- `shield-01`: Trust signals, verified-account badges
- `security-warning`: SEBI/RBI mandatory risk disclosures, suspicious activity
- `safe-box`: Vault / holdings security context
- `circle-lock-check-02`: Post-authentication confirmation
- Do not use security icons decoratively or as generic "settings" metaphors

### 5.7 Users (`Users` category, 6 icons)

- `user`: Profile tab, account header
- `user-check-01`: KYC verified badge, nominee added confirmation
- `user-multiple`: Joint account, family plan features
- `identity-card`: PAN/KYC document reference
- `shield-user`: Account security, protect-account flows

### 5.8 Communication (`Communication` category, 36 icons)

- Use only in Help/Support, notifications, and contact surfaces
- `notification-01` / `notification-02`: Notification bell in top bar
- `bubble-chat` / `bubble-chat-question`: Support chat entry points
- `call`: Phone support
- `mail-01` / `mail-02`: Email communication
- Do not use chat/call icons as generic "info" or "tip" icons in investing flows

### 5.9 Time and Calendar (`Time & Calendar` category, 18 icons)

- Calendar icons: date pickers, SIP date selection, statement date range
- `alarm-clock`: SIP reminders, payment due dates
- `clock-01` / `clock-02`: Market timing indicators, order time stamps
- Never use countdown/timer icons for urgency manipulation (dark pattern); use only for genuine time-based information

---

## 6. Groww-Custom Icon Rules

The 28 Groww-custom icons (`mds_ic_*`, `gr-1`) are proprietary. Rules that differ from the base set:

1. **Do not modify these icons.** No scaling beyond the defined size range (16-48px). No color overrides beyond `currentColor`.
2. `mds_ic_rupee`: Use as icon only. For text-embedded currency, always use the Unicode ₹ character.
3. `mds_ic_huge_stocks` and `mds_ic_huge_product_stocks`: These are different. `mds_ic_huge_stocks` is a general equities indicator; the product version is for product tiles and navigation.
4. `mds_ic_stocks_sip_v3` vs `mds_ic_huge_product_stocks_sip`: Use `v3` for inline list indicators; use the `product_` version for product tiles and discovery cards.
5. `mds_ic_huge_sort`: Sort control in data tables and watchlists only.
6. `mds_ic_dll_fill`: Filled variant for DLL product. Use in active/selected states; use `mds_ic_huge_product_dll` for default state.
7. `mds_ic_huge_expand` / `mds_ic_huge_collapse`: Only for expandable/collapsible rows in data views (option chains, portfolio detail). Not for accordion-style content drawers (use chevrons instead).
8. `gr-1`: Internal use only. Do not surface in customer-facing screens without explicit product decision.

---

## 7. Accessibility

### 7.1 Always provide accessible labels

Icons used as interactive elements must have an accessible label.

```html
<!-- Correct: icon button with aria-label -->
<button aria-label="Go back">
  <span class="gh-standard-arrow-left-01" aria-hidden="true"></span>
</button>

<!-- Correct: decorative icon beside text, hidden from screen readers -->
<span class="gh-rounded-wallet-01" aria-hidden="true"></span>
<span>Wallet</span>
```

### 7.2 Standalone icons must always have an adjacent text label in customer-facing UI

The only exception is universal affordances (back arrow, close/dismiss) where the position and context make the action obvious. Even then, add `aria-label`.

### 7.3 Color alone cannot convey meaning

A status icon colored red to indicate an error must also have a text description. Never rely only on color to communicate buy/sell, success/failure, up/down semantics.

### 7.4 Minimum contrast

Icon color against its background must meet WCAG AA (4.5:1 for 16-18px; 3:1 for 24px+). This is especially important for secondary/tertiary icons in dark mode.

### 7.5 Focus states

Interactive icon buttons must show a visible focus ring. Apply the Groww focus token (`--focus-ring`) around the 44px touch target, not around the 24px icon.

---

## 8. Implementation Reference

### Font (recommended for app performance)

```css
/* Load fonts */
@font-face {
  font-family: 'groww-huge-rounded';
  src: url('/fonts/groww-huge-rounded.woff2') format('woff2'),
       url('/fonts/groww-huge-rounded.woff') format('woff');
}
@font-face {
  font-family: 'groww-huge-standard';
  src: url('/fonts/groww-huge-standard.woff2') format('woff2'),
       url('/fonts/groww-huge-standard.woff') format('woff');
}
```

```html
<!-- Usage -->
<span class="gh-rounded-arrow-down-01" aria-hidden="true"></span>
<span class="gh-standard-cancel-circle" aria-hidden="true"></span>
```

### SVG (for one-off or animated icons)

SVG files live at:
- `site/icons/standard/{name}.svg`
- `site/icons/rounded/{name}.svg`

All SVGs are 24x24, `viewBox="0 0 24 24"`, with `fill="none"` on the root and `currentColor` for all paths.

### Icon names

All icon names are kebab-case. Groww-custom icons retain their original naming with underscores (`mds_ic_huge_product_stocks`). The manifest at `site/manifest.json` is the canonical source for names, unicode values, and category assignments.

---

## 9. Do and Don't

| Do | Don't |
|---|---|
| Use Standard for all transactional and high-stakes actions | Mix Standard and Rounded on the same screen |
| Use Rounded for discovery, education, and positive moments | Use chart or money icons decoratively |
| Size icons to the 4px grid (16, 20, 24, 28, 32, 40, 48) | Render icons at arbitrary sizes (17px, 22px, etc.) |
| Set color via `currentColor` on the container | Override `fill` or `stroke` directly on the icon |
| Use `mds_ic_rupee` as an icon; use ₹ in text | Use dollar icons for INR-denominated UI |
| Use product icons for product identification | Substitute generic icons when a product icon exists |
| Wrap interactive icons in a 44px touch target | Place a bare 24px icon as a tap target |
| Add `aria-label` to all interactive icon buttons | Use icons as the sole indicator of status or action |
| Use semantic status icons with semantic colors | Color status icons off-semantics (e.g., red checkmark) |
| Use the Standard variant for Sell and FnO product entry | Show Sell in Rounded (it softens a high-stakes action) |
| Keep `mds_ic_huge_product_buy` green and `_sell` red | Swap buy/sell colors for any reason |

---

## 10. Governance

- The canonical icon list is `data/all_pairs.json` (489 entries as of May 2026).
- To add a new icon: design in Figma (file `CJJaQtz4CTxkwEQ4fzecTe`), export as SVG, run `npm run build` to regenerate the font and manifest.
- To request a new Groww-custom icon: raise in the Design System Figma file and tag the Mint/Huge icon maintainer. Do not use a modified version of an existing icon.
- The `gr-1` icon is frozen and will be renamed or retired. Do not introduce new usage.
- Re-run `scripts/fetch-custom.mjs` if Figma MCP asset URLs expire (they are valid for 7 days). Fresh URLs require re-calling `get_design_context` in the Figma MCP.
