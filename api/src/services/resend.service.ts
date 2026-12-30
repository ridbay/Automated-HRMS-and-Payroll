import { D1Database } from '@cloudflare/workers-types';
import { drizzle } from 'drizzle-orm/d1';
import { eq, and } from 'drizzle-orm';
import * as schema from '../db/schema';
import { Bindings } from '../types';
import { DEFAULT_EMAIL_TEMPLATES } from './controlCenter.service';

const genId = (prefix: string) => `${prefix}_${Math.random().toString(36).substring(2, 9)}`;

const RESEND_API_URL = 'https://api.resend.com';
// Resend's shared test sender. It only delivers to the Resend account owner.
const TEST_SENDER = 'ZenHR <onboarding@resend.dev>';
const MAX_BATCH_SIZE = 100;

export interface ResendConfig {
  apiKey?: string;
  from: string;
  source: 'company' | 'env' | 'none';
  lastError?: string | null;
}

type TemplateVariables = Record<string, unknown>;

export interface SendEmailOptions {
  companyId: string;
  to: string | string[];
  subject?: string;
  text?: string;
  html?: string;
  templateKey?: string;
  variables?: TemplateVariables;
  eventType?: string;
  /** Ignore the company's own Resend account, whose owner could read the email there. */
  platformSender?: boolean;
}

export interface SendEmailResult {
  success: boolean;
  id?: string;
  message?: string;
  simulated?: boolean;
  error?: string;
}

export interface SendBatchOptions {
  templateKey: string;
  eventType: string;
  recipients: { to: string; variables: TemplateVariables }[];
}

export interface SendBatchResult {
  sent: number;
  failed: number;
  simulated?: boolean;
}

interface ResendResponse {
  id?: string;
  message?: string;
  data?: { id: string }[];
  errors?: { index: number; message: string }[];
}

interface Delivery {
  ok: boolean;
  status: number;
  body: ResendResponse;
  error?: string;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export class ResendService {
  private db;

  constructor(dbBinding: D1Database, private env?: Bindings) {
    this.db = drizzle(dbBinding, { schema });
  }

  /**
   * Company-level credentials win over the Worker's env. The two are never
   * mixed: a sender address is only valid on the account that verified it.
   */
  async getConfig(companyId?: string): Promise<ResendConfig> {
    if (companyId) {
      try {
        const row = await this.db.query.integrations.findFirst({
          where: and(
            eq(schema.integrations.companyId, companyId),
            eq(schema.integrations.key, 'resend'),
            eq(schema.integrations.status, 'connected')
          ),
        });
        const config = row?.config as { apiKey?: string; from?: string } | null | undefined;
        if (config?.apiKey) {
          return { apiKey: config.apiKey, from: config.from || TEST_SENDER, source: 'company', lastError: row?.lastError };
        }
      } catch {
        // Query failure falls back to env
      }
    }

    const apiKey = this.env?.RESEND_API_KEY;
    return { apiKey, from: this.env?.RESEND_FROM || TEST_SENDER, source: apiKey ? 'env' : 'none' };
  }

  async isConfigured(companyId?: string): Promise<boolean> {
    return Boolean((await this.getConfig(companyId)).apiKey);
  }

  /** Replaces {{variable}} or {{ variable }}; missing values become ''. */
  renderTemplate(content: string, variables: TemplateVariables = {}): string {
    return content.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => String(variables[key] ?? ''));
  }

  /**
   * The company's saved template, or the built-in default: rows are only
   * seeded when an admin first opens Settings > Email Templates.
   */
  private async loadTemplate(companyId: string, key: string): Promise<{ subject: string; body: string } | undefined> {
    try {
      const saved = await this.db.query.emailTemplates.findFirst({
        where: and(eq(schema.emailTemplates.companyId, companyId), eq(schema.emailTemplates.key, key)),
      });
      if (saved) return saved;
    } catch {
      // Fall through to the default
    }
    return DEFAULT_EMAIL_TEMPLATES.find((t) => t.key === key);
  }

