-- Resend replaces Mailgun as the email provider. Existing catalog rows are
-- repurposed; Mailgun credentials can't be used with Resend, so they are
-- cleared and an admin has to connect again.
UPDATE `integrations`
SET `key` = 'resend', `name` = 'Resend Email Delivery', `status` = 'available',
    `connected_at` = NULL, `config` = NULL, `last_error` = NULL, `updated_at` = CURRENT_TIMESTAMP
WHERE `key` = 'mailgun';--> statement-breakpoint
-- Companies whose catalog was seeded before any email provider was listed.
INSERT INTO `integrations` (`id`, `company_id`, `key`, `name`, `category`, `status`, `created_at`)
SELECT 'intg_' || lower(hex(randomblob(6))), c.`company_id`, 'resend', 'Resend Email Delivery', 'Communication', 'available', CURRENT_TIMESTAMP
FROM (SELECT DISTINCT `company_id` FROM `integrations`) c
WHERE NOT EXISTS (
  SELECT 1 FROM `integrations` i WHERE i.`company_id` = c.`company_id` AND i.`key` = 'resend'
);
