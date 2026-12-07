# Design System: Kalupi

**Approved shipping design:** Prototype B, Overview refined.

This document is the canonical design reference for Kalupi. Prototype B is its interactive reference for the future implementation on `main`. Run `npm run prototype` and open http://127.0.0.1:4173/ to review it. The [prototype source](src/app/(app)/dashboard-prototype/) uses sample data.

## Approved design for the next implementation

| Screen | What to carry forward |
| --- | --- |
| Dashboard | Quick Add with preset icons and an Edit presets picker. Total balance links to Accounts through the account count below the amount. It precedes Safe to spend on mobile. Safe to spend shows a money icon inside the dial and the budget usage percentage below it. Cash flow groups Money in and Money out in one compact card with selectable weekly bars. Bills, recent transactions, trackers, and accounts follow in customizable sections with drag handles, keyboard-accessible move buttons, and visibility checkboxes. |
| Accounts | Group accounts by type in cards with compact provider marks and right-aligned tabular balances. Show a subtotal for groups with multiple accounts. Each row opens the account’s filtered transactions and shows a visible focus state. |
| Transactions | Keep search and filters easy to reach. Use signed amounts and matching icon color for income and expenses, with labels as an additional cue. |
| Bills | Use the clearer due dates, statuses, and row actions from B. |
| Trackers | Show savings progress and put contribution and payback actions on their corresponding cards. |
| Appearance | Keep Light, Dark, and System controls separate from the palette choices. |

The dashboard Accounts panel gives each account a compact card with a lightly tinted surface. Keep the provider mark, account name, and type on the left and the tabular balance right-aligned. Use two columns when the panel has room and one on narrower layouts. Each card opens the account’s filtered transactions and has a chevron and visible keyboard focus. Keep View accounts in the panel header.

Retain the existing app shell, including the mobile bar with Dashboard, Transactions, the centered ₱ Add Entry action, Trackers, and History. Preserve its Quick Add hover and press feedback, dialog transitions, expense-save row highlight, and value-driven dial and tracker progress animations. Honor reduced motion with visible state feedback. The [prototype styles](src/app/(app)/dashboard-prototype/prototype.css) and [interactions](src/app/(app)/dashboard-prototype/prototype.js) define the reference behavior.

Implement through Kalupi’s shared components and real data flows. Preserve the app’s financial calculations, persistence, offline sync, and existing user data.

### Shipped workflows to carry forward

Prototype B covers the dashboard, account browsing, activity, bills, trackers, and appearance. Use it for visual direction and use the shipped app as the reference for the full workflows and their states. Keep every shipped destination reachable when updating the app shell.

| Area | Behavior to carry forward |
| --- | --- |
| Dashboard and budgets | Keep the optional settle-up adjustment, net this month, after-bills amount, prior-month comparisons, and no-spend streak accessible. Keep budget setup, category limits and progress, and over-budget states. |
| Accounts and activity | Keep account creation with opening balances, rename, archive, and restore alongside the grouped account list. Keep transaction month navigation, search, type and category filters, and edit and delete. Account links use the existing transaction filter by account ID. |
| Add entry and presets | Keep income, expenses, transfers, screenshot scanning, and the existing form fields and validation. Carry over real Quick Add presets and their create, edit, archive, and restore flows. |
| Bills and trackers | Keep recurring bill creation, editing, ending and restoring, and recording payments. Keep savings and shared trackers, withdrawals and entry edits, invitations and membership controls, and archive and restore. |
| History, settings, and access | Keep past-month reports, budget edits for past months, CSV import, category management, profile, notifications, legal links, and account deletion. Keep login, signup, password recovery, invite acceptance, and first-run setup. |
| Offline and sync | Keep offline entry and pending changes, sync status, and updates after reconnecting. Keep loading, empty, validation, and error states on the refreshed screens. |

Start with the dashboard and account cards on the existing routes. Compare displayed amounts against the current dashboard with the same data, including unpaid bills and the settle-up toggle. Verify account management and filtered activity after the account card update. Before changing Add entry or the app shell, verify the shipped entry flows and check that every existing destination is still reachable on desktop and mobile.

## Shipped baseline

The sections below describe Kalupi 1.0.5 at release commit `db3cbc8`. Where the approved design updates a layout or interaction, use Prototype B for the future implementation. Update these baseline sections as the design ships.


## 1. Visual Theme & Atmosphere

Kalupi is a personal finance app for everyday spending, saving, and shared expenses. Its light theme pairs lavender paper with white cards and deep violet ink. Its dark theme keeps the violet character with near-black lavender surfaces and pale text. The app defaults to the device theme and offers a light/dark toggle.

Keep routine tasks compact and easy to scan. Use the brand’s geometric lettering at page entrances, then let amounts, labels, and actions carry the screen. Define most surfaces with a fine outline and a small change in background tone. Reserve visual emphasis for the current action, financial status, or information that needs attention.

## 2. Color Palette & Roles

The hex values below are the reference swatches from the source. Use the semantic CSS variables in [globals.css](src/app/globals.css) for the runtime OKLCH values and theme switching.

