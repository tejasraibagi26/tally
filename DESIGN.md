# DESIGN.md — Spec Sheet: "Tally"

The visual contract for the app defined in `WORK.md`. **§1** is the copy-paste prompt for Claude Design (it embeds the tokens, so it works standalone). **§2 onward** is the full system — implement against it, don't re-invent per screen.

Design direction in one line: **a quiet, editorial ledger** — warm paper neutrals, a single deep evergreen accent, serif hero numbers, and dense-but-breathable tables. It should feel like a well-set financial report, not a crypto dashboard.

---

## 1. Prompt for Claude Design (copy-paste this)

```text
Design a high-fidelity prototype for "Tally", a private personal-finance dashboard
that connects to bank, credit card, and brokerage accounts via Plaid and tracks a
monthly budget automatically.

Art direction: quiet and editorial. Warm paper neutrals, one deep evergreen accent,
serif display numerals against a clean sans UI, hairline rules instead of heavy
shadows, generous whitespace around dense data tables. Calm, trustworthy,
non-gamified. Think a beautifully typeset financial report — not a fintech neon
dashboard. Light and dark mode, both designed on purpose.

TYPE
- Display / hero numbers: Instrument Serif, regular. Used for the one big number
  per screen and for section titles on marketing-ish surfaces.
- UI: Inter (400/500/600). All tabular numbers use tabular-nums.
- Mono: JetBrains Mono, for tickers, account masks, IDs, and API-ish strings.
- Scale: display 56/40/32; h1 24/600; h2 20/600; h3 16/600; body 15/1.55;
  small 13.5; label 13.5/500 in sentence case; mono 12.5.

COLOR — light
  canvas #F1F0EC · surface #FFFFFF · surface-2 #F8F8F5 · sunken #ECEBE6
  border #E3E1DB · border-strong #8A877E
  text #1A1917 · text-2 #4D4B45 · text-3 #65635C
  brand #14513F (evergreen) · brand-hover #0E3E30 · brand-subtle #D0E3D9
  positive #237A3B · negative #B3372A · warning #835600 · info #2466C6

COLOR — dark
  canvas #111110 · surface #1A1A19 · surface-2 #232320 · sunken #0C0C0B
  border #2B2B28 · border-strong #3D3D38
  text #F2F1ED · text-2 #A8A69D · text-3 #77756D
  brand #4FB394 · brand-hover #6AC5A9 · brand-subtle #14251F
  positive #4FC49B · negative #F0846B · warning #E0A94A · info #3987E5

CHART SERIES (fixed order, never cycled, never re-ordered)
  light: #1baf7a #eb6834 #2a78d6 #eda100 #e87ba4 #008300 #4a3aa7 #e34948
  dark:  #199e70 #d95926 #3987e5 #c98500 #d55181 #008300 #9085e9 #e66767
  A 9th category folds into "Other". Scatter/bubble use only the first 3 slots.
  Never a dual-axis chart. Sequential = one blue hue light-to-dark. Diverging =
  blue-to-red through a gray midpoint. Legend always present for 2+ series.

SHAPE & SPACE
  4px spacing base (4/8/12/16/24/32/48/64). Radii: 8 controls, 12 cards, 16 panels,
  999 pills. 1px hairline borders. Shadows barely there:
  0 1px 2px rgba(26,25,23,.06) resting, 0 12px 32px -8px rgba(26,25,23,.14) overlay.
  Max content width 1280px; app shell = 240px left nav + fluid content.

SCREENS TO DESIGN (desktop 1440, plus mobile 390 for the first three)
1. Overview — hero net worth in serif with a 12-month sparkline; four KPI tiles
   (Spent this month, Income, Cash flow, Credit utilization); a "Budget this month"
   panel of horizontal meter bars per category; "Where it went" ranked horizontal
   bar chart by category; "Upcoming" list of bills and card due dates; "Recent
   activity" list of 6 transactions with merchant logos.
2. Transactions — dense table: date, merchant (logo + name), account (institution
   glyph + mask), category (editable pill), amount right-aligned tabular with
   sign color. Sticky filter bar: date range, accounts, categories, search, amount
   range. Row hover reveals quick-categorize. Bulk-select action bar. Right side
   panel for a single transaction (detail, notes, tags, split, "always categorize
   this merchant this way").
3. Accounts & Connections — grouped by institution card: institution logo, health
   badge (Fresh / Stale / Needs attention), last-synced timestamp, per-account rows
   with balance. One card in a broken "Reconnect" state. Plaid Link modal moment.
4. Budgets — month picker; per-category rows with a meter bar, spent / budget /
   remaining, and a dashed "projected end of month" marker; over-budget rows in
   negative color with an icon and label, never color alone.
5. Investments — total portfolio value in serif, allocation as a single stacked
   horizontal bar with 2px gaps plus a labeled legend, holdings table (ticker in
   mono, name, quantity, price, value, cost basis, gain/loss), performance line
   chart with a range switcher.
6. Credit cards — one card panel per card: balance vs limit as a utilization
   meter, statement balance, minimum payment, due date countdown, APR list.
7. Subscriptions & Recurring — list with predicted next date, monthly and
   annualized totals, cancelled/at-risk states.
8. Empty + loading states for Overview and Transactions (skeletons, not spinners).

RULES
- Every number is tabular-figured and right-aligned in tables.
- Positive/negative amounts carry a sign and a color, never color alone.
- Every metric tile is clickable and states what it drills into.
- Show data freshness ("Updated 2h ago") next to any aggregate.
- Currency: $1,284.30 · large values abbreviate to $1.28M only in tiles, never in tables.

Deliver desktop artboards for all 8 screens, mobile for 1–3, and one artboard of the
component/token sheet (buttons, inputs, pills, badges, table row, meter, KPI tile,
chart legend) in both light and dark.
```

