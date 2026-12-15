ALTER TABLE `banks` ADD `customer_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `communication_address` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `email_masked` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `phone_masked` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `ckyc_masked` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `nomination` text DEFAULT 'Not Registered' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `branch_address` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `micr` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `account_opening_date` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `banks` ADD `account_status` text DEFAULT 'ACTIVE' NOT NULL;