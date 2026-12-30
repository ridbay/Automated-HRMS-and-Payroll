import { humanize } from '../../utils/humanize';
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Shield,
  PieChart as PieChartIcon,
  TrendingUp,
  Activity,
  Coffee,
  Plus,
  X,
  Users,
  CheckCircle2,
  XCircle,
  Wallet,
  Trash2,
  Pencil,
  UserPlus,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import {
  useBenefitsOverview,
  useBenefitPlans,
  useCreateBenefitPlan,
  useUpdateBenefitPlan,
  useDeleteBenefitPlan,
  useAdminEnrollments,
  useAdminEnrollEmployee,
  useAdminUpdateEnrollmentStatus,
  useAdminWellnessPrograms,
  useCreateWellnessProgram,
  useUpdateWellnessProgram,
  useDeleteWellnessProgram,
  useWellnessProgramParticipants,
  useAdminBenefitClaims,
  useReviewBenefitClaim,
  useEmployees,
} from "../../api/client";
import { usePopup } from "../../components/PopupProvider";
import { StatStrip, Avatar } from "../../components/ui";

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(val || 0);

const PLAN_ICONS: Record<string, React.ReactNode> = {
  Shield: <Shield size={20} />,
  Heart: <Heart size={20} />,
  PieChart: <PieChartIcon size={20} />,
  TrendingUp: <TrendingUp size={20} />,
  Activity: <Activity size={20} />,
  Coffee: <Coffee size={20} />,
};

const PLAN_TYPES = ["health", "retirement", "life", "wellness", "perk", "fsa", "equity"];
const PLAN_COLORS = ["indigo", "emerald", "rose", "amber", "sky", "violet"];

type Tab = "plans" | "enrollments" | "wellness" | "claims";

const emptyPlanForm = {
  name: "", type: "health", provider: "", planTier: "", description: "",
  employerCost: 0, employeeCost: 0, coverageLimit: 0, eligibility: "All Employees",
  icon: "Shield", color: "indigo", status: "active",
};

const emptyProgramForm = {
  title: "", description: "", category: "fitness", goalLabel: "Steps", goalTarget: 0,
  startDate: "", endDate: "", status: "active",
};

