CREATE TABLE `demo_orders` (
	`attempt_id` text PRIMARY KEY NOT NULL,
	`fingerprint` text NOT NULL,
	`reference` text NOT NULL,
	`receipt_json` text NOT NULL,
	`delivery` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `demo_orders_reference_unique` ON `demo_orders` (`reference`);