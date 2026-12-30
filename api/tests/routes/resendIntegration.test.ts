import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import app from '../../src/index';
import { IntegrationService } from '../../src/services/controlCenter.service';
import { EmployeeService } from '../../src/services/employee.service';
import { ResendService } from '../../src/services/resend.service';
import { AuditService } from '../../src/services/audit.service';

let role = 'SUPER_ADMIN';
vi.mock('hono/jwt', () => ({
  verify: vi.fn().mockImplementation(async () => ({
    companyId: 'comp-A', sub: 'emp-admin', role, exp: Math.floor(Date.now() / 1000) + 3600,
  })),
}));

// requirePermission looks the caller up; no custom role means no narrowing.
vi.mock('drizzle-orm/d1', () => ({
  drizzle: vi.fn(() => ({ query: { employees: { findFirst: async () => null } } })),
}));

const call = (method: string, path: string, body: unknown = {}) =>
  app.request(`/admin/integrations/resend/${path}`, {
    method,
    headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, { DB: {}, JWT_SECRET: 'test-secret' } as any);

describe('Resend integration routes', () => {
  beforeEach(() => {
    role = 'SUPER_ADMIN';
    vi.spyOn(AuditService.prototype, 'log').mockResolvedValue(undefined as any);
  });
  afterEach(() => vi.restoreAllMocks());

  it("connects using the token's company", async () => {
    const connect = vi.spyOn(IntegrationService.prototype, 'connectResend').mockResolvedValue({ status: 'connected' } as any);
    const res = await call('PUT', 'connect', { apiKey: 're_1', from: 'hr@acme.test', companyId: 'comp-B' });
    expect(res.status).toBe(200);
    expect(connect.mock.calls[0][0]).toBe('comp-A');
  });

  it('rejects an invalid key with 400', async () => {
    expect((await call('PUT', 'connect', { apiKey: 'nope', from: 'hr@acme.test' })).status).toBe(400);
  });

  it('sends the test email to the signed-in admin by default', async () => {
    vi.spyOn(EmployeeService.prototype, 'getEmployeeProfile').mockResolvedValue({ email: 'admin@acme.test' } as any);
    const send = vi.spyOn(ResendService.prototype, 'sendEmail').mockResolvedValue({ success: true });
    expect((await call('POST', 'test')).status).toBe(200);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ companyId: 'comp-A', to: 'admin@acme.test' }));
  });

  it('surfaces a delivery failure as 502', async () => {
    vi.spyOn(ResendService.prototype, 'sendEmail').mockResolvedValue({ success: false, error: 'domain is not verified' });
    const res = await call('POST', 'test', { to: 'x@acme.test' });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: 'domain is not verified' });
  });

  it('is closed to regular employees', async () => {
    role = 'EMPLOYEE';
    expect((await call('POST', 'test')).status).toBe(403);
  });
});
