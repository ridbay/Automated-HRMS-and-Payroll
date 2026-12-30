import { describe, it, expect } from 'vitest';
import { allowanceLines, deductionLines, totalDeductions } from '../utils/payslip';

const slip = {
  allowances: 330000, housingAllowance: 110000, transportAllowance: 55000, otherAllowances: 165000,
  taxDeductions: 74966, pensionDeductions: 30800, nhfDeductions: 5500, loanDeductions: 0, otherDeductions: 0,
};

describe('payslip amounts', () => {
  it('counts NHF, so gross minus deductions is net pay', () => {
    expect(550000 - totalDeductions(slip)).toBe(438734);
    expect(deductionLines(slip).map((x) => x.l)).toEqual(['Income Tax (PAYE)', 'Pension Contribution', 'National Housing Fund (NHF)']);
  });
  it('shows the allowance split only when it accounts for the whole total', () => {
    expect(allowanceLines(slip)).toHaveLength(3);
    expect(allowanceLines({ ...slip, housingAllowance: 0, transportAllowance: 0, otherAllowances: 0 })).toEqual([{ l: 'Allowances', v: 330000 }]);
  });
});