---

## 1a. Tally Pop (the only look since web 2.11.0 / mobile 2.10.0)

"Tally Pop" is Tally's look. It started behind a link-only flag (web 2.0.0), became the default (web 2.2.0 / mobile 2.3.0), and replaced the original look outright in web 2.11.0 / mobile 2.10.0. The base token tables below (§4 onward) are the layer Pop restyles: read them for the finance rules (§2, §5.4, §7, §9), which still apply, and this section for how things look.

**The look**
- Web: `app/layout.tsx` always renders `<html data-ui="pop">`. Pop's styles live under that attribute in `app/globals.css`, on top of the base tokens. The attribute is a fixed hook now, not a switch: there is no toggle, cookie, `/labs/pop` or classic stylesheet.
- Web, quiet skin: `data-skin="quiet"` on `<html>` turns the outlines and hard shadows down to hairlines. It is on for accounts using the goal view and for every signed-out page (homepage, login, docs, privacy, email links).
- Mobile: the root view always carries Pop's NativeWind `vars()` and `useThemeColors()` always returns Pop's palette.
- Icons: `app/icon.svg` and the mobile app icon are Pop's. Mobile resets an install still showing the retired "Classic" alternate icon once at launch (`lib/appIcon.ts`); the alternate stays in `app.json` until the next native build.
- `users.ui_look` (the old switch's account copy) is no longer read or written.

**Web**
- **Palette:** grape brand (`#5B3BF5` light / `#9B87FF` dark), marigold highlight, ink outlines, cream canvas. In dark the outline is cream (`#F6F1E7`) over a hard grape shadow (`#6A4BFF`), and the net-worth hero and current nav item stay solid grape `#5B3BF5` with white text (the hero on a marigold shadow), so dark pops as hard as light. Every text pair passes AA in both themes. The series palette is unchanged.
- **Type:** Figtree for UI, and Bricolage Grotesque 800 for `font-display`, page titles (`ui-page-title`) and card titles (`ui-card-title`). Both load with `preload: false`.
- **Stickers:** bordered `rounded-card` surfaces, floating layers (`.shadow-overlay.border`), modals and the side panel get a 2px ink outline and a hard offset shadow.
- **Controls:** buttons (`ui-btn`, `ui-btn-<variant>`) are pills that press down. The current nav row is a solid brand sticker. Budget meters (`ui-meter`) are outlined. Round knobs keep a ring instead of the offset shadow.
- **Charts run edge to edge of their card.** `ui-bleed` cancels the padded ancestor's `--bleed`; `ui-bleed-flush` drops a chart's own padding. `components/charts/EdgeTick.tsx` keeps the first and last axis labels inside the edges.
- **Pop pieces** (rules in `@tally/core/popView`, shared with mobile):
  - Overview: greeting plus the left-to-spend line, the net-worth card in solid brand (`ui-hero`, tokens re-declared for that ground), an on-pace streak card in marigold (`ui-marigold`, tally marks via `components/ui/TallyMarks.tsx`), and an "N to tally up" banner that opens the review queue (`/transactions?review=1&queue=1`).
  - Review queue: progress as tally marks, and "All tallied." when done.

**Email:** every email is Pop: the recap (`emails/month-in-review-pop.html`, subject "Your <Month>, tallied"), alerts (`lib/alerts/email.ts`) and the email-change emails (`lib/emailChange.ts`). Cards draw their shadow as thicker right and bottom borders, because box-shadow doesn't survive Gmail or Outlook. The net-worth sparkline and category bars run edge to edge.

**Loader and icon:** in Pop the loader's tile is a solid sticker. Its strokes are heavier and the crossing stroke is marigold, using `--loader-bg`, `--loader-ink` and `--loader-accent`. The dark variant uses a deep tile, because marigold on the light brand colour is only about 2:1. The tab icon becomes `public/icon-pop.svg`.

**Mobile (mobile 2.0.0):**
- **Restyling:** Pop restyles from the root with NativeWind `vars()` (`theme/pop.ts`). That covers colours, plus font-family and radius variables (`--font-*`, `--radius-*` in `global.css`). The ink outline is `border-card` / `border-button` with `border-ink`.
- **Raw hex:** `useThemeColors()` returns the Pop palette. `ThemeColorsOverride` re-declares tokens for the solid net-worth card.
- **Overview and Review:** Overview gets the greeting, `HeroSurface`, `OnPaceCard` (from `onPace` on `GET /api/analytics/overview`) and "N to tally up". Review counts in tally marks.
- **Charts, loader, splash:** charts bleed through `components/ui/Bleed.tsx`. The loader, boot splash and privacy cover use Pop's colours.

**Year-end goals (web 2.1.0 / mobile 2.1.0):**
- **What it is:** one net worth target and a deadline (`goals` table). The math is in `@tally/core/goalMath`: pace is net worth's average monthly change over the last 3 full months, and the projection is current + pace × months left.
- **Surfaces:** an Overview card (`GoalCard`), the Year-end goal tab of Goals (web `/goals`, mobile Goals from More; Early retirement is the other tab since web 2.13.0 / mobile 2.12.0), a goal line on Budgets, the `goal_off_track` alert (daily sweep, at most once a month), and a goal section in the Pop recap.
- **Wording:** shared from `lib/goalCopy.ts`.
- **Announcement:** a one-time modal on Overview, recorded per account in `users.goals_intro_seen_at`. Either button records it, and so does setting a goal. "Not now" leaves the "Set a goal for the year" card in place.
- **Spec:** the Year-End Goals spec doc.

The mockups are in the Tally Rebrand canvas artifact.

## 2. Principles

1. **The number is the interface.** Typography and alignment do the work; decoration doesn't.
2. **Nothing unattributable.** Every aggregate drills into the rows that made it, and shows how fresh it is.
3. **Calm by default, loud only when it matters.** Color is reserved for money direction and status. A screen where everything is colored is a screen where nothing is.
4. **Density with air.** Tables are tight (44px rows); the space around them is generous.
5. **Two real themes.** Dark mode is designed, not inverted.
6. **Never color alone.** Sign, icon, or label always accompanies a color-carried meaning.

---

## 3. Brand

- **Name:** Tally. **Mark:** four tally strokes with the fifth crossing, drawn at a 2px stroke in the brand evergreen; works at 16px.
- **Voice:** plain, specific, unsentimental. "You've spent $2,140 of $2,600." Not "Great job! 🎉"
- **Accent discipline:** the evergreen brand color marks *interaction* (primary buttons, active nav, focus). It is **never** used as a chart series color and never as a money color.

---

## 4. Typography

| Role | Family | Size / line | Weight | Notes |
|---|---|---|---|---|
| `display-xl` | Instrument Serif | 56 / 1.02 | 400 | Hero net worth only |
| `display-l` | Instrument Serif | 40 / 1.06 | 400 | Screen hero numbers |
| `display-m` | Instrument Serif | 32 / 1.1 | 400 | Panel hero numbers |
| `h1` | Inter | 24 / 1.25 | 600 | Page title |
| `h2` | Inter | 20 / 1.3 | 600 | Panel title |
| `h3` | Inter | 16 / 1.4 | 600 | Card title, table group header |
| `body` | Inter | 15 / 1.55 | 400 | Default |
| `body-strong` | Inter | 15 / 1.55 | 500 | Table primary cell |
| `small` | Inter | 13.5 / 1.5 | 400 | Secondary metadata |
| `label` | Inter | 13.5 / 1.4 | 500 | Sentence case, no tracking, `text-2` or `text-3`. Web: the `ui-label` class |
| `mono` | JetBrains Mono | 12.5 / 1.45 | 400 | Tickers, masks, IDs |

**Numeral rules**
- Everything numeric: `font-variant-numeric: tabular-nums;` — no exceptions, including hero numbers.
- Currency in tables and lists: full precision, right-aligned, cents in the same size as dollars. Never drop `.00` next to figures that keep their cents.
- Mark the exception, not the rule: a list where every row shares a currency or a status says so once, above it. A bill gets a badge only when it isn't simply active.
- Tables that don't fit become stacked rows on narrow screens. An amount or a date is never behind a sideways scroll.
- Instrument Serif is for *display* numbers only. Never set a table in it.
- Fonts load from Google Fonts with fallbacks: `Inter, ui-sans-serif, system-ui, sans-serif` · `"Instrument Serif", Georgia, serif` · `"JetBrains Mono", ui-monospace, monospace`.

---

## 5. Color

### 5.1 Light

"Light v2" (web v1.12.0 / mobile v1.10.0). Measured on `--surface`: card:canvas 1.14:1, `--text-3` 6.01 (5.04 on sunken), `--border-strong` 3.59 (3.01 on sunken), `--info` 5.54, `--positive` 5.36. Positive sits at a greener hue than the brand so gains don't read as links.

| Token | Hex | Use |
|---|---|---|
| `--canvas` | `#F1F0EC` | App background |
| `--surface` | `#FFFFFF` | Cards, tables, chart surface |
| `--surface-2` | `#F8F8F5` | Nested/secondary surface |
| `--sunken` | `#ECEBE6` | Wells, table header, input rest |
| `--border` | `#E3E1DB` | Hairlines, dividers |
| `--border-strong` | `#8A877E` | Input border, focused container |
| `--text` | `#1A1917` | Primary |
| `--text-2` | `#4D4B45` | Secondary, labels |
| `--text-3` | `#65635C` | Tertiary, placeholders, axis |
| `--brand` | `#14513F` | Primary action, active nav |
| `--brand-hover` | `#0E3E30` | Hover/pressed |
| `--brand-subtle` | `#D0E3D9` | Selected row, brand-tinted chip |
| `--brand-border` | `#A9C8B9` | Border on brand-subtle |
| `--on-brand` | `#FFFFFF` | Text on brand |
| `--positive` | `#237A3B` | Income, gains |
| `--negative` | `#B3372A` | Spend, losses, over budget |
| `--warning` | `#835600` | Approaching limit |
| `--info` | `#2466C6` | Neutral emphasis, focus ring |

### 5.2 Dark

| Token | Hex | Token | Hex |
|---|---|---|---|
| `--canvas` | `#111110` | `--text` | `#F2F1ED` |
| `--surface` | `#1A1A19` | `--text-2` | `#A8A69D` |
| `--surface-2` | `#232320` | `--text-3` | `#77756D` |
| `--sunken` | `#0C0C0B` | `--brand` | `#4FB394` |
| `--border` | `#2B2B28` | `--brand-hover` | `#6AC5A9` |
| `--border-strong` | `#3D3D38` | `--brand-subtle` | `#14251F` |
| `--on-brand` | `#0C1A15` | `--brand-border` | `#234438` |
| `--positive` | `#4FC49B` | `--negative` | `#F0846B` |
| `--warning` | `#E0A94A` | `--info` | `#3987E5` |

### 5.3 Status (fixed in both themes — never themed, never reused as a series color)

| Role | Hex | Used for |
|---|---|---|
| good | `#0CA30C` | Connection fresh, budget on track |
| warning | `#FAB219` | Stale sync, budget ≥80% |
| serious | `#EC835A` | Due within 3 days, budget ≥100% |
| critical | `#D03B3B` | Connection broken, payment overdue |

Status colors **always ship with an icon and a text label**. On the light surface `warning` and `serious` fall below 3:1 — the icon+label pairing is the mitigation, not an optional nicety.

### 5.4 Money color rules
- `--positive` / `--negative` apply to **amounts and deltas only** — never to a chart series, never to a whole row's background.
- A negative amount is written `−$412.90` (true minus sign, U+2212) *and* colored. Screenshots get printed in grayscale; the sign has to survive.
- Neutral amounts (transfers, $0) use `--text`, not a color.

---

## 6. Layout, shape, elevation

- **Grid:** 12 columns, 24px gutter, page padding 32 (desktop) / 16 (mobile). Content max-width 1280px, centered. Every in-app page, Settings and Changelog included, uses the `ui-page` frame (globals.css) for that width and padding; a page never sets its own `max-w`. Long text inside caps itself (`max-w-[60ch]`).
- **App shell:** fixed 240px left nav (collapses to 64px icon rail < 1200px, drawer < 900px), 64px top bar with month picker + global search + sync status.
- **Spacing scale (px):** 4, 8, 12, 16, 24, 32, 48, 64, 96. Nothing off-scale.
- **Radii:** 8 (buttons, inputs, chips) · 12 (cards) · 16 (panels, modals) · 999 (pills, avatars), as `rounded-control` / `rounded-card` / `rounded-panel` / `rounded-full`. Two fixed small radii Pop doesn't restyle: `rounded-badge` 6 (status chips, tags) and `rounded-tile` 10 (32–44px icon and logo tiles). Only marks under 6px (swatches, checkboxes, thin bars) take a literal radius.
- **Type steps in UI text:** 15 (body), 13.5 (small/secondary), 12.5 (mono), 12 (chips, meta, axis). No 11, 13, 14 or 14.5 in arbitrary `text-[…]` values.
- **Borders:** 1px `--border` everywhere; `--border-strong` only for focus and inputs.
- **Elevation** — hairlines first, shadow second:
  - `rest`: border only.
  - `raised`: `0 1px 2px rgba(26,25,23,.06)`.
  - `overlay` (menus, popovers): `0 12px 32px -8px rgba(26,25,23,.16), 0 2px 6px rgba(26,25,23,.05)` + border. The 2px contact layer keeps white menus from floating vaguely over white cards.
  - Dark mode: drop the shadow, raise `--surface-2` one step instead.
- **Focus:** 2px `--info` ring at 2px offset, on every interactive element, always visible on keyboard.

---

## 7. Charts & data visualization

### 7.1 Series palette (validated — do not substitute)

| Slot | Hue | Light | Dark |
|---|---|---|---|
| 1 | aqua | `#1baf7a` | `#199e70` |
| 2 | orange | `#eb6834` | `#d95926` |
| 3 | blue | `#2a78d6` | `#3987e5` |
| 4 | yellow | `#eda100` | `#c98500` |
| 5 | magenta | `#e87ba4` | `#d55181` |
| 6 | green | `#008300` | `#008300` |
| 7 | violet | `#4a3aa7` | `#9085e9` |
| 8 | red | `#e34948` | `#e66767` |

This exact **order** is the colorblind-safety mechanism, not a preference. It was validated against light surface `#FCFCFB` (light v2 moved it to `#FFFFFF`, under 1 ΔE away, so it still holds) and dark surface `#1A1A19`: worst adjacent-pair CVD separation ΔE 9.2 light / 9.4 dark (target ≥8), worst normal-vision separation 19.6 light / 19.3 dark (floor ≥15). Re-ordering or swapping a hex invalidates that — re-run the validator if you must.

**Rules**
- Assign slots in fixed order and **never cycle**. A 9th category becomes "Other".
- **Color follows the entity**: filtering out a series must not repaint the survivors. Bind color to category id, not to rank.
- Forms where every series touches every other (scatter, bubble) are capped at the **first 3 slots**; past that, facet into small multiples.
- Light-mode slots 1, 4, and 5 sit below 3:1 against the surface — those charts must carry **direct labels or a table view** (the "relief rule").
- **Sequential** (heatmaps, calendar intensity): one blue hue, light→dark — `#cde2fb #9ec5f4 #6da7ec #3987e5 #256abf #184f95 #0d366b`. On the light surface start no lighter than `#86b6ef` for discrete/ordinal marks.
- **Diverging** (over/under budget, gain/loss maps): blue ↔ red through a gray midpoint (`#F0EFEC` light, `#383835` dark). Never a hue at the midpoint.

### 7.2 Which chart for which job

| Question | Form | Not this |
|---|---|---|
| Net worth over time | Single 2px line + 8% area fill, dot on hover | Bars |
| Cash flow by month | Diverging bars from a zero baseline (income up, spend down) | Stacked bars, dual axis |
| Spend by category | Ranked **horizontal** bars, value direct-labeled | Donut, pie |
| Portfolio allocation | One stacked horizontal bar, 2px gaps, labeled legend | Pie with 11 slices |
| Budget progress | Meter bar with a projection marker | Gauge/speedometer |
| A single headline figure | Stat tile — serif number + label + delta chip | A one-bar chart |
| Portfolio performance | Line, indexed to 100 at range start | Dual-axis vs. a benchmark |

**Hard bans:** dual y-axes (ever), 3D, pie charts with more than 5 slices, truncated y-axes on bar charts, rainbow sequential ramps, values printed on every point.

### 7.3 Mark and anatomy specs
- Lines 2px; markers ≥8px; bar ends rounded 4px on the data end only, anchored square to the baseline.
- 2px surface-colored gap between stacked segments and between adjacent bars; a 2px surface ring on overlapping marks.
- Grid: horizontal only, 1px `--border`, no vertical grid. Axis text `--text-3`, 12px, no axis lines where the grid already implies them.
- Direct-label the top 3 values; leave the rest to hover.
- **Legend is mandatory for ≥2 series** (a single-series chart needs none — the title names it). ≤4 series are also direct-labeled.
- Legend and value text wear `--text` / `--text-2` — never the series color. The swatch beside them carries identity.

### 7.4 Interaction
- Line/area: crosshair + a tooltip listing every series at that x, sorted by value, with the hovered one bolded.
- Bar/dot/cell: per-mark tooltip; hit target larger than the mark.
- Filters (date range, accounts, categories) live in one row above the chart group and apply to all charts on the screen.
- Every chart has a **"View as table"** toggle — this is the accessibility fallback and the relief-rule mitigation at once.

### 7.5 Stat tile
```
┌──────────────────────────────┐
│ Spent this month        ⌄    │  label 13.5, --text-2
│ $2,140.55                    │  Instrument Serif 40, tabular
│ ▲ 12% vs last month          │  chip: arrow + % + label, small
│ 68% of $3,150 budget         │  small, --text-2
└──────────────────────────────┘
```
The delta chip uses `--positive`/`--negative` *and* an arrow glyph *and* a comparison label. Entire tile is a link to the filtered transaction list.

---

## 8. Components

**Buttons** — height 36 (sm 30, lg 44), radius 8, 15px/500, 12px horizontal padding + 8px icon gap.
- *Primary*: `--brand` bg, `--on-brand` text, hover `--brand-hover`.
- *Secondary*: `--surface` bg, `--border-strong` border, `--text`.
- *Ghost*: transparent, hover `--sunken`.
- *Destructive*: `--negative` text on transparent; solid only inside a confirm dialog.
- Disabled: 40% opacity, no hover. Loading: inline 14px spinner, label persists, and the button keeps one size idle and busy (`Button` reserves the spinner's room whenever `loading` is passed; mobile uses `BusyIcon`'s fixed slot).
- Size by place: page-header actions (and anything beside them, like the month stepper) are md 36; buttons inside cards, rows, banners and dialogs' bodies are sm 30.

**Inputs** — height 36, radius 8, `--surface` bg, 1px `--border-strong`, 15px text, 12px label above in `--label`. Error: `--negative` border + message with an icon. Amount inputs are right-aligned, mono-adjacent tabular, with the currency symbol as a prefix affix in `--text-3`.

**Category pill** — radius 999, 24px tall, 8px dot in the category's series color + name, `--surface-2` bg, `--border`. Editable inline: click → combobox with search and a "create category" row.

**Badge / status chip** — radius 6, 20px, 12px/500, icon + label. Colors from §5.3 only.

**Card / panel** — `--surface`, radius 12, 1px `--border`, 20px padding, header row: `h3` title left + optional action right + optional "Updated 2h ago" in `small`/`--text-3`.

**Table** — header row `--sunken`, 13.5px sentence-case labels (`ui-label`), sticky. Body rows 44px, 1px bottom hairline, hover `--surface-2`, selected `--brand-subtle`. Numeric columns right-aligned and tabular. Merchant cell: 20px logo (fallback: initial on a `--sunken` circle) + name + secondary line. Zebra striping is **not** used — hairlines only.

**Meter bar** (budget/utilization) — 8px tall, radius 999, track `--sunken`, fill in the category series color, over-budget portion in `--negative`, dashed 2px `--text-3` projection marker, label above (`Spent $X of $Y`) and remaining right-aligned.

**Side panel** — 420px, slides from the right, overlay shadow, ESC + click-outside to close, focus trapped, over `--scrim` like Modal. Built like a dialog that slides in: `DialogHeader` (no tile), scrolling body, sticky footer with Cancel then the primary on the right (`FormPanel`). Locked while submitting; a failure shows above the actions with an icon (`DialogNote`), and success closes the panel with a toast naming what was added. Autosave uses the shared `SaveStatus` chip.

**Modal** — 480/640px, radius 16, centered, over `--scrim` (light `rgba(26,25,23,.34)`, dark `rgba(0,0,0,.62)`) with a 2px backdrop blur. Built from `components/ui/Dialog.tsx`: header (40px tone tile, 18/600 title, 13.5 subtitle, close button only while dismissible), body (24px padding, 16 gap), footer (hairline above, actions right, primary last). Running work makes it non-dismissible (no close, Esc and scrim ignored). Failures show inline in the dialog, never `window.alert`; simple confirms use `useConfirmAction`. Plaid Link renders in its own iframe modal — don't restyle it; just center it and dim behind.

**Progress (tally loader)** — the brand mark writing itself (`TallyLoader`, components/Logo.tsx), 2.4s loop, in a dialog's 40px header tile only; warning-toned at 3.2s after 20s. Below ~24px it reads as two bars, so buttons keep the 14px spinner. Used by `SyncDialog` (connect/reconnect: syncing → slow → success | partial | failed).

**Empty states** — one line of what's missing, one primary action, no idle motion. e.g. "No transactions in this range." → *Change dates*.

**Skeletons** — shape-matched blocks in `--sunken` with a 1.2s shimmer. Never a centered spinner on a full page.

**Toasts** — bottom-right, 4s, icon + message + optional undo. Sync completion is a toast; sync failure is a persistent banner. One `Toaster` for the whole app: `showToast(message, tone, action?)`; a toast with an action (Undo) holds 6s. Inline failures use `InlineError` (icon + text), never bare red text.

---

## 9. Formatting rules

| Thing | Rule | Example |
|---|---|---|
| Currency | Symbol + grouped + 2 decimals | `$1,284.30` |
| Negative | True minus sign, colored | `−$412.90` |
| Abbreviated | Tiles and axes only, 2 sig decimals | `$1.28M`, `$42.1K` |
| Percent | 1 decimal under 10%, else 0 | `4.2%`, `68%` |
| Date (table) | `MMM D` same year, else `MMM D, YYYY` | `Aug 14` |
| Date (detail) | `EEE, MMM D, YYYY` | `Thu, Aug 14, 2026` |
| Relative | Under 7 days, then absolute | `2h ago`, `Yesterday` |
| Account | Name + masked digits in mono | `Chase Sapphire ····4021` |
| Ticker | Mono, uppercase | `VTSAX` |
| Pending | "pending" in `text-3` beside the merchant | |
| Unknown | Em dash, never `0` or `N/A` | `—` |

---

## 10. Screen specs

1. **Overview** — Row 1: hero net-worth card (serif `display-xl`, delta chip, 12-month sparkline) spanning 8 cols + "Connections" health card, 4 cols. Row 2: four stat tiles. Row 3: "Budget this month" (7 cols, meter list) + "Where it went" (5 cols, ranked horizontal bars). Row 4: "Recent activity" (full width, 6 rows + "View all"). Since web 2.12.0 bills and card due dates live on Forecast, reached from the Safe to spend card, not in an Overview "Upcoming" card.
2. **Transactions** — row wording from `@tally/core/transactionView` (shared with mobile). Filter bar, a "To review · N" chip (`?review=1`) and a "Review N" button that opens the review queue in the side panel (one transaction at a time, Enter confirms the first suggestion, 1–3 pick, o for the full list, s skips, optional merchant rule). Rows sit under sticky day headers with the day's net (transfers and excluded rows left out), show one status mark, a category chip that opens an inline picker, the category source ("by rule / by you / by Tally"), and the amount (struck through when excluded). Checking rows raises a bulk bar (set category, mark reviewed, exclude). Keyboard: `j/k` move, `x` select, `c` category, `e` reviewed, Enter opens the detail panel, `/` search, Esc clears. Still paginated 50 per page (not yet virtualized). Detail panel (`?tx=<id>`, j/k to move): category first (who set it, up to 3 suggestions, the merchant rule), "How it counts" (Counts in spend / Excluded, Split and Spread as second views), note and tags, folded Details; every change saves on its own with an Undo toast, and only Split, which must add up first, has a Save. Rules in `describeTransactionDetail`.
3. **Accounts & Connections** — every connection's health comes from `@tally/core/connectionState` (shared with mobile): a level (quiet / info / act soon / blocked), a status line, at most one notice and one action. The page is a summary band (net worth, assets, debts, a connection-health meter), then a "Needs you" panel listing each connection that needs a tap with its reason and fix, then cards sorted by urgency in a two-up grid. Cards side by side always share the taller one's height (grid `items-stretch`, card as a flex column, footer `mt-auto`); 4 rows show, then "+N more". Action buttons take their state's color (coral blocked, amber act soon), never brand green; Remove is the neutral exception. Blocked cards collapse to a dimmed "as of" total. Clicking a card opens its side panel (`?bank=<itemId>`): status with exact times, actions, and the last 10 `sync_runs`. The sidebar's Accounts item shows a coral/amber count when any connection needs you.
4. **Budgets** — rules in `@tally/core/budgetView` (shared with mobile). Left column: rows grouped by parent category, each bar in the budget's own series color with a pace tick (where an even pace would be today), amber 80% to <100%, category color when exactly met, red for the overage only; label "$X left / $X over / Spent in full / Paid", note "On pace for $X" or "A bit ahead of pace"; a "Not budgeted" row for uncovered spend. Right column: left to spend with a per-day allowance (or the past month's under/over), and up to three "Worth a look" nudges. Empty month: "Copy <last month>" and "Use 3-month averages" (POST /api/budgets/setup). Clicking a budget opens its side panel: 6-month history with average, amount, plain toggles (roll over, fixed), See transactions, Remove with undo.
5. **Investments** — shared logic in `@tally/core/investments`. Row 1: chart hero (2/3) with portfolio value, "+$X growth · +$Y added · <range>", a value line + area with money-in as a dashed step line under it, and a 1M/3M/YTD/1Y/All switch (ranges longer than the history are disabled); beside it "Money in vs. growth" (Invested + Growth, which always sum to value) and Allocation (Type / Account / Holding). Then one holdings table rolled up across accounts (Holding, Accounts, Quantity, Price, Value, Gain, Weight), sortable and filterable by account; then Activity in plain verbs (`describeInvestmentTxn`: only income green, only fees coral, trades unsigned) with type filters and this year's income/contributions. Clicking a holding opens its side panel (`?holding=<securityId>`). Holdings from a connection that needs attention are marked "as of", with the connection's own notice and fix from `connectionState`. History comes from daily `holdings` snapshots (`portfolioHistory`).
6. **Credit cards** — rules in `@tally/core/cardView` (shared with mobile, Forecast and Safe to spend). Flat by design: three figures on the canvas (You owe, Next payment amber within 3 days / coral overdue / "All paid" green, Credit used), then one table of cards sorted overdue → due soon → due → no statement → paid, each with a brand tile (bank color + logo on white + Visa/Mastercard/Amex mark from `cardNetwork`, each with a fallback), balance with a thin bar and tick at 30%, statement, paid since, status. "Paid since" is the larger of payments found in the card's transactions since the statement closed (`isCardPayment`) and the bank's last-payment record, so a paid statement reads "✓ Paid in full" the day its payment syncs. A row opens the side panel (`?card=`): the cycle (closed, paid, due), statement balance / paid so far / left to avoid interest / minimum, charges since the statement, APRs, name and limit. Balances are never coral; a broken connection dims the row and links to Accounts.
7. **Subscriptions & recurring** — table with merchant, cadence, average amount, next predicted date, status; header totals for monthly and annualized spend.
- **Early retirement** (the second tab of Goals, `/goals?view=retirement`; `/fire` redirects there) — `components/fire/FirePlanner.tsx`, math in `@tally/core/fireMath`, inputs from `lib/fire.ts` (shared with the monthly recap). Left two thirds: the answer ("You could retire at 51 in 2045" / "Not reachable" with a "to retire at 55, save $X" fix / "You've reached your number"), then a projection chart (one solid line at the return after inflation, a ±1% band, a labeled target line, the crossing called out with age and year, age on the x-axis), then What if (years per lever change) and Milestones. Right column, sticky: levers (monthly saving, yearly spending, market return, inflation, withdrawal rate; slider plus typed value; "Use actual" when overridden), autosaved with a debounce, and "Choose accounts" for what counts as invested today (converted to CAD).
8. **Settings** — Connections, Categories, Rules (list + editor with live preview count), Notifications, Export, Danger zone (delete item, wipe data).

