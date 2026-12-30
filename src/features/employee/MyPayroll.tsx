import { humanize } from '../../utils/humanize';
import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Eye, EyeOff, FileText, Printer, History, ArrowLeft, ChevronRight } from "lucide-react";
import { PageHeader, Section } from "../../components/ui";
import { formatDate } from "../../utils/formatDate";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  CartesianGrid,
} from "recharts";
import { useMyCompensation, useMyPayslips, useMyProfile } from "../../api/client";
import { CHART, axisTick } from "../../utils/chart";

const formatCurrency = (val: number | undefined | null) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(val || 0);

const periodLabel = (month: number, year: number) =>
  new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

// Compact integer → English words converter, used for the payslip's amount-in-words line.
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
function numberToWords(n: number): string {
  if (n === 0) return "Zero";
  const chunk = (num: number): string => {
    if (num === 0) return "";
    if (num < 20) return ONES[num];
    if (num < 100) return `${TENS[Math.floor(num / 10)]}${num % 10 ? "-" + ONES[num % 10] : ""}`;
    return `${ONES[Math.floor(num / 100)]} Hundred${num % 100 ? " " + chunk(num % 100) : ""}`;
  };
  const scales = [{ v: 1_000_000_000, l: "Billion" }, { v: 1_000_000, l: "Million" }, { v: 1_000, l: "Thousand" }];
  let remaining = Math.floor(n);
  const parts: string[] = [];
  for (const { v, l } of scales) {
    if (remaining >= v) {
      parts.push(`${chunk(Math.floor(remaining / v))} ${l}`);
      remaining %= v;
    }
  }
  if (remaining > 0) parts.push(chunk(remaining));
  return parts.join(" ").trim();
}
const amountInWords = (naira: number) => `${numberToWords(Math.floor(naira))} Naira Only`;

