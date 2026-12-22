CREATE TABLE `taxhoa_hikes` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`settings_id` integer NOT NULL,
	`letter_date` text NOT NULL,
	`effective_date` text NOT NULL,
	`effective_date_iso` text NOT NULL,
	`previous_compensation_inr` integer,
	`revised_compensation_inr` integer NOT NULL,
	`new_role` text,
	`note` text,
	`metadata_date_iso` text NOT NULL,
	CONSTRAINT `fk_taxhoa_hikes_settings_id_taxhoa_settings_id_fk` FOREIGN KEY (`settings_id`) REFERENCES `taxhoa_settings`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX `taxhoa_hikes_settings_effective_uidx` ON `taxhoa_hikes` (`settings_id`,`effective_date_iso`);--> statement-breakpoint
CREATE INDEX `taxhoa_hikes_settings_id_idx` ON `taxhoa_hikes` (`settings_id`,`id`);