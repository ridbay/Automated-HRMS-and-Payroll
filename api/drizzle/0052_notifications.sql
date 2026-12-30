-- In-app notifications shown under the bell. One row per recipient.
CREATE TABLE `notifications` (
  `id` text PRIMARY KEY NOT NULL,
  `company_id` text NOT NULL,
  `employee_id` text NOT NULL,
  `type` text NOT NULL,
  `title` text NOT NULL,
  `message` text NOT NULL,
  `target_tab` text,
  `read_at` text,
  `created_at` text NOT NULL,
  FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`employee_id`) REFERENCES `employees`(`id`) ON UPDATE no action ON DELETE cascade
);--> statement-breakpoint
CREATE INDEX `idx_notifications_inbox` ON `notifications` (`company_id`, `employee_id`, `created_at`);
