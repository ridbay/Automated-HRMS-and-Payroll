import { humanize } from '../../utils/humanize';
import React from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronRight,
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
import { StatStrip, StatusBadge, EmptyState, Steps } from "../../components/ui";
import { RUN_STAGES, runStage } from "./runStages";
import { PageSkeleton } from "../../components/Skeleton";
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
    return <PageSkeleton stats={6} />;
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
    { label: "Employees on Payroll", value: employeeCount },
    { label: "Gross Pay", value: formatCurrency(totalGross) },
    { label: "Total Deductions", value: formatCurrency(totalGross - totalNet) },
    { label: "Net Pay", value: formatCurrency(totalNet) },
    { label: "Active Loans", value: `${activeLoanCount} (${formatCurrency(activeLoanBalance)})` },
    { label: "Pending Compliance", value: pendingComplianceCount },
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
      <StatStrip items={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Current Run Status */}
          <section className="card p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              {periodLabel} Run
            </h3>
            <div className="mb-6">
              <Steps label="Payroll run progress" steps={RUN_STAGES} current={runStage(currentRun?.status)} />
            </div>
            {currentRun ? (
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <StatusBadge status={currentRun.status} />
                  <p className="figure text-2xl mt-3">{formatCurrency(currentRun.totalNet)} net</p>
                  <p className="text-xs text-slate-500 mt-1">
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
                  <p className="figure text-2xl">{formatCurrency(totalNet)} net (preview)</p>
                  <p className="text-xs text-slate-500 mt-1">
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
                <p className="text-xs text-slate-500 mb-2">
                  {exceptions.length} exception{exceptions.length === 1 ? "" : "s"} to resolve before running payroll
                </p>
                {exceptions.slice(0, 5).map((ex: any, i: number) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border flex items-center justify-between ${ex.severity === "red" ? "bg-rose-50/50 border-rose-100" : "bg-amber-50/50 border-amber-100"}`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{ex.employeeName}</p>
                      <p className="text-xs text-slate-500">{ex.issue}</p>
                    </div>
                    <span className="text-xs text-slate-500">{humanize(ex.type)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Runs */}
          <section className="card p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              Recent Runs
            </h3>
            {recentRuns.length === 0 ? (
              <p className="text-sm text-slate-500">No payroll runs yet.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {recentRuns.map((r: any) => (
                  <div key={r.id} className="py-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {new Date(r.periodYear, r.periodMonth - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" })}
                      </p>
                      <p className="text-xs text-slate-500">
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
          <section className="card p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold text-slate-900">
                Upcoming Remittances
              </h3>
              {pendingComplianceCount > 0 && (
                <span className="badge bg-amber-50 text-amber-700">{pendingComplianceCount}</span>
              )}
            </div>
            {upcomingRemittances.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="No pending compliance tasks." />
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

          {/* Loans */}
          <section className="card p-6 relative text-slate-900">
            <h3 className="mb-3 text-base font-semibold">
              Active Loans
            </h3>
            <div className="relative z-10 space-y-3 mb-6 max-h-56 overflow-y-auto scrollbar-hide">
              {loans.filter((l: any) => l.status === "active").length === 0 ? (
                <p className="text-xs text-slate-500">No active loans.</p>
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
              className="btn btn-secondary w-full"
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
