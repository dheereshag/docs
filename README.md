# Document Studio

A Next.js `16.5.0` App Router document management and native `jsPDF` generation suite powered by a unified SQLite database (`data/studio.db`), shared `candidates` foreign keys, Drizzle ORM `1.0.0-rc`, React Hook Form + Zod 4 validation, and modular PDF rendering pipelines.

## Architecture

- **Unified SQLite Database (`db/`, `drizzle.config.ts`)**:
  - Single SQLite database at `data/studio.db` (tracked in git; transient `-wal`/`-shm` `/data/*.db-*` files ignored in `.gitignore`, `PRAGMA foreign_keys = ON`, `journal_mode = WAL`, `busy_timeout = 5000`, `synchronous = NORMAL`) with a normalized `candidates` table (`first_name`, `middle_name`, `last_name`, `role`, `address_line_1`, `address_line_2`, `city`, `state`, `pin_code`, `tax_id` unique index, `monthly_compensation_inr`). `fullName` is derived dynamically from `firstName`, `middleName`, and `lastName`.
  - **Foreign Keys (`candidate_id`)**: `taxhoa_settings`, `invoice_settings`, `invoices`, `banks`, and `bank_statement_history` all reference `candidates.id` (`ON DELETE RESTRICT`), eliminating duplicated person/address/compensation records across modules.
  - **TaxHoa (`db/taxhoa/`)**: `taxhoa_settings` stores `is_unpaid_intern` (switches **Offer Letter** only to unpaid-internship wording and hides salary while preserving the saved INR value) plus `offer_release_date` (required; drives Offer header date, +3 day acceptance deadline, and PDF `/CreationDate`), `offer_compensation_inr`, `joining_date` (required; strictly after `offer_release_date`), and paired nullable `relieving_date` / `issue_date` (`offer < joining < relieving < issue`; Experience & Relieving exports are disabled in UI and skipped in CLI when null). `taxhoa_hikes` stores 1:N **Salary Revision / Hike Letters** (`UNIQUE (settings_id, effective_date_iso)`) chained chronologically via `lib/taxhoa/hikes.ts` (`Offer` → prior `Hike`, supporting unpaid-intern `0 → paid` transitions, optional manual `previous_compensation_inr` override, optional `new_role`, and optional `note`) without mutating `candidates`. Hike PDFs export as `Salary_Revision_Letter_<CandidateName>_<YYYY-MM-DD>.pdf` from both `/taxhoa` (`Export PDF` / `Export All PDFs`) and `pnpm run build:taxhoa`. PDF timestamps randomize cleanly within `10:00:00–18:59:59`. Provisional letters omit candidate signature blocks (`Signature of the Candidate`). Fixed company, signatory, letterhead, working hours, benefits, internship perks/terms, and employment terms live in `lib/taxhoa/constants.ts` (`TAXHOA_FIXED`).
  - **Attentive (`db/attentive/`, `/attentive`, `/attentive/preview`)**: `attentive_settings` links `candidate_id` (`ON DELETE RESTRICT`) with editable `designation`, `address_override`, `offer_date`, `reference_no`, `department`, `location`, `joining_date`, `grade`, `annual_fixed_ctc`, `performance_bonus`, optional Flexi Benefit Wallets (`Meal`/`Fuel`/`Gift`), and `probation_months`. Computes Annexure-1 rows verbatim via `computeAttentiveAnnexure()`, renders both pages cleanly via native compressed `jsPDF` (`pnpm run build:attentive` → `output/attentive/`), and exposes an exact A4 HTML parity view at `/attentive/preview` (with side-by-side comparison toggle against originals in `app/attentive/` via `/api/attentive-ref/[file]`). Runtime logo/sign+seal assets live in `public/attentive/`.
  - **Invoices (`db/invoice/`)**: `invoice_settings` stores `candidate_id`, `slip_count`, and the anchor due date (`last_month_year`, `last_month_month`, `last_month_day`, defaulting to the 5th of the current month or the 5th of the previous month before the 5th via `getDefaultAnchorDate()`). `invoices` persists per-candidate history (`candidate_id`, `due_date_iso` unique index, `amount_inr`, `amount_usd`, `exchange_rate`) using `dueDate` directly as the contractor payment date (for both invoice PDFs and bank salary sync). Fixed buyer details (`Amoeba Global FZ LLC`), invoice prefix (`ONTOP`), step range (`35,000–48,000`), company footer, and PDF metadata live in `lib/invoice/constants.ts` (`INVOICE_FIXED`). Historical USD→INR FX rates are fetched via a chained, keyless API pipeline (`@fawazahmed0/currency-api` jsDelivr CDN primary → Cloudflare Pages mirror → `api.frankfurter.dev` ECB fallback) and displayed to 6 decimal places using `Sync FX Rates`.
  - **Banks (`db/bank/`)**: `banks` (including extended account metadata `customer_id`, `communication_address`, `email_masked`, `phone_masked`, `ckyc_masked`, `nomination`, `branch_address`, `micr`, `account_opening_date`, `account_status`), `bank_transactions` (with nullable `invoice_id` FK), and `bank_statement_history` store account metadata, ledger rows, and persisted PDF export snapshots. In the UI workspace ([components/banks/](file:///Users/d/Documents/docs/components/banks)), bank/account details are shown read-only (candidate details are edited in the Candidate Portal on `/`), while users choose Statement Period presets (`Last 1 Month`, `Last 3 Months`, `Last 6 Months`, `All Time`, or `Custom` range) that roll prior transactions into the period Opening Balance. `Sync Salary`, `Random Txns`, `Export PDF`, and CLI `pnpm run build:bank -- --period=last-1m` synchronize candidate invoices into salary credits and additively populate realistic random UPI transactions (`lib/bank/random-transactions.ts`, `db/bank/random-sync.ts`) only for uncovered months — preserving all previously saved transactions verbatim when statement windows grow over time (e.g., 3 months → 6 months). Exports use `IDFCFIRSTBankstatement_<accountNumber>_<9-digit-ref>.pdf` via modular builders in `lib/pdf/idfc/` and `lib/pdf/idfc-statement.ts` and record export snapshots in SQLite.
- **Native PDF Builders (`lib/taxhoa/`, `lib/pdf/`)**:
  - `lib/taxhoa/letter-content.ts` provides the declarative letter model consumed by `lib/pdf/taxhoa.ts` (`compress: true`, embedded **Inter** TrueType fonts from `public/taxhoa/fonts/`, yielding ~240 KB letters).
  - Pure-JS password encryption for bank statements and shared `480px` SVG-to-PNG rasterization parity (`computeSvgRasterDimensions`) via `@resvg/resvg-js` in Node / Canvas in browser.
- **Modular UI Components & Forms (`components/`)**:
  - `components.json` (`base-nova`, Base UI + Hugeicons) styled with a soft light-only Slate & Muted Teal/Sage theme in `app/globals.css` guided by `.agents/skills/ui-taste`.
  - `react-hook-form` (`mode: "onSubmit"`, `reValidateMode: "onSubmit"`) + `@hookform/resolvers/zod` (Zod 4 `.overwrite()`, `z.int()`, `z.iso.date()`, `.check()`, unified `{ error }`) across all forms with `FormDirtyBadge`, required `*` indicators, button icons, whitespace normalization, single `DatePickerField` controls, and `DateRangePickerField` (`Calendar` `mode="range"`) for TaxHoa tenure dates.
  - Consistent PDF export actions (`PdfExportHeaderButton` + `PdfExportRow`) across TaxHoa, Invoices, and Banks, and centered `PageSpinner` loading states instead of skeletons.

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
- `pnpm run db:seed -- --reset-transactions --offline` — reset only `bank_transactions` and `bank_statement_history` while preserving candidates, bank metadata, invoices, and TaxHoa records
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
