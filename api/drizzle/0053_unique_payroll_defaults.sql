-- Simultaneous first loads could each seed a company's defaults. Repeated bands
-- widen the tax-free slab, so PAYE is under-deducted. Keep the first copy.
DELETE FROM `tax_brackets` WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM `tax_brackets` GROUP BY `company_id`, `min_income`, `max_income`, `rate_percent`
);--> statement-breakpoint
DELETE FROM `tax_brackets` WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM `tax_brackets` GROUP BY `company_id`, `sort_order`
);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_tax_brackets_company_order` ON `tax_brackets` (`company_id`, `sort_order`);--> statement-breakpoint
-- Same cause. Only untouched copies made in the same second are removed.
DELETE FROM `salary_components` WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM `salary_components`
  GROUP BY `company_id`, `name`, `type`, `calculation_type`, `value`, `taxable`, `statutory`, `active`, `created_at`
);
