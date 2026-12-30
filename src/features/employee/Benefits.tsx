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
  ChevronRight,
  CheckCircle2,
  Zap,
  Calendar,
  User,
  X,
  LayoutGrid,
  Wallet,
  Plus,
  Trash2,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { usePopup } from "../../components/PopupProvider";
import {
  useMyBenefitsSummary,
  useAvailableBenefitPlans,
  useEnrollInPlan,
  useCancelMyEnrollment,
  useAddDependent,
  useDeleteDependent,
  useWellnessPrograms,
  useJoinWellnessProgram,
  useUpdateMyProgramProgress,
  useLeaveWellnessProgram,
  useSubmitBenefitClaim,
} from "../../api/client";
import { CHART, CHART_SERIES } from "../../utils/chart";
import { formatDate } from "../../utils/formatDate";

const PLAN_ICONS: Record<string, React.ReactNode> = {
  Shield: <Shield size={24} />,
  Heart: <Heart size={24} />,
  PieChart: <PieChartIcon size={24} />,
  TrendingUp: <TrendingUp size={24} />,
  Activity: <Activity size={24} />,
  Coffee: <Coffee size={24} />,
};

const formatCurrency = (val: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(val || 0);

const parseHighlights = (raw: any): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

type Tab = "summary" | "health" | "retirement" | "wellness" | "enrollment";

const Benefits: React.FC = () => {
  const { alert, prompt } = usePopup();
  const [activeTab, setActiveTab] = useState<Tab>("summary");

  const { data: summary, isLoading } = useMyBenefitsSummary();
  const { data: availablePlans = [] } = useAvailableBenefitPlans();
  const { data: wellnessPrograms = [] } = useWellnessPrograms();

  const enrollInPlan = useEnrollInPlan();
  const cancelEnrollment = useCancelMyEnrollment();
  const addDependent = useAddDependent();
  const deleteDependent = useDeleteDependent();
  const joinProgram = useJoinWellnessProgram();
  const updateProgress = useUpdateMyProgramProgress();
  const leaveProgram = useLeaveWellnessProgram();
  const submitClaim = useSubmitBenefitClaim();

  const [claimModal, setClaimModal] = useState<{ kind: "health" | "wellness" } | null>(null);
  const [claimForm, setClaimForm] = useState({ category: "", provider: "", amount: "", description: "" });

  const benefits = summary?.benefits;
  const enrollments = summary?.enrollments || [];
  const dependents = summary?.dependents || [];
  const claims = summary?.claims || [];
  const baseSalary = summary?.baseSalary || 0;

  const activeEnrollments = enrollments.filter((e: any) => e.status === "enrolled");
  const enrolledPlanIds = new Set(activeEnrollments.map((e: any) => e.planId));

  const annualEmployerBenefitValue = activeEnrollments.reduce((sum: number, e: any) => sum + (e.plan?.employerCost || 0) * 12, 0);
  const annualRetirementContribution = ((benefits?.retirementContributionRate || 0) / 100) * baseSalary;
  const totalRewardsValue = baseSalary + annualEmployerBenefitValue + annualRetirementContribution;

  const compensationData = [
    { name: "Base Salary", value: baseSalary || 1, fill: CHART_SERIES[0] },
    { name: "Benefits (Employer Paid)", value: annualEmployerBenefitValue, fill: CHART_SERIES[1] },
    { name: "Retirement Contribution", value: annualRetirementContribution, fill: CHART_SERIES[2] },
  ].filter((d) => d.value > 0);

  const wellnessRemaining = (benefits?.wellnessBudget || 0) - (benefits?.wellnessUsed || 0);

  const handleEnroll = async (planId: string) => {
    try {
      await enrollInPlan.mutateAsync({ planId, coverageLevel: "Individual" });
    } catch (e: any) {
      await alert(e.message || "Failed to enroll.", "Error");
    }
  };

  const handleCancel = async (enrollmentId: string) => {
    try {
      await cancelEnrollment.mutateAsync(enrollmentId);
    } catch (e: any) {
      await alert(e.message || "Failed to cancel enrollment.", "Error");
    }
  };

  const handleAddDependent = async () => {
    const name = await prompt("Dependent's full name:", "", "Add Dependent");
    if (!name) return;
    const relationship = await prompt("Relationship (Spouse, Child, Parent, Other):", "Spouse", "Add Dependent");
    if (!relationship) return;
    const dateOfBirth = await prompt("Date of birth (YYYY-MM-DD, optional):", "", "Add Dependent");
    try {
      await addDependent.mutateAsync({ name, relationship, dateOfBirth: dateOfBirth || undefined });
    } catch (e: any) {
      await alert(e.message || "Failed to add dependent.", "Error");
    }
  };

  const handleJoinToggle = async (program: any) => {
    try {
      if (program.myParticipation && program.myParticipation.status !== "dropped") {
        await leaveProgram.mutateAsync(program.id);
      } else {
        await joinProgram.mutateAsync(program.id);
      }
    } catch (e: any) {
      await alert(e.message || "Something went wrong.", "Error");
    }
  };

  const handleBumpProgress = async (program: any) => {
    const current = program.myParticipation?.progress || 0;
    const step = Math.max(1, Math.round((program.goalTarget || 10) * 0.1));
    try {
      await updateProgress.mutateAsync({ programId: program.id, progress: current + step });
    } catch (e: any) {
      await alert(e.message || "Failed to update progress.", "Error");
    }
  };

  const openClaimModal = (kind: "health" | "wellness") => {
    setClaimForm({ category: "", provider: "", amount: "", description: "" });
    setClaimModal({ kind });
  };

  const handleSubmitClaim = async () => {
    if (!claimModal) return;
    const amount = Number(claimForm.amount);
    if (!claimForm.category || !amount || amount <= 0) {
      await alert("Category and a valid amount are required.", "Missing Info");
      return;
    }
    try {
      await submitClaim.mutateAsync({
        kind: claimModal.kind,
        category: claimForm.category,
        amount,
        provider: claimForm.provider || undefined,
        description: claimForm.description || undefined,
      });
      setClaimModal(null);
    } catch (e: any) {
      await alert(e.message || "Failed to submit claim.", "Error");
    }
  };

  const renderSummary = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2 bg-white rounded-xl p-6 border border-slate-200 flex flex-col md:flex-row gap-6 overflow-hidden relative">
          <div className="flex-1 space-y-6 relative z-10">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">Total Rewards Value (Annual)</p>
              <h2 className="text-xl font-semibold text-slate-900">{formatCurrency(totalRewardsValue)}</h2>
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-medium flex items-center gap-2">
                <Shield size={16} /> {activeEnrollments.length} Active Plan{activeEnrollments.length === 1 ? "" : "s"}
              </div>
              <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium flex items-center gap-2">
                <Wallet size={16} /> {formatCurrency(wellnessRemaining)} Wellness Left
              </div>
            </div>
            <p className="text-sm text-slate-500 font-medium max-w-md">
              Your total compensation includes your base salary plus the employer-paid cost of your enrolled benefits and retirement contributions.
            </p>
          </div>
          <div className="w-full md:w-64 h-64 shrink-0">
            {compensationData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={compensationData} innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                    {compensationData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs font-medium text-center">No compensation data yet</div>
            )}
          </div>
        </motion.div>

        <div className="card p-6 relative group text-slate-900">
          <h3 className="text-base font-semibold mb-6 flex items-center gap-3"><Calendar className="text-indigo-600" /> Open Enrollment</h3>
          <div className="space-y-6 mb-6">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">Available Plans</p>
              <p className="text-xl font-semibold">{availablePlans.filter((p: any) => !enrolledPlanIds.has(p.id)).length} to review</p>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Browse the plan catalog and enroll in health, retirement, and wellness benefits offered by your company.
            </p>
          </div>
          <button onClick={() => setActiveTab("enrollment")} className="btn btn-primary w-full">
            View Enrollment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeEnrollments.length === 0 ? (
          <div className="lg:col-span-3 text-center py-12 bg-white rounded-xl border border-dashed border-slate-200 text-slate-500 font-medium text-xs">
            You're not enrolled in any benefits yet — visit the Enrollment tab to get started.
          </div>
        ) : (
          activeEnrollments.map((e: any) => (
            <motion.div key={e.id} className="bg-white p-6 rounded-xl border border-slate-200 transition-all relative group">
              <div className={`w-14 h-14 bg-slate-50 text-slate-700 rounded-lg flex items-center justify-center mb-6 transition-transform`}>
                {PLAN_ICONS[e.plan?.icon] || <Shield size={24} />}
              </div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-base font-semibold text-slate-900">{e.plan?.name || "Plan"}</h3>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium">{humanize(e.status)}</span>
              </div>
              <p className="text-sm font-medium text-slate-500 mb-6">{e.plan?.provider || "ZenHR Perk"}</p>
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">Your Monthly Cost</p>
                  <p className="text-sm font-semibold text-slate-900">{formatCurrency(e.plan?.employeeCost || 0)}</p>
                </div>
                <ChevronRight size={20} className="text-slate-400" />
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );

  const healthPlan = activeEnrollments.find((e: any) => e.plan?.type === "health");
  const healthClaims = claims.filter((c: any) => c.kind === "health");

  const renderHealth = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center"><Shield size={24} /></div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Health Insurance</h2>
                <p className="text-sm text-slate-500 font-medium">
                  {healthPlan ? `${healthPlan.plan?.provider} • ${healthPlan.plan?.planTier || healthPlan.plan?.name}` : (benefits?.healthProvider ? `${benefits.healthProvider} • ${benefits.healthPlan}` : "No health plan on file")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-2">Coverage Level</p>
                <p className="text-base font-semibold text-slate-900">{healthPlan?.coverageLevel || benefits?.healthCoverage || "N/A"}</p>
              </div>
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-2">Annual Limit</p>
                <p className="text-xl font-semibold text-slate-900">{formatCurrency(healthPlan?.plan?.coverageLimit || 0)}</p>
              </div>
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500 mb-2">Monthly Premium</p>
                <p className="text-xl font-semibold text-slate-900">{formatCurrency(healthPlan?.plan?.employeeCost || benefits?.healthPremium || 0)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-semibold text-slate-900 text-sm">Recent Claims</h3>
              <button onClick={() => openClaimModal("health")} className="btn btn-secondary">
                New Claim Request
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/50 text-xs font-medium text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Provider</th>
                    <th className="px-6 py-3 text-right">Amount</th>
                    <th className="px-6 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {healthClaims.length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-3 text-slate-400 font-medium text-xs">No claims submitted yet</td></tr>
                  ) : healthClaims.map((claim: any) => (
                    <tr key={claim.id} className="hover:bg-slate-50/50 transition-all group">
                      <td className="px-6 py-3"><span className="text-xs font-medium text-slate-900">{formatDate(claim.submittedAt)}</span></td>
                      <td className="px-6 py-3"><span className="text-xs font-medium text-slate-500">{humanize(claim.category)}</span></td>
                      <td className="px-6 py-3"><span className="text-xs font-medium text-slate-900">{claim.provider || "—"}</span></td>
                      <td className="px-6 py-3 text-right font-mono text-sm font-semibold text-slate-900">{formatCurrency(claim.amount)}</td>
                      <td className="px-6 py-3">
                        <div className="flex justify-center">
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            claim.status === "approved" ? "bg-emerald-50 text-emerald-700" : claim.status === "rejected" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"
                          }`}>{humanize(claim.status)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-semibold text-slate-500">Dependents</h3>
              <button onClick={handleAddDependent} className="btn-link">+ Add</button>
            </div>
            <div className="space-y-4">
              {dependents.length === 0 ? (
                <p className="text-xs text-slate-400 font-medium text-center py-6">No dependents added</p>
              ) : dependents.map((dep: any) => (
                <div key={dep.id} className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center text-slate-500"><User size={20} /></div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-900">{dep.name}</p>
                    <p className="text-xs text-slate-500 font-medium">{dep.relationship}{dep.dateOfBirth ? ` • ${dep.dateOfBirth}` : ""}</p>
                  </div>
                  <button aria-label="Delete" title="Delete" onClick={() => deleteDependent.mutate(dep.id)} className="btn btn-ghost btn-icon btn-sm">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {healthPlan?.plan && parseHighlights(healthPlan.plan.highlights).length > 0 && (
            <div className="card p-6 relative text-slate-900">
              <h4 className="text-base font-semibold mb-6 flex items-center gap-3"><CheckCircle2 size={20} /> Plan Highlights</h4>
              <div className="space-y-6">
                {parseHighlights(healthPlan.plan.highlights).map((item, i) => (
                  <div key={i} className="flex items-center gap-3 text-xs font-medium text-indigo-600">
                    <CheckCircle2 size={16} className="text-emerald-700" /> {item}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderRetirement = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden">
            <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-4">
              <PieChartIcon className="text-indigo-600" /> {benefits?.retirementPlan || "Pension Plan"}
            </h3>
            <div className="grid grid-cols-2 gap-6 mb-6">
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500 mb-2">Current Balance</div>
                <div className="text-2xl font-semibold text-slate-900">{formatCurrency(benefits?.retirementBalance || 0)}</div>
              </div>
              <div className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-xs font-medium text-slate-500 mb-2">Your Contribution</div>
                <div className="text-2xl font-semibold text-emerald-700">{benefits?.retirementContributionRate || 0}% <span className="text-base text-slate-500">/ paycheck</span></div>
              </div>
            </div>
            <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-xl">
              <h4 className="text-base font-semibold text-slate-900 mb-2">Employer Match</h4>
              <p className="text-sm text-slate-600 font-medium">
                ZenHR matches your contributions up to {benefits?.employerMatchRate || 0}% of your salary — worth an estimated {formatCurrency(annualRetirementContribution)} this year.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6 relative text-slate-900">
            <h4 className="text-base font-semibold mb-6">Equity</h4>
            <div className="space-y-4">
              <div className="flex justify-between text-xs font-medium text-indigo-600"><span>Granted</span><span>{(benefits?.equityGranted || 0).toLocaleString()} units</span></div>
              <div className="flex justify-between text-xs font-medium text-indigo-600"><span>Vested</span><span>{(benefits?.equityVested || 0).toLocaleString()} units</span></div>
              <div className="flex justify-between text-xs font-medium text-emerald-700"><span>Est. Value</span><span>{formatCurrency(benefits?.equityValue || 0)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderWellness = () => (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden">
            <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-4"><Activity className="text-amber-700" /> Wellness Programs</h3>
            <div className="space-y-6">
              {wellnessPrograms.length === 0 ? (
                <p className="text-center py-6 text-slate-400 font-medium text-xs">No active wellness programs right now</p>
              ) : wellnessPrograms.map((program: any) => {
                const joined = program.myParticipation && program.myParticipation.status !== "dropped";
                const progress = program.myParticipation?.progress || 0;
                return (
                  <div key={program.id} className="p-6 bg-slate-50 rounded-xl border border-slate-200 relative group">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h4 className="text-base font-semibold text-slate-900 mb-1">{program.title}</h4>
                        <p className="text-xs text-slate-500 font-medium">{program.participantCount} member{program.participantCount === 1 ? "" : "s"} • {humanize(program.category)}</p>
                      </div>
                      <button onClick={() => handleJoinToggle(program)} className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${joined ? "bg-emerald-50 text-emerald-700" : "bg-indigo-600 text-white"}`}>
                        {joined ? "Leave" : "Join Challenge"}
                      </button>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-xs font-medium text-slate-500">
                        <span>Progress</span>
                        <span>{progress} / {program.goalTarget} {program.goalLabel}</span>
                      </div>
                      <div className="w-full h-3 bg-white rounded-full overflow-hidden p-1">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${program.goalTarget ? Math.min(100, (progress / program.goalTarget) * 100) : 0}%` }} className="h-full bg-amber-500 rounded-full" />
                      </div>
                      {joined && (
                        <button onClick={() => handleBumpProgress(program)} className="btn-link">
                          + Log Progress
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6 relative text-slate-900">
            <h4 className="text-base font-semibold mb-6">Wellness Budget</h4>
            <div className="bg-white p-6 rounded-xl flex flex-col items-center justify-center mb-6">
              <div className="text-xs text-slate-500 font-medium mb-2">Available Balance</div>
              <div className="text-3xl font-semibold text-slate-500 mb-4">{formatCurrency(wellnessRemaining)}</div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-1 mb-2">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${benefits?.wellnessBudget ? Math.min(100, ((benefits.wellnessUsed || 0) / benefits.wellnessBudget) * 100) : 0}%` }}></div>
              </div>
              <div className="text-xs font-medium text-slate-500 flex justify-between w-full">
                <span>Used: {formatCurrency(benefits?.wellnessUsed || 0)}</span>
                <span>Total: {formatCurrency(benefits?.wellnessBudget || 0)}</span>
              </div>
            </div>
            <button onClick={() => openClaimModal("wellness")} className="btn btn-primary w-full">
              Submit Wellness Claim
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderEnrollment = () => (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-white border-b border-slate-200 p-6 text-slate-900">
          <h2 className="text-xl font-semibold mb-2">Benefits Enrollment</h2>
          <p className="text-slate-500 font-medium">Browse and enroll in the benefit plans your company offers.</p>
        </div>

        <div className="p-6">
          {availablePlans.length === 0 ? (
            <p className="text-center py-12 text-slate-400 font-medium text-xs">No plans are open for enrollment right now</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {availablePlans.map((plan: any) => {
                const enrolled = enrolledPlanIds.has(plan.id);
                const myEnrollment = activeEnrollments.find((e: any) => e.planId === plan.id);
                return (
                  <div key={plan.id} className={`p-6 rounded-xl border-4 transition-all ${enrolled ? "border-indigo-600 bg-indigo-50/20" : "border-slate-200 bg-slate-50"}`}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-10 h-10 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center`}>
                        {PLAN_ICONS[plan.icon] || <Shield size={20} />}
                      </div>
                      <h4 className="text-base font-semibold text-slate-900">{plan.name}</h4>
                    </div>
                    <p className="text-slate-500 font-medium mb-2 text-xs">{formatCurrency(plan.employeeCost)}/mo Cost</p>
                    <p className="text-xs text-slate-500 font-medium mb-6">{plan.description || `${plan.provider || "In-house"} ${plan.planTier ? `• ${plan.planTier}` : ""}`}</p>
                    {parseHighlights(plan.highlights).length > 0 && (
                      <ul className="space-y-3 mb-6">
                        {parseHighlights(plan.highlights).map((f: string, j: number) => (
                          <li key={j} className="flex items-center gap-2 text-xs font-medium text-slate-500">
                            <CheckCircle2 size={16} className="text-emerald-700" /> {f}
                          </li>
                        ))}
                      </ul>
                    )}
                    <button
                      onClick={() => enrolled ? handleCancel(myEnrollment.id) : handleEnroll(plan.id)}
                      disabled={enrollInPlan.isPending || cancelEnrollment.isPending}
                      className={`w-full py-4 rounded-lg font-medium text-xs transition-all disabled:opacity-50 ${enrolled ? "bg-white text-rose-600 border-2 border-rose-100 hover:bg-rose-50" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}
                    >
                      {enrolled ? "Waive This Plan" : "Enroll in This Plan"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Benefits</h1>
          <p className="mt-1 text-sm text-slate-500">Your plans, pension and wellness allowance.</p>
        </div>

        <div className="tabs">
          {[
            { id: "summary", name: "Overview", icon: <LayoutGrid size={16} /> },
            { id: "health", name: "Health & Life", icon: <Shield size={16} /> },
            { id: "retirement", name: "Retirement", icon: <PieChartIcon size={16} /> },
            { id: "wellness", name: "Wellness", icon: <Activity size={16} /> },
            { id: "enrollment", name: "Enrollment", icon: <Zap size={16} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as Tab)}
              className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
            >
              {tab.icon} {tab.name}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.4, ease: "easeOut" }}>
          {isLoading ? (
            <div className="text-center py-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
          ) : (
            <>
              {activeTab === "summary" && renderSummary()}
              {activeTab === "health" && renderHealth()}
              {activeTab === "retirement" && renderRetirement()}
              {activeTab === "wellness" && renderWellness()}
              {activeTab === "enrollment" && renderEnrollment()}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Claim modal (health or wellness) */}
      <AnimatePresence>
        {claimModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-base font-semibold text-slate-900">{claimModal.kind === "health" ? "New Health Claim" : "Submit Wellness Claim"}</h3>
                <button onClick={() => setClaimModal(null)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              {claimModal.kind === "wellness" && (
                <p className="text-xs font-medium text-slate-500 mb-6">Remaining budget: {formatCurrency(wellnessRemaining)}</p>
              )}
              <div className="space-y-4">
                <div>
                  <label className="label mb-1 block">Category</label>
                  <input value={claimForm.category} onChange={(e) => setClaimForm({ ...claimForm, category: e.target.value })} placeholder={claimModal.kind === "health" ? "e.g. Consultation, Pharmacy" : "e.g. Gym Membership, Mental Health"} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">{claimModal.kind === "health" ? "Hospital / Provider" : "Vendor (optional)"}</label>
                  <input value={claimForm.provider} onChange={(e) => setClaimForm({ ...claimForm, provider: e.target.value })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Amount (₦)</label>
                  <input type="number" value={claimForm.amount} onChange={(e) => setClaimForm({ ...claimForm, amount: e.target.value })} className="field" />
                </div>
                <div>
                  <label className="label mb-1 block">Notes (optional)</label>
                  <textarea value={claimForm.description} onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })} rows={3} className="field resize-none" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setClaimModal(null)} className="btn btn-ghost">Cancel</button>
                <button onClick={handleSubmitClaim} disabled={submitClaim.isPending} className="btn btn-primary">
                  <Plus size={16} /> {submitClaim.isPending ? "Submitting..." : "Submit Claim"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Benefits;
