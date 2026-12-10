export const STUDIO_SCHEMA_SQL = `
  CREATE TABLE candidates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    role TEXT NOT NULL,
    address_line_1 TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pin_code TEXT NOT NULL,
    tax_id TEXT NOT NULL,
    monthly_compensation_inr REAL NOT NULL
  );

  CREATE TABLE banks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    slug TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    footer_label TEXT NOT NULL,
    account_type TEXT NOT NULL,
    account_number TEXT NOT NULL,
    branch TEXT NOT NULL,
    ifsc TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    opening_balance REAL NOT NULL,
    page_1_item_count INTEGER NOT NULL DEFAULT 5,
    expected_txn_count INTEGER NOT NULL DEFAULT 16,
    password TEXT NOT NULL DEFAULT '',
    logo_path TEXT,
    watermark_path TEXT,
    pdf_creator TEXT NOT NULL,
    pdf_producer TEXT NOT NULL
  );

  CREATE TABLE bank_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bank_id INTEGER NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL,
    txn_date TEXT NOT NULL,
    details TEXT NOT NULL,
    debit REAL NOT NULL DEFAULT 0,
    credit REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE invoice_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    buyer_company TEXT NOT NULL,
    buyer_address TEXT NOT NULL,
    buyer_tax_id TEXT NOT NULL,
    slip_count INTEGER NOT NULL DEFAULT 6,
    last_month_year INTEGER NOT NULL,
    last_month_month INTEGER NOT NULL,
    last_month_day INTEGER NOT NULL,
    prefix TEXT NOT NULL DEFAULT 'ONTOP',
    base_invoice_number INTEGER NOT NULL,
    min_step INTEGER NOT NULL DEFAULT 35000,
    max_step INTEGER NOT NULL DEFAULT 48000,
    fallback_exchange_rate REAL NOT NULL DEFAULT 82.15,
    company_name TEXT NOT NULL,
    company_address TEXT NOT NULL,
    pdf_title TEXT NOT NULL,
    pdf_author TEXT NOT NULL,
    pdf_creator TEXT NOT NULL,
    pdf_producer TEXT NOT NULL,
    pdf_subject TEXT NOT NULL
  );

  CREATE TABLE invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    settings_id INTEGER NOT NULL REFERENCES invoice_settings(id) ON DELETE CASCADE,
    sort_order INTEGER NOT NULL,
    invoice_no TEXT NOT NULL,
    month_label TEXT NOT NULL,
    buyer TEXT NOT NULL,
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    payment_date TEXT NOT NULL,
    due_date_iso TEXT NOT NULL,
    exchange_rate REAL NOT NULL,
    metadata_date_iso TEXT NOT NULL
  );

  CREATE TABLE taxhoa_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    company TEXT NOT NULL,
    company_short TEXT NOT NULL,
    founder_name TEXT NOT NULL,
    founder_title TEXT NOT NULL,
    offer_date TEXT NOT NULL,
    offer_deadline TEXT NOT NULL,
    joining_date TEXT NOT NULL,
    relieving_date TEXT NOT NULL,
    issue_date TEXT NOT NULL,
    brand_tagline TEXT NOT NULL,
    org_address TEXT NOT NULL,
    support_email TEXT NOT NULL,
    working_hours TEXT NOT NULL,
    benefits_json TEXT NOT NULL,
    employment_terms TEXT NOT NULL,
    pdf_author TEXT NOT NULL,
    pdf_creator TEXT NOT NULL,
    pdf_producer TEXT NOT NULL
  );

  CREATE TABLE taxhoa_letters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    settings_id INTEGER NOT NULL REFERENCES taxhoa_settings(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE,
    pdf_file_prefix TEXT NOT NULL,
    title_prefix TEXT NOT NULL,
    subject TEXT NOT NULL,
    metadata_date_iso TEXT NOT NULL
  );

  CREATE INDEX banks_candidate_idx ON banks(candidate_id);
  CREATE INDEX bank_transactions_bank_idx ON bank_transactions(bank_id);
  CREATE INDEX invoice_settings_candidate_idx ON invoice_settings(candidate_id);
  CREATE INDEX invoices_settings_idx ON invoices(settings_id);
  CREATE INDEX taxhoa_settings_candidate_idx ON taxhoa_settings(candidate_id);
  CREATE INDEX taxhoa_letters_settings_idx ON taxhoa_letters(settings_id);
`;
