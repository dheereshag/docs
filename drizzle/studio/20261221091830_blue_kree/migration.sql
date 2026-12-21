PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TEMP TABLE `__backup_taxhoa_letters` AS SELECT * FROM `taxhoa_letters`;--> statement-breakpoint
CREATE TABLE `__new_taxhoa_settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`candidate_id` integer NOT NULL,
	`offer_release_date` text DEFAULT 'June 05, 2025' NOT NULL,
	`offer_compensation_inr` integer DEFAULT 92000 NOT NULL,
	`is_unpaid_intern` integer DEFAULT false NOT NULL,
	`joining_date` text NOT NULL,
	`relieving_date` text,
	`issue_date` text,
	CONSTRAINT `fk_taxhoa_settings_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
INSERT INTO `__new_taxhoa_settings`(`id`, `candidate_id`, `offer_release_date`, `offer_compensation_inr`, `joining_date`, `relieving_date`, `issue_date`) SELECT `id`, `candidate_id`, `offer_release_date`, `offer_compensation_inr`, `joining_date`, `relieving_date`, `issue_date` FROM `taxhoa_settings`;--> statement-breakpoint
DROP TABLE `taxhoa_settings`;--> statement-breakpoint
ALTER TABLE `__new_taxhoa_settings` RENAME TO `taxhoa_settings`;--> statement-breakpoint
INSERT OR IGNORE INTO `taxhoa_letters` SELECT * FROM `__backup_taxhoa_letters`;--> statement-breakpoint
DROP TABLE `__backup_taxhoa_letters`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `taxhoa_settings_candidate_idx` ON `taxhoa_settings` (`candidate_id`);