const MyPayroll: React.FC = () => {
  const { data: profile, isLoading: isProfileLoading } = useMyProfile();
  const { data: compData, isLoading: isCompLoading } = useMyCompensation();
  const { data: payslips, isLoading: isPayslipsLoading } = useMyPayslips();

  const [activeView, setActiveView] = useState<"dashboard" | "payslip" | "history" | "compensation">("dashboard");
  const [showValues, setShowValues] = useState(true);
  const [selectedPayslip, setSelectedPayslip] = useState<any>(null);

  const latestPayslip = payslips?.[0];
  const displayedPayslip = selectedPayslip || latestPayslip;

  const ytdGross = useMemo(() => {
    if (!payslips || !latestPayslip) return 0;
    return payslips.filter((p: any) => p.periodYear === latestPayslip.periodYear).reduce((sum: number, p: any) => sum + p.grossPay, 0);
  }, [payslips, latestPayslip]);

  const salaryDistribution = displayedPayslip
    ? [
        { name: "Basic Salary", value: displayedPayslip.basicSalary, color: "var(--brand-primary)" },
        { name: "Allowances", value: displayedPayslip.allowances, color: CHART.positive },
        { name: "Bonuses", value: displayedPayslip.bonuses || 0, color: CHART.warning },
      ].filter((d) => d.value > 0)
    : [];

  const salaryHistory = useMemo(
    () =>
      (payslips || [])
        .slice(0, 6)
        .reverse()
        .map((p: any) => ({ month: new Date(p.periodYear, p.periodMonth - 1, 1).toLocaleString("en-US", { month: "short" }), amount: p.netPay })),
    [payslips]
  );

  const isLoading = isProfileLoading || isCompLoading || isPayslipsLoading;

  const deductionsOf = (p: any) =>
    p.taxDeductions + p.pensionDeductions + (p.loanDeductions || 0) + (p.otherDeductions || 0);
  const money = (amount: number) => (showValues ? formatCurrency(amount) : "₦ ••••••");
  const openPayslip = (p: any) => {
    setSelectedPayslip(p);
    setActiveView("payslip");
  };

  const renderDashboard = () => {
    if (!latestPayslip) {
      return (
        <div className="card p-6 text-center">
          <h2 className="text-base font-semibold text-slate-900">No payslips yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Your first one appears here once payroll has been run and paid.
          </p>
        </div>
      );
    }
    return (
      <div className="space-y-6 pb-12">
        <section className="card p-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-1">
                <p className="text-sm text-slate-500">
                  Take-home pay, {periodLabel(latestPayslip.periodMonth, latestPayslip.periodYear)}
                </p>
                <button
                  onClick={() => setShowValues(!showValues)}
                  aria-label={showValues ? "Hide amounts" : "Show amounts"}
                  title={showValues ? "Hide amounts" : "Show amounts"}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  {showValues ? <Eye size={16} /> : <EyeOff size={16} />}
                </button>
              </div>
              <p className="text-3xl font-semibold tabular-nums text-slate-900">{money(latestPayslip.netPay)}</p>
              {latestPayslip.paidAt && (
                <p className="mt-1 text-sm text-slate-500">Paid {formatDate(latestPayslip.paidAt)}</p>
              )}
            </div>
            <button onClick={() => openPayslip(latestPayslip)} className="btn btn-primary">
              <FileText size={16} /> View payslip
            </button>
          </div>
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
            {[
              { label: "Gross pay", value: latestPayslip.grossPay },
              { label: "Deductions", value: deductionsOf(latestPayslip) },
              { label: `Gross pay so far in ${latestPayslip.periodYear}`, value: ytdGross },
            ].map((item) => (
              <div key={item.label}>
                <dt className="text-sm text-slate-500">{item.label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{money(item.value)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Section
          title="Recent payslips"
          flush
          action={
            <button onClick={() => setActiveView("history")} className="btn-link">
              View all
            </button>
          }
        >
          <ul className="divide-y divide-slate-200 border-t border-slate-200">
            {payslips.slice(0, 3).map((p: any) => (
              <li key={p.id}>
                <button
                  onClick={() => openPayslip(p)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-3 text-left text-sm transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2"
                >
                  <span className="font-medium text-slate-900">{periodLabel(p.periodMonth, p.periodYear)}</span>
                  <span className="flex items-center gap-3 tabular-nums text-slate-700">
                    {money(p.netPay)}
                    <ChevronRight size={16} className="text-slate-400" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    );
  };

  const renderPayslip = () => {
    if (!displayedPayslip) return null;
    const totalDeductions = displayedPayslip.taxDeductions + displayedPayslip.pensionDeductions + (displayedPayslip.loanDeductions || 0) + (displayedPayslip.otherDeductions || 0);
    return (
      <div className="max-w-4xl mx-auto pb-12">
        <button onClick={() => setActiveView("dashboard")} className="btn-link mb-6 print:hidden">
          <ArrowLeft size={16} /> Back to Dashboard
        </button>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden print:border-none">
          <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start print:bg-white print:text-black text-slate-900">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center print:border print:border-black">
                <span className="font-semibold text-xl">Z</span>
              </div>
              <div>
                <h2 className="text-xl font-semibold">ZenHR Systems</h2>
                <p className="text-slate-500 text-xs font-medium print:text-slate-500">Payroll Department</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-medium text-slate-500 mb-1">Payslip For</p>
              <h3 className="text-base font-semibold">{periodLabel(displayedPayslip.periodMonth, displayedPayslip.periodYear)}</h3>
              {displayedPayslip.paidAt && <p className="text-xs text-emerald-700 font-medium mt-1 print:text-black">Paid on {new Date(displayedPayslip.paidAt).toLocaleDateString()}</p>}
            </div>
          </div>

          <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex flex-wrap gap-y-6 justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Employee</p>
              <p className="text-sm font-semibold text-slate-900">{profile?.name} {profile?.lastName}</p>
              <p className="text-xs text-slate-500 font-medium">ID: {profile?.id}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Role</p>
              <p className="text-sm font-medium text-slate-900">{humanize(profile?.role)}</p>
              <p className="text-xs text-slate-500 font-medium">{profile?.department}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Bank Details</p>
              <p className="text-sm font-medium text-slate-900">{profile?.bankName || "Not on file"}</p>
              {profile?.accountNumber && <p className="text-xs text-slate-500 font-medium">****{String(profile.accountNumber).slice(-4)}</p>}
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-6">
              <h4 className="text-sm font-semibold text-slate-500 border-b border-slate-200 pb-2">Earnings</h4>
              <div className="space-y-4">
                {[
                  { l: "Basic Salary", v: displayedPayslip.basicSalary },
                  { l: "Allowances", v: displayedPayslip.allowances },
                  { l: "Bonuses", v: displayedPayslip.bonuses || 0 },
                ].map((m, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-600">{m.l}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(m.v)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-900">Total Gross</span>
                <span className="text-base font-semibold text-emerald-700">{formatCurrency(displayedPayslip.grossPay)}</span>
              </div>
            </div>

            <div className="space-y-6">
              <h4 className="text-sm font-semibold text-slate-500 border-b border-slate-200 pb-2">Deductions</h4>
              <div className="space-y-4">
                {[
                  { l: "Income Tax (PAYE)", v: displayedPayslip.taxDeductions },
                  { l: "Pension Contribution", v: displayedPayslip.pensionDeductions },
                  ...(displayedPayslip.loanDeductions ? [{ l: "Loan Repayment", v: displayedPayslip.loanDeductions }] : []),
                  ...(displayedPayslip.otherDeductions ? [{ l: "Other Deductions", v: displayedPayslip.otherDeductions }] : []),
                ].map((m, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-slate-600">{m.l}</span>
                    <span className="font-semibold text-rose-600 tabular-nums">-{formatCurrency(m.v)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-900">Total Deductions</span>
                <span className="text-base font-semibold text-rose-600">-{formatCurrency(totalDeductions)}</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-6 flex flex-col items-center justify-center border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 mb-2">Net Pay (Take Home)</p>
            <h2 className="text-3xl font-semibold text-slate-900 mb-2">{formatCurrency(displayedPayslip.netPay)}</h2>
            <div className="px-4 py-2 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-500">
              {amountInWords(displayedPayslip.netPay)}
            </div>
          </div>

          <div className="p-6 border-t border-slate-200 flex justify-end gap-4 print:hidden">
            <button onClick={() => window.print()} className="btn btn-secondary">
              <Printer size={16} /> Print
            </button>
            <button onClick={() => window.print()} className="btn btn-primary">
              <Download size={16} /> Save as PDF
            </button>
          </div>
        </div>
        <p className="text-center mt-6 text-xs text-slate-500 font-medium print:hidden">
          Confidential Document • Generated by ZenHR System • {new Date().toLocaleDateString()}
        </p>
      </div>
    );
  };

  const renderHistory = () => (
    <div className="space-y-6 pb-12">
      <button onClick={() => setActiveView("dashboard")} className="btn-link">
        <ArrowLeft size={16} /> Back to Dashboard
      </button>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {(!payslips || payslips.length === 0) ? (
          <div className="text-center py-12">
            <History className="mx-auto text-slate-300 mb-4" size={24} />
            <h2 className="text-base font-semibold text-slate-400">No payslip history yet</h2>
          </div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b">
              <tr>
                <th className="px-6 py-3">Period</th>
                <th className="px-6 py-3">Gross</th>
                <th className="px-6 py-3">Deductions</th>
                <th className="px-6 py-3">Net Pay</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {payslips.map((p: any) => (
                <tr key={p.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-3 text-sm font-semibold text-slate-900">{periodLabel(p.periodMonth, p.periodYear)}</td>
                  <td className="px-6 py-3 text-sm font-medium text-slate-600">{formatCurrency(p.grossPay)}</td>
                  <td className="px-6 py-3 text-sm font-medium text-rose-600">-{formatCurrency(p.taxDeductions + p.pensionDeductions + (p.loanDeductions || 0) + (p.otherDeductions || 0))}</td>
                  <td className="px-6 py-3 text-sm font-semibold text-emerald-700">{formatCurrency(p.netPay)}</td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={() => { setSelectedPayslip(p); setActiveView("payslip"); }} className="btn btn-secondary btn-sm">
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  const renderCompensation = () => (
    <div className="space-y-6 pb-12">
      <button onClick={() => setActiveView("dashboard")} className="btn-link">
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-base font-semibold text-slate-900 mb-6">Latest Payslip Structure</h3>
          {salaryDistribution.length === 0 ? (
            <p className="text-sm text-slate-500 font-medium text-center py-12">No payslip data available yet.</p>
          ) : (
            <>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={salaryDistribution} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {salaryDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-6">
                {salaryDistribution.map((d, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                    <div>
                      <p className="text-sm font-medium text-slate-600">{d.name}</p>
                      <p className="text-xs text-slate-500 font-medium">{((d.value / displayedPayslip.grossPay) * 100).toFixed(0)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-base font-semibold text-slate-900 mb-6">Net Pay Progression</h3>
          {salaryHistory.length === 0 ? (
            <p className="text-sm text-slate-500 font-medium text-center py-12">Not enough history yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salaryHistory}>
                  <CartesianGrid stroke={CHART.grid} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={axisTick} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Area type="monotone" dataKey="amount" stroke="var(--brand-primary)" fill="rgb(var(--color-primary-100))" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <section className="card p-6 relative text-slate-900">
        <div className="relative z-10 max-w-2xl">
          <h3 className="text-base font-semibold mb-6">Total Rewards Statement</h3>
          <p className="text-slate-500 font-medium mb-6 text-base">Your compensation goes beyond your monthly salary. ZenHR invests in your future and well-being.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { l: "Annual Salary", v: compData ? compData.baseSalary * 12 : 0 },
              { l: "Health Benefits (Annual)", v: compData?.benefits?.healthPremium ? compData.benefits.healthPremium * 12 : 0 },
              { l: "Pension Match (Annual)", v: compData?.benefits?.employerMatchRate ? compData.baseSalary * (compData.benefits.employerMatchRate / 100) * 12 : 0 },
            ].map((item, i) => (
              <div key={i}>
                <p className="text-xs font-medium text-indigo-600 mb-2">{item.l}</p>
                <p className="text-xl font-semibold">{formatCurrency(item.v)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );

  if (isLoading) {
    return (
      <div className="p-6 flex justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div>
      {activeView === "dashboard" && (
        <div className="mb-6">
          <PageHeader
            title="Pay"
            actions={
              latestPayslip && (
                <button onClick={() => setActiveView("compensation")} className="btn btn-secondary">
                  Total compensation
                </button>
              )
            }
          />
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={activeView} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }}>
          {activeView === "dashboard" && renderDashboard()}
          {activeView === "payslip" && renderPayslip()}
          {activeView === "history" && renderHistory()}
          {activeView === "compensation" && renderCompensation()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default MyPayroll;
