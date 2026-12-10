CREATE TABLE `bank_transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`bank_id` integer NOT NULL,
	`sort_order` integer NOT NULL,
	`txn_date` text NOT NULL,
	`details` text NOT NULL,
	`debit` real DEFAULT 0 NOT NULL,
	`credit` real DEFAULT 0 NOT NULL,
	CONSTRAINT `fk_bank_transactions_bank_id_banks_id_fk` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `banks` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`candidate_id` integer NOT NULL,
	`slug` text NOT NULL UNIQUE,
	`display_name` text NOT NULL,
	`footer_label` text NOT NULL,
	`account_type` text NOT NULL,
	`account_number` text NOT NULL,
	`branch` text NOT NULL,
	`ifsc` text NOT NULL,
	`currency` text DEFAULT 'INR' NOT NULL,
	`opening_balance` real NOT NULL,
	`page_1_item_count` integer DEFAULT 5 NOT NULL,
	`expected_txn_count` integer DEFAULT 16 NOT NULL,
	`password` text DEFAULT '' NOT NULL,
	`logo_path` text,
	`watermark_path` text,
	`pdf_creator` text NOT NULL,
	`pdf_producer` text NOT NULL,
	CONSTRAINT `fk_banks_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE TABLE `candidates` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`full_name` text NOT NULL,
	`first_name` text NOT NULL,
	`role` text NOT NULL,
	`address_line_1` text NOT NULL,
	`city` text NOT NULL,
	`state` text NOT NULL,
	`pin_code` text NOT NULL,
	`tax_id` text NOT NULL,
	`monthly_compensation_inr` real NOT NULL
);
--> statement-breakpoint
CREATE TABLE `invoice_settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`candidate_id` integer NOT NULL,
	`buyer_company` text NOT NULL,
	`buyer_address` text NOT NULL,
	`buyer_tax_id` text NOT NULL,
	`slip_count` integer DEFAULT 6 NOT NULL,
	`last_month_year` integer NOT NULL,
	`last_month_month` integer NOT NULL,
	`last_month_day` integer NOT NULL,
	`prefix` text DEFAULT 'ONTOP' NOT NULL,
	`base_invoice_number` integer NOT NULL,
	`min_step` integer DEFAULT 35000 NOT NULL,
	`max_step` integer DEFAULT 48000 NOT NULL,
	`fallback_exchange_rate` real DEFAULT 82.15 NOT NULL,
	`company_name` text NOT NULL,
	`company_address` text NOT NULL,
	`pdf_title` text NOT NULL,
	`pdf_author` text NOT NULL,
	`pdf_creator` text NOT NULL,
	`pdf_producer` text NOT NULL,
	`pdf_subject` text NOT NULL,
	CONSTRAINT `fk_invoice_settings_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`settings_id` integer NOT NULL,
	`sort_order` integer NOT NULL,
	`invoice_no` text NOT NULL,
	`month_label` text NOT NULL,
	`buyer` text NOT NULL,
	`issue_date` text NOT NULL,
	`due_date` text NOT NULL,
	`payment_date` text NOT NULL,
	`due_date_iso` text NOT NULL,
	`exchange_rate` real NOT NULL,
	`metadata_date_iso` text NOT NULL,
	CONSTRAINT `fk_invoices_settings_id_invoice_settings_id_fk` FOREIGN KEY (`settings_id`) REFERENCES `invoice_settings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `taxhoa_letters` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`settings_id` integer NOT NULL,
	`slug` text NOT NULL UNIQUE,
	`pdf_file_prefix` text NOT NULL,
	`title_prefix` text NOT NULL,
	`subject` text NOT NULL,
	`metadata_date_iso` text NOT NULL,
	CONSTRAINT `fk_taxhoa_letters_settings_id_taxhoa_settings_id_fk` FOREIGN KEY (`settings_id`) REFERENCES `taxhoa_settings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `taxhoa_settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`candidate_id` integer NOT NULL,
	`company` text NOT NULL,
	`company_short` text NOT NULL,
	`founder_name` text NOT NULL,
	`founder_title` text NOT NULL,
	`offer_date` text NOT NULL,
	`offer_deadline` text NOT NULL,
	`joining_date` text NOT NULL,
	`relieving_date` text NOT NULL,
	`issue_date` text NOT NULL,
	`brand_tagline` text NOT NULL,
	`org_address` text NOT NULL,
	`support_email` text NOT NULL,
	`working_hours` text NOT NULL,
	`benefits_json` text NOT NULL,
	`employment_terms` text NOT NULL,
	`pdf_author` text NOT NULL,
	`pdf_creator` text NOT NULL,
	`pdf_producer` text NOT NULL,
	CONSTRAINT `fk_taxhoa_settings_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE INDEX `bank_transactions_bank_idx` ON `bank_transactions` (`bank_id`);--> statement-breakpoint
CREATE INDEX `banks_candidate_idx` ON `banks` (`candidate_id`);--> statement-breakpoint
CREATE INDEX `invoice_settings_candidate_idx` ON `invoice_settings` (`candidate_id`);--> statement-breakpoint
CREATE INDEX `invoices_settings_idx` ON `invoices` (`settings_id`);--> statement-breakpoint
CREATE INDEX `taxhoa_letters_settings_idx` ON `taxhoa_letters` (`settings_id`);--> statement-breakpoint
CREATE INDEX `taxhoa_settings_candidate_idx` ON `taxhoa_settings` (`candidate_id`);