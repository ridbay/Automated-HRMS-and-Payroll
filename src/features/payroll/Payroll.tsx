import { humanize } from '../../utils/humanize';
import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Settings,
  History,
  Download,
  CheckCircle2,
  AlertCircle,
  Send,
  Calculator,
  ShieldCheck,
  LayoutGrid,
  Clock,
  Banknote,
  Lock,
  Unlock,
  FileCheck,
  ChevronDown,
  Gavel,
  Landmark,
  TrendingUp,
  X,
  DollarSign,
  Loader2,
  Trash2,
  Pencil,
  Zap,
  Search,
  RotateCcw,
  Check,
} from "lucide-react";
import { useNavigation } from "../../context/NavigationContext";
import { useAuth } from "../../context/AuthContext";
import { usePopup } from "../../components/PopupProvider";
import {
  useEmployees,
  usePayrollDashboard,
  usePayrollPreview,
  useRecomputePayrollPreview,
  useSubmitPayrollRun,
  usePayrollRuns,
  usePayrollRun,
  useApprovePayrollRun,
  useRejectPayrollRun,
  useMarkPayrollRunPaid,
  useDisbursePayrollRun,
  downloadPayrollBankFile,
  useComplianceTasks,
  useCompleteComplianceTask,
  useTaxBrackets,
  useUpdateTaxBrackets,
  useLoans,
  useCreateLoan,
  useUpdateLoan,
  useDeleteLoan,
  useLoanRepayments,
  useRecordLoanRepayment,
  useSalaryComponents,
  useCreateSalaryComponent,
  useUpdateSalaryComponent,
  useDeleteSalaryComponent,
  usePayGrades,
  useCreatePayGrade,
  useUpdatePayGrade,
  useDeletePayGrade,
  usePayrollSettings,
  useUpdatePayrollSettings,
} from "../../api/client";
import { StatStrip } from "../../components/ui";
import { formatDate } from "../../utils/formatDate";

const WRITE_ROLES = ["SUPER_ADMIN", "HR_ADMIN", "PAYROLL_OFFICER"];

const formatCurrency = (val: number | undefined | null) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(val || 0);

const periodLabel = (month: number, year: number) =>
  new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" });

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-slate-100 text-slate-500 border-slate-200",
  pending_approval: "bg-amber-50 text-amber-700 border-amber-100",
  approved: "bg-indigo-50 text-indigo-600 border-indigo-100",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-100",
  rejected: "bg-rose-50 text-rose-600 border-rose-100",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_approval: "Pending Approval",
  approved: "Approved · Ready to Pay",
  paid: "Paid",
  rejected: "Rejected",
};

interface PayrollProps {
  initialTab?: "dashboard" | "wizard" | "compliance" | "loans" | "history" | "settings";
}

