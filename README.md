# Aurelia — Private Wealth & Treasury OS

**Aurelia** is an interactive private wealth management and multi-currency treasury web application built with **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS 4**, and **Framer Motion**. It delivers a unified financial operating system featuring multi-currency accounts, zero-markup interbank FX execution, a 3D interactive virtual cards studio, live-simulated investments brokerage, editable budgets, high-yield savings vaults, and an auditable transactions ledger with CSV export.

> **Note:** Aurelia is a client-side financial application powered by realistic seeded data and browser `localStorage` persistence. All transfers, FX conversions, trades, card controls, and vault allocations execute immediately in local state with no external banking APIs or backend required.

---

## Table of Contents

- [Key Features](#key-features)
  - [1. Overview Dashboard](#1-overview-dashboard)
  - [2. Transfers & Interbank FX](#2-transfers--interbank-fx)
  - [3. Cards Studio](#3-cards-studio)
  - [4. Investments Portfolio](#4-investments-portfolio)
  - [5. Budgets & High-Yield Vaults](#5-budgets--high-yield-vaults)
  - [6. Transactions Ledger](#6-transactions-ledger)
  - [7. Global UX & Productivity Controls](#7-global-ux--productivity-controls)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Architecture & State Management](#architecture--state-management)
  - [Application Hierarchy](#application-hierarchy)
  - [FinanceContext API](#financecontext-api)
  - [Persistence & Simulated Live Market Feed](#persistence--simulated-live-market-feed)
  - [Multi-Currency & FX Engine](#multi-currency--fx-engine)
- [Data Models](#data-models)
- [Styling & Design System](#styling--design-system)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation & Local Development](#installation--local-development)
  - [Available Scripts](#available-scripts)
- [Keyboard Shortcuts & Demo Controls](#keyboard-shortcuts--demo-controls)
- [Next.js Configuration Notes](#nextjs-configuration-notes)

---

## Key Features

### 1. Overview Dashboard
*Component: `src/components/views/OverviewView.tsx`*

- **Consolidated Net Worth Hero**: Real-time USD net worth computed dynamically from all multi-currency wallets, investment holdings, and savings vaults, rendered with spring-animated numbers (`AnimatedNumber`) and segmented into **Cash**, **Invested**, and **Vaults** summaries.
- **Interactive Net Worth Chart (`NetWorthChart`)**: Custom smooth cubic-Bézier SVG area chart supporting 5 timeframes (`1W`, `1M`, `3M`, `1Y`, `ALL`). The final data point binds directly to live `totalNetWorthUsd`, so deposits, wires, and market moves immediately update the curve. Hovering scrubs along the timeline to display period inflows, outflows, and net delta.
- **Quick Action Bar**: One-click modal triggers for **Send Money**, **Add Funds**, **Convert FX**, and **New Card**.
- **Primary Card Widget**: Interactive 3D metallic card preview with monthly spending limit progress bar and one-click freeze/unfreeze controls.
- **Multi-Currency Treasury Wallets**: Cards for active currency accounts (`USD`, `EUR`, `GBP`, `JPY`, plus any dynamically opened currencies) showing APY badges, live balances, one-click IBAN/account number copying, and `+ Top up` shortcuts.
- **Recent Activity & Financial Snapshot**: Inline-searchable recent transactions feed (clicking any row opens the receipt drawer), an interactive `SpendingDonut` breakdown, and a top-3 High-Yield Vaults progress tracker.

### 2. Transfers & Interbank FX
*Component: `src/components/views/TransfersView.tsx`*

- **Instant Global Wire**: Select from verified beneficiaries (horizontal contact pills) or add new counterparties inline (`Add New Beneficiary` with name, bank, IBAN/handle, and currency). Choose any funded source wallet, enter an amount and memo, and execute instant zero-fee transfers that debit the wallet, record a ledger entry, update budget spend (when categorized), and refresh the beneficiary's last-sent status.
- **Multi-Currency FX Desk**: Real-time mid-market currency converter supporting **6 currencies** (`USD`, `EUR`, `GBP`, `JPY`, `CHF`, `CAD`) with a one-click pair-swap button. Converting into a currency without an existing wallet automatically provisions a new multi-currency wallet for that currency.
- **Scheduled & Recurring Payments**: View standing wires and automated treasury transfers (Weekly, Bi-weekly, Monthly) and toggle each schedule active or paused with immediate toast feedback.

### 3. Cards Studio
*Component: `src/components/views/CardsView.tsx` & `src/components/ui/InteractiveCard.tsx`*

- **3D Interactive Metallic Cards**: Hover for physics-driven 3D tilt (`useSpring` + `useTransform`) and radial metallic sheen; click to flip 180° to the back face to reveal and copy the 16-digit card number, expiry date, and CVV (automatically masked when Privacy Mode is enabled).
- **Card Issuance**: Issue new **Multi-Use Virtual** or **Single-Use Burner** cards in `USD`, `EUR`, or `GBP` with custom labels, monthly spend limits, and 4 metallic finishes (`Obsidian`, `Emerald`, `Champagne`, `Cobalt`).
- **Instant Freeze & Dynamic Spend Cap**: Freeze/unfreeze any card immediately (rendering a frosted glass overlay on the card face) and adjust its monthly spend cap via a live slider (`$500` – `$50,000` in `$500` increments).
- **Real-Time Security Controls**: Granular per-card toggle switches for:
  - Contactless & Apple Pay
  - Online & E-Commerce
  - International Spend
  - ATM Cash Withdrawals
- **Card-Specific Ledger**: Automatically filtered list of settled/pending charges linked to the selected card's `last4`.

### 4. Investments Portfolio
*Component: `src/components/views/InvestView.tsx`*

- **Portfolio KPIs**: Live Total Portfolio Value, Cost Basis, Total Unrealized Return (`$` and `%`), and Available USD Buying Power with a direct deposit shortcut.
- **Simulated Live Market Feed**: Toggleable background quote engine (updates every `4.5s`) that simulates realistic price movements and rolling sparklines across `ETF`, `Treasury`, `Equity`, and `Crypto` positions (`VOO`, `SGOV`, `NVDA`, `AAPL`, `MSFT`, `BTC`).
- **Real-Time Asset Class Allocation**: Animated proportional allocation bar and percentage cards grouped by asset class.
- **Holdings Table & Market Execution**: Filter positions by asset class, inspect inline SVG `Sparkline` trends, 24h change badges, yield APY tags (e.g., `SGOV` at `4.92% APY`), and open the **Buy / Sell** order modal. Trades settle against the USD wallet, recalculate weighted average cost basis on buys, validate holdings on sells, and log brokerage transactions to the ledger.

### 5. Budgets & High-Yield Vaults
*Component: `src/components/views/AnalyticsView.tsx`*

- **6-Month Income vs. Expenses Chart**: Animated grouped bar chart with hover tooltips calculating monthly net savings rate.
- **Category Mix Donut (`SpendingDonut`)**: Interactive SVG ring chart with segment hover highlighting and legend sync.
- **Inline-Editable Monthly Spending Caps**: Track spend vs. cap across `Housing`, `Travel`, `Dining`, `Software`, `Shopping`, and `Utilities`. Progress bars shift color based on utilization (emerald `< 85%`, amber `85%–100%`, rose `> 100%` with an **Over limit** badge). Click the edit icon on any category to update its monthly threshold inline (minimum `$100`).
- **High-Yield Treasury Vaults**: Goal-based savings reserves earning up to `4.90% APY` (`Liquid Emergency Reserve`, `Q4 Tax Provision`, `Kyoto & Alps Sabbatical`, `Angel Syndicate Allocation`). Create custom vaults with color accents and initial deposits, or transfer funds back and forth between any vault and the USD Treasury wallet.

### 6. Transactions Ledger
*Component: `src/components/views/TransactionsView.tsx` & `src/components/modals/TransactionDrawer.tsx`*

- **Multi-Faceted Filtering & Sorting**: Full-text search across merchant, subtitle, category, and notes; filter by all 10 categories and 4 transaction types (`credit`, `debit`, `fx`, `investment`); toggle sort order between **Newest** (date) and **Largest** (absolute USD equivalent).
- **Live Filtered Totals**: Real-time count of matching entries alongside aggregated USD Inflows and Outflows.
- **Receipt Inspector Drawer (`TransactionDrawer`)**: Slide-over panel displaying settlement timestamp, status badge, native amount, USD equivalent, FX conversion details, card last-4, location/rail, editable **Category** and **Memo / Tax Note** fields, and a **Copy Summary** clipboard action.
- **CSV Statement Export**: One-click export of the currently filtered ledger entries to `aurelia-ledger-YYYY-MM-DD.csv` with proper CSV quote escaping.

### 7. Global UX & Productivity Controls
*Components: `AppShell.tsx`, `CommandPalette.tsx`, `ActionModals.tsx`, `ToastStack.tsx`*

- **Command Palette (`Cmd+K` / `Ctrl+K`)**: Spotlight-style launcher for quick actions (`Send Money`, `Convert FX`, `Add Funds`, `Issue Card`, `Create Vault`), preferences (`Privacy Mode`, `Theme Switch`), view navigation, and live transaction search.
- **Privacy Mode**: Masks all monetary balances, transaction amounts, portfolio holdings, and revealed card numbers/CVVs across the entire app.
- **Dark & Light Themes**: Full dual-theme support persisted in `localStorage` (`aurelia_theme`), defaulting to dark mode.
- **Activity Notifications Popover**: Header bell dropdown showing the 4 most recent transactions with direct click-through to the receipt drawer.
- **Toast Notification Stack**: Spring-animated status notifications (`success`, `info`, `warning`, `error`) capped at 4 visible items with 4.2-second auto-dismissal.
- **Responsive Layout**: Sticky desktop sidebar (`264px`) with a live Net Worth mini-card and spring-animated active nav pill; compact fixed bottom navigation bar on mobile/tablet screens.

---

## Tech Stack

| Category | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | [Next.js](https://nextjs.org) (App Router) | `16.5.1` | Application shell, Turbopack dev/build, font optimization |
| **UI Library** | [React](https://react.dev) | `19.3.1` | Component rendering & Context state management |
| **Language** | [TypeScript](https://www.typescriptlang.org) | `^5` | Strict static typing across financial domain models |
| **Styling** | [Tailwind CSS](https://tailwindcss.com) + `@tailwindcss/turbopack` | `4.3.3` | Design tokens, CSS custom properties, responsive utilities |
| **Animation** | [Framer Motion](https://www.framer.com/motion/) | `^15.0.2` | Page transitions, springs, 3D card physics, SVG path animation |
| **Icons** | [Lucide React](https://lucide.dev) | `^1.91.0` | Consistent vector iconography |
| **Typography** | `next/font/google` | — | `Plus Jakarta Sans` (UI sans) & `JetBrains Mono` (tabular numerals) |
| **Linting** | ESLint + `eslint-config-next` | `^10` / `16.5.1` | Core Web Vitals & TypeScript linting rules |

*Charts (`NetWorthChart`, `SpendingDonut`, `Sparkline`, and the 6-month cashflow bars) are custom-built with React, SVG, and Framer Motion—requiring zero external charting dependencies.*

---

## Project Structure

```text
fintech/
├── public/                                  # Static SVG assets
├── src/
│   ├── app/
│   │   ├── favicon.ico                      # Application favicon
│   │   ├── globals.css                      # Tailwind v4 setup, light/dark CSS variables, 3D & glass utilities
│   │   ├── layout.tsx                       # RootLayout: Google Fonts, SEO metadata, dark theme default
│   │   └── page.tsx                         # Entry route rendering <AureliaApp />
│   ├── components/
│   │   ├── AureliaApp.tsx                   # Wraps FinanceProvider, AppShell, animated tab switcher & overlays
│   │   ├── charts/
│   │   │   ├── NetWorthChart.tsx            # Smooth Bézier SVG area chart with timeframe switcher & scrub tooltip
│   │   │   ├── Sparkline.tsx                # Compact SVG polyline trend indicator for holdings
│   │   │   └── SpendingDonut.tsx            # Interactive SVG ring chart with synced category legend
│   │   ├── layout/
│   │   │   └── AppShell.tsx                 # Desktop sidebar, sticky glass header, notifications, mobile nav
│   │   ├── modals/
│   │   │   ├── ActionModals.tsx             # Unified dialog host (Send, Deposit, FX, New Card, Trade, Vaults)
│   │   │   ├── CommandPalette.tsx           # Global Cmd+K / Ctrl+K command & transaction search modal
│   │   │   └── TransactionDrawer.tsx        # Slide-over receipt inspector with editable category & memo
│   │   ├── ui/
│   │   │   ├── AnimatedNumber.tsx           # Spring-interpolated tabular currency formatter
│   │   │   ├── InteractiveCard.tsx          # 3D tilt-and-flip metallic card with clipboard copy & freeze overlay
│   │   │   └── ToastStack.tsx               # Animated corner notification stack
│   │   └── views/
│   │       ├── OverviewView.tsx             # Primary dashboard workspace
│   │       ├── TransfersView.tsx            # Global wires, beneficiary management, FX desk, recurring rules
│   │       ├── CardsView.tsx                # Card selector, 3D studio, spend slider, security toggles & card ledger
│   │       ├── InvestView.tsx               # Portfolio KPIs, asset allocation bar, live holdings & trade triggers
│   │       ├── AnalyticsView.tsx            # 6-month cashflow bars, category donut, editable budgets & vaults
│   │       └── TransactionsView.tsx         # Full filterable/sortable ledger with CSV export
│   ├── context/
│   │   └── FinanceContext.tsx               # Central React Context state, business logic, persistence & ticker
│   ├── data/
│   │   └── mockData.ts                      # Seeded accounts, cards, assets, budgets, vaults, FX rates & formatters
│   └── types/
│       └── finance.ts                       # TypeScript interfaces and union types for all financial entities
├── eslint.config.mjs                        # Flat ESLint configuration (Next.js Core Web Vitals + TypeScript)
├── next.config.ts                           # Next.js 16 config (cacheComponents, partialPrefetching, Turbopack CSS)
├── package.json                             # Dependencies and npm scripts
└── tsconfig.json                            # Strict TypeScript config with `@/*` path alias
```

---

## Architecture & State Management

### Application Hierarchy

```text
RootLayout (src/app/layout.tsx)
 └── HomePage (src/app/page.tsx)
      └── AureliaApp (src/components/AureliaApp.tsx)
           └── FinanceProvider (src/context/FinanceContext.tsx)
                └── ActiveWorkspace
                     └── AppShell (Sidebar + Top Header + Mobile Bottom Nav)
                          ├── Active View (AnimatePresence transitions between 6 views)
                          ├── CommandPalette (Cmd/Ctrl + K)
                          ├── ActionModals (7 modal workflows)
                          ├── TransactionDrawer (Receipt inspector)
                          └── ToastStack (Status notifications)
```

Navigation between the 6 workspaces (`overview`, `transfers`, `cards`, `invest`, `analytics`, `transactions`) is handled client-side via `activeTab` in `FinanceContext` with `AnimatePresence mode="wait"` transitions, keeping all state, modals, and live market updates seamless without full page reloads.

### FinanceContext API

All views and modals consume state and actions through the `useFinance()` hook (`src/context/FinanceContext.tsx`):

| Category | Members |
| :--- | :--- |
| **UI & Preferences** | `activeTab`, `setActiveTab`, `theme`, `toggleTheme`, `privacyMode`, `togglePrivacyMode`, `liveTicker`, `toggleLiveTicker`, `commandOpen`, `setCommandOpen`, `activeModal`, `setActiveModal`, `selectedTransaction`, `setSelectedTransaction`, `toasts`, `pushToast`, `dismissToast` |
| **Financial State** | `wallets`, `transactions`, `cards`, `recipients`, `investments`, `budgets`, `vaults`, `scheduled` |
| **Computed USD Totals** | `totalCashUsd`, `totalInvestmentsUsd`, `totalVaultsUsd`, `totalNetWorthUsd`, `monthlyIncomeUsd`, `monthlyExpenseUsd` |
| **Account & Payment Actions** | `sendMoney`, `addFunds`, `convertCurrency`, `addRecipient`, `toggleScheduledPayment`, `updateTransactionDetails` |
| **Card Actions** | `toggleCardFreeze`, `updateCardLimit`, `toggleCardSetting`, `createVirtualCard` |
| **Wealth & Planning Actions** | `executeTrade`, `updateBudgetLimit`, `transferVault`, `createVault`, `resetDemoData` |

### Persistence & Simulated Live Market Feed

- **Local Storage Persistence**: After client mount (`hydrated` flag prevents SSR hydration mismatches), `FinanceContext` reads and syncs all 8 financial collections to `localStorage` under the key `aurelia_fintech_state_v1`, and persists theme preference under `aurelia_theme`.
- **Reset Demo State**: Calling `resetDemoData()` (accessible via **Reset Demo Balances** in the sidebar) clears `aurelia_fintech_state_v1` and restores all seeded values from `src/data/mockData.ts`.
- **Live Market Ticker**: When `liveTicker` is enabled (default `true`), a `4500ms` interval updates each holding's price, `change24h`, and 10-point `sparkline` using asset-class volatility profiles:
  - `Treasury`: `±0.01%` step scale (`0.0001`)
  - `Equity` / `ETF`: `±0.14%` step scale (`0.0014`)
  - `Crypto`: `±0.32%` step scale (`0.0032`)

### Multi-Currency & FX Engine

Defined in `src/data/mockData.ts`, Aurelia supports 6 currencies (`USD`, `EUR`, `GBP`, `JPY`, `CHF`, `CAD`) anchored to USD base rates (`FX_RATES_FROM_USD`):

- `getFxRate(from, to)` computes cross-currency spot rates via USD triangulation.
- `convertAmount(amount, from, to)` converts balances and calculates `usdEquivalent` on non-USD transactions.
- `formatCurrency(amount, currency, options)` formats values with currency-specific symbols and decimal precision (`0` decimals for `JPY`, `2` for others), supporting `compact`, `signed`, and `masked` (Privacy Mode) options.

---

## Data Models

Core TypeScript interfaces are defined in `src/types/finance.ts`:

| Type | Description |
| :--- | :--- |
| `WalletAccount` | Multi-currency checking/operating wallet (`currency`, `balance`, `ibanOrAccount`, `routingCode`, `apy`, `monthlyDelta`) |
| `Transaction` | Ledger entry (`merchant`, `subtitle`, `category`, `type`, `amount`, `currency`, `usdEquivalent`, `status`, optional `cardLast4`, `location`, `note`, `fxDetails`) |
| `VirtualCard` | Physical metal or virtual card (`label`, `number`, `last4`, `expiry`, `cvv`, `network`, `type`, `finish`, `frozen`, `monthlyLimit`, `monthlySpent`, `settings`) |
| `Recipient` | Saved wire/SEPA/ACH beneficiary (`name`, `handle`, `bank`, `currency`, `initials`, `accent`, `lastSent`) |
| `InvestmentAsset` | Brokerage holding (`symbol`, `name`, `assetClass`, `price`, `change24h`, `shares`, `avgCost`, `sparkline`, optional `yieldApy`) |
| `BudgetItem` | Monthly category cap (`category`, `limit`, `spent`, `color`) |
| `SavingsVault` | Goal-oriented reserve (`name`, `target`, `current`, `apy`, `accent`, `autoSaveMonthly`) |
| `ScheduledPayment` | Recurring instruction (`recipientName`, `category`, `amount`, `currency`, `frequency`, `nextDate`, `active`) |
| `ActiveModal` | Discriminated union driving `ActionModals`: `send`, `deposit`, `fx`, `newCard`, `trade`, `newVault`, `vaultTransfer`, or `null` |

---

## Styling & Design System

Global styles and design tokens live in `src/app/globals.css`:

- **Theme Tokens**: CSS custom properties (`--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--bg-glass`, `--border-hairline`, `--text-primary`, `--text-secondary`, `--text-muted`, `--accent-emerald`, `--accent-gold`) mapped into Tailwind v4 via `@theme inline` (`bg-canvas`, `bg-surface`, `bg-elevated`, `text-ink`, `text-ink-secondary`, `text-ink-muted`).
- **Dark Mode**: Class-based dark mode via `@custom-variant dark (&:where(.dark, .dark *));`, toggled on `<html>` by `FinanceContext`.
- **Reusable Surface & 3D Utilities**:
  - `.surface-card`, `.surface-elevated`, `.glass-panel` (frosted `backdrop-filter: blur(16px)`)
  - `.tabular-nums` for flicker-free aligned financial figures
  - `.perspective-1000`, `.preserve-3d`, `.backface-hidden`, `.rotate-y-180` for the flippable 3D cards
- **Typography**: `Plus Jakarta Sans` (`--font-jakarta`) for UI headings/body and `JetBrains Mono` (`--font-jetbrains`) for amounts, rates, IBANs, and card numbers.

---

## Getting Started

### Prerequisites

- **Node.js** `20.x` or later
- **npm** (or `yarn` / `pnpm` / `bun`)

### Installation & Local Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Start the development server:**

   ```bash
   npm run dev
   ```

3. **Open the app:**

   Visit [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Next.js development server with Turbopack on port `3000` |
| `npm run build` | Creates an optimized production build |
| `npm run start` | Serves the production build locally |
| `npm run lint` | Runs ESLint across the codebase using Next.js Core Web Vitals & TypeScript rules |

---

## Keyboard Shortcuts & Demo Controls

| Control / Shortcut | Location | Action |
| :--- | :--- | :--- |
| `⌘K` / `Ctrl+K` | Global / Top Header | Opens or closes the Command Palette |
| `ESC` | Command Palette | Dismisses the Command Palette |
| **Live Markets** button | Top Header / Investments view | Pauses or resumes the simulated 4.5s market quote feed |
| **Eye / EyeOff** button | Top Header / Command Palette | Toggles Privacy Mode to mask all balances and card credentials |
| **Sun / Moon** button | Top Header / Command Palette | Switches between Dark and Light themes |
| **Reset Demo Balances** | Desktop Sidebar footer | Clears `localStorage` state and restores all seeded demo data |

---

## Next.js Configuration Notes

`next.config.ts` enables Next.js 16 performance features and Tailwind CSS v4 integration:

- `cacheComponents: true` — Enables Next.js 16 Cache Components support.
- `partialPrefetching: true` — Enables partial prefetching optimizations.
- `turbopack.rules` — Configures `@tailwindcss/turbopack` loader for `*.css` files.
