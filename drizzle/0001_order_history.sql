ALTER TABLE `demo_orders` ADD `owner_id` text;--> statement-breakpoint
ALTER TABLE `demo_orders` ADD `history_version` integer;--> statement-breakpoint
ALTER TABLE `demo_orders` ADD `item_labels_json` text;--> statement-breakpoint
CREATE INDEX `demo_orders_owner_history` ON `demo_orders` (`owner_id`,`created_at`,`reference`);