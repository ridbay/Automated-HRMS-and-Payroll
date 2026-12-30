import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error the package ships no types
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { getTableConfig, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { is } from 'drizzle-orm';
import * as schema from '../src/db/schema';
import { InboxService } from '../src/services/inbox.service';
import { EmployeeService } from '../src/services/employee.service';
import { SurveyService } from '../src/services/survey.service';
import { PayrollService } from '../src/services/payroll.service';
import { LearningService } from '../src/services/learning.service';

// Runs every migration into a real, empty SQLite database, the way D1 does.
const DIR = join(__dirname, '..', 'drizzle');
const sqlite = new Database(':memory:');
const db = drizzle(sqlite, { schema });
const use = <T>(Service: new (d: any) => T): T => Object.assign(new Service({} as any) as any, { db });

beforeAll(() => {
  // Migrations predate foreign-key order; D1 defers checks while it migrates.
  sqlite.pragma('foreign_keys = OFF');
  for (const file of readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort()) {
    try {
      sqlite.exec(readFileSync(join(DIR, file), 'utf8'));
    } catch (err: any) {
      throw new Error(`${file}: ${err.message}`);
    }
  }
  sqlite.pragma('foreign_keys = ON');
  sqlite.exec(`
    INSERT INTO companies (id, name, created_at) VALUES ('A', 'Company A', '2026-01-01'), ('B', 'Company B', '2026-01-01');
    INSERT INTO employees (id, company_id, name, last_name, email, role, status, manager_id) VALUES
      ('a-hr', 'A', 'Folake', 'O', 'hr@a.test', 'HR_ADMIN', 'active', NULL),
      ('a-mgr', 'A', 'Tunde', 'O', 'mgr@a.test', 'MANAGER', 'active', NULL),
      ('a-emp', 'A', 'Amaka', 'Eze', 'emp@a.test', 'EMPLOYEE', 'active', 'a-mgr'),
      ('a-new', 'A', 'Ngozi', 'E', 'new@a.test', 'EMPLOYEE', 'onboarding', NULL),
      ('a-gone', 'A', 'Tobi', 'B', 'gone@a.test', 'EMPLOYEE', 'terminated', NULL),
      ('b-hr', 'B', 'Other', 'HR', 'hr@b.test', 'HR_ADMIN', 'active', NULL);`);
});

describe('migrations', () => {
  it('create every column the models use', () => {
    const missing: string[] = [];
    for (const table of Object.values(schema).filter((t) => is(t, SQLiteTable)) as SQLiteTable[]) {
      const { name, columns } = getTableConfig(table);
      const actual = new Set((sqlite.pragma(`table_info(${name})`) as any[]).map((c) => c.name));
      for (const column of columns) if (!actual.has(column.name)) missing.push(`${name}.${column.name}`);
    }
    expect(missing).toEqual([]);
  });
});

describe('migrations and models', () => {
  it('agree on which columns an insert must supply', () => {
    const wrong: string[] = [];
    for (const table of Object.values(schema).filter((t) => is(t, SQLiteTable)) as SQLiteTable[]) {
      const { name, columns } = getTableConfig(table);
      for (const c of sqlite.pragma(`table_info(${name})`) as any[]) {
        if (!c.notnull || c.dflt_value !== null) continue;
        const column = columns.find((m) => m.name === c.name);
        if (!column) wrong.push(`${name}.${c.name} is required but not in the model`);
        else if (!column.notNull) wrong.push(`${name}.${c.name} is required but optional in the model`);
      }
    }
    expect(wrong).toEqual([]);
  });
});

describe('notifications', () => {
  const inbox = use(InboxService);
  const msg = { type: 'payroll' as const, title: 'T', message: 'M' };

  it("reach only the named people in the sender's own company", async () => {
    await inbox.send('A', { employeeIds: ['a-emp', 'b-hr'] }, msg);
    expect((await inbox.list('A', 'a-emp')).unread).toBe(1);
    expect((await inbox.list('B', 'b-hr')).unread).toBe(0);
  });

  it('reach a role, except whoever caused them', async () => {
    await inbox.send('A', { roles: ['HR_ADMIN', 'MANAGER'], except: 'a-mgr' }, msg);
    expect((await inbox.list('A', 'a-hr')).unread).toBe(1);
    expect((await inbox.list('A', 'a-mgr')).unread).toBe(0);
  });

  it('can only be read by their owner', async () => {
    const [item] = (await inbox.list('A', 'a-emp')).items;
    await inbox.markRead('A', 'a-hr', item.id);
    expect((await inbox.list('A', 'a-emp')).unread).toBe(1);
    await inbox.markRead('A', 'a-emp', item.id);
    expect((await inbox.list('A', 'a-emp')).unread).toBe(0);
  });

  it('send a leave request to the manager, or to HR when there is none', async () => {
    const leave = { type: 'Annual Leave', startDate: '2027-01-06', endDate: '2027-01-08' };
    await inbox.sendLeaveSubmitted('A', { ...leave, employeeId: 'a-emp' });
    const { items } = await inbox.list('A', 'a-mgr');
    expect(items[0].message).toBe('Amaka Eze asked for Annual Leave, 6 Jan 2027 to 8 Jan 2027.');
    await inbox.sendLeaveSubmitted('A', { ...leave, employeeId: 'a-new' });
    expect((await inbox.list('A', 'a-hr')).items.some((i) => i.targetTab === 'leave-approvals')).toBe(true);
  });

  it('never fail the action that caused them', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = Object.assign(new InboxService({} as any) as any, { db: { run: () => { throw new Error('down'); } } });
    await expect(broken.send('A', { employeeIds: ['a-emp'] }, msg)).resolves.toBeUndefined();
    quiet.mockRestore();
  });
});

