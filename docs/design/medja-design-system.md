# Medja design system

Owner: Dex. Applies to **medja-app** (Next.js web/PWA) and **medja-native** (Expo iOS/Android).
Reference implementation: the native Home, Jobs and Money tabs (Oct 2026).

## Who and where

Owners and supervisors of Nigerian cleaning companies, on a phone between jobs, often outdoors in bright light, on patchy mobile data. Cleaners on budget Android phones. Accountants on a laptop at month end. So:

- **Phone first, readable in daylight.** High contrast, large type for money and times, nothing important in low-contrast grey.
- **One clear next action per screen.** The thing to do is the most obvious thing on screen.
- **Money is the hero.** What's owed leads, and naira amounts are always tabular and never wrap.
- **Calm, trustworthy, familiar.** Product register: Linear/Stripe-grade restraint, not decoration. Familiar platform patterns over novelty.

## Tokens

### Colour (light; Restrained strategy: neutrals plus one blue accent)

| Token | Hex | Use |
|---|---|---|
| `primary` | #2563EB | Primary actions, links, selected state, tint |
| `primaryDark` | #1D4ED8 | Pressed / hover on primary |
| `primarySoft` | #EFF6FF | Selected backgrounds, secondary button fill |
| `ink` | #0F172A | Body and headings |
| `muted` | #64748B | Secondary text (≥4.5:1 on white and bg) |
| `line` | #E2E8F0 | Borders, separators |
| `bg` | #F8FAFC | Screen background |
| `card` | #FFFFFF | Surfaces (lists, panels) |
| `mutedBg` | #F1F5F9 | Pressed rows, skeletons, inputs on cards |
| `accent` (success) | #047857 | Paid, done, vetted, collected (5.5:1) |
| `amber` (warning) | #B45309 | Outstanding, in progress, pending (5.0:1) |
| `danger` | #DC2626 | Overdue, balance due, destructive |
| `violet` | #7C3AED | Commercial job type only |

