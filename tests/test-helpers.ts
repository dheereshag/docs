export const STUDIO_SCHEMA_SQL = `
  CREATE TABLE candidates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    middle_name TEXT NOT NULL DEFAULT '',
    last_name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL,
    address_line_1 TEXT NOT NULL,
    address_line_2 TEXT NOT NULL DEFAULT '',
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
    customer_id TEXT NOT NULL DEFAULT '',
    communication_address TEXT NOT NULL DEFAULT '',
    email_masked TEXT NOT NULL DEFAULT '',
    phone_masked TEXT NOT NULL DEFAULT '',
    ckyc_masked TEXT NOT NULL DEFAULT '',
    nomination TEXT NOT NULL DEFAULT 'Not Registered',
    branch TEXT NOT NULL,
    branch_address TEXT NOT NULL DEFAULT '',
    ifsc TEXT NOT NULL,
    micr TEXT NOT NULL DEFAULT '',
    account_opening_date TEXT NOT NULL DEFAULT '',
    account_status TEXT NOT NULL DEFAULT 'ACTIVE',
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

  CREATE TABLE invoice_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    slip_count INTEGER NOT NULL DEFAULT 6,
    last_month_year INTEGER NOT NULL,
    last_month_month INTEGER NOT NULL,
    last_month_day INTEGER NOT NULL
  );

  CREATE TABLE invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    settings_id INTEGER NOT NULL REFERENCES invoice_settings(id) ON DELETE CASCADE,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    sort_order INTEGER NOT NULL,
    invoice_no TEXT NOT NULL,
    month_label TEXT NOT NULL,
    buyer TEXT NOT NULL,
    issue_date TEXT NOT NULL,
    due_date TEXT NOT NULL,
    due_date_iso TEXT NOT NULL,
    exchange_rate REAL NOT NULL,
    amount_inr REAL NOT NULL,
    amount_usd REAL NOT NULL,
    metadata_date_iso TEXT NOT NULL,
    CONSTRAINT invoices_exchange_rate_positive CHECK(exchange_rate > 0),
    CONSTRAINT invoices_amount_inr_positive CHECK(amount_inr > 0),
    CONSTRAINT invoices_amount_usd_positive CHECK(amount_usd > 0)
  );

  CREATE TABLE bank_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bank_id INTEGER NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
    invoice_id INTEGER REFERENCES invoices(id) ON DELETE SET NULL,
    sort_order INTEGER NOT NULL,
    txn_date TEXT NOT NULL,
    details TEXT NOT NULL,
    debit REAL NOT NULL DEFAULT 0,
    credit REAL NOT NULL DEFAULT 0,
    CONSTRAINT bank_transactions_amounts_non_negative CHECK(debit >= 0 AND credit >= 0)
  );

  CREATE TABLE bank_statement_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bank_id INTEGER NOT NULL REFERENCES banks(id) ON DELETE CASCADE,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    file_name TEXT NOT NULL,
    opening_balance REAL NOT NULL,
    total_credits REAL NOT NULL,
    total_debits REAL NOT NULL,
    ending_balance REAL NOT NULL,
    transaction_count INTEGER NOT NULL,
    generated_at TEXT NOT NULL
  );

  CREATE TABLE taxhoa_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    offer_release_date TEXT NOT NULL DEFAULT 'June 05, 2025',
    offer_compensation_inr INTEGER NOT NULL DEFAULT 92000,
    is_unpaid_intern INTEGER NOT NULL DEFAULT 0,
    joining_date TEXT NOT NULL,
    relieving_date TEXT,
    issue_date TEXT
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

  CREATE TABLE taxhoa_hikes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    settings_id INTEGER NOT NULL REFERENCES taxhoa_settings(id) ON DELETE CASCADE,
    letter_date TEXT NOT NULL,
    effective_date TEXT NOT NULL,
    effective_date_iso TEXT NOT NULL,
    previous_compensation_inr INTEGER,
    revised_compensation_inr INTEGER NOT NULL,
    new_role TEXT,
    note TEXT,
    metadata_date_iso TEXT NOT NULL
  );

  CREATE TABLE attentive_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE RESTRICT,
    offer_date TEXT NOT NULL,
    reference_no TEXT NOT NULL,
    designation TEXT NOT NULL,
    department TEXT NOT NULL,
    location TEXT NOT NULL,
    joining_date TEXT NOT NULL,
    grade TEXT NOT NULL,
    address_override TEXT NOT NULL,
    annual_fixed_ctc INTEGER NOT NULL DEFAULT 1900000,
    performance_bonus INTEGER NOT NULL DEFAULT 100000,
    flexi_meal_inr INTEGER NOT NULL DEFAULT 0,
    flexi_fuel_inr INTEGER NOT NULL DEFAULT 0,
    flexi_gift_inr INTEGER NOT NULL DEFAULT 0,
    probation_months INTEGER NOT NULL DEFAULT 2
  );

  CREATE UNIQUE INDEX candidates_tax_id_uidx ON candidates(tax_id);
  CREATE INDEX candidates_name_idx ON candidates(last_name, first_name);
  CREATE INDEX banks_candidate_idx ON banks(candidate_id);
  CREATE INDEX bank_transactions_bank_order_idx ON bank_transactions(bank_id, sort_order, id);
  CREATE UNIQUE INDEX bank_transactions_bank_invoice_uidx ON bank_transactions(bank_id, invoice_id);
  CREATE INDEX bank_statement_history_bank_idx ON bank_statement_history(bank_id, generated_at, id);
  CREATE INDEX bank_statement_history_candidate_idx ON bank_statement_history(candidate_id);
  CREATE INDEX invoice_settings_candidate_idx ON invoice_settings(candidate_id);
  CREATE INDEX invoices_settings_order_idx ON invoices(settings_id, sort_order, id);
  CREATE INDEX invoices_candidate_idx ON invoices(candidate_id);
  CREATE INDEX invoices_due_date_iso_idx ON invoices(due_date_iso);
  CREATE UNIQUE INDEX invoices_candidate_due_uidx ON invoices(candidate_id, due_date_iso);
  CREATE UNIQUE INDEX invoices_settings_invoice_no_uidx ON invoices(settings_id, invoice_no);
  CREATE INDEX taxhoa_settings_candidate_idx ON taxhoa_settings(candidate_id);
  CREATE INDEX taxhoa_letters_settings_id_idx ON taxhoa_letters(settings_id, id);
  CREATE UNIQUE INDEX taxhoa_hikes_settings_effective_uidx ON taxhoa_hikes(settings_id, effective_date_iso);
  CREATE INDEX taxhoa_hikes_settings_id_idx ON taxhoa_hikes(settings_id, id);
  CREATE INDEX attentive_settings_candidate_idx ON attentive_settings(candidate_id);
`;