const BenefitsAdmin: React.FC = () => {
  const { alert, confirm, prompt } = usePopup();
  const [tab, setTab] = useState<Tab>("plans");

  const { data: overview } = useBenefitsOverview();
  const { data: plans = [], isLoading: plansLoading } = useBenefitPlans();
  const { data: enrollments = [], isLoading: enrollmentsLoading } = useAdminEnrollments();
  const { data: programs = [], isLoading: programsLoading } = useAdminWellnessPrograms();
  const { data: employees = [] } = useEmployees();

  const [claimStatusFilter, setClaimStatusFilter] = useState<string>("pending");
  const { data: claims = [], isLoading: claimsLoading } = useAdminBenefitClaims({ status: claimStatusFilter || undefined });

  const createPlan = useCreateBenefitPlan();
  const updatePlan = useUpdateBenefitPlan();
  const deletePlan = useDeleteBenefitPlan();

  const enrollEmployee = useAdminEnrollEmployee();
  const updateEnrollmentStatus = useAdminUpdateEnrollmentStatus();

  const createProgram = useCreateWellnessProgram();
  const updateProgram = useUpdateWellnessProgram();
  const deleteProgram = useDeleteWellnessProgram();

  const reviewClaim = useReviewBenefitClaim();

  // ---------------- Plan modal ----------------
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState<any>(emptyPlanForm);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  const openCreatePlan = () => {
    setEditingPlanId(null);
    setPlanForm(emptyPlanForm);
    setPlanModalOpen(true);
  };
  const openEditPlan = (plan: any) => {
    setEditingPlanId(plan.id);
    setPlanForm({
      name: plan.name, type: plan.type, provider: plan.provider || "", planTier: plan.planTier || "",
      description: plan.description || "", employerCost: plan.employerCost || 0, employeeCost: plan.employeeCost || 0,
      coverageLimit: plan.coverageLimit || 0, eligibility: plan.eligibility || "All Employees",
      icon: plan.icon || "Shield", color: plan.color || "indigo", status: plan.status || "active",
    });
    setPlanModalOpen(true);
  };

  const savePlan = async () => {
    if (!planForm.name.trim()) { await alert("Plan name is required.", "Missing Info"); return; }
    try {
      if (editingPlanId) {
        await updatePlan.mutateAsync({ planId: editingPlanId, data: planForm });
      } else {
        await createPlan.mutateAsync(planForm);
      }
      setPlanModalOpen(false);
    } catch (e: any) {
      await alert(e.message || "Something went wrong.", "Error");
    }
  };

  const handleDeletePlan = async (plan: any) => {
    const ok = await confirm(`Delete "${plan.name}"? This cannot be undone.`, "Delete Plan");
    if (!ok) return;
    try {
      await deletePlan.mutateAsync(plan.id);
    } catch (e: any) {
      await alert(e.message || "Failed to delete plan.", "Error");
    }
  };

  // ---------------- Enroll modal ----------------
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollForm, setEnrollForm] = useState({ employeeId: "", planId: "", coverageLevel: "Individual" });

  const handleEnroll = async () => {
    if (!enrollForm.employeeId || !enrollForm.planId) { await alert("Select an employee and a plan.", "Missing Info"); return; }
    try {
      await enrollEmployee.mutateAsync(enrollForm);
      setEnrollModalOpen(false);
      setEnrollForm({ employeeId: "", planId: "", coverageLevel: "Individual" });
    } catch (e: any) {
      await alert(e.message || "Failed to enroll employee.", "Error");
    }
  };

  const handleEnrollmentStatus = async (enrollmentId: string, status: "enrolled" | "waived" | "cancelled") => {
    try {
      await updateEnrollmentStatus.mutateAsync({ enrollmentId, status });
    } catch (e: any) {
      await alert(e.message || "Failed to update enrollment.", "Error");
    }
  };

  // ---------------- Wellness program modal ----------------
  const [programModalOpen, setProgramModalOpen] = useState(false);
  const [programForm, setProgramForm] = useState<any>(emptyProgramForm);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [viewingParticipantsFor, setViewingParticipantsFor] = useState<string | null>(null);
  const { data: participants = [] } = useWellnessProgramParticipants(viewingParticipantsFor || undefined);

  const openCreateProgram = () => {
    setEditingProgramId(null);
    setProgramForm(emptyProgramForm);
    setProgramModalOpen(true);
  };
  const openEditProgram = (program: any) => {
    setEditingProgramId(program.id);
    setProgramForm({
      title: program.title, description: program.description || "", category: program.category,
      goalLabel: program.goalLabel || "Steps", goalTarget: program.goalTarget || 0,
      startDate: program.startDate || "", endDate: program.endDate || "", status: program.status,
    });
    setProgramModalOpen(true);
  };

  const saveProgram = async () => {
    if (!programForm.title.trim()) { await alert("Program title is required.", "Missing Info"); return; }
    try {
      if (editingProgramId) {
        await updateProgram.mutateAsync({ programId: editingProgramId, data: programForm });
      } else {
        await createProgram.mutateAsync(programForm);
      }
      setProgramModalOpen(false);
    } catch (e: any) {
      await alert(e.message || "Something went wrong.", "Error");
    }
  };

  const handleDeleteProgram = async (program: any) => {
    const ok = await confirm(`Delete "${program.title}"? All participant progress will be lost.`, "Delete Program");
    if (!ok) return;
    try {
      await deleteProgram.mutateAsync(program.id);
    } catch (e: any) {
      await alert(e.message || "Failed to delete program.", "Error");
    }
  };

  // ---------------- Claims ----------------
  const handleReviewClaim = async (claim: any, status: "approved" | "rejected") => {
    const notes = await prompt(
      status === "approved" ? "Add an optional approval note:" : "Reason for rejecting this claim:",
      "",
      status === "approved" ? "Approve Claim" : "Reject Claim"
    );
    if (notes === null) return;
    try {
      await reviewClaim.mutateAsync({ claimId: claim.id, status, notes: notes || undefined });
    } catch (e: any) {
      await alert(e.message || "Failed to review claim.", "Error");
    }
  };

  const stats = [
    { label: "Active Plans", value: overview?.activePlans ?? "—", icon: <Shield className="text-indigo-600" />, bg: "bg-indigo-50" },
    { label: "Enrolled Employees", value: overview?.totalEnrollments ?? "—", icon: <Users className="text-emerald-700" />, bg: "bg-emerald-50" },
    { label: "Pending Claims", value: overview?.pendingClaims ?? "—", icon: <ClipboardList className="text-amber-700" />, bg: "bg-amber-50" },
    { label: "Monthly Employer Spend", value: overview ? formatCurrency(overview.monthlyEmployerSpend) : "—", icon: <Wallet className="text-rose-600" />, bg: "bg-rose-50" },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Benefits</h1>
          <p className="mt-1 text-sm text-slate-500">Manage HMO/pension plans, enrollments, wellness programs and claims.</p>
        </div>
      </div>

      {/* Stats */}
      <StatStrip items={stats.map((s) => ({ label: s.label, value: s.value }))} />

      {/* Tabs */}
      <div className="tabs">
        {[
          { id: "plans", name: "Plan Catalog", icon: <Shield size={16} /> },
          { id: "enrollments", name: "Enrollments", icon: <Users size={16} /> },
          { id: "wellness", name: "Wellness Programs", icon: <Activity size={16} /> },
          { id: "claims", name: "Claims", icon: <ClipboardList size={16} /> },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as Tab)}
            className={`tab ${tab === t.id ? "tab-active" : ""}`}
          >
            {t.icon} {t.name}
            {t.id === "claims" && (overview?.pendingClaims ?? 0) > 0 && (
              <span className="ml-1 px-2 py-1 bg-rose-500 text-white text-xs font-semibold rounded-full">{overview?.pendingClaims}</span>
            )}
          </button>
        ))}
      </div>

      {/* ---------------- Plans ---------------- */}
      {tab === "plans" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={openCreatePlan} className="btn btn-primary">
              <Plus size={16} /> Add Plan
            </button>
          </div>

          {plansLoading ? (
            <div className="text-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" /></div>
          ) : plans.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-200 text-slate-500 font-medium text-xs">
              No benefit plans yet — add your first HMO, pension, or perk plan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan: any) => (
                <motion.div key={plan.id} className="bg-white p-6 rounded-xl border border-slate-200 relative group">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`w-12 h-12 bg-slate-50 text-slate-700 rounded-lg flex items-center justify-center `}>
                      {PLAN_ICONS[plan.icon] || <Shield size={20} />}
                    </div>
                    <span className={`px-3 py-1 rounded-lg text-xs font-medium ${plan.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {humanize(plan.status)}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mb-1">{plan.name}</h3>
                  <p className="text-xs font-medium text-slate-500 mb-4">{plan.provider || "In-house"} {plan.planTier ? `• ${plan.planTier}` : ""}</p>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 mb-4">
                    <div className="flex justify-between text-xs"><span className="text-slate-500 font-medium">Employer Cost</span><span className="font-semibold text-slate-900">{formatCurrency(plan.employerCost)}/mo</span></div>
                    <div className="flex justify-between text-xs"><span className="text-slate-500 font-medium">Employee Cost</span><span className="font-semibold text-slate-900">{formatCurrency(plan.employeeCost)}/mo</span></div>
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEditPlan(plan)} className="btn btn-secondary flex-1">
                      <Pencil size={16} /> Edit
                    </button>
                    <button onClick={() => handleDeletePlan(plan)} className="btn btn-secondary flex-1">
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------- Enrollments ---------------- */}
      {tab === "enrollments" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={() => setEnrollModalOpen(true)} className="btn btn-primary">
              <UserPlus size={16} /> Enroll Employee
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 text-xs font-medium text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-6 py-3">Plan</th>
                    <th className="px-6 py-3">Coverage</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {enrollmentsLoading ? (
                    <tr><td colSpan={5} className="text-center py-12 text-slate-400 font-medium text-xs">Loading...</td></tr>
                  ) : enrollments.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-12 text-slate-400 font-medium text-xs">No enrollments yet</td></tr>
                  ) : (
                    enrollments.map((e: any) => (
                      <tr key={e.id} className="hover:bg-slate-50/50 transition-all">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-3">
                            {e.employeeAvatar ? <Avatar name={e.employeeName} src={e.employeeAvatar} size="sm" /> : <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-semibold">{(e.employeeName || "?").charAt(0)}</div>}
                            <div>
                              <p className="text-xs font-semibold text-slate-900">{e.employeeName}</p>
                              <p className="text-xs text-slate-500 font-medium">{e.employeeDepartment || "—"}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-3"><span className="text-xs font-medium text-slate-700">{e.plan?.name || "—"}</span></td>
                        <td className="px-6 py-3"><span className="text-xs font-medium text-slate-500">{e.coverageLevel}</span></td>
                        <td className="px-6 py-3 text-center">
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            e.status === "enrolled" ? "bg-emerald-50 text-emerald-700" : e.status === "waived" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"
                          }`}>{humanize(e.status)}</span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          {e.status !== "enrolled" ? (
                            <button onClick={() => handleEnrollmentStatus(e.id, "enrolled")} className="btn btn-secondary btn-sm">Reactivate</button>
                          ) : (
                            <button onClick={() => handleEnrollmentStatus(e.id, "waived")} className="btn btn-secondary btn-sm">Waive</button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- Wellness Programs ---------------- */}
      {tab === "wellness" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button onClick={openCreateProgram} className="btn btn-primary">
              <Sparkles size={16} /> Add Program
            </button>
          </div>

          {programsLoading ? (
            <div className="text-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" /></div>
          ) : programs.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-200 text-slate-500 font-medium text-xs">
              No wellness programs yet — launch a step challenge or fitness program.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.map((p: any) => (
                <motion.div key={p.id} className="bg-white p-6 rounded-xl border border-slate-200 group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-amber-50 text-amber-700 rounded-lg flex items-center justify-center"><Activity size={20} /></div>
                    <span className={`px-3 py-1 rounded-lg text-xs font-medium ${p.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{humanize(p.status)}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mb-1">{p.title}</h3>
                  <p className="text-xs font-medium text-slate-500 mb-4">{humanize(p.category)} • Goal: {p.goalTarget} {p.goalLabel}</p>
                  <button onClick={() => setViewingParticipantsFor(p.id)} className="btn btn-secondary w-full mb-3">
                    {p.participantCount} Participant{p.participantCount === 1 ? "" : "s"}
                  </button>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEditProgram(p)} className="btn btn-secondary flex-1">
                      <Pencil size={16} /> Edit
                    </button>
                    <button onClick={() => handleDeleteProgram(p)} className="btn btn-secondary flex-1">
                      <Trash2 size={16} /> Delete
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------- Claims ---------------- */}
      {tab === "claims" && (
        <div className="space-y-6">
          <div className="tabs">
            {["pending", "approved", "rejected", ""].map((s) => (
              <button
                key={s || "all"}
                onClick={() => setClaimStatusFilter(s)}
                className={`tab ${claimStatusFilter === s ? "tab-active" : ""}`}
              >
                {s ? humanize(s) : "All"}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 text-xs font-medium text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Employee</th>
                    <th className="px-6 py-3">Kind</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3 text-right">Amount</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {claimsLoading ? (
                    <tr><td colSpan={6} className="text-center py-12 text-slate-400 font-medium text-xs">Loading...</td></tr>
                  ) : claims.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-12 text-slate-400 font-medium text-xs">No claims here</td></tr>
                  ) : (
                    claims.map((c: any) => (
                      <tr key={c.id} className="hover:bg-slate-50/50 transition-all">
                        <td className="px-6 py-3">
                          <p className="text-xs font-semibold text-slate-900">{c.employeeName}</p>
                          <p className="text-xs text-slate-500 font-medium">{c.employeeDepartment || "—"}</p>
                        </td>
                        <td className="px-6 py-3"><span className="text-xs font-medium text-slate-500 capitalize">{c.kind}</span></td>
                        <td className="px-6 py-3"><span className="text-xs font-medium text-slate-700">{humanize(c.category)}</span></td>
                        <td className="px-6 py-3 text-right font-mono text-sm font-semibold text-slate-900">{formatCurrency(c.amount)}</td>
                        <td className="px-6 py-3 text-center">
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            c.status === "approved" ? "bg-emerald-50 text-emerald-700" : c.status === "rejected" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"
                          }`}>{humanize(c.status)}</span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          {c.status === "pending" ? (
                            <div className="flex gap-2 justify-end">
                              <button aria-label="Approve" title="Approve" onClick={() => handleReviewClaim(c, "approved")} className="btn btn-ghost btn-icon btn-sm"><CheckCircle2 size={16} /></button>
                              <button aria-label="Reject" title="Reject" onClick={() => handleReviewClaim(c, "rejected")} className="btn btn-danger-quiet btn-icon"><XCircle size={16} /></button>
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">{c.reviewedByName ? `by ${c.reviewedByName}` : "—"}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= Modals ================= */}

      {/* Plan modal */}
      <AnimatePresence>
        {planModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-white rounded-xl p-6 max-w-2xl w-full shadow-xl max-h-dialog overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-semibold text-slate-900">{editingPlanId ? "Edit Plan" : "New Benefit Plan"}</h3>
                <button onClick={() => setPlanModalOpen(false)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="label mb-1 block">Plan Name</label>
                  <input value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} placeholder="e.g. Premium Health Cover" className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Type</label>
                  <select value={planForm.type} onChange={(e) => setPlanForm({ ...planForm, type: e.target.value })} className="field">
                    {PLAN_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Provider</label>
                  <input value={planForm.provider} onChange={(e) => setPlanForm({ ...planForm, provider: e.target.value })} placeholder="e.g. AXA Mansard" className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Plan Tier</label>
                  <input value={planForm.planTier} onChange={(e) => setPlanForm({ ...planForm, planTier: e.target.value })} placeholder="e.g. Gold PPO" className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Eligibility</label>
                  <input value={planForm.eligibility} onChange={(e) => setPlanForm({ ...planForm, eligibility: e.target.value })} placeholder="e.g. All Employees" className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Employer Cost (₦/mo)</label>
                  <input type="number" value={planForm.employerCost} onChange={(e) => setPlanForm({ ...planForm, employerCost: Number(e.target.value) })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Employee Cost (₦/mo)</label>
                  <input type="number" value={planForm.employeeCost} onChange={(e) => setPlanForm({ ...planForm, employeeCost: Number(e.target.value) })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Coverage Limit (₦)</label>
                  <input type="number" value={planForm.coverageLimit} onChange={(e) => setPlanForm({ ...planForm, coverageLimit: Number(e.target.value) })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Status</label>
                  <select value={planForm.status} onChange={(e) => setPlanForm({ ...planForm, status: e.target.value })} className="field">
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Icon</label>
                  <select value={planForm.icon} onChange={(e) => setPlanForm({ ...planForm, icon: e.target.value })} className="field">
                    {Object.keys(PLAN_ICONS).map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Color</label>
                  <select value={planForm.color} onChange={(e) => setPlanForm({ ...planForm, color: e.target.value })} className="field">
                    {PLAN_COLORS.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="label mb-1 block">Description</label>
                  <textarea value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} rows={3} className="field resize-none" />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setPlanModalOpen(false)} className="btn btn-ghost">Cancel</button>
                <button onClick={savePlan} disabled={createPlan.isPending || updatePlan.isPending} className="btn btn-primary">
                  {createPlan.isPending || updatePlan.isPending ? "Saving..." : editingPlanId ? "Save Changes" : "Create Plan"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enroll modal */}
      <AnimatePresence>
        {enrollModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-semibold text-slate-900">Enroll Employee</h3>
                <button onClick={() => setEnrollModalOpen(false)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="label mb-1 block">Employee</label>
                  <select value={enrollForm.employeeId} onChange={(e) => setEnrollForm({ ...enrollForm, employeeId: e.target.value })} className="field">
                    <option value="">Select employee...</option>
                    {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.name} {emp.lastName}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Plan</label>
                  <select value={enrollForm.planId} onChange={(e) => setEnrollForm({ ...enrollForm, planId: e.target.value })} className="field">
                    <option value="">Select plan...</option>
                    {plans.filter((p: any) => p.status === "active").map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Coverage Level</label>
                  <select value={enrollForm.coverageLevel} onChange={(e) => setEnrollForm({ ...enrollForm, coverageLevel: e.target.value })} className="field">
                    <option value="Individual">Individual</option>
                    <option value="Family">Family</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setEnrollModalOpen(false)} className="btn btn-ghost">Cancel</button>
                <button onClick={handleEnroll} disabled={enrollEmployee.isPending} className="btn btn-primary">
                  {enrollEmployee.isPending ? "Enrolling..." : "Enroll"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Program modal */}
      <AnimatePresence>
        {programModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-white rounded-xl p-6 max-w-2xl w-full shadow-xl max-h-dialog overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-semibold text-slate-900">{editingProgramId ? "Edit Program" : "New Wellness Program"}</h3>
                <button onClick={() => setProgramModalOpen(false)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="label mb-1 block">Title</label>
                  <input value={programForm.title} onChange={(e) => setProgramForm({ ...programForm, title: e.target.value })} placeholder="e.g. 10k Steps Daily" className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Category</label>
                  <select value={programForm.category} onChange={(e) => setProgramForm({ ...programForm, category: e.target.value })} className="field">
                    {["fitness", "mental-health", "financial", "nutrition", "other"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Status</label>
                  <select value={programForm.status} onChange={(e) => setProgramForm({ ...programForm, status: e.target.value })} className="field">
                    <option value="active">Active</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="label mb-1 block">Goal Label</label>
                  <input value={programForm.goalLabel} onChange={(e) => setProgramForm({ ...programForm, goalLabel: e.target.value })} placeholder="e.g. Steps" className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Goal Target</label>
                  <input type="number" value={programForm.goalTarget} onChange={(e) => setProgramForm({ ...programForm, goalTarget: Number(e.target.value) })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Start Date</label>
                  <input type="date" value={programForm.startDate} onChange={(e) => setProgramForm({ ...programForm, startDate: e.target.value })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">End Date</label>
                  <input type="date" value={programForm.endDate} onChange={(e) => setProgramForm({ ...programForm, endDate: e.target.value })} className="field" />
                </div>
                <div className="md:col-span-2">
                  <label className="label mb-1 block">Description</label>
                  <textarea value={programForm.description} onChange={(e) => setProgramForm({ ...programForm, description: e.target.value })} rows={3} className="field resize-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setProgramModalOpen(false)} className="btn btn-ghost">Cancel</button>
                <button onClick={saveProgram} disabled={createProgram.isPending || updateProgram.isPending} className="btn btn-primary">
                  {createProgram.isPending || updateProgram.isPending ? "Saving..." : editingProgramId ? "Save Changes" : "Create Program"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Participants modal */}
      <AnimatePresence>
        {viewingParticipantsFor && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl max-h-dialog overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-semibold text-slate-900">Participants</h3>
                <button onClick={() => setViewingParticipantsFor(null)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              {participants.length === 0 ? (
                <p className="text-center py-6 text-slate-400 font-medium text-xs">No participants yet</p>
              ) : (
                <div className="space-y-3">
                  {participants.map((p: any) => (
                    <div key={p.id} className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                      {p.employeeAvatar ? <Avatar name={p.employeeName} src={p.employeeAvatar} /> : <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-slate-500 text-xs font-semibold">{(p.employeeName || "?").charAt(0)}</div>}
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-900">{p.employeeName}</p>
                        <p className="text-xs text-slate-500 font-medium">{p.progress} progress • {humanize(p.status)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BenefitsAdmin;