The `*Soft` tints (`accentSoft` #ECFDF5, `amberSoft` #FFFBEB, `dangerSoft` #FEF2F2) are backgrounds only. Text on them uses the strong token (all ≥4.5:1). White text only on `primary`/`danger`, never on `accent` (3.8:1, fails).

Status colours come from one map (`badgeStyle`/`statusColor`). Never hand-pick a status colour in a screen.

### Type (one family: system SF/Roboto on native, Inter-class sans on web)

| Role | Size / weight | Where |
|---|---|---|
| Large title | 30 / 800, tracking −0.4 | Top-level tab or page title |
| Title | 22 / 800 | Detail page title, divider headings |
| Section | 17 / 800 | Section labels above groups |
| Headline | 16 / 700 | Row primary text, card titles |
| Body | 16 / 400 | Paragraphs, inputs |
| Callout | 15 / 700 | Buttons, amounts in rows |
| Subhead | 13 / 600 | Field labels, panel labels, meta |
| Caption | 12 / 700 | Status text only |
| Hero figure | 34 / 800 tabular | Outstanding, one per screen |

13 is the floor for anything users read, and 12 is allowed only for one-word status text. Money is always `tabular-nums`, single line, shrinking to fit rather than wrapping.

### Space, shape, depth

- **Spacing:** 4-pt grid: 4, 6, 8, 12, 16, 20, 28, 32. Screen gutter 16. Between sections 20–28.
- **Radius:** 16 for surfaces (lists, panels, empty states), 22 (pill) for primary buttons, 12 for inputs and secondary buttons, 999 for chips.
- **Borders:** 1px `line` on surfaces. Shadows only for floating things (toast, sheets, web dropdowns). No card shadows.
- **Touch targets:** ≥44×44 pt on native and ≥40px on web desktop (44 on touch).

## Components (same names on both platforms)

| Component | What it is |
|---|---|
| `ScreenHeader` | Large title plus at most one `PillButton` primary action. Tab and top-level pages only. |
| Navigation header | Detail and form screens use the platform header: native stack header with system back (swipe works), web sticky header with ← Back (aria-labelled). Titles name the thing ("Halogen HQ · 18 Oct", "INV-0029"), never "Job card". |
| `PillButton` | Primary action with an icon. One per screen. |
| `Button` | Variants `primary`, `secondary` (primarySoft fill), `outline`, `destructive`; `loading` and `disabled` states; full width in forms. |
| `GroupRow` | Inset grouped list row; consecutive rows join into one rounded block. The standard list. |
| `DetailRow` | Label / value row inside a group (key-value details, totals). |
| `SectionLabel` | Section title with optional right-side detail ("3 jobs · ₦310,000"). |
| `StatusText` + dot | Status as coloured text. Pills only where space demands (web tables). |
| `MoneyPanel` | Outstanding (tap opens receivables) plus a two-cell split. |
| `EmptyState` | Icon, title, one sentence that teaches, and a primary action. |
| `ErrorState` | What failed, and Retry. |
| `LoadingRows` | Skeleton rows matching the final layout. No blank screens, no false "No clients yet". |
| `TextField` | Label above (always visible), hint and error below; correct keyboard type. |
| `ChoiceChips` | Small fixed option sets (≤6): job type, client kind. Radio semantics, 44pt. |
| `SearchSelect` | Long lists (clients, staff, templates): search plus list, with a check on the selected item. |
| `Checkbox` | Row-sized checkbox with checkbox semantics. |
| Toast | Confirms a completed action ("Job booked"). Bottom, 2.4s, announced to screen readers. |
| `confirm()` | Native alert or web dialog before destructive or money-changing actions: complete job, mark paid, convert quote, run payroll, delete, sign out. |

## Patterns

- **Lists:** grouped by what matters (jobs by day, invoices by recency, receivables by age). Upcoming first, then "Earlier".
- **Forms:** New-thing forms open as sheets on native (Cancel / save). Fields are grouped by section with a sticky or bottom primary button labelled with the outcome ("Book job", "Create invoice"). Keyboard never covers the focused field. Validate inline and keep the user's input on error.
- **After an action:** toast, then return to where the user came from or show the updated state. Never silent.
- **States:** every data screen handles loading (skeleton), error (ErrorState with Retry), empty (EmptyState with action) and content.
- **Roles:** cleaners never see owner actions (invoice, pricing, payroll). Owner-only routes redirect.
- **Copy:** plain English for a busy owner. No developer notes, no "Phase 4", no emoji in UI copy. Naira formatted ₦1,250,000.

## Motion

150–250 ms, ease-out. State changes only: pressed feedback, toast fade, sheet rise, skeleton shimmer (static under Reduce Motion). No page-load choreography. Native uses system push and sheet transitions. Web respects `prefers-reduced-motion`.

## Accessibility

- Contrast ≥4.5:1 for text (≥3:1 at 18pt+). Visible focus ring on web (`focus-visible` 2px primary, offset 2).
- Every pressable has a role and label. Checkboxes and radios expose state.
- Dynamic Type and browser zoom: no fixed-height text containers, and money shrinks rather than clips.
- Images have meaningful alt ("Before photo, Halogen HQ").

## Navigation model

- **Owner, native:** tabs Home · Jobs · Money · More. More holds Staff, Clients, Quotes, Reports, Settings and Sign out. Everything else is pushed with a native header.
- **Owner, web:**
  - Desktop: sticky sidebar with icons (Home, Jobs, Money, Staff, Clients, Reports, Settings) and the company name plus account menu (Sign out) at the bottom.
  - Phone: bottom bar Home · Jobs · Money · Staff · More, where More holds Clients, Reports, Settings and Sign out.
  - Money sub-sections (Receivables, Quotes, Contracts, Expenses) use a segmented sub-nav.
- **Cleaner:** tabs My jobs · My pay · Profile with icons, the same visual language, and no owner actions.
