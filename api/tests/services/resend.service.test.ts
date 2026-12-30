import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ResendService } from '../../src/services/resend.service';

const respond = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
});

describe('ResendService', () => {
  let mockDb: any;
  let mockFetch: any;
  const env = { RESEND_API_KEY: 're_env', RESEND_FROM: 'ZenHR <hello@zenhr.test>' };

  const makeService = (bindings: any = env) => {
    const service = new ResendService({} as any, bindings);
    (service as any).db = mockDb;
    return service;
  };
  const sentPayload = (call = 0) => JSON.parse(mockFetch.mock.calls[call][1].body);
  const loggedEvent = (call = 0) => mockDb.values.mock.calls[call][0];
  const connectCompany = (extra = {}) =>
    mockDb.query.integrations.findFirst.mockResolvedValue({
      config: { apiKey: 're_company', from: 'hr@acme.test' },
      lastError: null,
      ...extra,
    });

  beforeEach(() => {
    mockDb = {
      query: {
        integrations: { findFirst: vi.fn().mockResolvedValue(undefined) },
        emailTemplates: { findFirst: vi.fn().mockResolvedValue(undefined) },
      },
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue([]),
    };
    mockFetch = vi.fn().mockResolvedValue(respond(200, { id: 'email-1' }));
    vi.stubGlobal('fetch', mockFetch);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('interpolates template variables and blanks missing ones', () => {
    expect(makeService().renderTemplate('Hi {{name}} {{ last }}, {{nope}}!', { name: 'Ada', last: 'L' })).toBe('Hi Ada L, !');
  });

  describe('getConfig', () => {
    it('uses the env credentials when the company has none', async () => {
      expect(await makeService().getConfig('comp-1')).toMatchObject({ apiKey: 're_env', from: env.RESEND_FROM, source: 'env' });
    });

    it('prefers company credentials', async () => {
      connectCompany();
      expect(await makeService().getConfig('comp-1')).toMatchObject({ apiKey: 're_company', from: 'hr@acme.test', source: 'company' });
    });

    it("never pairs a company's key with the env sender", async () => {
      connectCompany({ config: { apiKey: 're_company' } });
      expect((await makeService().getConfig('comp-1')).from).toBe('ZenHR <onboarding@resend.dev>');
    });

    it('reports unconfigured without any key', async () => {
      expect(await makeService({}).isConfigured('comp-1')).toBe(false);
    });
  });

  describe('sendEmail', () => {
    const email = { companyId: 'comp-1', to: 'staff@acme.test', subject: 'Hello', text: 'Body' };

    it('posts to Resend with bearer auth and the required User-Agent', async () => {
      const result = await makeService().sendEmail(email);

      expect(result).toMatchObject({ success: true, id: 'email-1' });
      const [url, init] = mockFetch.mock.calls[0];
      expect(url).toBe('https://api.resend.com/emails');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer re_env', 'User-Agent': expect.any(String) });
      expect(sentPayload()).toEqual({ from: env.RESEND_FROM, to: ['staff@acme.test'], subject: 'Hello', text: 'Body' });
      expect(loggedEvent()).toMatchObject({ companyId: 'comp-1', integrationKey: 'resend', status: 'sent' });
    });

    it('simulates the send when unconfigured', async () => {
      const result = await makeService({}).sendEmail(email);
      expect(result).toMatchObject({ success: true, simulated: true });
      expect(mockFetch).not.toHaveBeenCalled();
      expect(loggedEvent().payloadSummary).toContain('[SIMULATED]');
    });

    it('returns and stores the reason when Resend refuses the email', async () => {
      connectCompany();
      mockFetch.mockResolvedValue(respond(403, { message: 'The acme.test domain is not verified.' }));

      const result = await makeService().sendEmail(email);
      expect(result.success).toBe(false);
      expect(result.error).toContain('domain is not verified');
      expect(loggedEvent()).toMatchObject({ status: 'failed', responseCode: 403 });
      expect(mockDb.set).toHaveBeenCalledWith({ lastError: result.error });
    });

    it('clears a stored error once a send succeeds', async () => {
      connectCompany({ lastError: 'old failure' });
      await makeService().sendEmail(email);
      expect(mockDb.set).toHaveBeenCalledWith({ lastError: null });
    });

    it('does not throw on a network failure', async () => {
      mockFetch.mockRejectedValue(new Error('offline'));
      expect(await makeService().sendEmail(email)).toEqual({ success: false, error: 'offline' });
    });

    it('falls back to the built-in template when the company has no saved copy', async () => {
      await makeService().sendWelcomeEmail('comp-1', {
        email: 'ada@acme.test', firstName: 'Ada', lastName: 'L', jobTitle: 'Engineer', companyName: 'Acme',
      });
      expect(sentPayload().subject).toBe('Welcome to Acme, Ada!');
      expect(sentPayload().text).toContain('Engineer');
    });

    it('escapes variables in the HTML part only', async () => {
      mockDb.query.emailTemplates.findFirst.mockResolvedValue({ subject: 'S', body: 'Reason: {{reason}}' });
      await makeService().sendEmail({ ...email, templateKey: 'x', variables: { reason: '<b>A & B</b>' } });
      expect(sentPayload().html).toContain('&lt;b&gt;A &amp; B&lt;/b&gt;');
      expect(sentPayload().text).toBe('Reason: <b>A & B</b>');
    });

    it('sends the subject as the body when there is no other content', async () => {
      await makeService().sendEmail({ companyId: 'comp-1', to: 'a@acme.test', subject: 'Step', templateKey: 'unknown' });
      expect(sentPayload().text).toBe('Step');
    });
  });

  describe('sendPayslipNotifications', () => {
    const payslips = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ email: `e${i}@acme.test`, firstName: `E${i}`, payPeriod: 'May 2026', netPay: `₦${i}` }));

    it('sends one private email each, in batches of 100, loading config and template once', async () => {
      mockFetch.mockResolvedValue(respond(200, { data: [] }));
      const result = await makeService().sendPayslipNotifications('comp-1', payslips(150));

      expect(result).toEqual({ sent: 150, failed: 0 });
      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(mockFetch.mock.calls[0][0]).toBe('https://api.resend.com/emails/batch');
      expect(sentPayload(0)).toHaveLength(100);
      expect(sentPayload(1)).toHaveLength(50);
      expect(sentPayload(1)[0].to).toEqual(['e100@acme.test']);
      expect(sentPayload(1)[0].text).toContain('₦100');
      expect(mockDb.query.integrations.findFirst).toHaveBeenCalledTimes(1);
      expect(mockDb.query.emailTemplates.findFirst).toHaveBeenCalledTimes(1);
    });

    it('counts and logs individually rejected addresses', async () => {
      mockFetch.mockResolvedValue(respond(200, { data: [{ id: '1' }], errors: [{ index: 1, message: 'Invalid `to`' }] }));
      expect(await makeService().sendPayslipNotifications('comp-1', payslips(2))).toEqual({ sent: 1, failed: 1 });
      expect(loggedEvent()).toMatchObject({ status: 'failed', payloadSummary: expect.stringContaining('e1@acme.test') });
    });

    it('counts the whole batch as failed when the call fails', async () => {
      mockFetch.mockResolvedValue(respond(429, { message: 'daily quota' }));
      expect(await makeService().sendPayslipNotifications('comp-1', payslips(3))).toEqual({ sent: 0, failed: 3 });
    });

    it('does nothing for an empty run', async () => {
      await makeService().sendPayslipNotifications('comp-1', []);
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });
});