const Payroll: React.FC<PayrollProps> = ({ initialTab = "dashboard" }) => {
  const { setActiveTab: setGlobalTab } = useNavigation();
  const { user } = useAuth();
  const { alert: popupAlert, confirm, prompt } = usePopup();
  const canManage = !!user && WRITE_ROLES.includes(user.role);
  const isViewOnly = !canManage;

  const now = new Date();
  const [periodMonth, setPeriodMonth] = useState(now.getMonth() + 1);
  const [periodYear, setPeriodYear] = useState(now.getFullYear());
  const [activeTab, setActiveTab] = useState<
    "dashboard" | "wizard" | "compliance" | "loans" | "history" | "settings"
  >(initialTab);
  const [wizardStep, setWizardStep] = useState(1);
  const [overrides, setOverrides] = useState<Record<string, { bonuses?: number; otherDeductions?: number }>>({});
  const [livePreview, setLivePreview] = useState<any>(null);

  // Loan state
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [editingLoan, setEditingLoan] = useState<any | null>(null);
  const [scheduleLoanId, setScheduleLoanId] = useState<string | null>(null);
  const [loanSearch, setLoanSearch] = useState("");
  const [loanStatusFilter, setLoanStatusFilter] = useState("all");

  // Settings & configuration state
  const [settingsSection, setSettingsSection] = useState<"general" | "components" | "grades">("general");
  const [showComponentModal, setShowComponentModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<any | null>(null);
  const [componentTypeFilter, setComponentTypeFilter] = useState<"all" | "earning" | "deduction">("all");
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [editingGrade, setEditingGrade] = useState<any | null>(null);

  // Synchronize with URL search query if provided (e.g. ?tab=loans or ?tab=settings&section=components)
  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.search) {
      try {
        const search = new URLSearchParams(window.location.search);
        const tabParam = search.get("tab");
        const sectionParam = search.get("section");
        if (tabParam && ["dashboard", "wizard", "compliance", "loans", "history", "settings"].includes(tabParam)) {
          setActiveTab(tabParam as any);
        }
        if (sectionParam && ["general", "components", "grades"].includes(sectionParam)) {
          setSettingsSection(sectionParam as any);
        }
      } catch {
        // safe fallback
      }
    }
  }, []);

  const shiftPeriod = (delta: number) => {
    let m = periodMonth + delta;
    let y = periodYear;
    if (m > 12) { m = 1; y += 1; }
    if (m < 1) { m = 12; y -= 1; }
    setPeriodMonth(m);
    setPeriodYear(y);
    setLivePreview(null);
    setOverrides({});
  };

  const { data: employees } = useEmployees();
  const { data: dashboard, isLoading: isDashboardLoading } = usePayrollDashboard(periodMonth, periodYear);
  const { data: runs } = usePayrollRuns();

  const latestRunForPeriod = useMemo(() => {
    if (!runs) return null;
    const matches = runs.filter((r: any) => r.periodMonth === periodMonth && r.periodYear === periodYear);
    if (matches.length === 0) return null;
    return [...matches].sort((a: any, b: any) => (a.createdAt < b.createdAt ? 1 : -1))[0];
  }, [runs, periodMonth, periodYear]);

  const activeRunSummary = latestRunForPeriod && latestRunForPeriod.status !== "rejected" ? latestRunForPeriod : null;
  const { data: runDetail } = usePayrollRun(activeRunSummary?.id);
  const { data: previewData, isLoading: isPreviewLoading } = usePayrollPreview(periodMonth, periodYear);
  const recomputeMutation = useRecomputePayrollPreview();
  const submitMutation = useSubmitPayrollRun();
  const approveMutation = useApprovePayrollRun();
  const rejectMutation = useRejectPayrollRun();
  const markPaidMutation = useMarkPayrollRunPaid();
  const disburseMutation = useDisbursePayrollRun();

  const { data: complianceTasks } = useComplianceTasks(activeTab === "compliance" || activeTab === "dashboard" || wizardStep === 7);
  const completeComplianceMutation = useCompleteComplianceTask();
  const { data: taxBrackets } = useTaxBrackets(activeTab === "compliance");
  const updateTaxBracketsMutation = useUpdateTaxBrackets();
  const [bracketDraft, setBracketDraft] = useState<any[] | null>(null);
  const brackets = bracketDraft ?? taxBrackets ?? [];

  const { data: loans, isLoading: isLoansLoading } = useLoans(activeTab === "loans" || wizardStep === 3);
  const createLoanMutation = useCreateLoan?.() || { mutate: () => {}, isPending: false };
  const updateLoanMutation = useUpdateLoan?.() || { mutate: () => {}, isPending: false };
  const deleteLoanMutation = useDeleteLoan?.() || { mutate: () => {}, isPending: false };
  const recordLoanRepaymentMutation = useRecordLoanRepayment?.() || { mutate: () => {}, isPending: false };
  const { data: scheduleRepayments, isLoading: isScheduleLoading } = useLoanRepayments(scheduleLoanId || undefined);

  const { data: salaryComponents, isLoading: isComponentsLoading } = useSalaryComponents(activeTab === "settings" && settingsSection === "components");
  const createComponentMutation = useCreateSalaryComponent?.() || { mutate: () => {}, isPending: false };
  const updateComponentMutation = useUpdateSalaryComponent?.() || { mutate: () => {}, isPending: false };
  const deleteComponentMutation = useDeleteSalaryComponent?.() || { mutate: () => {}, isPending: false };

  const { data: payGrades, isLoading: isGradesLoading } = usePayGrades(activeTab === "settings" && settingsSection === "grades");
  const createGradeMutation = useCreatePayGrade?.() || { mutate: () => {}, isPending: false };
  const updateGradeMutation = useUpdatePayGrade?.() || { mutate: () => {}, isPending: false };
  const deleteGradeMutation = useDeletePayGrade?.() || { mutate: () => {}, isPending: false };

  const { data: payrollSettings, isLoading: isSettingsLoading } = usePayrollSettings(activeTab === "settings" && settingsSection === "general");
  const updateSettingsMutation = useUpdatePayrollSettings?.() || { mutate: () => {}, isPending: false };
  const [settingsDraft, setSettingsDraft] = useState<any | null>(null);

  const isRunLocked = !!activeRunSummary;
  const wizardData = isRunLocked ? runDetail : livePreview || previewData;
  const payslips: any[] = wizardData?.payslips || [];
  const isWizardLoading = isRunLocked ? !runDetail : isPreviewLoading;
  // Red-severity exceptions block submission server-side (missing bank details,
  // unconfigured salary, below minimum wage) — surface that before the user hits
  // Submit and gets a rejection, rather than only after.
  const blockingExceptions: any[] = (wizardData?.exceptions || []).filter((ex: any) => ex.severity === "red");

  const employeeName = (id?: string) => {
    if (!id) return "—";
    const emp = employees?.find((e: any) => e.id === id);
    return emp ? `${emp.name} ${emp.lastName || ""}`.trim() : id;
  };

  const handleBonusChange = (employeeId: string, value: number) => {
    const next = { ...overrides, [employeeId]: { ...overrides[employeeId], bonuses: value } };
    setOverrides(next);
  };

  const recompute = (next: Record<string, any>) => {
    recomputeMutation.mutate(
      { periodMonth, periodYear, overrides: next },
      { onSuccess: (data) => setLivePreview(data) }
    );
  };

  const handleSubmitRun = async () => {
    if (!(await confirm(`Submit ${periodLabel(periodMonth, periodYear)} payroll for approval? This locks in ${payslips.length} payslips for review.`))) return;
    submitMutation.mutate(
      { periodMonth, periodYear, overrides },
      {
        onSuccess: () => {
          setLivePreview(null);
          popupAlert("Payroll run submitted for approval.", "Submitted");
        },
        onError: (e: any) => popupAlert(e.message, "Error"),
      }
    );
  };

  const handleApprove = async () => {
    if (!activeRunSummary) return;
    if (!(await confirm("Approve this payroll run? It will become eligible for payment."))) return;
    approveMutation.mutate(activeRunSummary.id, { onError: (e: any) => popupAlert(e.message, "Error") });
  };

  const handleReject = async () => {
    if (!activeRunSummary) return;
    const reason = await prompt("Reason for rejecting this run:", "", "Reject Payroll Run");
    if (reason === null) return;
    rejectMutation.mutate({ runId: activeRunSummary.id, reason }, { onError: (e: any) => popupAlert(e.message, "Error") });
  };

  const handleMarkPaid = async () => {
    if (!activeRunSummary) return;
    if (!(await confirm(`Mark ${periodLabel(periodMonth, periodYear)} payroll as paid? This finalizes disbursement and schedules statutory remittances.`))) return;
    markPaidMutation.mutate(activeRunSummary.id, {
      onSuccess: () => setWizardStep(7),
      onError: (e: any) => popupAlert(e.message, "Error"),
    });
  };

  const handleDisburseMonnify = async () => {
    if (!activeRunSummary) return;
    if (!(await confirm(`Disburse ${periodLabel(periodMonth, periodYear)} payroll via Monnify batch transfer? Funds will be paid directly to employee accounts.`))) return;
    disburseMutation.mutate(activeRunSummary.id, {
      onSuccess: (data: any) => {
        popupAlert(`Disbursement initiated via Monnify! Status: ${data.status || 'Processing'}. Reference: ${data.batchReference || data.reference || 'Complete'}`, "Disbursement Submitted");
        setWizardStep(7);
      },
      onError: (e: any) => popupAlert(e.message, "Disbursement Error"),
    });
  };

  const goToRun = (run: any) => {
    setPeriodMonth(run.periodMonth);
    setPeriodYear(run.periodYear);
    setActiveTab("wizard");
    setWizardStep(5);
  };

  const saveBrackets = () => {
    updateTaxBracketsMutation.mutate(brackets, {
      onSuccess: () => { setBracketDraft(null); popupAlert("Tax brackets updated.", "Saved"); },
      onError: (e: any) => popupAlert(e.message, "Error"),
    });
  };

  const settings = settingsDraft ?? payrollSettings;

  const renderDashboard = () => (
    <div className="space-y-6 pb-12">
      <div className="bg-white rounded-xl p-6 border border-slate-200 overflow-hidden relative">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-3">
              <button aria-label="Previous month" title="Previous month" onClick={() => shiftPeriod(-1)} className="btn btn-ghost btn-icon btn-sm">
                <ChevronDown size={16} className="rotate-90" />
              </button>
              <h2 className="text-xl font-semibold text-slate-900">
                {periodLabel(periodMonth, periodYear)} Payroll
              </h2>
              <button aria-label="Next month" title="Next month" onClick={() => shiftPeriod(1)} className="btn btn-ghost btn-icon btn-sm">
                <ChevronDown size={16} className="-rotate-90" />
              </button>
            </div>
            <div className="flex items-center gap-4 mt-4">
              <span className={`px-4 py-2 rounded-lg text-xs font-medium border ${STATUS_STYLES[activeRunSummary?.status || "draft"]}`}>
                {activeRunSummary ? STATUS_LABELS[activeRunSummary.status] : "No Run Yet · Preview"}
              </span>
              {activeRunSummary?.dueDate && (
                <p className="text-sm font-medium text-slate-500">Due {formatDate(activeRunSummary.dueDate)}</p>
              )}
            </div>
          </div>
          {!isViewOnly && (
            <button
              onClick={() => { setActiveTab("wizard"); setWizardStep(activeRunSummary ? 5 : 1); }}
              className="btn btn-primary"
            >
              <Calculator size={16} /> {activeRunSummary ? "Continue Processing" : "Start Payroll Run"}
            </button>
          )}
        </div>
      </div>

      <StatStrip
        items={[
          { label: "Total Employees", val: dashboard?.employeeCount, isCurrency: false },
          { label: "Gross Payroll", val: dashboard?.totalGross, isCurrency: true },
          { label: "Total Deductions", val: (dashboard?.totalTaxes || 0) + (dashboard?.totalPension || 0) + (dashboard?.totalLoanDeductions || 0), isCurrency: true },
          { label: "Net Payroll", val: dashboard?.totalNet, isCurrency: true },
        ].map((s) => ({ label: s.label, value: isDashboardLoading ? "—" : s.isCurrency ? formatCurrency(s.val) : (s.val ?? 0) }))}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/30">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Payroll Exceptions</h3>
                <p className="text-xs text-slate-500 font-medium">Items to resolve before approval.</p>
              </div>
              {(dashboard?.exceptions?.length || 0) > 0 && (
                <span className="badge bg-rose-50 text-rose-700">{dashboard.exceptions.length}</span>
              )}
            </div>
            <div className="divide-y divide-slate-200">
              {(!dashboard?.exceptions || dashboard.exceptions.length === 0) && (
                <div className="p-6 text-center text-sm text-slate-500 font-medium">No exceptions — every active employee is payroll-ready.</div>
              )}
              {dashboard?.exceptions?.slice(0, 8).map((ex: any, i: number) => (
                <div key={i} className="p-6 flex items-center justify-between group hover:bg-slate-50/50 transition-all">
                  <div className="flex items-center gap-6">
                    <div className={`w-2 h-10 rounded-full ${ex.severity === "red" ? "bg-rose-500" : "bg-amber-500"}`} />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{ex.employeeName}</p>
                      <p className={`text-xs font-medium ${ex.severity === "red" ? "text-rose-600" : "text-amber-700"}`}>{ex.issue}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-medium text-slate-500">{humanize(ex.type)}</span>
                    <button
                      onClick={() => setGlobalTab("workforce")}
                      className="btn btn-secondary btn-sm"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-6 relative text-slate-900">
            <h3 className="mb-3 text-base font-semibold">
              Remittances due
            </h3>
            <div className="mb-6 space-y-3">
              {(dashboard?.upcomingRemittances || []).length === 0 && (
                <p className="text-xs font-medium text-slate-500">No pending remittances right now.</p>
              )}
              {(dashboard?.upcomingRemittances || []).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-slate-700">{c.title}</span>
                  </div>
                  <span className="whitespace-nowrap text-sm tabular-nums text-slate-500">{formatDate(c.dueDate)}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setActiveTab("compliance")} className="btn btn-secondary w-full">
              View compliance
            </button>
          </section>

          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <div className="flex justify-between items-center mb-6">
              <h4 className="text-sm font-semibold text-slate-900">Active Loans</h4>
              {!isViewOnly && (
                <button
                  onClick={() => { setActiveTab("loans"); setEditingLoan(null); setShowLoanModal(true); }}
                  className="btn-link"
                >
                  <Plus size={16} /> New Loan
                </button>
              )}
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="font-semibold text-slate-500">Employees with active loans</span>
              <span className="font-semibold text-slate-900">{dashboard?.activeLoanCount ?? (loans?.filter((l: any) => l.status === "active").length || 0)}</span>
            </div>
            <div className="flex justify-between items-center text-sm border-t border-slate-200 pt-4 mt-4">
              <span className="font-semibold text-slate-500">Outstanding balance</span>
              <span className="font-semibold text-indigo-600">
                {formatCurrency(
                  dashboard?.activeLoanBalance ??
                  loans?.filter((l: any) => l.status === "active").reduce((acc: number, l: any) => acc + (Number(l.remainingBalance) || 0), 0)
                )}
              </span>
            </div>
            <button
              onClick={() => setActiveTab("loans")}
              className="btn btn-secondary w-full mt-6"
            >
              <Gavel size={16} /> Manage Loans
            </button>
          </div>
        </div>
      </div>

    </div>
  );

  const renderWizard = () => (
    <div className="max-w-6xl mx-auto pb-12">
      {latestRunForPeriod?.status === "rejected" && (
        <div className="mb-6 p-6 bg-rose-50 border border-rose-100 rounded-xl flex items-start gap-4">
          <AlertCircle className="text-rose-600 shrink-0 mt-1" size={20} />
          <div>
            <p className="text-sm font-semibold text-rose-700">Previous run for this period was rejected</p>
            <p className="text-xs text-rose-600 font-medium mt-1">{latestRunForPeriod.rejectedReason || "No reason provided."} You can adjust and resubmit below.</p>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-white border-b border-slate-200 p-6 flex items-center justify-between text-slate-900">
          <div>
            <h2 className="text-xl font-semibold mb-2">Payroll Run Wizard</h2>
            <p className="text-slate-500 text-sm font-medium">
              {periodLabel(periodMonth, periodYear)} · Step {wizardStep} of 7
            </p>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5, 6, 7].map((s) => (
              <div key={s} className={`w-8 h-1.5 rounded-full transition-all duration-500 ${wizardStep >= s ? "bg-indigo-500" : "bg-slate-50"}`} />
            ))}
          </div>
        </div>

        <div className="flex bg-slate-50 border-b border-slate-200 overflow-x-auto scrollbar-hide">
          {[
            { id: 1, label: "Attendance", icon: <Clock /> },
            { id: 2, label: "Earnings", icon: <Calculator /> },
            { id: 3, label: "Deductions", icon: <DollarSign /> },
            { id: 4, label: "Net Pay", icon: <Banknote /> },
            { id: 5, label: "Review", icon: <ShieldCheck /> },
            { id: 6, label: "Payment", icon: <Send /> },
            { id: 7, label: "Post-Payroll", icon: <History /> },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setWizardStep(s.id)}
              className={`flex-1 min-w-36 flex items-center justify-center gap-2 py-4 text-xs font-medium border-b-2 transition-all ${wizardStep === s.id ? "bg-white border-indigo-600 text-indigo-600" : "border-transparent text-slate-500"}`}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </div>

        <div className="p-6 min-h-panel">
          {isWizardLoading ? (
            <div className="flex items-center justify-center min-h-96">
              <Loader2 className="animate-spin text-indigo-600" size={24} />
            </div>
          ) : (
          <AnimatePresence mode="wait">
            <motion.div key={wizardStep} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              {wizardStep === 1 && (
                <div className="space-y-6">
                  <h3 className="text-base font-semibold text-slate-900">Attendance & Time Review</h3>
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b">
                        <tr>
                          <th className="px-6 py-3">Employee</th>
                          <th className="px-6 py-3">Days Present</th>
                          <th className="px-6 py-3">Absences</th>
                          <th className="px-6 py-3">Overtime</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {payslips.map((entry: any, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center font-semibold text-xs">
                                  {entry.employeeName?.[0]}
                                </div>
                                <div>
                                  <span className="text-sm font-medium text-slate-900">{entry.employeeName}</span>
                                  {entry.isProrated && (
                                    <span className="ml-2 px-2 py-1 bg-amber-100 text-amber-700 rounded-sm text-xs font-medium align-middle">Prorated</span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-3 text-sm font-medium text-slate-600">{entry.presentDays} / {entry.workingDays}</td>
                            <td className={`px-6 py-3 text-sm font-medium ${entry.absentDays ? "text-rose-600" : "text-slate-500"}`}>{entry.absentDays || 0} days</td>
                            <td className="px-6 py-3 text-sm font-medium text-emerald-700">{(entry.overtimeHours || 0).toFixed(1)}h</td>
                          </tr>
                        ))}
                        {payslips.length === 0 && (
                          <tr><td colSpan={4} className="px-6 py-3 text-center text-sm text-slate-500 font-medium">No active employees to process.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-semibold text-slate-900">Earnings Calculation</h3>
                    {isRunLocked && <span className="text-xs font-medium text-slate-500">Locked — run already submitted</span>}
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {payslips.map((entry: any, idx: number) => (
                      <div key={idx} className="bg-white rounded-xl border border-slate-200 overflow-hidden group">
                        <div className="p-6 flex items-center justify-between bg-slate-50/50">
                          <div className="flex items-center gap-6">
                            <h4 className="text-base font-semibold text-slate-900">{entry.employeeName}</h4>
                            <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-500">{entry.department}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-medium text-slate-500 mb-1">Gross Estimate</p>
                            <p className="text-xl font-semibold text-slate-500 tabular-nums">{formatCurrency(entry.grossPay)}</p>
                          </div>
                        </div>
                        <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-6">
                          {[
                            { l: "Basic Salary", v: entry.basicSalary },
                            { l: "Allowances", v: entry.allowances },
                            { l: "Overtime (hrs)", v: entry.overtimeHours || 0, hrs: true },
                          ].map((item, i) => (
                            <div key={i} className="space-y-2">
                              <p className="text-xs font-medium text-slate-500">{item.l}</p>
                              <div className="w-full bg-slate-50 px-4 py-2 rounded-lg text-sm font-semibold text-slate-500">
                                {item.hrs ? `${item.v}h` : formatCurrency(item.v)}
                              </div>
                            </div>
                          ))}
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-slate-500">Bonuses</p>
                            <input
                              type="number"
                              min={0}
                              disabled={isRunLocked || isViewOnly}
                              value={overrides[entry.employeeId]?.bonuses ?? entry.bonuses ?? 0}
                              onChange={(e) => handleBonusChange(entry.employeeId, Number(e.target.value))}
                              onBlur={() => recompute(overrides)}
                              className="field"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {recomputeMutation.isPending && <p className="text-xs text-slate-500 font-medium flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Recalculating…</p>}
                </div>
              )}

              {wizardStep === 3 && (
                <div className="space-y-6">
                  <h3 className="text-base font-semibold text-slate-900">Deductions Processing</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="space-y-6">
                      <h4 className="text-sm font-semibold text-slate-500 mb-4">Statutory (Auto-Calculated)</h4>
                      <div className="card p-6 relative text-slate-900">
                        <div className="space-y-6">
                          <div>
                            <p className="text-xs font-medium text-slate-500 mb-2">Total PAYE Tax</p>
                            <p className="text-3xl font-semibold tabular-nums">{formatCurrency(wizardData?.totalTaxes)}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-emerald-700 mb-2">Total Pension</p>
                            <p className="text-xl font-semibold tabular-nums">{formatCurrency(wizardData?.totalPension)}</p>
                          </div>
                        </div>
                      </div>
                    </section>
                    <section className="space-y-6">
                      <h4 className="text-sm font-semibold text-slate-500 mb-4">Active Loan Deductions</h4>
                      <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                        {payslips.filter((p) => p.loanDeductions > 0).length === 0 && (
                          <p className="text-xs text-slate-500 font-medium p-6 bg-slate-50 rounded-lg">No employees have active loan deductions this period.</p>
                        )}
                        {payslips.filter((p) => p.loanDeductions > 0).map((p: any, i: number) => (
                          <div key={i} className="p-6 bg-white border border-slate-200 rounded-xl flex items-center justify-between group">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                                <Gavel size={20} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{p.employeeName}</p>
                                <p className="text-xs font-medium text-slate-500">Installment: {formatCurrency(p.loanDeductions)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {wizardStep === 4 && (
                <div className="space-y-6">
                  <h3 className="text-base font-semibold text-slate-900">Net Pay Summary</h3>
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b">
                        <tr>
                          <th className="px-6 py-3">Employee</th>
                          <th className="px-6 py-3">Gross Pay</th>
                          <th className="px-6 py-3">Total Deductions</th>
                          <th className="px-6 py-3">Net Pay</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {payslips.map((entry: any, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="px-6 py-3"><p className="text-sm font-medium text-slate-900">{entry.employeeName}</p></td>
                            <td className="px-6 py-3 text-sm font-medium text-slate-600">{formatCurrency(entry.grossPay)}</td>
                            <td className="px-6 py-3 text-sm font-medium text-rose-600">
                              -{formatCurrency(entry.taxDeductions + entry.pensionDeductions + entry.loanDeductions + (entry.otherDeductions || 0))}
                            </td>
                            <td className="px-6 py-3 text-sm font-semibold text-emerald-700">{formatCurrency(entry.netPay)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {wizardStep === 5 && (
                <div className="space-y-6">
                  <h3 className="text-base font-semibold text-slate-900">Review & Approval</h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-slate-50 p-6 rounded-xl space-y-6">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-6">
                        <span className="text-sm font-medium text-slate-500">Total Employees</span>
                        <span className="text-xl font-semibold text-slate-900">{wizardData?.employeeCount ?? payslips.length}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-slate-200 pb-6">
                        <span className="text-sm font-medium text-slate-500">Company Gross</span>
                        <span className="text-xl font-semibold text-slate-900">{formatCurrency(wizardData?.totalGross)}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-slate-200 pb-6">
                        <span className="text-sm font-medium text-slate-500">Total Tax + Pension</span>
                        <span className="text-xl font-semibold text-rose-600">{formatCurrency((wizardData?.totalTaxes || 0) + (wizardData?.totalPension || 0))}</span>
                      </div>
                      <div className="flex justify-between items-center pt-4">
                        <span className="text-base font-medium text-slate-900">Final Net Payout</span>
                        <span className="text-2xl font-semibold text-indigo-600">{formatCurrency(wizardData?.totalNet)}</span>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-6 relative overflow-hidden">
                      <h4 className="text-base font-semibold text-slate-900 mb-6">Approval Workflow</h4>
                      <div className="space-y-6 mb-6">
                        <div className="flex items-center gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activeRunSummary ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"}`}>
                            <CheckCircle2 size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-900">Submitted</p>
                            <p className="text-xs text-slate-500 font-medium">
                              {activeRunSummary ? `${employeeName(activeRunSummary.submittedBy)} · ${new Date(activeRunSummary.submittedAt).toLocaleString()}` : "Not submitted yet"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activeRunSummary?.approvedAt ? "bg-emerald-500 text-white" : activeRunSummary?.status === "rejected" ? "bg-rose-500 text-white" : "bg-slate-100 text-slate-400"}`}>
                            {activeRunSummary?.status === "rejected" ? <X size={16} /> : <CheckCircle2 size={16} />}
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-900">
                              {activeRunSummary?.status === "rejected" ? "Rejected" : "Approved"}
                            </p>
                            <p className="text-xs text-slate-500 font-medium">
                              {activeRunSummary?.approvedAt
                                ? `${employeeName(activeRunSummary.approvedBy)} · ${new Date(activeRunSummary.approvedAt).toLocaleString()}`
                                : activeRunSummary?.rejectedReason || "Pending"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${activeRunSummary?.status === "paid" ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"}`}>
                            <CheckCircle2 size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-900">Paid</p>
                            <p className="text-xs text-slate-500 font-medium">{activeRunSummary?.paidAt ? new Date(activeRunSummary.paidAt).toLocaleString() : "Pending"}</p>
                          </div>
                        </div>
                      </div>

                      {isViewOnly ? (
                        <p className="text-xs text-slate-500 font-medium text-center">Your role has read-only access to payroll processing.</p>
                      ) : !activeRunSummary ? (
                        <>
                          {blockingExceptions.length > 0 && (
                            <div className="mb-4 p-4 bg-rose-50 border border-rose-200 rounded-xl">
                              <p className="text-xs font-medium text-rose-700 mb-2">
                                {blockingExceptions.length} blocking exception{blockingExceptions.length > 1 ? "s" : ""} — resolve before submitting
                              </p>
                              <ul className="space-y-1">
                                {blockingExceptions.slice(0, 5).map((ex: any, i: number) => (
                                  <li key={i} className="text-xs text-rose-600 font-medium">{ex.employeeName}: {ex.issue}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          <button onClick={handleSubmitRun} disabled={submitMutation.isPending || payslips.length === 0 || blockingExceptions.length > 0} className="btn btn-primary w-full">
                            {submitMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />} Submit for Approval
                          </button>
                        </>
                      ) : activeRunSummary.status === "pending_approval" ? (
                        <div className="flex gap-4">
                          <button onClick={handleReject} disabled={rejectMutation.isPending} className="btn btn-danger-quiet flex-1">
                            Reject
                          </button>
                          <button onClick={handleApprove} disabled={approveMutation.isPending} className="btn btn-primary flex-1">
                            {approveMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Unlock size={16} />} Approve
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => setWizardStep(6)} className="btn btn-primary w-full">
                          <Lock size={16} /> Go to Payment
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 6 && (
                <div className="space-y-6">
                  <h3 className="text-base font-semibold text-slate-900">Payment Processing</h3>
                  {!activeRunSummary || activeRunSummary.status === "pending_approval" ? (
                    <div className="p-6 bg-slate-50 rounded-xl text-center">
                      <Lock className="mx-auto text-slate-400 mb-4" size={24} />
                      <p className="text-sm font-semibold text-slate-500">This run must be approved before payment can be processed.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 bg-slate-900 text-white rounded-xl flex items-center justify-center">
                            <Landmark size={24} />
                          </div>
                          <div>
                            <h4 className="text-base font-semibold text-slate-900">Bank Disbursement File</h4>
                            <p className="text-xs text-slate-500 font-medium">CSV · Bank name, account, net pay</p>
                          </div>
                        </div>
                        <button
                          onClick={() => downloadPayrollBankFile(activeRunSummary.id).catch((e) => popupAlert(e.message, "Error"))}
                          className="btn btn-primary w-full"
                        >
                          <Download size={16} /> Download Bank File
                        </button>
                      </div>
                      <div className="card p-6 relative flex flex-col justify-center text-slate-900">
                        <h4 className="text-base font-semibold mb-2">{activeRunSummary.status === "paid" ? "Payroll Paid" : "Disbursement Options"}</h4>
                        <p className="text-slate-500 text-sm font-medium mb-6">
                          {activeRunSummary.status === "paid"
                            ? `Marked paid on ${new Date(activeRunSummary.paidAt).toLocaleString()}. Payslips are now visible to employees.`
                            : "Disburse automated bank transfers directly via Monnify, or manually mark as paid once manual bank transfers are completed."}
                        </p>
                        {activeRunSummary.status !== "paid" && !isViewOnly && (
                          <div className="flex flex-col gap-3">
                            <button
                              onClick={handleDisburseMonnify}
                              disabled={disburseMutation.isPending || markPaidMutation.isPending}
                              className="btn btn-primary w-full"
                            >
                              {disburseMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Zap size={16} />} Disburse via Monnify
                            </button>
                            <button
                              onClick={handleMarkPaid}
                              disabled={markPaidMutation.isPending || disburseMutation.isPending}
                              className="btn btn-secondary w-full"
                            >
                              {markPaidMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />} Mark Manually as Paid
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {wizardStep === 7 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  {activeRunSummary?.status === "paid" ? (
                    <>
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-32 h-32 bg-emerald-500 text-white rounded-full flex items-center justify-center mb-6">
                        <CheckCircle2 size={24} />
                      </motion.div>
                      <h2 className="text-xl font-semibold text-slate-900 mb-4">Payroll Cycle Complete!</h2>
                      <p className="text-slate-500 max-w-lg mb-6 text-xl font-medium">
                        {payslips.length} payslips generated and {formatCurrency(activeRunSummary.totalNet)} disbursed for {periodLabel(periodMonth, periodYear)}.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
                        {(complianceTasks || []).filter((t: any) => t.payrollRunId === activeRunSummary.id).map((t: any) => (
                          <div key={t.id} className="bg-white p-6 rounded-xl border border-slate-200 text-left">
                            <div className={`w-10 h-10 ${t.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"} rounded-lg flex items-center justify-center mb-6`}>
                              {t.type === "tax" ? <Landmark /> : <FileCheck />}
                            </div>
                            <h5 className="text-sm font-semibold text-slate-900 mb-1">{t.title}</h5>
                            <p className="text-xs font-medium text-slate-500 mb-2">Due {formatDate(t.dueDate)} · {formatCurrency(t.amount)}</p>
                            <span className={`text-xs font-medium px-2 py-1 rounded-sm ${t.status === "completed" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{humanize(t.status)}</span>
                          </div>
                        ))}
                      </div>
                      <button onClick={() => { setActiveTab("dashboard"); setWizardStep(1); }} className="btn btn-primary mt-12">
                        Return to Dashboard
                      </button>
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-slate-500">This run hasn't been paid yet — complete Payment (step 6) first.</p>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
          <button onClick={() => setWizardStep((prev) => Math.max(1, prev - 1))} disabled={wizardStep === 1} className="btn btn-secondary">
            Previous
          </button>
          {wizardStep < 7 && (
            <button onClick={() => setWizardStep((prev) => Math.min(7, prev + 1))} className="btn btn-primary">
              Next Step
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderCompliance = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-3"><ShieldCheck className="text-indigo-600" /> Tax Configuration</h3>
            {!isViewOnly && (
              <button aria-label="Add tax bracket" title="Add tax bracket" onClick={() => setBracketDraft([...(brackets || []), { minIncome: 0, maxIncome: null, ratePercent: 0 }])} className="btn btn-ghost btn-icon btn-sm">
                <Plus size={16} />
              </button>
            )}
          </div>
          <div className="space-y-3">
            {brackets.map((b: any, i: number) => (
              <div key={i} className="flex items-center gap-2 p-4 bg-slate-50 rounded-lg">
                <input type="number" value={b.minIncome} disabled={isViewOnly} onChange={(e) => setBracketDraft(brackets.map((x, xi) => xi === i ? { ...x, minIncome: Number(e.target.value) } : x))} className="field w-32" />
                <span className="text-xs text-slate-500">to</span>
                <input type="number" value={b.maxIncome ?? ""} placeholder="∞" disabled={isViewOnly} onChange={(e) => setBracketDraft(brackets.map((x, xi) => xi === i ? { ...x, maxIncome: e.target.value === "" ? null : Number(e.target.value) } : x))} className="field w-32" />
                <input type="number" value={b.ratePercent} disabled={isViewOnly} onChange={(e) => setBracketDraft(brackets.map((x, xi) => xi === i ? { ...x, ratePercent: Number(e.target.value) } : x))} className="field w-16 ml-auto" />
                <span className="text-xs font-medium text-slate-500">%</span>
                {!isViewOnly && (
                  <button aria-label="Delete" title="Delete" onClick={() => setBracketDraft(brackets.filter((_, xi) => xi !== i))} className="text-slate-400 hover:text-rose-600"><Trash2 size={16} /></button>
                )}
              </div>
            ))}
            {!isViewOnly && (
              <button onClick={saveBrackets} disabled={updateTaxBracketsMutation.isPending || !bracketDraft} className="btn btn-secondary w-full">
                {updateTaxBracketsMutation.isPending ? "Saving…" : "Save Tax Brackets"}
              </button>
            )}
          </div>
        </section>
        <section className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-3"><Landmark className="text-emerald-700" /> Remittance History</h3>
          <div className="space-y-4 max-h-panel overflow-y-auto pr-1">
            {(!complianceTasks || complianceTasks.length === 0) && <p className="text-xs text-slate-500 font-medium">No remittance tasks yet — they're generated automatically when a run is marked paid.</p>}
            {complianceTasks?.map((r: any) => (
              <div key={r.id} className="p-6 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                  <p className="text-xs font-medium text-slate-500">Due {formatDate(r.dueDate)}</p>
                </div>
                <div className="text-right flex items-center gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 tabular-nums">{formatCurrency(r.amount)}</p>
                    <span className={`px-2 py-1 rounded-sm text-xs font-medium ${r.status === "completed" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{humanize(r.status)}</span>
                  </div>
                  {r.status === "pending" && !isViewOnly && (
                    <button
                      onClick={async () => {
                        const reference = await prompt("Reference / receipt number (optional):", "", "Mark as Filed");
                        if (reference === null) return;
                        completeComplianceMutation.mutate({ id: r.id, reference });
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Mark Filed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );

  const renderLoans = () => {
    const activeLoans = (loans || []).filter((l: any) => l.status === "active");
    const totalPrincipal = (loans || []).reduce((acc: number, l: any) => acc + (Number(l.principal || l.amount) || 0), 0);
    const totalOutstanding = activeLoans.reduce((acc: number, l: any) => acc + (Number(l.remainingBalance) || 0), 0);
    const totalMonthly = activeLoans.reduce((acc: number, l: any) => acc + (Number(l.monthlyInstallment || l.monthlyDeduction) || 0), 0);

    const filteredLoans = (loans || []).filter((l: any) => {
      const empName = l.employeeName || employeeName(l.employeeId) || "";
      const reasonOrPurpose = l.purpose || l.reason || "";
      const matchSearch =
        !loanSearch ||
        empName.toLowerCase().includes(loanSearch.toLowerCase()) ||
        reasonOrPurpose.toLowerCase().includes(loanSearch.toLowerCase());
      const matchStatus = loanStatusFilter === "all" || l.status === loanStatusFilter;
      return matchSearch && matchStatus;
    });

    return (
      <div className="space-y-6 pb-12">
        {/* Loan Portfolio KPI Summary */}
        <StatStrip
          items={[
            { label: "Active loans", value: activeLoans.length, hint: `${loans?.length || 0} on record` },
            { label: "Total lent", value: formatCurrency(totalPrincipal) },
            { label: "Still owed", value: formatCurrency(totalOutstanding) },
            { label: "Deducted each month", value: formatCurrency(totalMonthly) },
          ]}
        />

        {/* Toolbar & Filter Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-slate-200">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Search staff or purpose…"
                value={loanSearch}
                onChange={(e) => setLoanSearch(e.target.value)}
                className="field pl-12"
              />
            </div>
            <div className="tabs">
              {(["all", "active", "paused", "completed"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setLoanStatusFilter(st)}
                  className={`tab ${loanStatusFilter === st ? "tab-active" : ""}`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {!isViewOnly && (
            <button
              onClick={() => { setEditingLoan(null); setShowLoanModal(true); }}
              className="btn btn-primary"
            >
              <Plus size={16} /> New Loan Setup
            </button>
          )}
        </div>

        {/* Loan Cards Grid */}
        {isLoansLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="animate-spin text-indigo-600" size={24} />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLoans.map((loan: any) => {
              const empName = loan.employeeName || employeeName(loan.employeeId) || "—";
              const principal = Number(loan.principal ?? loan.amount ?? 0);
              const monthlyInstallment = Number(loan.monthlyInstallment ?? loan.monthlyDeduction ?? 0);
              const totalRepayable = principal + (principal * (loan.interestRatePercent || 0)) / 100;
              const repaidAmount = Math.max(0, totalRepayable - (Number(loan.remainingBalance) || 0));
              const progressPct = totalRepayable > 0 ? Math.min(100, Math.round((repaidAmount / totalRepayable) * 100)) : 0;
              const purposeText = loan.purpose || loan.reason;
              const statusColors: Record<string, string> = {
                active: "bg-emerald-50 text-emerald-700 border-emerald-200",
                paused: "bg-amber-50 text-amber-700 border-amber-200",
                completed: "bg-indigo-50 text-indigo-700 border-indigo-200",
                cancelled: "bg-slate-100 text-slate-500 border-slate-200",
              };

              return (
                <div key={loan.id} className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden group hover:border-indigo-200 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-6">
                      <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center transition-transform">
                        <Gavel size={24} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${statusColors[loan.status] || "bg-slate-100 text-slate-600 border-slate-200"}`}>
                          {humanize(loan.status)}
                        </span>
                        {!isViewOnly && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => { setEditingLoan(loan); setShowLoanModal(true); }}
                              className="btn btn-ghost btn-icon btn-sm"
                              title="Edit Loan"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={async () => {
                                if (await confirm(`Delete this loan record for ${empName}? All repayment records will also be removed.`)) {
                                  deleteLoanMutation.mutate(loan.id, {
                                    onSuccess: () => popupAlert("Loan deleted successfully.", "Deleted"),
                                    onError: (e: any) => popupAlert(e.message || "Failed to delete loan", "Error"),
                                  });
                                }
                              }}
                              className="btn btn-ghost btn-icon btn-sm"
                              title="Delete Loan"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900 mb-1">{empName}</h3>
                    {purposeText && (
                      <p className="text-xs text-slate-500 font-medium mb-4">{purposeText}</p>
                    )}

                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 mb-6">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-500 text-xs">Principal</span>
                        <span className="font-semibold text-slate-900">{formatCurrency(principal)}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-500 text-xs">Interest Rate</span>
                        <span className="font-semibold text-slate-700">{loan.interestRatePercent || 0}%</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-500 text-xs">Monthly Deduction</span>
                        <span className="font-semibold text-indigo-600">{formatCurrency(monthlyInstallment)}</span>
                      </div>
                      <div className="flex justify-between text-xs border-t border-slate-200 pt-2">
                        <span className="font-medium text-slate-500 text-xs">Remaining Balance</span>
                        <span className="font-semibold text-rose-600">{formatCurrency(loan.remainingBalance)}</span>
                      </div>
                    </div>

                    {/* Repayment Progress */}
                    <div className="space-y-2 mb-6">
                      <div className="flex justify-between text-xs font-medium text-slate-500">
                        <span>Recovery Progress</span>
                        <span>{progressPct}% ({formatCurrency(repaidAmount)} paid)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                      <span>Term: {loan.durationMonths} months</span>
                      <span>Started: {loan.startDate || "—"}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setScheduleLoanId(loan.id)}
                    className="btn btn-secondary w-full mt-6"
                  >
                    View Recovery Schedule
                  </button>
                </div>
              );
            })}

            {filteredLoans.length === 0 && (
              <div className="col-span-full text-center py-12 bg-white rounded-xl border border-dashed border-slate-200">
                <Gavel className="mx-auto text-slate-400 mb-4" size={24} />
                <h4 className="text-base font-semibold text-slate-700 mb-1">No loans matching your view</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mb-6">
                  {loanSearch || loanStatusFilter !== "all"
                    ? "Try adjusting your search keywords or status filter."
                    : "No staff loans or advances have been configured yet."}
                </p>
                {!isViewOnly && (
                  <button
                    onClick={() => { setEditingLoan(null); setShowLoanModal(true); }}
                    className="btn btn-primary"
                  >
                    + Create First Loan
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderHistory = () => (
    <div className="space-y-6 pb-12">
      <h2 className="text-xl font-semibold text-slate-900">Payroll Run History</h2>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b">
            <tr>
              <th className="px-6 py-3">Period</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Employees</th>
              <th className="px-6 py-3">Gross</th>
              <th className="px-6 py-3">Net</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {(runs || []).map((r: any) => (
              <tr key={r.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-3 text-sm font-semibold text-slate-900">{periodLabel(r.periodMonth, r.periodYear)}</td>
                <td className="px-6 py-3">
                  <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${STATUS_STYLES[r.status]}`}>{STATUS_LABELS[r.status]}</span>
                </td>
                <td className="px-6 py-3 text-sm font-medium text-slate-600">{r.employeeCount}</td>
                <td className="px-6 py-3 text-sm font-medium text-slate-600">{formatCurrency(r.totalGross)}</td>
                <td className="px-6 py-3 text-sm font-semibold text-emerald-700">{formatCurrency(r.totalNet)}</td>
                <td className="px-6 py-3 text-right">
                  <button onClick={() => goToRun(r)} className="btn btn-secondary btn-sm">View</button>
                </td>
              </tr>
            ))}
            {(!runs || runs.length === 0) && (
              <tr><td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500 font-medium">No payroll runs yet. Process your first run from the Dashboard.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="space-y-3">
          {[
            { id: "general", label: "General Configuration", icon: <Settings size={16} /> },
            { id: "components", label: "Salary Components", icon: <LayoutGrid size={16} /> },
            { id: "grades", label: "Pay Grades", icon: <TrendingUp size={16} /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setSettingsSection(item.id as any)}
              className={`w-full text-left px-6 py-4 rounded-lg font-medium text-xs transition-all flex items-center gap-3 ${
                settingsSection === item.id
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-200"
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        <div className="lg:col-span-3 space-y-6">
          {settingsSection === "general" && (
            <section className="bg-white p-6 md:p-6 rounded-xl border border-slate-200 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 flex items-center gap-3">
                    <Settings className="text-indigo-600" /> General Configuration
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">
                    Statutory contribution rates, schedule cutoff timing, and compliance formulas.
                  </p>
                </div>
                {!isViewOnly && (
                  <button
                    onClick={() => {
                      setSettingsDraft({
                        payCycle: "monthly",
                        cutoffDay: 20,
                        paymentDay: 25,
                        workingDaysPerMonth: 22,
                        prorationEnabled: true,
                        minWageCheckEnabled: true,
                        minWageAnnual: 840000,
                        pensionEmployeeRate: 8,
                        pensionEmployerRate: 10,
                        applyConsolidatedReliefAllowance: true,
                        nhfEnabled: true,
                        nhfRate: 2.5,
                        nsitfEnabled: true,
                        nsitfRate: 1,
                        itfEnabled: true,
                        itfRate: 1,
                        currency: "NGN",
                      });
                      popupAlert("Reset to standard statutory rates draft. Click 'Save Settings' to apply.", "Draft Ready");
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    <RotateCcw size={16} /> Standard Defaults
                  </button>
                )}
              </div>

              {isSettingsLoading && !settings ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="animate-spin text-indigo-600" size={24} />
                </div>
              ) : settings && (
                <div className="space-y-6">
                  {/* Category 1: Schedule & Timing */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 mb-4">Pay Schedule & Frequency</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="label">Pay Cycle Frequency</label>
                        <select
                          disabled={isViewOnly}
                          value={settings.payCycle || "monthly"}
                          onChange={(e) => setSettingsDraft({ ...settings, payCycle: e.target.value })}
                          className="field"
                        >
                          <option value="monthly">Monthly</option>
                          <option value="biweekly">Bi-weekly</option>
                          <option value="weekly">Weekly</option>
                        </select>
                      </div>
                      {[
                        { key: "cutoffDay", label: "Payroll Cutoff Day (1-31)", type: "number" },
                        { key: "paymentDay", label: "Payment Disbursement Day (1-31)", type: "number" },
                        { key: "workingDaysPerMonth", label: "Working Days / Month", type: "number" },
                      ].map((f) => (
                        <div key={f.key} className="space-y-2">
                          <label className="label">{f.label}</label>
                          <input
                            type="number"
                            disabled={isViewOnly}
                            value={settings[f.key] ?? (f.key === "paymentDay" ? settings.disbursementDay : 0) ?? 0}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setSettingsDraft({
                                ...settings,
                                [f.key]: val,
                                ...(f.key === "paymentDay" ? { disbursementDay: val } : {}),
                              });
                            }}
                            className="field"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Category 2: Statutory Rates */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 mb-4">Statutory Contribution Rates (%)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[
                        { key: "pensionEmployeeRate", label: "Pension Rate — Employee (%)", sub: "of Basic + Housing + Transport" },
                        { key: "pensionEmployerRate", label: "Pension Rate — Employer (%)", sub: "of Basic + Housing + Transport" },
                        { key: "nhfRate", label: "NHF Rate — of Basic (%)", sub: "National Housing Fund deduction" },
                        { key: "nsitfRate", label: "NSITF Rate — Employer (%)", sub: "Employees' Comp (of Gross)" },
                        { key: "itfRate", label: "ITF Levy — Employer (%)", sub: "Industrial Training (of Gross)" },
                      ].map((f) => (
                        <div key={f.key} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                          <label className="label block">{f.label}</label>
                          <input
                            type="number"
                            step="0.1"
                            disabled={isViewOnly}
                            value={settings[f.key] ?? 0}
                            onChange={(e) => setSettingsDraft({ ...settings, [f.key]: Number(e.target.value) })}
                            className="field"
                          />
                          <p className="text-xs text-slate-500 font-medium">{f.sub}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Category 3: Minimum Wage Threshold */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 mb-4">Wage Safeguards</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="label">National Minimum Wage (Annual ₦)</label>
                        <input
                          type="number"
                          disabled={isViewOnly}
                          value={settings.minWageAnnual ?? 840000}
                          onChange={(e) => setSettingsDraft({ ...settings, minWageAnnual: Number(e.target.value) })}
                          className="field"
                        />
                        <p className="text-xs text-slate-500 font-medium">
                          Equivalent to {formatCurrency(Math.round((settings.minWageAnnual || 0) / 12))}/month baseline.
                        </p>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Minimum Wage Check</p>
                          <p className="text-xs text-slate-500 font-medium">Raise exception if base pay is below threshold</p>
                        </div>
                        <button
                          disabled={isViewOnly}
                          onClick={() => setSettingsDraft({ ...settings, minWageCheckEnabled: !settings.minWageCheckEnabled })}
                          className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors ${settings.minWageCheckEnabled ? "bg-indigo-600 justify-end" : "bg-slate-300 justify-start"}`}
                        >
                          <div className="w-4 h-4 bg-white rounded-full" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Category 4: Statutory Logic Toggles */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 mb-4">Calculation Policy Toggles</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: "prorationEnabled", label: "Proration Logic", sub: "Auto-calc for joiners and leavers based on attendance days" },
                        { key: "minWageCheckEnabled", label: "Minimum Wage Guard", sub: "Flag pre-run exception if salary is below statutory minimum wage" },
                        { key: "nhfEnabled", label: "NHF Deduction", sub: "National Housing Fund — deducted from staff net pay" },
                        { key: "nsitfEnabled", label: "NSITF Contribution", sub: "Employer-paid statutory cost, tracked for remittance" },
                        { key: "itfEnabled", label: "ITF Levy", sub: "Employer-paid statutory cost, tracked for remittance" },
                      ].map((t) => (
                        <div key={t.key} className="p-6 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                          <div className="max-w-bubble">
                            <p className="text-sm font-semibold text-slate-900">{t.label}</p>
                            <p className="text-xs text-slate-500 font-medium mt-1">{t.sub}</p>
                          </div>
                          <button
                            disabled={isViewOnly}
                            onClick={() => setSettingsDraft({ ...settings, [t.key]: !settings[t.key] })}
                            className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors shrink-0 ${settings[t.key] ? "bg-indigo-600 justify-end" : "bg-slate-300 justify-start"}`}
                          >
                            <div className="w-4 h-4 bg-white rounded-full" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!isViewOnly && (
                    <div className="pt-4 border-t border-slate-200 flex items-center gap-4">
                      <button
                        onClick={() => {
                          updateSettingsMutation.mutate(settings, {
                            onSuccess: () => {
                              setSettingsDraft(null);
                              popupAlert("Payroll settings updated successfully.", "Saved");
                            },
                            onError: (err: any) => {
                              popupAlert(err.message || "Failed to update settings", "Error");
                            },
                          });
                        }}
                        disabled={updateSettingsMutation.isPending || !settingsDraft}
                        className="btn btn-primary"
                      >
                        {updateSettingsMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <Check size={16} />}
                        {updateSettingsMutation.isPending ? "Saving Changes…" : "Save Settings"}
                      </button>
                      {settingsDraft && (
                        <button
                          onClick={() => setSettingsDraft(null)}
                          className="btn btn-secondary"
                        >
                          Discard Draft
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {settingsSection === "components" && (
            <section className="bg-white p-6 md:p-6 rounded-xl border border-slate-200 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 flex items-center gap-3">
                    <LayoutGrid className="text-emerald-700" /> Salary Components Catalog
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">
                    Configure allowances, regular earnings, statutory items, and payroll deductions.
                  </p>
                </div>
                {!isViewOnly && (
                  <button
                    onClick={() => { setEditingComponent(null); setShowComponentModal(true); }}
                    className="btn btn-primary"
                  >
                    <Plus size={16} /> Add Component
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="tabs">
                {(["all", "earning", "deduction"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setComponentTypeFilter(t)}
                    className={`tab ${componentTypeFilter === t ? "tab-active" : ""}`}
                  >
                    {t === "all" ? "All Components" : `${t}s`}
                  </button>
                ))}
              </div>

              {isComponentsLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="animate-spin text-emerald-700" size={24} />
                </div>
              ) : (
                <div className="space-y-4">
                  {(salaryComponents || [])
                    .filter((c: any) => componentTypeFilter === "all" || c.type === componentTypeFilter)
                    .map((c: any) => {
                      const formulaLabel =
                        !c.calculationType
                          ? "Standard element"
                          : c.calculationType === "fixed"
                            ? `${formatCurrency(c.value)} fixed`
                            : `${c.value}% of ${String(c.calculationType).replace("percentage_of_", "")}`;

                      return (
                        <div
                          key={c.id}
                          className="p-6 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:border-indigo-200 transition-all"
                        >
                          <div className="flex items-start gap-4">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-semibold shrink-0 ${
                              c.type === "earning" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                            }`}>
                              {c.type === "earning" ? "+" : "−"}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                {c.name}
                                {c.code && (
                                  <span className="text-xs font-mono text-slate-500 font-medium bg-slate-100 px-2 py-1 rounded-sm">
                                    {c.code}
                                  </span>
                                )}
                                {(c.statutory || c.isStatutory) && (
                                  <span className="flex items-center gap-1 text-xs font-medium bg-slate-200 text-slate-600 px-2 py-1 rounded-sm">
                                    <Lock size={16} /> Statutory
                                  </span>
                                )}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                <span className={`text-xs font-medium px-2 py-1 rounded-sm ${
                                  c.type === "earning" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                                }`}>
                                  {humanize(c.type)}
                                </span>
                                <span className="text-xs font-medium text-slate-500 bg-white px-2 py-1 rounded-sm border border-slate-200">
                                  {c.taxable ? "Taxable (PAYE)" : "Pre-Tax / Exempt"}
                                </span>
                                <span className={`text-xs font-medium px-2 py-1 rounded-sm ${
                                  c.active ? "text-emerald-700" : "text-slate-500"
                                }`}>
                                  {c.active ? "● Active" : "○ Inactive"}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-6">
                            <span className="text-sm font-medium font-mono text-slate-700 bg-white px-4 py-2 rounded-lg border border-slate-200">
                              {formulaLabel}
                            </span>
                            {!isViewOnly && (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => { setEditingComponent(c); setShowComponentModal(true); }}
                                  className="btn btn-ghost btn-icon btn-sm"
                                  title="Edit Component"
                                >
                                  <Pencil size={16} />
                                </button>
                                {!c.statutory && (
                                  <button
                                    onClick={async () => {
                                      if (await confirm(`Delete component "${c.name}"? This removes it from future payroll runs.`)) {
                                        deleteComponentMutation.mutate(c.id, {
                                          onSuccess: () => popupAlert(`Component "${c.name}" deleted.`, "Deleted"),
                                          onError: (e: any) => popupAlert(e.message || "Failed to delete component", "Error"),
                                        });
                                      }
                                    }}
                                    className="btn btn-ghost btn-icon btn-sm"
                                    title="Delete Component"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                  {(!salaryComponents || salaryComponents.length === 0) && (
                    <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl text-sm text-slate-500 font-medium">
                      No components found. Click "+ Add Component" to configure one.
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {settingsSection === "grades" && (
            <section className="bg-white p-6 md:p-6 rounded-xl border border-slate-200 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 flex items-center gap-3">
                    <TrendingUp className="text-amber-700" /> Pay Grade Structures & Salary Bands
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 font-medium">
                    Manage seniority levels, salary caps, and organization pay brackets.
                  </p>
                </div>
                {!isViewOnly && (
                  <button
                    onClick={() => { setEditingGrade(null); setShowGradeModal(true); }}
                    className="btn btn-primary"
                  >
                    <Plus size={16} /> New Grade
                  </button>
                )}
              </div>

              {isGradesLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="animate-spin text-amber-700" size={24} />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {(payGrades || []).map((g: any) => {
                    const midpoint = Math.round(((g.minSalary || 0) + (g.maxSalary || 0)) / 2);
                    const spread = Math.max(0, (g.maxSalary || 0) - (g.minSalary || 0));

                    return (
                      <div
                        key={g.id}
                        className="p-6 border border-slate-200 rounded-xl bg-slate-50/50 hover:bg-white hover:border-indigo-200 transition-all flex flex-col justify-between group"
                      >
                        <div>
                          <div className="flex justify-between items-start mb-4">
                            <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-lg text-xs font-medium">
                              Level {g.level || 1}
                            </span>
                            {!isViewOnly && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => { setEditingGrade(g); setShowGradeModal(true); }}
                                  className="btn btn-ghost btn-icon btn-sm"
                                  title="Edit Grade"
                                >
                                  <Pencil size={16} />
                                </button>
                                <button
                                  onClick={async () => {
                                    if (await confirm(`Delete pay grade "${g.name}"?`)) {
                                      deleteGradeMutation.mutate(g.id, {
                                        onSuccess: () => popupAlert(`Pay grade "${g.name}" deleted.`, "Deleted"),
                                        onError: (e: any) => popupAlert(e.message || "Failed to delete grade", "Error"),
                                      });
                                    }
                                  }}
                                  className="btn btn-ghost btn-icon btn-sm"
                                  title="Delete Grade"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="text-base font-semibold text-slate-900">{g.name}</h4>
                            {g.code && (
                              <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-sm">
                                {g.code}
                              </span>
                            )}
                          </div>
                          <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-2 mb-4">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-500 text-xs">Salary Band</span>
                              <span className="font-semibold text-slate-900">{formatCurrency(g.minSalary)} – {formatCurrency(g.maxSalary)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-500 text-xs">Midpoint</span>
                              <span className="font-semibold text-indigo-600">{formatCurrency(midpoint)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-500 text-xs">Spread</span>
                              <span className="font-semibold text-slate-500">{formatCurrency(spread)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {(!payGrades || payGrades.length === 0) && (
                    <div className="col-span-full text-center py-12 border border-dashed border-slate-200 rounded-xl text-sm text-slate-500 font-medium">
                      No pay grades configured yet. Click "+ New Grade" to establish salary structures.
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Payroll</h1>
          <p className="mt-1 text-sm text-slate-500">{isViewOnly ? "You have read-only access" : "Run pay, file remittances and manage loans"}</p>
        </div>
        <div className="tabs">
          {[
            { id: "dashboard", name: "Dashboard", icon: <LayoutGrid size={16} /> },
            { id: "wizard", name: "Processing", icon: <Calculator size={16} /> },
            { id: "compliance", name: "Compliance", icon: <ShieldCheck size={16} /> },
            { id: "loans", name: "Loans", icon: <Gavel size={16} /> },
            { id: "history", name: "History", icon: <History size={16} /> },
            ...(isViewOnly ? [] : [{ id: "settings", name: "Salary Setup", icon: <Settings size={16} /> }]),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
            >
              {tab.icon} {tab.name}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
          {activeTab === "dashboard" && renderDashboard()}
          {activeTab === "wizard" && renderWizard()}
          {activeTab === "compliance" && renderCompliance()}
          {activeTab === "loans" && renderLoans()}
          {activeTab === "history" && renderHistory()}
          {activeTab === "settings" && !isViewOnly && renderSettings()}
        </motion.div>
      </AnimatePresence>

      {/* Loan Creation / Edit Modal */}
      {showLoanModal && (
        <LoanModal
          loan={editingLoan}
          employees={employees || []}
          onClose={() => { setShowLoanModal(false); setEditingLoan(null); }}
          onSubmit={(payload) => {
            if (editingLoan) {
              updateLoanMutation.mutate(
                { id: editingLoan.id, data: payload },
                {
                  onSuccess: () => {
                    setShowLoanModal(false);
                    setEditingLoan(null);
                    popupAlert("Loan updated successfully.", "Saved");
                  },
                  onError: (e: any) => popupAlert(e.message || "Failed to update loan", "Error"),
                }
              );
            } else {
              createLoanMutation.mutate(payload, {
                onSuccess: () => {
                  setShowLoanModal(false);
                  popupAlert("New loan facility activated.", "Created");
                },
                onError: (e: any) => popupAlert(e.message || "Failed to create loan", "Error"),
              });
            }
          }}
          isPending={createLoanMutation.isPending || updateLoanMutation.isPending}
        />
      )}

      {/* Loan Recovery Schedule Modal */}
      {scheduleLoanId && (
        <RecoveryScheduleModal
          loan={(loans || []).find((l: any) => l.id === scheduleLoanId)}
          repayments={scheduleRepayments || []}
          isLoading={isScheduleLoading}
          onClose={() => setScheduleLoanId(null)}
          onRecordRepayment={(amount, notes) => {
            recordLoanRepaymentMutation.mutate(
              { loanId: scheduleLoanId, amount, payrollRunId: notes },
              {
                onSuccess: () => popupAlert("Repayment logged successfully.", "Repayment Recorded"),
                onError: (e: any) => popupAlert(e.message || "Failed to record repayment", "Error"),
              }
            );
          }}
          isRecording={recordLoanRepaymentMutation.isPending}
        />
      )}

      {/* Salary Component Modal */}
      {showComponentModal && (
        <SalaryComponentModal
          component={editingComponent}
          onClose={() => { setShowComponentModal(false); setEditingComponent(null); }}
          onSubmit={(payload) => {
            if (editingComponent) {
              updateComponentMutation.mutate(
                { id: editingComponent.id, data: payload },
                {
                  onSuccess: () => {
                    setShowComponentModal(false);
                    setEditingComponent(null);
                    popupAlert("Salary component updated.", "Saved");
                  },
                  onError: (e: any) => popupAlert(e.message || "Failed to update component", "Error"),
                }
              );
            } else {
              createComponentMutation.mutate(payload, {
                onSuccess: () => {
                  setShowComponentModal(false);
                  popupAlert("Salary component added.", "Created");
                },
                onError: (e: any) => popupAlert(e.message || "Failed to create component", "Error"),
              });
            }
          }}
          isPending={createComponentMutation.isPending || updateComponentMutation.isPending}
        />
      )}

      {/* Pay Grade Modal */}
      {showGradeModal && (
        <PayGradeModal
          grade={editingGrade}
          defaultLevel={(payGrades?.length || 0) + 1}
          onClose={() => { setShowGradeModal(false); setEditingGrade(null); }}
          onSubmit={(payload) => {
            if (editingGrade) {
              updateGradeMutation.mutate(
                { id: editingGrade.id, data: payload },
                {
                  onSuccess: () => {
                    setShowGradeModal(false);
                    setEditingGrade(null);
                    popupAlert("Pay grade updated.", "Saved");
                  },
                  onError: (e: any) => popupAlert(e.message || "Failed to update pay grade", "Error"),
                }
              );
            } else {
              createGradeMutation.mutate(payload, {
                onSuccess: () => {
                  setShowGradeModal(false);
                  popupAlert("New pay grade added.", "Created");
                },
                onError: (e: any) => popupAlert(e.message || "Failed to create pay grade", "Error"),
              });
            }
          }}
          isPending={createGradeMutation.isPending || updateGradeMutation.isPending}
        />
      )}
    </div>
  );
};

// =========================================================================
// Modal Components
// =========================================================================

const LoanModal: React.FC<{
  loan?: any;
  employees: any[];
  onClose: () => void;
  onSubmit: (p: any) => void;
  isPending: boolean;
}> = ({ loan, employees, onClose, onSubmit, isPending }) => {
  const [form, setForm] = useState({
    employeeId: loan?.employeeId || "",
    principal: loan?.principal ? String(loan.principal) : "",
    interestRatePercent: loan?.interestRatePercent !== undefined ? String(loan.interestRatePercent) : "0",
    durationMonths: loan?.durationMonths ? String(loan.durationMonths) : "12",
    purpose: loan?.purpose || "",
    status: loan?.status || "active",
    remainingBalance: loan?.remainingBalance !== undefined ? String(loan.remainingBalance) : "",
    startDate: loan?.startDate || new Date().toISOString().slice(0, 10),
  });

  const principalNum = Number(form.principal) || 0;
  const interestNum = Number(form.interestRatePercent) || 0;
  const durationNum = Math.max(1, Number(form.durationMonths) || 1);
  const totalRepayable = principalNum + principalNum * (interestNum / 100);
  const monthlyInstallment = Math.round(totalRepayable / durationNum);

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{loan ? "Edit Loan Record" : "New Loan Setup"}</h2>
            <p className="text-xs text-slate-500 font-medium">Configure principal, recovery period, and interest charges.</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="space-y-2">
            <label className="label">Employee</label>
            <select
              disabled={!!loan}
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="field"
            >
              <option value="">Select staff member…</option>
              {employees.map((e: any) => (
                <option key={e.id} value={e.id}>
                  {e.name} {e.lastName || ""} {e.department ? `(${e.department})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label">Principal (₦)</label>
              <input
                type="number"
                placeholder="e.g. 500000"
                value={form.principal}
                onChange={(e) => setForm({ ...form, principal: e.target.value })}
                className="field"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Interest Rate (%)</label>
              <input
                type="number"
                step="0.5"
                value={form.interestRatePercent}
                onChange={(e) => setForm({ ...form, interestRatePercent: e.target.value })}
                className="field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label">Duration (months)</label>
              <input
                type="number"
                value={form.durationMonths}
                onChange={(e) => setForm({ ...form, durationMonths: e.target.value })}
                className="field"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="field"
              />
            </div>
          </div>

          {loan && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="label">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="field"
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">Remaining Balance (₦)</label>
                <input
                  type="number"
                  value={form.remainingBalance}
                  onChange={(e) => setForm({ ...form, remainingBalance: e.target.value })}
                  className="field"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="label">Purpose / Reason</label>
            <input
              type="text"
              placeholder="e.g. Relocation assistance, Emergency advance"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="field"
            />
          </div>

          {/* Calculated Preview Box */}
          <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 space-y-2 text-xs">
            <p className="font-medium text-indigo-900 text-xs mb-2">Automated Repayment Projection</p>
            <div className="flex justify-between font-semibold text-slate-600">
              <span>Total Repayable (Principal + Interest):</span>
              <span className="text-slate-900">{formatCurrency(totalRepayable)}</span>
            </div>
            <div className="flex justify-between font-semibold text-slate-600">
              <span>Monthly Deduction:</span>
              <span className="text-indigo-600 font-semibold">{formatCurrency(monthlyInstallment)} / mo</span>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-200 flex justify-end gap-3 bg-slate-50">
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            disabled={!form.employeeId || !form.principal || isPending}
            onClick={() => {
              const payload: any = {
                employeeId: form.employeeId,
                principal: Number(form.principal),
                interestRatePercent: Number(form.interestRatePercent),
                durationMonths: Number(form.durationMonths),
                purpose: form.purpose,
                startDate: form.startDate,
                status: form.status,
              };
              if (loan && form.remainingBalance !== "") {
                payload.remainingBalance = Number(form.remainingBalance);
              }
              onSubmit(payload);
            }}
            className="btn btn-primary"
          >
            {isPending ? "Processing…" : loan ? "Save Changes" : "Create Loan"}
          </button>
        </div>
      </div>
    </div>
  );
};

const RecoveryScheduleModal: React.FC<{
  loan: any;
  repayments: any[];
  isLoading: boolean;
  onClose: () => void;
  onRecordRepayment: (amount: number, notes?: string) => void;
  isRecording: boolean;
}> = ({ loan, repayments, isLoading, onClose, onRecordRepayment, isRecording }) => {
  const [manualAmount, setManualAmount] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [showAddPayment, setShowAddPayment] = useState(false);

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-xl shadow-xl overflow-hidden flex flex-col max-h-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Recovery Schedule & Log</h2>
            <p className="text-xs text-slate-500 font-medium">
              {loan?.employeeName || "Employee"} — Principal: {formatCurrency(loan?.principal)}
            </p>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Loan Summary Badge */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
            <div>
              <p className="text-xs font-medium text-slate-500">Remaining</p>
              <p className="text-sm font-semibold text-rose-600 mt-1">{formatCurrency(loan?.remainingBalance)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Monthly</p>
              <p className="text-sm font-semibold text-slate-500 mt-1">{formatCurrency(loan?.monthlyInstallment)}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Status</p>
              <span className="text-xs font-medium text-emerald-700 mt-1 inline-block">{humanize(loan?.status)}</span>
            </div>
          </div>

          {/* Quick Record Manual Repayment Accordion */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-semibold text-slate-900">Manual Repayment Entry</p>
                <p className="text-xs text-slate-500">Record an off-cycle or direct bank transfer recovery.</p>
              </div>
              <button
                onClick={() => setShowAddPayment(!showAddPayment)}
                className="btn btn-secondary btn-sm"
              >
                {showAddPayment ? "Cancel" : "+ Record Payment"}
              </button>
            </div>

            {showAddPayment && (
              <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="label">Amount (₦)</label>
                    <input
                      type="number"
                      placeholder="e.g. 50000"
                      value={manualAmount}
                      onChange={(e) => setManualAmount(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="label">Notes / Reference</label>
                    <input
                      type="text"
                      placeholder="e.g. Direct wire transfer"
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      className="field"
                    />
                  </div>
                </div>
                <button
                  disabled={!manualAmount || Number(manualAmount) <= 0 || isRecording}
                  onClick={() => {
                    onRecordRepayment(Number(manualAmount), manualNotes);
                    setManualAmount("");
                    setManualNotes("");
                    setShowAddPayment(false);
                  }}
                  className="btn btn-primary w-full"
                >
                  {isRecording ? "Recording…" : "Confirm Repayment"}
                </button>
              </div>
            )}
          </div>

          {/* Repayments Timeline List */}
          <div>
            <h4 className="text-sm font-semibold text-slate-500 mb-3">Repayment History</h4>
            {isLoading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin text-indigo-600" size={20} />
              </div>
            ) : repayments.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs font-medium text-slate-500">
                No repayments logged yet. Repayments are logged automatically when payroll runs are marked paid, or via the manual entry button above.
              </div>
            ) : (
              <div className="space-y-2">
                {repayments.map((r: any) => (
                  <div key={r.id} className="p-4 bg-slate-50 hover:bg-slate-100 rounded-xl border border-slate-200 flex justify-between items-center transition-colors">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{formatCurrency(r.amount)}</p>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        {r.paidAt ? formatDate(r.paidAt) : "—"} {r.payrollRunId ? `· Run ID: ${r.payrollRunId}` : "· Direct Recovery"}
                      </p>
                    </div>
                    <p className="text-xs font-medium text-slate-500">
                      Balance: <span className="font-semibold text-slate-700">{formatCurrency(r.balanceAfter)}</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-slate-200 flex justify-end bg-slate-50">
          <button onClick={onClose} className="btn btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const SalaryComponentModal: React.FC<{
  component?: any;
  onClose: () => void;
  onSubmit: (p: any) => void;
  isPending: boolean;
}> = ({ component, onClose, onSubmit, isPending }) => {
  const [form, setForm] = useState({
    name: component?.name || "",
    code: component?.code || "",
    type: component?.type || "earning",
    calculationType: component?.calculationType || "fixed",
    value: component?.value !== undefined ? String(component.value) : "0",
    taxable: component?.taxable !== undefined ? Boolean(component.taxable) : true,
    active: component?.active !== undefined ? Boolean(component.active) : true,
  });

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {component ? "Edit Salary Component" : "New Salary Component"}
            </h2>
            <p className="text-xs text-slate-500 font-medium">Define regular pay additions or payroll deductions.</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label">Component Name</label>
              <input
                type="text"
                placeholder="e.g. Remote Work Stipend, Health Insurance"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="field"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Code</label>
              <input
                type="text"
                placeholder="e.g. TRANSPORT, HEALTH_INS"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="field font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label">Classification</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="field"
              >
                <option value="earning">Earning (+ Addition)</option>
                <option value="deduction">Deduction (− Deduction)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="label">Calculation Mode</label>
              <select
                value={form.calculationType}
                onChange={(e) => setForm({ ...form, calculationType: e.target.value })}
                className="field"
              >
                <option value="fixed">Fixed Amount (₦)</option>
                <option value="percentage_of_basic">% of Basic Salary</option>
                <option value="percentage_of_gross">% of Gross Salary</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="label">
              {form.calculationType === "fixed" ? "Fixed Value (₦)" : "Rate Percentage (%)"}
            </label>
            <input
              type="number"
              step={form.calculationType === "fixed" ? "1" : "0.5"}
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="field"
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-900">Subject to PAYE Tax</p>
                <p className="text-xs text-slate-500 font-medium">Include in taxable income computation</p>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, taxable: !form.taxable })}
                className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors ${form.taxable ? "bg-indigo-600 justify-end" : "bg-slate-300 justify-start"}`}
              >
                <div className="w-4 h-4 bg-white rounded-full" />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">Active Status</p>
                <p className="text-xs text-slate-500 font-medium">Apply automatically in upcoming payroll cycles</p>
              </div>
              <button
                type="button"
                onClick={() => setForm({ ...form, active: !form.active })}
                className={`w-12 h-6 rounded-full flex items-center px-1 transition-colors ${form.active ? "bg-emerald-700 justify-end" : "bg-slate-300 justify-start"}`}
              >
                <div className="w-4 h-4 bg-white rounded-full" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-200 flex justify-end gap-3 bg-slate-50">
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            disabled={!form.name.trim() || isPending}
            onClick={() => onSubmit({
              name: form.name.trim(),
              code: form.code.trim(),
              type: form.type,
              calculationType: form.calculationType,
              value: Number(form.value) || 0,
              taxable: form.taxable,
              active: form.active,
            })}
            className="btn btn-primary"
          >
            {isPending ? "Saving…" : component ? "Save Changes" : "Create Component"}
          </button>
        </div>
      </div>
    </div>
  );
};

const PayGradeModal: React.FC<{
  grade?: any;
  defaultLevel?: number;
  onClose: () => void;
  onSubmit: (p: any) => void;
  isPending: boolean;
}> = ({ grade, defaultLevel = 1, onClose, onSubmit, isPending }) => {
  const [form, setForm] = useState({
    name: grade?.name || "",
    code: grade?.code || "",
    level: grade?.level !== undefined ? String(grade.level) : String(defaultLevel),
    minSalary: grade?.minSalary !== undefined ? String(grade.minSalary) : "0",
    maxSalary: grade?.maxSalary !== undefined ? String(grade.maxSalary) : "0",
  });

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              {grade ? "Edit Pay Grade" : "New Pay Grade"}
            </h2>
            <p className="text-xs text-slate-500 font-medium">Establish career rank tier and salary remuneration range.</p>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label">Grade Title / Designation</label>
              <input
                type="text"
                placeholder="e.g. Senior Principal (L5), Junior Associate (L1)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="field"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Code</label>
              <input
                type="text"
                placeholder="e.g. ENG-L1, MGT-04"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="field font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="label">Hierarchy Rank Level (Numeric order)</label>
            <input
              type="number"
              min="1"
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
              className="field"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label">Minimum Salary (₦)</label>
              <input
                type="number"
                value={form.minSalary}
                onChange={(e) => setForm({ ...form, minSalary: e.target.value })}
                className="field"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Maximum Salary (₦)</label>
              <input
                type="number"
                value={form.maxSalary}
                onChange={(e) => setForm({ ...form, maxSalary: e.target.value })}
                className="field"
              />
            </div>
          </div>

          <div className="p-4 bg-amber-50/50 rounded-xl border border-amber-100 text-xs text-amber-900 space-y-1">
            <p className="font-medium text-xs text-amber-700">Salary Band Summary</p>
            <p className="font-semibold">
              Spread: {formatCurrency(Math.max(0, (Number(form.maxSalary) || 0) - (Number(form.minSalary) || 0)))} · Midpoint: {formatCurrency(Math.round(((Number(form.minSalary) || 0) + (Number(form.maxSalary) || 0)) / 2))}
            </p>
          </div>
        </div>

        <div className="p-6 border-t border-slate-200 flex justify-end gap-3 bg-slate-50">
          <button onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button
            disabled={!form.name.trim() || isPending}
            onClick={() => onSubmit({
              name: form.name.trim(),
              code: form.code.trim(),
              level: Number(form.level) || 1,
              minSalary: Number(form.minSalary) || 0,
              maxSalary: Number(form.maxSalary) || 0,
            })}
            className="btn btn-primary"
          >
            {isPending ? "Saving…" : grade ? "Save Changes" : "Create Pay Grade"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Payroll;
