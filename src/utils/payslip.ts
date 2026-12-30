export interface PayslipAmounts {
  allowances: number;
  housingAllowance?: number | null;
  transportAllowance?: number | null;
  otherAllowances?: number | null;
  taxDeductions: number;
  pensionDeductions: number;
  nhfDeductions?: number | null;
  loanDeductions?: number | null;
  otherDeductions?: number | null;
}

type Line = { l: string; v: number };
const present = (lines: { l: string; v?: number | null }[]) => lines.filter((x): x is Line => !!x.v);

/** Everything taken from gross pay. Gross minus the sum of these is net pay. */
export const deductionLines = (p: PayslipAmounts): Line[] => [
  { l: 'Income Tax (PAYE)', v: p.taxDeductions || 0 },
  { l: 'Pension Contribution', v: p.pensionDeductions || 0 },
  ...present([
    { l: 'National Housing Fund (NHF)', v: p.nhfDeductions },
    { l: 'Loan Repayment', v: p.loanDeductions },
    { l: 'Other Deductions', v: p.otherDeductions },
  ]),
];

export const totalDeductions = (p: PayslipAmounts): number =>
  deductionLines(p).reduce((sum, line) => sum + line.v, 0);

/** Housing, transport and other. Payslips from before the split was stored show one total. */
export const allowanceLines = (p: PayslipAmounts): Line[] => {
  const split = present([
    { l: 'Housing Allowance', v: p.housingAllowance },
    { l: 'Transport Allowance', v: p.transportAllowance },
    { l: 'Other Allowances', v: p.otherAllowances },
  ]);
  const splitTotal = split.reduce((sum, line) => sum + line.v, 0);
  return splitTotal === p.allowances && split.length > 0 ? split : [{ l: 'Allowances', v: p.allowances || 0 }];
};