  private renderEmail(template: { subject: string; body: string }, variables: TemplateVariables) {
    const htmlVariables = Object.fromEntries(
      Object.entries(variables).map(([k, v]) => [k, escapeHtml(String(v ?? ''))])
    );
    const paragraphs = this.renderTemplate(template.body, htmlVariables)
      .split('\n\n')
      .map((p) => `<p style="margin-bottom: 16px; line-height: 1.5;">${p.replace(/\n/g, '<br/>')}</p>`)
      .join('');

    return {
      subject: this.renderTemplate(template.subject, variables),
      text: this.renderTemplate(template.body, variables),
      html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
            <div style="margin-bottom: 24px; border-bottom: 2px solid #6366f1; padding-bottom: 12px;">
              <h2 style="margin: 0; color: #4338ca; font-size: 20px;">ZenHR</h2>
            </div>
            ${paragraphs}
            <div style="margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8;">
              This is an automated notification sent from ZenHR Automated HRMS & Payroll.
            </div>
          </div>
        `,
    };
  }

  private async post(path: string, apiKey: string, payload: unknown, headers: Record<string, string> = {}): Promise<Delivery> {
    try {
      const response = await fetch(`${RESEND_API_URL}${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          // Resend answers 403 without one, and Workers' fetch doesn't add it.
          'User-Agent': 'zenhr-api/1.0',
          ...headers,
        },
        body: JSON.stringify(payload),
      });
      const raw = await response.text();
      let body: ResendResponse;
      try {
        body = JSON.parse(raw);
      } catch {
        body = { message: raw };
      }
      return {
        ok: response.ok,
        status: response.status,
        body,
        error: response.ok ? undefined : `Resend returned ${response.status}: ${body.message || raw}`,
      };
    } catch (err: any) {
      return { ok: false, status: 500, body: {}, error: err?.message || 'Network error communicating with Resend' };
    }
  }

  /** Best effort: a logging failure must not affect the send result. */
  private async recordDelivery(
    companyId: string,
    config: ResendConfig,
    event: { eventType: string; summary: string; status: number; error?: string }
  ) {
    try {
      await this.db.insert(schema.integrationEvents).values({
        id: genId('evt'),
        companyId,
        integrationKey: 'resend',
        eventType: event.eventType,
        payloadSummary: (event.error ? `${event.summary} | Error: ${event.error}` : event.summary).slice(0, 500),
        status: event.error ? 'failed' : 'sent',
        responseCode: event.status,
      });

      const lastError = event.error ?? null;
      if (config.source === 'company' && lastError !== (config.lastError ?? null)) {
        await this.db
          .update(schema.integrations)
          .set({ lastError })
          .where(and(eq(schema.integrations.companyId, companyId), eq(schema.integrations.key, 'resend')));
      }
    } catch (err) {
      console.error('Failed to record email delivery:', err);
    }
  }

  /**
   * Sends one email, rendering `templateKey` if given. Without credentials the
   * send is simulated (logged only) so local dev works out of the box.
   */
  async sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
    const { companyId, templateKey, variables = {}, eventType = 'email.sent' } = options;
    const to = Array.isArray(options.to) ? options.to : [options.to];

    let { subject = '', text, html } = options;
    const template = templateKey ? await this.loadTemplate(companyId, templateKey) : undefined;
    if (template) {
      const rendered = this.renderEmail(template, variables);
      subject = rendered.subject;
      text = rendered.text;
      html = html || rendered.html;
    }
    // Resend rejects an email with no body, e.g. a workflow step without a template.
    if (!text && !html) text = subject;

    const config = await this.getConfig(options.platformSender ? undefined : companyId);
    const summary = `To: ${to.join(', ')} | Subject: ${subject}`;

    if (!config.apiKey) {
      await this.recordDelivery(companyId, config, { eventType, summary: `[SIMULATED] ${summary}`, status: 200 });
      return {
        success: true,
        id: `sim_${genId('msg')}`,
        message: 'Email simulated (Resend is not configured)',
        simulated: true,
      };
    }

    const delivery = await this.post('/emails', config.apiKey, { from: config.from, to, subject, text, html });
    await this.recordDelivery(companyId, config, { eventType, summary, status: delivery.status, error: delivery.error });

    if (!delivery.ok) return { success: false, error: delivery.error };
    return { success: true, id: delivery.body.id, message: 'Email accepted by Resend' };
  }

  /**
   * Sends one templated email per recipient, up to 100 per API call. Config and
   * template are loaded once and each call logs one event, so a payroll run
   * stays inside the Workers per-invocation query and subrequest limits.
   */
  async sendBatch(companyId: string, { templateKey, eventType, recipients }: SendBatchOptions): Promise<SendBatchResult> {
    if (recipients.length === 0) return { sent: 0, failed: 0 };

    const template = await this.loadTemplate(companyId, templateKey);
    if (!template) throw new Error(`Unknown email template "${templateKey}"`);
    const config = await this.getConfig(companyId);

    if (!config.apiKey) {
      await this.recordDelivery(companyId, config, {
        eventType,
        summary: `[SIMULATED] ${recipients.length} emails | Template: ${templateKey}`,
        status: 200,
      });
      return { sent: recipients.length, failed: 0, simulated: true };
    }

    let sent = 0;
    let failed = 0;
    for (let i = 0; i < recipients.length; i += MAX_BATCH_SIZE) {
      const chunk = recipients.slice(i, i + MAX_BATCH_SIZE);
      const emails = chunk.map((r) => ({ from: config.from, to: [r.to], ...this.renderEmail(template, r.variables) }));
      // Permissive: one malformed address must not block everyone else's email.
      const delivery = await this.post('/emails/batch', config.apiKey, emails, { 'x-batch-validation': 'permissive' });

      const rejected = delivery.body.errors ?? [];
      const chunkFailed = delivery.ok ? rejected.length : chunk.length;
      failed += chunkFailed;
      sent += chunk.length - chunkFailed;

      const error =
        delivery.error ??
        (rejected.length > 0
          ? `${rejected.length} rejected: ${rejected.map((e) => `${chunk[e.index]?.to}: ${e.message}`).join('; ')}`
          : undefined);
      await this.recordDelivery(companyId, config, {
        eventType,
        summary: `${chunk.length} emails | Template: ${templateKey}`,
        status: delivery.status,
        error,
      });
    }
    return { sent, failed };
  }

  // --- Domain-Specific Convenience Methods ---

  async sendWelcomeEmail(companyId: string, employee: {
    email: string;
    firstName: string;
    lastName: string;
    jobTitle: string;
    startDate?: string;
    managerName?: string;
    companyName?: string;
  }) {
    return this.sendEmail({
      companyId,
      to: employee.email,
      templateKey: 'welcome_email',
      eventType: 'employee.welcome',
      variables: {
        employee_first_name: employee.firstName,
        employee_last_name: employee.lastName,
        job_title: employee.jobTitle,
        start_date: employee.startDate || 'soon',
        manager_name: employee.managerName || 'your manager',
        company_name: employee.companyName || 'the company',
      },
    });
  }

  async sendLeaveStatusEmail(companyId: string, details: {
    email: string;
    firstName: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    approverName: string;
    status: 'approved' | 'rejected';
    rejectionReason?: string;
  }) {
    const templateKey = details.status === 'approved' ? 'leave_approved' : 'leave_rejected';
    return this.sendEmail({
      companyId,
      to: details.email,
      templateKey,
      eventType: `leave.${details.status}`,
      variables: {
        employee_first_name: details.firstName,
        leave_type: details.leaveType,
        start_date: details.startDate,
        end_date: details.endDate,
        approver_name: details.approverName,
        rejection_reason: details.rejectionReason || 'Operational constraints',
      },
    });
  }

  async sendPayslipNotifications(
    companyId: string,
    payslips: { email: string; firstName: string; payPeriod: string; netPay: string; companyDomain?: string }[]
  ) {
    return this.sendBatch(companyId, {
      templateKey: 'payslip_notification',
      eventType: 'payroll.payslip_ready',
      recipients: payslips.map((p) => ({
        to: p.email,
        variables: {
          employee_first_name: p.firstName,
          pay_period: p.payPeriod,
          net_pay: p.netPay,
          company_domain: p.companyDomain || 'zenhr.app',
        },
      })),
    });
  }

  async sendOfferLetter(companyId: string, candidate: {
    email: string;
    firstName: string;
    jobTitle: string;
    managerName?: string;
    startDate?: string;
    companyName?: string;
  }) {
    return this.sendEmail({
      companyId,
      to: candidate.email,
      templateKey: 'offer_letter',
      eventType: 'candidate.offer_sent',
      variables: {
        employee_first_name: candidate.firstName,
        job_title: candidate.jobTitle,
        manager_name: candidate.managerName || 'the team lead',
        start_date: candidate.startDate || 'TBD',
        company_name: candidate.companyName || 'our company',
      },
    });
  }
}