| Role | Light | Dark | Use |
| --- | --- | --- | --- |
| Canvas | Lavender Paper (#F8F7FE) | Midnight Violet (#12101F) | App background |
| Foreground | Deep Violet Ink (#1C1838) | Pale Lilac (#F1EFFA) | Primary text and values |
| Card and popover | Porcelain White (#FFFFFF) | Violet Slate (#1B1830) | Cards, menus, and dialogs |
| Primary | Iris Violet (#5A4FB8) | Bright Iris (#8A7FF0) | Primary actions, active navigation accents, and budget progress |
| Muted surface | Lavender Mist (#EFEDF9) | Deep Lilac (#252140) | Secondary fills, selected backgrounds, and chart tracks |
| Muted text | Dusty Violet (#5F5A7A) | Soft Lilac Gray (#A8A3C4) | Labels and supporting details |
| Border | Lavender Outline (#E4E1F3) | Violet Outline (#2D2947) | Dividers and fine outlines |
| Focus and brand lavender | Soft Iris (#9B90DC) | Soft Iris (#9B90DC) | Focus ring and brand accent |
| Income | Leaf Green (#2E7D32) | Spring Green (#6EC97A) | Money received and positive amounts |
| Expense and destructive | Brick Red (#C0402B) | Warm Coral (#EF7A5E) | Spending, negative amounts, and destructive actions |
| Mint | Fresh Mint (#ADFBCB) | Deep Moss (#1D2E22) | Positive status badge backgrounds |

Use signed amounts and visible labels alongside financial colors. Keep category icon colors on the existing category tokens so a category remains recognizable across screens and themes.

## 3. Typography Rules

- **Inter** is the everyday typeface. Use it for body copy, navigation, card headers, forms, labels, and figures. Shared body and control text commonly sits at 14 px. Use medium or semibold weight for labels and actions.
- **Architype Aubette W90** is the geometric display face. Shared page headers use it at 24 px, uppercase, with wide tracking. History month headings and the setup title use the same treatment. Use Inter for longer text and currency values.
- **Financial figures** use tabular numerals. The dashboard balance uses bold 24 px type on mobile and 30 px from the medium breakpoint. Format currency with Kalupi’s Philippine peso formatter and use the signed formatter for inflows and outflows.

Font setup lives in [the root layout](src/app/layout.tsx). Reuse the [shared page header](src/components/page-header.tsx) and [money formatter](src/lib/money.ts).

## 4. Component Stylings

- **Buttons.** Use the shared Button with gently rounded corners and medium-weight Inter. The default button is 32 px tall. Filled iris marks the primary action. Use outline, secondary, ghost, and link variants for supporting actions, and the destructive variant for destructive actions. Keep visible focus and disabled states. Use Lucide icons with accessible names on icon-only buttons.
- **Cards.** Use the shared Card for financial summaries and grouped content. The base radius is 12 px. Cards use the larger radius of about 17 px, a fine foreground ring, and 16 px default inset or 12 px for compact cards. Place supporting text in muted ink. Use the card header and action slots to align section titles and links.
- **Forms and overlays.** Use labeled shared fields, inputs, and selects with a thin outline, lavender focus ring, and destructive styling for invalid states. Use the shared Dialog or Alert Dialog for focused interactions and confirmations. Match existing quick fades and scale transitions. Keep field labels and error text visible.
- **Financial summaries.** Keep the amount larger than its label. The Available balance card shows account count, net this month, after-bills balance when relevant, and the optional settle-ups switch. Money In and Money Out pair monthly totals with daily bar charts and comparisons through the same day of the prior month. The budget dial pairs its arc and needle with numeric values and status. Keep the labels and figures readable independently of the graphs. Offer a budget setup action when no limit exists.
- **Lists and feedback.** Use compact transaction rows with category icons, supporting account or date text, and aligned signed amounts. Reuse skeletons, inline errors, and top-centered toasts. Keep sync status visible in the shell.

Use [shared UI components](src/components/ui) and [dashboard charts](src/components/finance/month-stats.tsx) as the implementation references.

## 5. Layout Principles

- **App shell.** Start with one content column on small screens, 16 px side gutters, a compact top bar, and fixed bottom navigation with a centered Add Entry action. Preserve the bottom safe-area inset and enough content padding for the last row to clear the nav.
- **Desktop.** From the medium breakpoint (768 px), use a 240 px sticky sidebar and 32 px content gutters. Center the content in a column capped at 72 rem. Keep active navigation visible and use shared logo, sync, theme, and account controls.
- **Dashboard.** Put Quick Add before the summary. On phones, give Total balance and Safe to spend the full width, followed by the combined Cash flow card. At the extra-large breakpoint (1280 px), the four cards share a row. Put upcoming bills immediately below the summary. Recent transactions and trackers stack on narrower screens and sit side by side when space allows.
- **Rhythm.** Align card edges and use consistent gaps within related groups. Save wider spacing for separate sections. Keep the primary amount or next action visible before supporting details.

See [the app shell](src/app/(app)/layout.tsx), [navigation](src/components/app-shell/nav.tsx), and [dashboard](src/app/(app)/page.tsx).