**Mobile (390):** bottom tab bar (Overview / Transactions / Budgets / Accounts). Tables become card lists — merchant + category on the left, amount on the right. Quick-categorize is a bottom sheet. Charts keep the same forms, shortened to 6 data points where needed; never turn a chart into a pie because it's narrow.

---

## 11. Motion

| Element | Duration | Easing |
|---|---|---|
| Hover / color | 120ms | `ease-out` |
| Panel / sheet | 220ms | `cubic-bezier(.32,.72,0,1)` |
| Modal | 180ms fade + 2% scale in, 120ms fade out | `ease-out` / `ease-in` |
| Chart draw-in | 400ms, once per mount, no stagger on re-filter | `ease-out` |
| Number change | None: a figure is right from the first frame | |

Respect `prefers-reduced-motion: reduce` — replace movement with an instant state change; charts render final-state.

---

## 12. Accessibility

- Body text ≥ 4.5:1, large text and UI borders ≥ 3:1 in both themes.
- Meaning never carried by color alone (sign, icon, label, or pattern always accompanies it).
- Every chart has a table view; charts carry `role="img"` with a summarizing `aria-label`, and the underlying data is reachable without hover.
- Full keyboard operation, visible focus, logical tab order, focus trapped in overlays and restored on close.
- Tables use real `<table>` semantics with `<th scope>`; sortable headers announce direction.
- Touch targets ≥ 44px on mobile.
- Text at 200% zoom must not clip; layouts reflow at 320px width.

