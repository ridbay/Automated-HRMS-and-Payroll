import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PayrollService } from '../../src/services/payroll.service';

describe('Payroll Service', () => {
  let mockDb: any;
  let service: PayrollService;

  beforeEach(() => {
    mockDb = {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      // Default: the compare-and-swap UPDATE...WHERE status=X...RETURNING always
      // "wins" the race unless a test overrides it with .mockResolvedValueOnce([]).
      returning: vi.fn().mockResolvedValue([{ id: 'RUN-1' }]),
      batch: vi.fn().mockResolvedValue([]),
      then: function(resolve: any) { resolve([]); },
      query: {
        payrollSettings: { findFirst: vi.fn() },
        taxBrackets: { findMany: vi.fn().mockResolvedValue([]) },
        salaryComponents: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn() },
        payGrades: { findMany: vi.fn().mockResolvedValue([]) },
        loans: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn() },
        employees: { findMany: vi.fn().mockResolvedValue([]) },
        payrollRuns: { findFirst: vi.fn(), findMany: vi.fn().mockResolvedValue([]) },
        payslips: { findMany: vi.fn().mockResolvedValue([]) },
        complianceTasks: { findMany: vi.fn().mockResolvedValue([]) },
      }
    };

    service = new PayrollService({} as any);
    (service as any).db = mockDb;
  });

  describe('Salary Components', () => {
    it('should throw error when deleting a statutory component', async () => {
      mockDb.query.salaryComponents.findFirst.mockResolvedValueOnce({ id: 'SC-1', statutory: true });
      await expect(service.deleteSalaryComponent('comp-1', 'SC-1')).rejects.toThrow('Statutory components cannot be deleted');
    });

    it('should delete a non-statutory component', async () => {
      mockDb.query.salaryComponents.findFirst.mockResolvedValueOnce({ id: 'SC-2', statutory: false });
      const result = await service.deleteSalaryComponent('comp-1', 'SC-2');
      expect(mockDb.delete).toHaveBeenCalled();
      expect(result?.id).toBe('SC-2');
    });
  });

  describe('Loans', () => {
    it('should create a loan and compute monthly installment correctly', async () => {
      const payload = { employeeId: 'emp-1', principal: 100000, durationMonths: 10, interestRatePercent: 10 }; // 10% of 100,000 = 10,000. Total = 110,000. Monthly = 11,000
      const result = await service.createLoan('comp-1', payload);
      
      expect(mockDb.insert).toHaveBeenCalled();
      expect(result.remainingBalance).toBe(110000);
      expect(result.monthlyInstallment).toBe(11000);
    });
  });

  describe('Runs', () => {
    it('should transition run status through lifecycle', async () => {
      // Approve
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', status: 'pending_approval' });
      const runApprove = await service.approveRun('comp-1', 'RUN-1', 'hr-1');
      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith(expect.objectContaining({ status: 'approved' }));

      // Reject (should fail because we mock next state as approved)
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', status: 'approved' });
      await expect(service.rejectRun('comp-1', 'RUN-1')).rejects.toThrow('Cannot reject a run in "approved" status');

      // Paid
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', status: 'approved', payslips: [] });
      const runPaid = await service.markRunPaid('comp-1', 'RUN-1');
      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith(expect.objectContaining({ status: 'paid' }));
    });

    it('markRunPaid refuses to double-process when it loses the compare-and-swap race', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', status: 'approved', payslips: [] });
      // Simulate a concurrent mark-paid call having already flipped the status:
      // the CAS UPDATE...WHERE status='approved'...RETURNING affects 0 rows.
      mockDb.returning.mockResolvedValueOnce([]);

      await expect(service.markRunPaid('comp-1', 'RUN-1')).rejects.toThrow(
        'Run is already being processed or has already been paid'
      );
    });

    it('approveRun refuses to apply when it loses the compare-and-swap race', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', status: 'pending_approval' });
      mockDb.returning.mockResolvedValueOnce([]);

      await expect(service.approveRun('comp-1', 'RUN-1', 'hr-1')).rejects.toThrow(
        'Run status changed before this approval could be applied'
      );
    });
  });

  describe('submitRun guards', () => {
    it('rejects submission when a non-rejected run already exists for the period', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-OLD', status: 'pending_approval' });

      await expect(
        service.submitRun('comp-1', 'hr-1', { periodMonth: 10, periodYear: 2023 })
      ).rejects.toThrow(/already exists/);
    });

    it('allows re-submission for a period whose only prior run was rejected', async () => {
      mockDb.query.payrollRuns.findFirst
        .mockResolvedValueOnce({ id: 'RUN-OLD', status: 'rejected' }) // duplicate-period check
        .mockResolvedValueOnce({ id: 'RUN-NEW', periodMonth: 10, periodYear: 2023, payslips: [] }); // getRun() after insert
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-1', name: 'John', lastName: 'Doe', status: 'active', salary: 1200000, bankName: 'GTB', accountNumber: '123', pfa: 'PFA', tin: 'TIN' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({ companyId: 'comp-1', prorationEnabled: false, paymentDay: 25 });

      const result = await service.submitRun('comp-1', 'hr-1', { periodMonth: 10, periodYear: 2023 });
      expect(result).toBeDefined();
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('rejects submission when a red-severity exception exists (e.g. missing bank details)', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce(null); // no existing run
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-1', name: 'John', lastName: 'Doe', status: 'active' }, // no salary, no bank -> red exceptions
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({ companyId: 'comp-1', prorationEnabled: false });

      await expect(
        service.submitRun('comp-1', 'hr-1', { periodMonth: 10, periodYear: 2023 })
      ).rejects.toThrow(/Cannot submit: blocking exceptions/);
      // A payroll run row must never be created when submission is blocked.
      expect(mockDb.values).not.toHaveBeenCalledWith(expect.objectContaining({ id: expect.stringMatching(/^RUN-/) }));
    });
  });

  describe('Preview & Exceptions', () => {
    it('should generate exceptions for missing bank or salary details', async () => {
      // Mock active employees
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-1', name: 'John', status: 'active' }, // No salary, no bank
        { id: 'emp-2', name: 'Jane', status: 'active', salary: 1200000, bankName: 'Bank', accountNumber: '1234567890' } // Good, but missing PFA/TIN
      ]);

      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({ companyId: 'comp-1', prorationEnabled: false });

      const preview = await service.previewRun('comp-1', 10, 2023);
      
      expect(preview.exceptions.length).toBeGreaterThan(0);
      expect(preview.exceptions).toContainEqual(expect.objectContaining({ employeeId: 'emp-1', issue: 'Missing Bank Details' }));
      expect(preview.exceptions).toContainEqual(expect.objectContaining({ employeeId: 'emp-1', issue: 'Salary Not Configured' }));
      expect(preview.exceptions).toContainEqual(expect.objectContaining({ employeeId: 'emp-2', issue: 'Missing PFA / Pension ID' }));
      expect(preview.exceptions).toContainEqual(expect.objectContaining({ employeeId: 'emp-2', issue: 'Missing TIN' }));
    });
  });

  describe('Bank File', () => {
    it('should generate a CSV bank file', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({
        id: 'RUN-1', periodMonth: 10, periodYear: 2023
      });
      mockDb.query.payslips.findMany.mockResolvedValueOnce([
        { employeeId: 'emp-1', employeeName: 'John', bankName: 'GTB', accountNumber: '123', accountName: 'John Doe', netPay: 10000 }
      ]);

      const file = await service.getBankFile('comp-1', 'RUN-1');
      expect(file?.filename).toBe('bank-file-2023-10.csv');
      expect(file?.content).toContain('emp-1,John,GTB,123,John Doe,10000');
    });
  });

  describe('Statutory: NHF / NSITF / ITF', () => {
    it('deducts NHF from net pay but keeps NSITF/ITF as employer-only cost', async () => {
      // Annual salary 1,200,000 -> gross monthly 100,000 -> basic (40%) = 40,000.
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-1', name: 'John', lastName: 'Doe', status: 'active', salary: 1200000, bankName: 'GTB', accountNumber: '123' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        nhfEnabled: true,
        nhfRate: 2.5,
        nsitfEnabled: true,
        nsitfRate: 1,
        itfEnabled: true,
        itfRate: 1,
        pensionEmployeeRate: 8,
      });

      const preview = await service.previewRun('comp-1', 10, 2023);
      const ps = preview.payslips[0];

      expect(ps.basicSalary).toBe(40000);
      expect(ps.nhfDeductions).toBe(1000); // 2.5% of 40,000
      expect(ps.nsitfContribution).toBe(1000); // 1% of gross (100,000)
      expect(ps.itfContribution).toBe(1000); // 1% of gross (100,000)
      // netPay = gross - tax - pension - nhf - loan - other; NSITF/ITF never subtracted.
      expect(ps.netPay).toBe(ps.grossPay - ps.taxDeductions - ps.pensionDeductions - ps.nhfDeductions);
      expect(preview.totalNhf).toBe(1000);
      expect(preview.totalNsitf).toBe(1000);
      expect(preview.totalItf).toBe(1000);
    });

    it('skips NHF/NSITF/ITF entirely when disabled in settings', async () => {
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-1', name: 'John', lastName: 'Doe', status: 'active', salary: 1200000, bankName: 'GTB', accountNumber: '123' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        nhfEnabled: false,
        nsitfEnabled: false,
        itfEnabled: false,
      });

      const preview = await service.previewRun('comp-1', 10, 2023);
      const ps = preview.payslips[0];
      expect(ps.nhfDeductions).toBe(0);
      expect(ps.nsitfContribution).toBe(0);
      expect(ps.itfContribution).toBe(0);
    });

    it.each([[2026, '2026-02-28'], [2028, '2028-02-29']])('dates January %i remittances to the end of February', async (periodYear, expected) => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', status: 'approved', periodMonth: 1, periodYear, payslips: [] });
      await service.markRunPaid('comp-1', 'RUN-1');
      const tasks = mockDb.values.mock.calls.find((call: any) => Array.isArray(call[0]) && call[0][0]?.title?.includes('PAYE Filing'))[0];
      expect(tasks.find((t: any) => t.type === 'nhf').dueDate).toBe(expected);
    });

    it('markRunPaid generates PAYE/Pension/NHF compliance tasks every run, but not NSITF/ITF for a mid-quarter month', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({
        id: 'RUN-1',
        status: 'approved',
        periodMonth: 10, // October: not a quarter-end (Mar/Jun/Sep/Dec) and not year-end
        periodYear: 2023,
        totalTaxes: 5000,
        totalPension: 3000,
        totalNhf: 1000,
        totalNsitf: 1000,
        totalItf: 1000,
        payslips: [],
      });

      await service.markRunPaid('comp-1', 'RUN-1');

      const insertedTasks = mockDb.values.mock.calls.find((call: any) => Array.isArray(call[0]) && call[0][0]?.title?.includes('PAYE Filing'))?.[0];
      expect(insertedTasks).toBeDefined();
      const types = insertedTasks.map((t: any) => t.type);
      expect(types).toEqual(expect.arrayContaining(['tax', 'pension', 'nhf']));
      expect(types).not.toContain('nsitf');
      expect(types).not.toContain('itf');
      const nhfTask = insertedTasks.find((t: any) => t.type === 'nhf');
      expect(nhfTask.amount).toBe(1000);
    });

    it('generates an NSITF task only on a quarter-ending run, sized to the whole quarter\'s accumulated contribution', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({
        id: 'RUN-1',
        status: 'approved',
        periodMonth: 9, // Q3 close
        periodYear: 2023,
        totalTaxes: 5000,
        totalPension: 3000,
        totalNhf: 1000,
        totalNsitf: 1200,
        totalItf: 1000,
        payslips: [],
      });
      // Jul/Aug/Sep paid runs feeding the Q3 total; this includes the current run's own row.
      mockDb.query.payrollRuns.findMany.mockResolvedValueOnce([
        { periodMonth: 7, totalNsitf: 1000 },
        { periodMonth: 8, totalNsitf: 1100 },
        { periodMonth: 9, totalNsitf: 1200 },
      ]);

      await service.markRunPaid('comp-1', 'RUN-1');

      const insertedTasks = mockDb.values.mock.calls.find((call: any) => Array.isArray(call[0]) && call[0][0]?.title?.includes('PAYE Filing'))?.[0];
      const types = insertedTasks.map((t: any) => t.type);
      expect(types).toContain('nsitf');
      expect(types).not.toContain('itf'); // September isn't year-end
      const nsitfTask = insertedTasks.find((t: any) => t.type === 'nsitf');
      expect(nsitfTask.title).toBe('Q3 2023 NSITF Contribution');
      expect(nsitfTask.amount).toBe(1000 + 1100 + 1200);
    });

    it('generates an ITF task only on the December run, sized to the whole year\'s accumulated levy', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({
        id: 'RUN-1',
        status: 'approved',
        periodMonth: 12,
        periodYear: 2023,
        totalTaxes: 5000,
        totalPension: 3000,
        totalNhf: 1000,
        totalNsitf: 1200,
        totalItf: 900,
        payslips: [],
      });
      // First call inside markRunPaid resolves the Q4 (NSITF) window, second the full year (ITF).
      mockDb.query.payrollRuns.findMany
        .mockResolvedValueOnce([
          { periodMonth: 10, totalNsitf: 1000 },
          { periodMonth: 11, totalNsitf: 1100 },
          { periodMonth: 12, totalNsitf: 1200 },
        ])
        .mockResolvedValueOnce(
          Array.from({ length: 12 }, (_, i) => ({ periodMonth: i + 1, totalItf: 800 }))
        );

      await service.markRunPaid('comp-1', 'RUN-1');

      const insertedTasks = mockDb.values.mock.calls.find((call: any) => Array.isArray(call[0]) && call[0][0]?.title?.includes('PAYE Filing'))?.[0];
      const types = insertedTasks.map((t: any) => t.type);
      expect(types).toEqual(expect.arrayContaining(['nsitf', 'itf']));
      const itfTask = insertedTasks.find((t: any) => t.type === 'itf');
      expect(itfTask.title).toBe('2023 ITF Levy');
      expect(itfTask.amount).toBe(800 * 12);
    });
  });

  describe('Remittance Schedules', () => {
    it('generates a PAYE schedule CSV with employee TIN/tax state', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', periodMonth: 10, periodYear: 2023 });
      mockDb.query.payslips.findMany.mockResolvedValueOnce([
        { employeeId: 'emp-1', employeeName: 'John Doe', grossPay: 100000, taxDeductions: 8000 },
      ]);
      mockDb.query.employees.findMany.mockResolvedValueOnce([{ id: 'emp-1', tin: 'TIN123', taxState: 'Lagos' }]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({ companyId: 'comp-1' });

      const file = await service.getRemittanceSchedule('comp-1', 'RUN-1', 'paye');
      expect(file?.filename).toBe('paye-remittance-2023-10.csv');
      expect(file?.content).toContain('John Doe,TIN123,Lagos,1200000,8000');
    });

    it('generates an ITF schedule as a single company-level levy row', async () => {
      mockDb.query.payrollRuns.findFirst.mockResolvedValueOnce({ id: 'RUN-1', periodMonth: 10, periodYear: 2023, totalGross: 500000 });
      mockDb.query.payslips.findMany.mockResolvedValueOnce([
        { employeeId: 'emp-1', employeeName: 'John Doe', itfContribution: 5000 },
      ]);
      mockDb.query.employees.findMany.mockResolvedValueOnce([]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({ companyId: 'comp-1' });

      const file = await service.getRemittanceSchedule('comp-1', 'RUN-1', 'itf');
      expect(file?.content).toContain('2023-10,500000,5000');
    });
  });

  describe('Nigerian Statutory Compliance: Minimum Wage Exemption & Relief', () => {
    it('exempts minimum wage earners (<= 840,000 NGN) from PAYE under Finance Act', async () => {
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-min', name: 'Musa', lastName: 'Ali', status: 'active', salary: 840000, bankName: 'Zenith', accountNumber: '123' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        minWageCheckEnabled: true,
        minWageAnnual: 840000,
        applyConsolidatedReliefAllowance: true,
        nhfEnabled: true,
      });

      const preview = await service.previewRun('comp-1', 10, 2024);
      const ps = preview.payslips[0];
      expect(ps.grossPay).toBe(70000); // 840,000 / 12
      expect(ps.taxDeductions).toBe(0); // Legally exempt from PAYE!
    });

    it('flags employees earning below statutory minimum wage in exceptions', async () => {
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-low', name: 'Emeka', lastName: 'Okafor', status: 'active', salary: 500000, bankName: 'Access', accountNumber: '456' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        minWageCheckEnabled: true,
        minWageAnnual: 840000,
      });

      const preview = await service.previewRun('comp-1', 10, 2024);
      expect(preview.exceptions).toContainEqual(
        expect.objectContaining({
          employeeId: 'emp-low',
          issue: expect.stringContaining('Below Statutory Minimum Wage'),
        })
      );
    });
  });

  describe('Nigeria Tax Act 2025 & PRA 2014 Worked Examples', () => {
    it('Case A: Salary below ₦800,000 pays 0% PAYE under the NTA 2025 first tax bracket', async () => {
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-low', name: 'Amaka', lastName: 'Eze', status: 'active', salary: 720000, bankName: 'GTB', accountNumber: '123' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        nhfEnabled: false,
      });

      const preview = await service.previewRun('comp-1', 10, 2026);
      const ps = preview.payslips[0];
      expect(ps.grossPay).toBe(60000); // 720,000 / 12
      expect(ps.taxDeductions).toBe(0); // 0% PAYE on first ₦800k
    });

    it('Case B & C: Non-renter vs Renter at ₦6,000,000 salary under NTA 2025', async () => {
      // Non-renter: ₦6,000,000 gross annual
      // Renter: ₦6,000,000 gross annual with ₦2,000,000 annual rent (qualifying for ₦400,000 rent relief)
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-non-renter', name: 'Biodun', lastName: 'Ade', status: 'active', salary: 6000000, bankName: 'Zenith', accountNumber: '111', annualRent: 0 },
        { id: 'emp-renter', name: 'Chioma', lastName: 'Okeke', status: 'active', salary: 6000000, bankName: 'GTB', accountNumber: '222', annualRent: 2000000 },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        nhfEnabled: false,
        pensionEmployeeRate: 8,
      });

      const preview = await service.previewRun('comp-1', 10, 2026);
      const psNonRenter = preview.payslips.find((p: any) => p.employeeId === 'emp-non-renter');
      const psRenter = preview.payslips.find((p: any) => p.employeeId === 'emp-renter');

      expect(psNonRenter).toBeDefined();
      expect(psRenter).toBeDefined();

      // Both have gross 500,000/mo
      expect(psNonRenter.grossPay).toBe(500000);
      expect(psRenter.grossPay).toBe(500000);

      // Pension base = basic (200k) + housing (100k) + transport (50k) = 350,000
      expect(psNonRenter.pensionableBase).toBe(350000);
      expect(psNonRenter.pensionDeductions).toBe(28000); // 8% of 350,000
      expect(psRenter.pensionDeductions).toBe(28000);

      // Non-renter taxable annual: 6,000,000 - 336,000 = 5,664,000
      // Tax: 0 on first 800k + 15% on 2.2m (330k) + 18% on (5,664,000 - 3,000,000 = 2,664,000) (479,520) = 809,520 / 12 = 67,460
      expect(psNonRenter.taxDeductions).toBe(67460);

      // Renter gets 20% of 2m rent = 400,000 rent relief
      // Renter taxable annual: 6,000,000 - 336,000 - 400,000 = 5,264,000
      // Tax: 0 on first 800k + 15% on 2.2m (330k) + 18% on (5,264,000 - 3,000,000 = 2,264,000) (407,520) = 737,520 / 12 = 61,460
      expect(psRenter.taxDeductions).toBe(61460);

      // Monthly tax savings for renter: 67,460 - 61,460 = ₦6,000/mo (Annual: ₦72,000 = 18% of ₦400,000)
      expect(psNonRenter.taxDeductions - psRenter.taxDeductions).toBe(6000);
      expect(psRenter.netPay).toBeGreaterThan(psNonRenter.netPay);
    });

    it('caps rent relief at statutory ₦500,000 maximum for high rent amounts', async () => {
      // Annual rent ₦3,500,000 -> 20% is ₦700,000, but capped at ₦500,000
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-high-rent', name: 'Femi', lastName: 'Kuti', status: 'active', salary: 10000000, bankName: 'Access', accountNumber: '333', annualRent: 3500000 },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        nhfEnabled: false,
      });

      const preview = await service.previewRun('comp-1', 10, 2026);
      const ps = preview.payslips[0];

      // Monthly gross: 10m / 12 = 833,333
      // Pension base = basic (40% = 333,333) + housing (50% of basic = 166,667) + transport (10% of gross = 83,333) = 583,333
      // Pension deductions = 8% of 583,333 = 46,667 / month -> 560,004 / year
      // Total reliefs = 560,004 (pension) + 500,000 (capped rent relief) = 1,060,004
      // Taxable = 10,000,000 - 1,060,004 = 8,939,996
      // Tax: 0 on 800k + 15% on 2.2m (330k) + 18% on (8,939,996 - 3,000,000 = 5,939,996) (1,069,199) = 1,399,199 / 12 = 116,600
      expect(ps.taxDeductions).toBe(116600);
    });

    it('calculates pension base strictly from component catalogue basic + housing + transport', async () => {
      // Custom salary components: basic 50%, housing 25%, transport 10%, other 15%
      mockDb.query.salaryComponents.findMany.mockResolvedValueOnce([
        { name: 'Basic Salary', type: 'earning', calculationType: 'percentage_of_gross', value: 50, active: true },
        { name: 'Housing Allowance', type: 'earning', calculationType: 'percentage_of_gross', value: 25, active: true },
        { name: 'Transport Allowance', type: 'earning', calculationType: 'percentage_of_gross', value: 10, active: true },
        { name: 'Utility Allowance', type: 'earning', calculationType: 'percentage_of_gross', value: 15, active: true },
      ]);
      mockDb.query.employees.findMany.mockResolvedValueOnce([
        { id: 'emp-custom', name: 'Zainab', lastName: 'Bello', status: 'active', salary: 12000000, bankName: 'GTB', accountNumber: '444' },
      ]);
      mockDb.query.payrollSettings.findFirst.mockResolvedValueOnce({
        companyId: 'comp-1',
        prorationEnabled: false,
        nhfEnabled: false,
        pensionEmployeeRate: 8,
      });

      const preview = await service.previewRun('comp-1', 10, 2026);
      const ps = preview.payslips[0];

      // Monthly gross = 1,000,000
      expect(ps.basicSalary).toBe(500000); // 50%
      expect(ps.housingAllowance).toBe(250000); // 25%
      expect(ps.transportAllowance).toBe(100000); // 10%
      expect(ps.otherAllowances).toBe(150000); // 15% utility
      // PRA 2014 pension base = basic + housing + transport = 500k + 250k + 100k = 850k (utility is excluded!)
      expect(ps.pensionableBase).toBe(850000);
      expect(ps.pensionDeductions).toBe(68000); // 8% of 850,000
    });
  });
});
