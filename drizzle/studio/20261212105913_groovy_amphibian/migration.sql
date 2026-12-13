CREATE TABLE `bank_statement_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`bank_id` integer NOT NULL,
	`candidate_id` integer NOT NULL,
	`file_name` text NOT NULL,
	`opening_balance` real NOT NULL,
	`total_credits` real NOT NULL,
	`total_debits` real NOT NULL,
	`ending_balance` real NOT NULL,
	`transaction_count` integer NOT NULL,
	`generated_at` text NOT NULL,
	CONSTRAINT `fk_bank_statement_history_bank_id_banks_id_fk` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_bank_statement_history_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`settings_id` integer NOT NULL,
	`candidate_id` integer NOT NULL,
	`sort_order` integer NOT NULL,
	`invoice_no` text NOT NULL,
	`month_label` text NOT NULL,
	`buyer` text NOT NULL,
	`issue_date` text NOT NULL,
	`due_date` text NOT NULL,
	`payment_date` text NOT NULL,
	`due_date_iso` text NOT NULL,
	`exchange_rate` real NOT NULL,
	`amount_inr` real NOT NULL,
	`amount_usd` real NOT NULL,
	`metadata_date_iso` text NOT NULL,
	CONSTRAINT `fk_invoices_settings_id_invoice_settings_id_fk` FOREIGN KEY (`settings_id`) REFERENCES `invoice_settings`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_invoices_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT,
	CONSTRAINT "invoices_exchange_rate_positive" CHECK("exchange_rate" > 0),
	CONSTRAINT "invoices_amount_inr_positive" CHECK("amount_inr" > 0),
	CONSTRAINT "invoices_amount_usd_positive" CHECK("amount_usd" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_invoices`(`id`, `settings_id`, `candidate_id`, `sort_order`, `invoice_no`, `month_label`, `buyer`, `issue_date`, `due_date`, `payment_date`, `due_date_iso`, `exchange_rate`, `amount_inr`, `amount_usd`, `metadata_date_iso`) SELECT i.`id`, i.`settings_id`, s.`candidate_id`, i.`sort_order`, i.`invoice_no`, i.`month_label`, i.`buyer`, i.`issue_date`, i.`due_date`, i.`payment_date`, i.`due_date_iso`, i.`exchange_rate`, c.`monthly_compensation_inr`, ROUND(c.`monthly_compensation_inr` / i.`exchange_rate`, 2), i.`metadata_date_iso` FROM `invoices` i INNER JOIN `invoice_settings` s ON s.`id` = i.`settings_id` INNER JOIN `candidates` c ON c.`id` = s.`candidate_id`;--> statement-breakpoint
DROP TABLE `invoices`;--> statement-breakpoint
ALTER TABLE `__new_invoices` RENAME TO `invoices`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_bank_transactions` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`bank_id` integer NOT NULL,
	`invoice_id` integer,
	`sort_order` integer NOT NULL,
	`txn_date` text NOT NULL,
	`details` text NOT NULL,
	`debit` real DEFAULT 0 NOT NULL,
	`credit` real DEFAULT 0 NOT NULL,
	CONSTRAINT `fk_bank_transactions_bank_id_banks_id_fk` FOREIGN KEY (`bank_id`) REFERENCES `banks`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_bank_transactions_invoice_id_invoices_id_fk` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE SET NULL,
	CONSTRAINT "bank_transactions_amounts_non_negative" CHECK("debit" >= 0 AND "credit" >= 0)
);
--> statement-breakpoint
INSERT INTO `__new_bank_transactions`(`id`, `bank_id`, `sort_order`, `txn_date`, `details`, `debit`, `credit`) SELECT `id`, `bank_id`, `sort_order`, `txn_date`, `details`, `debit`, `credit` FROM `bank_transactions`;--> statement-breakpoint
DROP TABLE `bank_transactions`;--> statement-breakpoint
ALTER TABLE `__new_bank_transactions` RENAME TO `bank_transactions`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
DROP INDEX IF EXISTS `bank_transactions_bank_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `invoices_settings_idx`;--> statement-breakpoint
DROP INDEX IF EXISTS `taxhoa_letters_settings_idx`;--> statement-breakpoint
CREATE INDEX `bank_transactions_bank_order_idx` ON `bank_transactions` (`bank_id`,`sort_order`,`id`);--> statement-breakpoint
CREATE UNIQUE INDEX `bank_transactions_bank_invoice_uidx` ON `bank_transactions` (`bank_id`,`invoice_id`);--> statement-breakpoint
CREATE INDEX `invoices_settings_order_idx` ON `invoices` (`settings_id`,`sort_order`,`id`);--> statement-breakpoint
CREATE INDEX `invoices_candidate_idx` ON `invoices` (`candidate_id`);--> statement-breakpoint
CREATE INDEX `invoices_due_date_iso_idx` ON `invoices` (`due_date_iso`);--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_candidate_due_uidx` ON `invoices` (`candidate_id`,`due_date_iso`);--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_settings_invoice_no_uidx` ON `invoices` (`settings_id`,`invoice_no`);--> statement-breakpoint
CREATE INDEX `bank_statement_history_bank_idx` ON `bank_statement_history` (`bank_id`,`generated_at`,`id`);--> statement-breakpoint
CREATE INDEX `bank_statement_history_candidate_idx` ON `bank_statement_history` (`candidate_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `candidates_tax_id_uidx` ON `candidates` (`tax_id`);--> statement-breakpoint
CREATE INDEX `candidates_name_idx` ON `candidates` (`last_name`,`first_name`);--> statement-breakpoint
CREATE INDEX `taxhoa_letters_settings_id_idx` ON `taxhoa_letters` (`settings_id`,`id`);