describe('first sign-in setup', () => {
  const service = use(EmployeeService);
  const details = { bankName: 'GTBank', accountNumber: '0123456789', role: 'SUPER_ADMIN', emergencyContact: { name: 'Ada', phone: '0803', relationship: 'Parent' } };

  it('activates the account once, saves the contact, and ignores fields the employee may not set', async () => {
    const profile: any = await service.completeOnboarding('A', 'a-new', details);
    expect(profile).toMatchObject({ status: 'active', bankName: 'GTBank', role: 'EMPLOYEE' });
    expect(profile.emergencyContacts).toHaveLength(1);
    expect(await service.completeOnboarding('A', 'a-new', details)).toBeNull();
  });

  it('cannot reactivate someone who has left, or reach another company', async () => {
    expect(await service.completeOnboarding('A', 'a-gone', details)).toBeNull();
    expect(await service.completeOnboarding('B', 'a-new', details)).toBeNull();
  });
});

describe('surveys', () => {
  it('can be created and answered', async () => {
    const surveys = use(SurveyService);
    const survey: any = await surveys.createSurvey({
      companyId: 'A', createdBy: 'a-hr', title: 'Pulse', type: 'pulse', status: 'active',
      questions: [{ question: 'How are things?', type: 'text' }],
    });
    await surveys.submitResponse(survey.id, 'a-emp', [{ questionId: survey.questions[0].id, answer: 'Good' }]);
    expect((await surveys.getSurveyResults(survey.id, 'A'))?.answers).toMatchObject([{ answer: 'Good' }]);
  });
});

describe('assigning a course to a department', () => {
  it('enrols everyone in it who is not already enrolled', async () => {
    sqlite.exec(`UPDATE employees SET department = 'Operations' WHERE id IN ('a-emp', 'a-mgr');
      INSERT INTO courses (id, company_id, title, duration, created_at) VALUES ('C1', 'A', 'Food Safety', 30, '2026-01-01')`);
    const learning = use(LearningService);
    expect(await learning.assignDepartment('C1', 'A', 'Operations')).toMatchObject({ count: 2 });
    expect(await learning.assignDepartment('C1', 'A', 'Operations')).toMatchObject({ count: 0 });
    expect(await learning.getAllEnrollments('A')).toHaveLength(2);
  });
});

describe('payroll defaults', () => {
  it('are created once when several requests load them first', async () => {
    const payroll = use(PayrollService as any) as any;
    await Promise.all([1, 2, 3].flatMap(() => [payroll.getTaxBrackets('A'), payroll.getSalaryComponents('A')]));
    expect(await payroll.getTaxBrackets('A')).toHaveLength(6);
    expect(await payroll.getSalaryComponents('A')).toHaveLength(4);
  });

  it('lose their duplicates in the migration, keeping custom bands', () => {
    const old = new Database(':memory:');
    old.exec(`CREATE TABLE tax_brackets (id, company_id, min_income, max_income, rate_percent, sort_order);
      CREATE TABLE salary_components (id, company_id, name, type, calculation_type, value, taxable, statutory, active, created_at);
      INSERT INTO tax_brackets VALUES ('1','A',0,800000,0,0),('2','A',800001,NULL,15,1),('3','A',0,800000,0,0),('4','A',800001,NULL,15,1),
        ('5','B',0,800000,0,0),('6','B',0,800000,0,1),('7','B',800001,NULL,20,2);
      INSERT INTO salary_components VALUES ('1','A','Basic','earning','fixed',1,1,1,1,'t'),('2','A','Basic','earning','fixed',1,1,1,1,'t'),('3','A','Basic','earning','fixed',2,1,1,1,'t');`);
    old.exec(readFileSync(join(DIR, '0053_unique_payroll_defaults.sql'), 'utf8'));
    expect(old.prepare('SELECT id FROM tax_brackets ORDER BY id').pluck().all()).toEqual(['1', '2', '5', '7']);
    expect(old.prepare('SELECT id FROM salary_components ORDER BY id').pluck().all()).toEqual(['1', '3']);
  });
});
