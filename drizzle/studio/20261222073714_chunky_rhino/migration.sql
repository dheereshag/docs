CREATE TABLE `attentive_settings` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`candidate_id` integer NOT NULL,
	`offer_date` text NOT NULL,
	`reference_no` text NOT NULL,
	`designation` text NOT NULL,
	`department` text NOT NULL,
	`location` text NOT NULL,
	`joining_date` text NOT NULL,
	`grade` text NOT NULL,
	`address_override` text NOT NULL,
	`annual_fixed_ctc` integer DEFAULT 1900000 NOT NULL,
	`performance_bonus` integer DEFAULT 100000 NOT NULL,
	`flexi_meal_inr` integer DEFAULT 0 NOT NULL,
	`flexi_fuel_inr` integer DEFAULT 0 NOT NULL,
	`flexi_gift_inr` integer DEFAULT 0 NOT NULL,
	`probation_months` integer DEFAULT 2 NOT NULL,
	CONSTRAINT `fk_attentive_settings_candidate_id_candidates_id_fk` FOREIGN KEY (`candidate_id`) REFERENCES `candidates`(`id`) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE INDEX `attentive_settings_candidate_idx` ON `attentive_settings` (`candidate_id`);