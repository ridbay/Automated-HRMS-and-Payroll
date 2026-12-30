-- Hand-written, same class of drift as 0045/0049: these were declared in the
-- models but never migrated, so the features below failed on every insert.
-- tests/migrations.test.ts now fails if the models and migrations disagree.

-- Payroll submission. Payslips issued before this keep their total in
-- `allowances`; how it was split is unknown, so these stay 0 for them.
ALTER TABLE `payslips` ADD `housing_allowance` integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE `payslips` ADD `transport_allowance` integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE `payslips` ADD `other_allowances` integer DEFAULT 0;--> statement-breakpoint

-- Surveys.
ALTER TABLE `surveys` ADD `target_audience` text DEFAULT 'all';--> statement-breakpoint
ALTER TABLE `survey_questions` RENAME COLUMN `order` TO `order_index`;--> statement-breakpoint

-- Workflow history.
CREATE TABLE `workflow_executions` (
  `id` text PRIMARY KEY NOT NULL,
  `company_id` text NOT NULL,
  `workflow_key` text NOT NULL,
  `trigger_event` text NOT NULL,
  `entity_id` text,
  `status` text DEFAULT 'completed' NOT NULL,
  `details` text,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`company_id`) REFERENCES `companies`(`id`) ON UPDATE no action ON DELETE no action
);
