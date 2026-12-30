import { humanize } from '../../utils/humanize';
import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Wallet,
  Users,
  Receipt,
  ShieldCheck,
  Landmark,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNavigation } from "../../context/NavigationContext";
import {
  usePayrollDashboard,
  useComplianceTasks,
  useCompleteComplianceTask,
  useLoans,
  downloadRemittanceSchedule,
} from "../../api/client";
import { StatStrip, StatusBadge } from "../../components/ui";
import { formatDate } from "../../utils/formatDate";

// complianceTasks.type -> the remittance schedule endpoint's type param
// ('tax' is the DB/UI label for what the PAYE schedule covers).
const REMITTANCE_TYPE_BY_TASK_TYPE: Record<string, "paye" | "pension" | "nhf" | "nsitf" | "itf"> = {
  tax: "paye",
  pension: "pension",
  nhf: "nhf",
  nsitf: "nsitf",
  itf: "itf",
};

const formatCurrency = (val: number | undefined | null) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(val || 0);

const PayrollDashboard: React.FC = () => {
  const { user } = useAuth();
  const { setActiveTab } = useNavigation();
  const queryClient = useQueryClient();

  const now = new Date();
  const { data: dashboard, isLoading } = usePayrollDashboard(now.getMonth() + 1, now.getFullYear());
  const { data: complianceTasks = [] } = useComplianceTasks();
  const { data: loans = [] } = useLoans();
  const completeTask = useCompleteComplianceTask();

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
      </div>
    );
  }

  const {
    periodMonth = now.getMonth() + 1,
    periodYear = now.getFullYear(),
    currentRun,
    employeeCount = 0,
    totalGross = 0,
    totalNet = 0,
    totalTaxes = 0,
    totalPension = 0,
    exceptions = [],
    pendingComplianceCount = 0,
    upcomingRemittances = [],
    activeLoanCount = 0,
    activeLoanBalance = 0,
    recentRuns = [],
  } = dashboard || {};

  const periodLabel = new Date(periodYear, periodMonth - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

  const stats = [
    {
      label: "Employees on Payroll",
      value: employeeCount,
      icon: <Users className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
    {
      label: "Gross Pay",
      value: formatCurrency(totalGross),
      icon: <Wallet className="text-emerald-700" />,
      bg: "bg-emerald-50",
    },
    {
      label: "Net Pay",
      value: formatCurrency(totalNet),
      icon: <Receipt className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
    {
      label: "Tax + Pension",
      value: formatCurrency(totalTaxes + totalPension),
      icon: <Landmark className="text-amber-700" />,
      bg: "bg-amber-50",
    },
    {
      label: "Active Loans",
      value: `${activeLoanCount} (${formatCurrency(activeLoanBalance)})`,
      icon: <ShieldCheck className="text-rose-600" />,
      bg: "bg-rose-50",
    },
    {
      label: "Pending Compliance",
      value: pendingComplianceCount,
      icon: <AlertTriangle className={pendingComplianceCount > 0 ? "text-amber-700" : "text-emerald-700"} />,
      bg: pendingComplianceCount > 0 ? "bg-amber-50" : "bg-emerald-50",
    },
  ];

  const handleCompleteTask = (id: string) => {
    completeTask.mutate(
      { id },
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["payrollDashboard"] }) },
    );
  };

  const navigateTo = (tab: string, section?: string) => {
    if (typeof window !== "undefined") {
      const url = section ? `/payroll?tab=${tab}&section=${section}` : `/payroll?tab=${tab}`;
      window.history.pushState(null, "", url);
    }
    setActiveTab("payroll");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
              Payroll
            </h1>
          <p className="mt-1 text-sm text-slate-500">
            {periodLabel}
          </p>
        </div>
        <button
          onClick={() => setActiveTab("payroll")}
          className="btn btn-primary"
        >
          Go to Payroll <ArrowRight size={16} />
        </button>
      </section>

      {/* KPI Cards */}
      <StatStrip items={stats.map((s) => ({ label: s.label, value: s.value }))} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Current Run Status */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              {periodLabel} Run
            </h3>
            {currentRun ? (
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <StatusBadge status={currentRun.status} />
                  <p className="text-xl font-semibold text-slate-900 mt-3">{formatCurrency(currentRun.totalNet)} net</p>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    {currentRun.status === "paid" && currentRun.paidAt
                      ? `Paid ${formatDate(currentRun.paidAt)}`
                      : currentRun.status === "approved"
                        ? "Approved — ready to be marked as paid"
                        : currentRun.status === "rejected"
                          ? "Rejected — needs review"
                          : "Submitted — awaiting approval"}
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("payroll")}
                  className="btn btn-secondary"
                >
                  Manage Run <ChevronRight size={16} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <p className="text-xl font-semibold text-slate-900">{formatCurrency(totalNet)} net (preview)</p>
                  <p className="text-xs text-slate-500 font-medium mt-1">
                    No run submitted yet for {periodLabel} — figures shown are a live preview.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("payroll")}
                  className="btn btn-primary"
                >
                  Submit Run <ChevronRight size={16} />
                </button>
              </div>
            )}

            {exceptions.length > 0 && (
              <div className="mt-6 pt-6 border-t border-slate-200 space-y-3">
                <p className="text-xs font-medium text-slate-500 mb-2">
                  {exceptions.length} exception{exceptions.length === 1 ? "" : "s"} to resolve before running payroll
                </p>
                {exceptions.slice(0, 5).map((ex: any, i: number) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border flex items-center justify-between ${ex.severity === "red" ? "bg-rose-50/50 border-rose-100" : "bg-amber-50/50 border-amber-100"}`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{ex.employeeName}</p>
                      <p className="text-xs font-medium text-slate-500">{ex.issue}</p>
                    </div>
                    <span className="text-xs font-medium text-slate-500">{humanize(ex.type)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Runs */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              Recent Runs
            </h3>
            {recentRuns.length === 0 ? (
              <p className="text-sm text-slate-500 font-medium">No payroll runs yet.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentRuns.map((r: any) => (
                  <div key={r.id} className="py-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {new Date(r.periodYear, r.periodMonth - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" })}
                      </p>
                      <p className="text-xs font-medium text-slate-500">
                        {formatCurrency(r.totalNet)} net
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Compliance */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold text-slate-900">
                Upcoming Remittances
              </h3>
              {pendingComplianceCount > 0 && (
                <span className="badge bg-amber-50 text-amber-700">{pendingComplianceCount}</span>
              )}
            </div>
            {upcomingRemittances.length === 0 ? (
              <div className="p-6 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-xl">
                <CheckCircle2 size={24} className="mx-auto mb-2 text-emerald-700 opacity-50" />
                <p className="text-xs font-medium">No pending compliance tasks.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {upcomingRemittances.map((t: any) => {
                  const remittanceType = REMITTANCE_TYPE_BY_TASK_TYPE[t.type];
                  return (
                    <li key={t.id} className="py-3">
                      <p className="text-sm font-medium text-slate-900">{t.title}</p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-sm text-slate-500">Due {formatDate(t.dueDate)}</span>
                        <span className="flex gap-1">
                          {remittanceType && t.payrollRunId && (
                            <button
                              onClick={() => downloadRemittanceSchedule(t.payrollRunId, remittanceType).catch(() => {})}
                              className="btn btn-ghost btn-sm"
                            >
                              Schedule
                            </button>
                          )}
                          <button
                            onClick={() => handleCompleteTask(t.id)}
                            disabled={completeTask.isPending}
                            className="btn btn-secondary btn-sm"
                          >
                            Mark done
                          </button>
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Payroll Configuration & Management quick access */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-base font-semibold text-slate-900 mb-4">
              Payroll Setup & Rules
            </h3>
            <p className="text-xs text-slate-500 font-medium mb-6">
              Configure statutory compliance, salary rules, pay grade bands, and staff loans.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigateTo("loans")}
                className="p-3 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 rounded-lg text-left transition-all group"
              >
                <span className="text-xs font-medium text-indigo-600 block mb-1">Loans & Adv</span>
                <span className="text-xs font-medium text-slate-700 group-hover:text-indigo-900">Staff Loans →</span>
              </button>
              <button
                onClick={() => navigateTo("settings", "general")}
                className="p-3 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-lg text-left transition-all group"
              >
                <span className="text-xs font-medium text-emerald-700 block mb-1">Config</span>
                <span className="text-xs font-medium text-slate-700 group-hover:text-emerald-900">General Rules →</span>
              </button>
              <button
                onClick={() => navigateTo("settings", "components")}
                className="p-3 bg-slate-50 hover:bg-amber-50 hover:border-amber-200 border border-slate-200 rounded-lg text-left transition-all group"
              >
                <span className="text-xs font-medium text-amber-700 block mb-1">Components</span>
                <span className="text-xs font-medium text-slate-700 group-hover:text-amber-900">Components →</span>
              </button>
              <button
                onClick={() => navigateTo("settings", "grades")}
                className="p-3 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 rounded-lg text-left transition-all group"
              >
                <span className="text-xs font-medium text-indigo-600 block mb-1">Grading</span>
                <span className="text-xs font-medium text-slate-700 group-hover:text-indigo-900">Pay Grades →</span>
              </button>
            </div>
          </section>

          {/* Loans */}
          <section className="card p-6 relative text-slate-900">
            <h3 className="text-sm font-semibold text-indigo-600 mb-6 relative z-10">
              Active Loans
            </h3>
            <div className="relative z-10 space-y-3 mb-6 max-h-56 overflow-y-auto scrollbar-hide">
              {loans.filter((l: any) => l.status === "active").length === 0 ? (
                <p className="text-xs text-indigo-600 font-medium">No active loans.</p>
              ) : (
                loans
                  .filter((l: any) => l.status === "active")
                  .slice(0, 5)
                  .map((l: any) => (
                    <div key={l.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                      <p className="text-sm font-medium">{l.employeeName}</p>
                      <div className="flex justify-between items-center mt-2">
                        <span className="text-xs font-medium text-indigo-600">Balance</span>
                        <span className="text-xs font-medium">{formatCurrency(l.remainingBalance)}</span>
                      </div>
                    </div>
                  ))
              )}
            </div>
            <button
              onClick={() => navigateTo("loans")}
              className="btn btn-primary z-10 w-full"
            >
              Manage Loans
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PayrollDashboard;