---

## 13. Iconography & imagery

- **Lucide**, 20px default (16px inline), 1.75px stroke, `--text-2` unless carrying status.
- Institution logos come from Plaid (`logo` base64 / `logo_url`), rendered 20px in a circle with a hairline; fall back to the institution's `primary_color` behind its initial.
- Merchant logos from `transactions.logo_url`; same fallback treatment.
- No stock photography, no 3D illustration, no confetti.

---

## 14. Token block (paste into the app)

```css
:root {
  color-scheme: light;
  --canvas:#F1F0EC; --surface:#FFFFFF; --surface-2:#F8F8F5; --sunken:#ECEBE6;
  --border:#E3E1DB; --border-strong:#8A877E;
  --text:#1A1917; --text-2:#4D4B45; --text-3:#65635C;
  --brand:#14513F; --brand-hover:#0E3E30; --brand-subtle:#D0E3D9;
  --brand-border:#A9C8B9; --on-brand:#FFFFFF;
  --positive:#237A3B; --negative:#B3372A; --warning:#835600; --info:#2466C6;
  --status-good:#0CA30C; --status-warning:#FAB219;
  --status-serious:#EC835A; --status-critical:#D03B3B;
  --series-1:#1baf7a; --series-2:#eb6834; --series-3:#2a78d6; --series-4:#eda100;
  --series-5:#e87ba4; --series-6:#008300; --series-7:#4a3aa7; --series-8:#e34948;
  --radius-control:8px; --radius-card:12px; --radius-panel:16px;
  --radius-badge:6px; --radius-tile:10px;
  --shadow-raised:0 1px 2px rgba(26,25,23,.06);
  --shadow-overlay:0 12px 32px -8px rgba(26,25,23,.16), 0 2px 6px rgba(26,25,23,.05);
  --font-ui:"Inter",ui-sans-serif,system-ui,sans-serif;
  --font-display:"Instrument Serif",Georgia,serif;
  --font-mono:"JetBrains Mono",ui-monospace,monospace;
}
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme="light"])) {
    color-scheme: dark;
    --canvas:#111110; --surface:#1A1A19; --surface-2:#232320; --sunken:#0C0C0B;
    --border:#2B2B28; --border-strong:#3D3D38;
    --text:#F2F1ED; --text-2:#A8A69D; --text-3:#77756D;
    --brand:#4FB394; --brand-hover:#6AC5A9; --brand-subtle:#14251F;
    --brand-border:#234438; --on-brand:#0C1A15;
    --positive:#4FC49B; --negative:#F0846B; --warning:#E0A94A; --info:#3987E5;
    --series-1:#199e70; --series-2:#d95926; --series-3:#3987e5; --series-4:#c98500;
    --series-5:#d55181; --series-6:#008300; --series-7:#9085e9; --series-8:#e66767;
    --shadow-raised:none;
    --shadow-overlay:0 12px 32px -8px rgba(0,0,0,.6);
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --canvas:#111110; --surface:#1A1A19; --surface-2:#232320; --sunken:#0C0C0B;
  --border:#2B2B28; --border-strong:#3D3D38;
  --text:#F2F1ED; --text-2:#A8A69D; --text-3:#77756D;
  --brand:#4FB394; --brand-hover:#6AC5A9; --brand-subtle:#14251F;
  --brand-border:#234438; --on-brand:#0C1A15;
  --positive:#4FC49B; --negative:#F0846B; --warning:#E0A94A; --info:#3987E5;
  --series-1:#199e70; --series-2:#d95926; --series-3:#3987e5; --series-4:#c98500;
  --series-5:#d55181; --series-6:#008300; --series-7:#9085e9; --series-8:#e66767;
  --shadow-raised:none;
  --shadow-overlay:0 12px 32px -8px rgba(0,0,0,.6);
}

body { background: var(--canvas); color: var(--text); font-family: var(--font-ui); }
.tabular { font-variant-numeric: tabular-nums; }
```

---

## 15. Do not

- Do not use the brand green as a chart series color, or a series color as a status color.
- Do not build a dual-axis chart, a gauge, or a pie with more than 5 slices.
- Do not print a value on every data point.
- Do not show an aggregate without a drill-down and a freshness stamp.
- Do not communicate over/under budget with color alone.
- Do not invert light mode to make dark mode.
- Do not use non-tabular figures anywhere a number can change.
- Do not add gradients, glassmorphism, or an accent color that isn't in §5.
