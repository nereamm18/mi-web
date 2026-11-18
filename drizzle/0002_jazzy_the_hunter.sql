CREATE TABLE `alert_configurations` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`place` text NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`threshold_caution` real DEFAULT 27 NOT NULL,
	`threshold_danger` real DEFAULT 32 NOT NULL,
	`threshold_extreme` real DEFAULT 40 NOT NULL,
	`work_start` text DEFAULT '07:00' NOT NULL,
	`work_end` text DEFAULT '15:00' NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `alert_configurations_created_at_idx` ON `alert_configurations` (`created_at`);--> statement-breakpoint
CREATE TABLE `crews` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`leader` text DEFAULT '' NOT NULL,
	`workers` integer DEFAULT 1 NOT NULL,
	`activity` text DEFAULT '' NOT NULL,
	`alert_configuration_id` text NOT NULL,
	`shift_start` text DEFAULT '07:00' NOT NULL,
	`shift_end` text DEFAULT '15:00' NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`alert_configuration_id`) REFERENCES `alert_configurations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `crews_alert_configuration_id_idx` ON `crews` (`alert_configuration_id`);--> statement-breakpoint
CREATE INDEX `crews_created_at_idx` ON `crews` (`created_at`);