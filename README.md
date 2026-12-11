# Document Studio

A Next.js `16.5.0` App Router document management and native `jsPDF` generation suite powered by a unified SQLite database (`data/studio.db`), shared `candidates` foreign keys, Drizzle ORM `1.0.0-rc`, React Hook Form + Zod validation, and modular React + PDF rendering pipelines.

## Architecture

- **Unified SQLite Database (`db/`, `drizzle.config.ts`)**:
  - Single SQLite database at `data/studio.db` (`PRAGMA foreign_keys = ON`) with a normalized `candidates` table (`first_name`, `middle_name`, `last_name`, `role`, `address_line_1`, `city`, `state`, `pin_code`, `tax_id`, `monthly_compensation_inr`). `fullName` is derived dynamically from `firstName`, `middleName`, and `lastName`.
  - **Foreign Keys (`candidate_id`)**: `taxhoa_settings`, `invoice_settings`, and `banks` all reference `candidates.id` (`ON DELETE RESTRICT`), eliminating duplicated person/address/compensation records across modules.
  - **TaxHoa (`db/taxhoa/`)**: `taxhoa_settings` stores only the per-candidate editable fields (candidate, offer date, offer deadline, joining date, relieving date, issue date); `taxhoa_letters` stores offer/experience/relieving letter metadata. Company, signatory, letterhead, working hours, benefits, and employment terms are fixed in `lib/taxhoa/constants.ts` (`TAXHOA_FIXED`).
  - **Invoices (`db/invoice/`)**: `invoice_settings` and `invoices` store generator configuration and monthly invoice slips. Fixed buyer details (`Amoeba Global FZ LLC`), company footer, and PDF metadata live in `lib/invoice/constants.ts` (`INVOICE_FIXED`). Historical USD→INR FX rates are fetched via a chained, keyless API pipeline (`api.frankfurter.dev` ECB primary → `@fawazahmed0/currency-api` jsDelivr CDN → Cloudflare Pages mirror).
  - **Banks (`db/bank/`)**: `banks` and `bank_transactions` store per-bank account metadata and transaction ledgers.
- **Shared Letter Content & Native PDF Builders (`lib/taxhoa/`, `lib/pdf/`)**:
  - `lib/taxhoa/letter-content.ts` provides a single declarative document model and one spacing/type scale (`TAXHOA_LAYOUT`) consumed identically by both the React A4 live preview (`components/taxhoa/taxhoa-letter-preview.tsx`) and the `jsPDF` builder (`lib/pdf/taxhoa.ts`), so margins and gaps match between preview and PDF.
  - **Inter** TrueType fonts (`public/taxhoa/fonts/`) for all letter text, loaded via `next/font/local` and embedded directly in `jsPDF`.
  - Pure-JS password encryption for bank statements and SVG-to-PNG rasterization via `@resvg/resvg-js` in Node / Canvas in browser.
- **Modular UI Components & Forms (`components/`)**:
  - `components.json` (`base-nova`, Base UI + Hugeicons) with semantic CSS variables in `app/globals.css` and `.taxhoa-studio` teal `--primary` tokens.
  - `react-hook-form` + `@hookform/resolvers/zod` (`zod@4`) across all forms with `FormDirtyBadge`, required `*` indicators, button icons, whitespace normalization, and `DatePickerField` (`Popover` + `Calendar`) for TaxHoa dates.
  - Centered `PageSpinner` loading states instead of skeletons across Suspense boundaries and `app/loading.tsx`.
  - Mobile-responsive navigation, forms, tables, and horizontally scrollable previews.

## Prerequisites

- [Node.js](https://nodejs.org/) (v20+)
- [pnpm](https://pnpm.io/) (`12.26.0`)

## Setup & Database

Apply tracked Drizzle migrations (or push schema) and seed `data/studio.db`:

```bash
pnpm install
pnpm run db:migrate
pnpm run db:seed
```

When modifying `db/**/schema.ts`, generate a new migration or push directly during local iteration:

```bash
pnpm run db:generate
pnpm run db:push
```

Optional seed flags:

- `pnpm run db:seed -- --reset` — reset and re-seed `data/studio.db`
- `pnpm run db:seed -- --reset --offline` — reset and re-seed `data/studio.db` using the offline seed FX rate without calling external FX APIs

Drizzle Studio:

```bash
pnpm run db:studio
```

## Development & CLI PDF Generation

```bash
# Start Next.js 16 dev server
pnpm run dev

# Generate PDFs directly to output/ per module via CLI
pnpm run build:taxhoa
pnpm run build:invoice
pnpm run build:bank
pnpm run build:bank -- --bank=idbi
```

## Quality & Verification Gates

```bash
pnpm run lint:fix
pnpm run fmt:check
pnpm run type-check
pnpm test
pnpm run build
```
