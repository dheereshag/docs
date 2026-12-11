ALTER TABLE `candidates` ADD `middle_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `candidates` ADD `last_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE `candidates`
SET
  `middle_name` = CASE
    WHEN instr(trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1)), ' ') > 0
      THEN trim(substr(
        trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1)),
        1,
        instr(trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1)), ' ') - 1
      ))
    ELSE ''
  END,
  `last_name` = CASE
    WHEN instr(trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1)), ' ') > 0
      THEN trim(substr(
        trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1)),
        instr(trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1)), ' ') + 1
      ))
    ELSE trim(substr(trim(`full_name`), length(trim(`first_name`)) + 1))
  END
WHERE trim(`full_name`) != '' AND trim(`last_name`) = '';--> statement-breakpoint
ALTER TABLE `candidates` DROP COLUMN `full_name`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `buyer_company`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `buyer_address`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `buyer_tax_id`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `fallback_exchange_rate`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `company_name`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `company_address`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `pdf_title`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `pdf_author`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `pdf_creator`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `pdf_producer`;--> statement-breakpoint
ALTER TABLE `invoice_settings` DROP COLUMN `pdf_subject`;