import { D1Database } from '@cloudflare/workers-types';
import { drizzle } from 'drizzle-orm/d1';
import { and, desc, eq, isNull, sql, SQL } from 'drizzle-orm';
import * as schema from '../db/schema';

export interface InboxMessage {
  type: 'leave' | 'payroll' | 'learning';
  title: string;
  message: string;
  targetTab?: string;
}

export type Recipients =
  | { employeeIds: string[] }
  | { roles: string[]; except?: string | null };

const INBOX_LIMIT = 30;

// In-app notifications (the bell). Distinct from NotificationService in
// controlCenter.service, which posts to the company's Slack channel.
export class InboxService {
  private db;

  constructor(dbBinding: D1Database) {
    this.db = drizzle(dbBinding, { schema });
  }

  // Writes one row per recipient in a single INSERT ... SELECT, so a payroll of
  // any size costs one D1 query and a fixed number of bound parameters. Reading
  // recipients from `employees` also keeps the insert inside the tenant.
  //
  // Never throws: a missed notification must not fail the action that caused it.
  async send(companyId: string, to: Recipients, msg: InboxMessage): Promise<void> {
    let recipients: SQL;
    if ('employeeIds' in to) {
      if (to.employeeIds.length === 0) return;
      recipients = sql`id IN (SELECT value FROM json_each(${JSON.stringify(to.employeeIds)}))`;
    } else {
      recipients = sql`role IN (SELECT value FROM json_each(${JSON.stringify(to.roles)})) AND status = 'active' AND id <> ${to.except ?? ''}`;
    }

    try {
      await this.db.run(sql`
        INSERT INTO notifications (id, company_id, employee_id, type, title, message, target_tab, created_at)
        SELECT 'NTF-' || lower(hex(randomblob(8))), company_id, id, ${msg.type}, ${msg.title}, ${msg.message}, ${msg.targetTab ?? null}, ${new Date().toISOString()}
        FROM employees
        WHERE company_id = ${companyId} AND ${recipients}`);
    } catch (err) {
      console.error('Failed to write notification:', err);
    }
  }

  // A leave request goes to the requester's manager, or to HR if they have none.
  async sendLeaveSubmitted(companyId: string, request: { employeeId: string; type: string; startDate: string; endDate: string }) {
    try {
      const requester = await this.db.query.employees.findFirst({
        where: and(eq(schema.employees.id, request.employeeId), eq(schema.employees.companyId, companyId)),
      });
      if (!requester) return;
      const name = `${requester.name} ${requester.lastName || ''}`.trim();
      const msg = {
        type: 'leave' as const,
        title: 'Leave request to review',
        message: `${name} asked for ${request.type}, ${formatRange(request.startDate, request.endDate)}.`,
      };
      if (requester.managerId) {
        await this.send(companyId, { employeeIds: [requester.managerId] }, { ...msg, targetTab: 'approvals' });
      } else {
        await this.send(companyId, { roles: ['HR_ADMIN', 'SUPER_ADMIN'], except: requester.id }, { ...msg, targetTab: 'leave-approvals' });
      }
    } catch (err) {
      console.error('Failed to write notification:', err);
    }
  }

  async sendLeaveDecided(companyId: string, request: { employeeId: string; type: string; startDate: string; endDate: string; status: string }) {
    if (request.status !== 'approved' && request.status !== 'rejected') return;
    await this.send(companyId, { employeeIds: [request.employeeId] }, {
      type: 'leave',
      title: request.status === 'approved' ? 'Leave approved' : 'Leave declined',
      message: `Your ${request.type} request for ${formatRange(request.startDate, request.endDate)} was ${request.status === 'approved' ? 'approved' : 'declined'}.`,
      targetTab: 'leave',
    });
  }

  async sendCourseReminder(companyId: string, employeeId: string, courseTitle: string, progress: number) {
    await this.send(companyId, { employeeIds: [employeeId] }, {
      type: 'learning',
      title: 'Course reminder',
      message: `Please finish "${courseTitle}". You are at ${progress}%.`,
      targetTab: 'lms',
    });
  }

  async list(companyId: string, employeeId: string) {
    const mine = and(eq(schema.notifications.companyId, companyId), eq(schema.notifications.employeeId, employeeId));
    const [items, unread] = await Promise.all([
      this.db.select().from(schema.notifications).where(mine)
        .orderBy(desc(schema.notifications.createdAt)).limit(INBOX_LIMIT),
      this.db.select({ count: sql<number>`count(*)` }).from(schema.notifications)
        .where(and(mine, isNull(schema.notifications.readAt))),
    ]);
    return { items, unread: Number(unread[0]?.count ?? 0) };
  }

  // Marks one notification read, or all of them when no id is given.
  async markRead(companyId: string, employeeId: string, id?: string) {
    await this.db.update(schema.notifications)
      .set({ readAt: new Date().toISOString() })
      .where(and(
        eq(schema.notifications.companyId, companyId),
        eq(schema.notifications.employeeId, employeeId),
        isNull(schema.notifications.readAt),
        id ? eq(schema.notifications.id, id) : undefined,
      ));
  }
}

// Must not throw on a malformed date: see send().
const day = (iso?: string | null) => {
  const date = new Date(`${String(iso).slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? String(iso ?? '')
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

const formatRange = (start: string, end: string) =>
  start === end || !end ? day(start) : `${day(start)} to ${day(end)}`;
