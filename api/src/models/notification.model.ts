import { sqliteTable, text, index } from 'drizzle-orm/sqlite-core';
import { companies } from './company.model';
import { employees } from './employee.model';

export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  companyId: text('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  employeeId: text('employee_id').notNull().references(() => employees.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'leave' | 'payroll' | 'learning'
  title: text('title').notNull(),
  message: text('message').notNull(),
  targetTab: text('target_tab'), // sidebar destination opened on click
  readAt: text('read_at'),
  createdAt: text('created_at').notNull(),
}, (t) => [index('idx_notifications_inbox').on(t.companyId, t.employeeId, t.createdAt)]);
