import { humanize } from '../../utils/humanize';
import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  Target,
  Star,
  Heart,
  Calendar,
  Plus,
  X,
  Play,
  Square,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  Ghost,
  Users2,
  Settings2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  useReviewCycles,
  useCreateReviewCycle,
  useActivateReviewCycle,
  useCloseReviewCycle,
  useDeleteReviewCycle,
  useAdminPerformanceAnalytics,
  useAdminAssessments,
  useSubmitManagerReview,
  useAdminGoals,
  useCreateCompanyGoal,
  useShoutouts,
  useCycleStages,
  useUpdateCycleStage,
  useAdminPeerReviews,
  useDepartments,
} from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { usePopup } from '../../components/PopupProvider';
import { StageTimeline, DeadlineBanner } from '../../components/StageTimeline';
import { StatStrip } from "../../components/ui";
import { CHART, axisTick, tooltipStyle } from "../../utils/chart";
import { formatDate } from "../../utils/formatDate";

const DIST_COLORS = ['#ef4444', '#f97316', '#3b82f6', '#8b5cf6', '#10b981'];

const CYCLE_STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  upcoming: 'bg-slate-100 text-slate-500 border-slate-200',
  closed: 'bg-slate-100 text-slate-500 border-slate-200',
};

const ASSESSMENT_STATUS_STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-500',
  submitted: 'bg-amber-50 text-amber-700',
  under_review: 'bg-amber-50 text-amber-700',
  completed: 'bg-emerald-50 text-emerald-700',
};

const emptyCycleForm = { name: '', startDate: '', endDate: '', selfReviewDueDate: '', managerReviewDueDate: '' };
const emptyGoalForm = { title: '', description: '', scope: 'company', departmentId: '', dueDate: '' };

const PerformanceManagement: React.FC = () => {
  const { user } = useAuth();
  const { confirm } = usePopup();
  const [activeTab, setActiveTab] = useState<'overview' | 'cycles' | 'reviews' | '360' | 'goals' | 'recognition'>('overview');

  const { data: cyclesData } = useReviewCycles();
  const cycles = cyclesData?.cycles || [];
  const ratingScale = cyclesData?.ratingScale || [];
  const activeCycle = cycles.find((c: any) => c.status === 'active');

  const [analyticsCycleId, setAnalyticsCycleId] = useState<string>('');
  const effectiveCycleId = analyticsCycleId || activeCycle?.id || '';
  const { data: analytics } = useAdminPerformanceAnalytics(effectiveCycleId || undefined);
  const { data: activeCycleStages = [] } = useCycleStages(activeCycle?.id);

  const createCycle = useCreateReviewCycle();
  const activateCycle = useActivateReviewCycle();
  const closeCycle = useCloseReviewCycle();
  const deleteCycle = useDeleteReviewCycle();

  const [showCycleModal, setShowCycleModal] = useState(false);
  const [cycleForm, setCycleForm] = useState(emptyCycleForm);
  const [cycleError, setCycleError] = useState<string | null>(null);

  // --- Stage editor ---
  const [editingStagesCycle, setEditingStagesCycle] = useState<any>(null);
  const { data: editingStages = [] } = useCycleStages(editingStagesCycle?.id);
  const [stageDrafts, setStageDrafts] = useState<Record<string, { startDate: string; dueDate: string }>>({});
  const updateStage = useUpdateCycleStage();

  const openStageEditor = (cycle: any) => {
    setEditingStagesCycle(cycle);
    setStageDrafts({});
  };

  const stageDraftFor = (stage: any) =>
    stageDrafts[stage.id] || { startDate: stage.startDate || '', dueDate: stage.dueDate || '' };

  const handleSaveStages = () => {
    if (!editingStagesCycle) return;
    editingStages.forEach((stage: any) => {
      const draft = stageDrafts[stage.id];
      if (!draft) return;
      updateStage.mutate({
        cycleId: editingStagesCycle.id,
        stageId: stage.id,
        data: { startDate: draft.startDate || null, dueDate: draft.dueDate || null },
      });
    });
    setEditingStagesCycle(null);
  };

  // --- 360 reviews browse ---
  const { data: peerReviewsData } = useAdminPeerReviews(effectiveCycleId || undefined);
  const peerReviews = peerReviewsData?.reviews || [];

  const handleCreateCycle = () => {
    if (!cycleForm.name.trim()) {
      setCycleError('Cycle name is required.');
      return;
    }
    setCycleError(null);
    createCycle.mutate(cycleForm, {
      onSuccess: () => {
        setShowCycleModal(false);
        setCycleForm(emptyCycleForm);
      },
      onError: (err: any) => setCycleError(err.message || 'Failed to create cycle.'),
    });
  };

  // --- Reviews browse ---
  const [reviewStatusFilter, setReviewStatusFilter] = useState<string>('');
  const { data: assessmentsData } = useAdminAssessments({ cycleId: effectiveCycleId || undefined, status: reviewStatusFilter || undefined });
  const assessments = assessmentsData?.assessments || [];
  const submitReview = useSubmitManagerReview();

  const [reviewingAssessment, setReviewingAssessment] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const openReviewModal = (assessment: any) => {
    setReviewingAssessment(assessment);
    setReviewRating(assessment.managerRating || '');
    setReviewComment(assessment.managerComment || '');
  };

  const handleSubmitReview = () => {
    if (!reviewingAssessment || !reviewRating) return;
    submitReview.mutate(
      { id: reviewingAssessment.id, managerRating: reviewRating, managerComment: reviewComment },
      { onSuccess: () => setReviewingAssessment(null) }
    );
  };

  // --- Goals browse ---
  const [goalScopeFilter, setGoalScopeFilter] = useState<string>('');
  const [goalDepartmentFilter, setGoalDepartmentFilter] = useState<string>('');
  const { data: companyGoals = [] } = useAdminGoals(goalScopeFilter || undefined, goalDepartmentFilter || undefined);
  const { data: departments = [] } = useDepartments();
  const createCompanyGoal = useCreateCompanyGoal();
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalForm, setGoalForm] = useState(emptyGoalForm);
  const [goalError, setGoalError] = useState<string | null>(null);

  const handleCreateGoal = () => {
    if (!goalForm.title.trim() || !user?.id) return;
    if (goalForm.scope === 'department' && !goalForm.departmentId) {
      setGoalError('Pick which department this objective belongs to.');
      return;
    }
    setGoalError(null);
    createCompanyGoal.mutate(
      { ...goalForm, employeeOwnerId: user.id },
      {
        onSuccess: () => {
          setShowGoalModal(false);
          setGoalForm(emptyGoalForm);
        },
        onError: (err: any) => setGoalError(err.message || 'Failed to create objective.'),
      }
    );
  };

  // --- Recognition wall ---
  const { data: shoutouts = [] } = useShoutouts();

  const statCards = useMemo(
    () => [
      {
        label: 'Avg. Rating',
        value: analytics?.avgRating ? `${analytics.avgRating} / 5` : '—',
        icon: <Star size={20} />,
        bg: 'bg-amber-50 text-amber-700',
      },
      {
        label: 'Pending Manager Reviews',
        value: analytics?.pendingManagerReview ?? 0,
        icon: <Clock size={20} />,
        bg: 'bg-rose-50 text-rose-600',
      },
      {
        label: 'Reviews Completed',
        value: analytics?.completedReviews ?? 0,
        icon: <CheckCircle2 size={20} />,
        bg: 'bg-emerald-50 text-emerald-700',
      },
      {
        label: 'Goal Completion Rate',
        value: `${analytics?.goalStats?.completionRate ?? 0}%`,
        icon: <Target size={20} />,
        bg: 'bg-indigo-50 text-indigo-600',
      },
    ],
    [analytics]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Performance</h1>
          <p className="mt-1 text-sm text-slate-500">
            Company-wide review cycles, ratings, goals and recognition.
          </p>
        </div>

        <div className="tabs">
          {[
            { id: 'overview', name: 'Overview', icon: <TrendingUp size={16} /> },
            { id: 'cycles', name: 'Review Cycles', icon: <Calendar size={16} /> },
            { id: 'reviews', name: 'Reviews', icon: <Star size={16} /> },
            { id: '360', name: '360 Reviews', icon: <Users2 size={16} /> },
            { id: 'goals', name: 'Goals', icon: <Target size={16} /> },
            { id: 'recognition', name: 'Recognition', icon: <Heart size={16} /> },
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
        <motion.div key={activeTab} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }}>
          {activeTab === 'overview' && (
            <div className="space-y-6 pb-12">
              {activeCycle && activeCycleStages.length > 0 && (
                <div className="space-y-4">
                  <DeadlineBanner stages={activeCycleStages} cycleName={activeCycle.name} />
                  <div className="bg-white p-6 rounded-xl border border-slate-200">
                    <StageTimeline stages={activeCycleStages} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500 font-medium">
                  Scoped to{' '}
                  <span className="font-semibold text-slate-700">{analytics?.cycle?.name || 'no active cycle'}</span>
                </p>
                {cycles.length > 0 && (
                  <select
                    value={effectiveCycleId}
                    onChange={(e) => setAnalyticsCycleId(e.target.value)}
                    className="field w-auto"
                  >
                    {cycles.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                )}
              </div>

              <StatStrip items={statCards.map((s) => ({ label: s.label, value: s.value }))} />

              <div className="bg-white p-6 rounded-xl border border-slate-200">
                <h3 className="text-base font-semibold text-slate-900 mb-1">Rating Distribution</h3>
                <p className="text-xs text-slate-500 font-medium mb-6">Latest manager (or self, if not yet reviewed) rating per employee this cycle.</p>
                <div className="h-72 w-full">
                  {analytics?.distribution ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.distribution} margin={{ top: 20 }}>
                        <CartesianGrid vertical={false} stroke={CHART.grid} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={axisTick} />
                        <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={tooltipStyle} />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={60}>
                          {analytics.distribution.map((_: any, idx: number) => (
                            <Cell key={idx} fill={DIST_COLORS[idx] || '#94a3b8'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-500 text-sm font-medium">No ratings recorded yet.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cycles' && (
            <div className="space-y-6 pb-12">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Review Cycles</h2>
                  <p className="text-sm text-slate-500 font-medium">Exactly one cycle is active at a time — that's what employees self-assess against.</p>
                </div>
                <button
                  onClick={() => setShowCycleModal(true)}
                  className="btn btn-primary"
                >
                  <Plus size={20}  /> New Cycle
                </button>
              </div>

              {cycles.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                  <Calendar size={24} className="text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No review cycles yet — create one to open self-assessments.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {cycles.map((cycle: any) => (
                    <div key={cycle.id} className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                      <div className="flex items-start justify-between">
                        <h3 className="text-base font-semibold text-slate-900">{cycle.name}</h3>
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${CYCLE_STATUS_STYLES[cycle.status]}`}>
                          {humanize(cycle.status)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-medium space-y-1">
                        {cycle.startDate && <p>Runs {cycle.startDate} → {cycle.endDate || '—'}</p>}
                        {cycle.selfReviewDueDate && <p>Self-review due {cycle.selfReviewDueDate}</p>}
                        {cycle.managerReviewDueDate && <p>Manager review due {cycle.managerReviewDueDate}</p>}
                      </div>
                      <div className="flex gap-2 pt-2 border-t border-slate-200">
                        {cycle.status !== 'active' && (
                          <button
                            onClick={() => activateCycle.mutate(cycle.id)}
                            className="btn btn-secondary flex-1"
                          >
                            <Play size={16} /> Activate
                          </button>
                        )}
                        {cycle.status === 'active' && (
                          <button
                            onClick={() => closeCycle.mutate(cycle.id)}
                            className="btn btn-secondary flex-1"
                          >
                            <Square size={16} /> Close
                          </button>
                        )}
                        <button
                          onClick={() => openStageEditor(cycle)}
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Manage stage timeline"
                        >
                          <Settings2 size={16} />
                        </button>
                        <button aria-label="Delete" title="Delete"
                          onClick={async () => {
                            if (await confirm(`Delete "${cycle.name}"? This only works if no assessments have been logged against it.`)) {
                              deleteCycle.mutate(cycle.id);
                            }
                          }}
                          className="btn btn-danger-quiet btn-icon"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6 pb-12">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">All Reviews</h2>
                  <p className="text-sm text-slate-500 font-medium">Browse and, where needed, complete a manager review yourself.</p>
                </div>
                <div className="flex gap-3">
                  <select
                    value={effectiveCycleId}
                    onChange={(e) => setAnalyticsCycleId(e.target.value)}
                    className="field w-auto"
                  >
                    <option value="">All cycles</option>
                    {cycles.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={reviewStatusFilter}
                    onChange={(e) => setReviewStatusFilter(e.target.value)}
                    className="field w-auto"
                  >
                    <option value="">All statuses</option>
                    <option value="draft">Draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {assessments.length === 0 ? (
                  <div className="text-center py-12">
                    <Star size={24} className="text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">No assessments match these filters.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                          <th className="px-6 py-3">Employee</th>
                          <th className="px-6 py-3">Cycle</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Self Rating</th>
                          <th className="px-6 py-3">Manager Rating</th>
                          <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {assessments.map((a: any) => (
                          <tr key={a.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-3">
                              <p className="text-sm font-semibold text-slate-900">{a.employeeName} {a.employeeLastName}</p>
                              <p className="text-xs text-slate-500 font-medium">{a.department}</p>
                            </td>
                            <td className="px-6 py-3 text-xs font-medium text-slate-500">{a.cycleName}</td>
                            <td className="px-6 py-3">
                              <span className={`px-3 py-1 rounded-lg text-xs font-medium ${ASSESSMENT_STATUS_STYLES[a.status] || 'bg-slate-100 text-slate-500'}`}>
                                {humanize(a.status)}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-xs font-medium text-slate-600">{a.selfRating?.replace(/_/g, ' ') || '—'}</td>
                            <td className="px-6 py-3 text-xs font-medium text-slate-600">{a.managerRating?.replace(/_/g, ' ') || '—'}</td>
                            <td className="px-6 py-3 text-right">
                              <button
                                onClick={() => openReviewModal(a)}
                                className="btn btn-secondary btn-sm"
                              >
                                {a.status === 'completed' ? 'Edit Review' : 'Review'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === '360' && (
            <div className="space-y-6 pb-12">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">360 Reviews</h2>
                <p className="text-sm text-slate-500 font-medium">Peer nominations and upward reviews across the company for {analytics?.cycle?.name || 'the selected cycle'}.</p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {peerReviews.length === 0 ? (
                  <div className="text-center py-12">
                    <Users2 size={24} className="text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-500 font-medium">No peer or upward reviews yet this cycle.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                          <th className="px-6 py-3">Reviewee</th>
                          <th className="px-6 py-3">Direction</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Rating</th>
                          <th className="px-6 py-3">Submitted</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {peerReviews.map((r: any) => (
                          <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-3 text-sm font-semibold text-slate-900">{r.revieweeName} {r.revieweeLastName}</td>
                            <td className="px-6 py-3">
                              <span className={`px-3 py-1 rounded-lg text-xs font-medium ${r.direction === 'upward' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-500'}`}>
                                {humanize(r.direction)}
                              </span>
                            </td>
                            <td className="px-6 py-3">
                              <span className={`px-3 py-1 rounded-lg text-xs font-medium ${r.status === 'submitted' ? 'bg-emerald-50 text-emerald-700' : r.status === 'rejected' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-700'}`}>
                                {humanize(r.status)}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-xs font-medium text-slate-600">{r.rating?.replace(/_/g, ' ') || '—'}</td>
                            <td className="px-6 py-3 text-xs font-medium text-slate-500">{r.submittedAt ? formatDate(r.submittedAt) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'goals' && (
            <div className="space-y-6 pb-12">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Company-wide Goals</h2>
                  <p className="text-sm text-slate-500 font-medium">Set top-level objectives, and see every team's OKRs in one place.</p>
                </div>
                <div className="flex gap-3">
                  <select
                    value={goalScopeFilter}
                    onChange={(e) => setGoalScopeFilter(e.target.value)}
                    className="field w-auto"
                  >
                    <option value="">All scopes</option>
                    <option value="company">Company</option>
                    <option value="department">Department</option>
                    <option value="team">Team</option>
                    <option value="individual">Individual</option>
                  </select>
                  {goalScopeFilter === 'department' && (
                    <select
                      value={goalDepartmentFilter}
                      onChange={(e) => setGoalDepartmentFilter(e.target.value)}
                      className="field w-auto"
                    >
                      <option value="">All departments</option>
                      {departments.map((d: any) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  )}
                  <button
                    onClick={() => setShowGoalModal(true)}
                    className="btn btn-primary"
                  >
                    <Plus size={16}  /> Set Objective
                  </button>
                </div>
              </div>

              {companyGoals.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                  <Target size={24} className="text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No goals match these filters yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {companyGoals.map((g: any) => (
                    <div key={g.id} className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-medium">{g.scope}</span>
                        <span className={`px-3 py-1 rounded-lg text-xs font-medium ${g.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {humanize(g.status)}
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900">{g.title}</h4>
                      <p className="text-xs text-slate-500 font-medium">
                        {g.scope === 'department' && g.departmentName ? g.departmentName : `${g.employeeName} ${g.employeeLastName} · ${g.department}`}
                      </p>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600" style={{ width: `${g.progress}%` }} />
                      </div>
                      <p className="text-right text-xs font-semibold text-slate-600">{g.progress}%</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'recognition' && (
            <div className="max-w-4xl mx-auto space-y-6 pb-12">
              <div className="bg-white p-6 rounded-xl border border-slate-200">
                <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2"><Sparkles className="text-indigo-600" /> Company Recognition Wall</h2>
                <p className="text-sm text-slate-500 font-medium mt-1">Every shoutout sent across the company, newest first.</p>
              </div>
              {shoutouts.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                  <Ghost size={24} className="text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No shoutouts yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {shoutouts.map((fb: any) => (
                    <div key={fb.id} className="bg-white p-6 rounded-xl border border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-semibold text-slate-900">
                          <span className="text-indigo-600">Someone</span> <span className="text-slate-400 font-normal mx-1">→</span> {fb.toEmployeeName}
                        </p>
                        <span className="px-3 py-1 bg-slate-50 rounded-lg text-xs font-medium text-slate-500">#{humanize(fb.type)}</span>
                      </div>
                      <p className="text-sm text-slate-600 font-medium">"{fb.message}"</p>
                      <p className="text-xs text-slate-500 font-medium mt-3">{new Date(fb.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* New Cycle Modal */}
      <AnimatePresence>
        {showCycleModal && (
          <div className="fixed inset-0 z-modal flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCycleModal(false)} className="absolute inset-0 bg-slate-900/40" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden">
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">New Review Cycle</h2>
                  <p className="text-slate-500 text-sm font-medium">e.g. "H2 2026" or "Q1 2027"</p>
                </div>
                <button onClick={() => setShowCycleModal(false)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-6">
                {cycleError && <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium">{cycleError}</div>}
                <div className="space-y-2">
                  <label className="label">Cycle Name</label>
                  <input
                    type="text"
                    value={cycleForm.name}
                    onChange={(e) => setCycleForm({ ...cycleForm, name: e.target.value })}
                    placeholder="H2 2026"
                    className="field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="label">Start Date</label>
                    <input type="date" value={cycleForm.startDate} onChange={(e) => setCycleForm({ ...cycleForm, startDate: e.target.value })} className="field" />
                  </div>
                  <div className="space-y-2">
                    <label className="label">End Date</label>
                    <input type="date" value={cycleForm.endDate} onChange={(e) => setCycleForm({ ...cycleForm, endDate: e.target.value })} className="field" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="label">Self-Review Due</label>
                    <input type="date" value={cycleForm.selfReviewDueDate} onChange={(e) => setCycleForm({ ...cycleForm, selfReviewDueDate: e.target.value })} className="field" />
                  </div>
                  <div className="space-y-2">
                    <label className="label">Manager Review Due</label>
                    <input type="date" value={cycleForm.managerReviewDueDate} onChange={(e) => setCycleForm({ ...cycleForm, managerReviewDueDate: e.target.value })} className="field" />
                  </div>
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
                <button onClick={() => setShowCycleModal(false)} className="btn btn-secondary">Cancel</button>
                <button
                  disabled={createCycle.isPending}
                  onClick={handleCreateCycle}
                  className="btn btn-primary"
                >
                  {createCycle.isPending ? 'Creating…' : 'Create Cycle'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manager Review Modal */}
      <AnimatePresence>
        {reviewingAssessment && (
          <div className="fixed inset-0 z-modal flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setReviewingAssessment(null)} className="absolute inset-0 bg-slate-900/40" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-white w-full max-w-xl rounded-xl shadow-xl overflow-hidden">
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Review {reviewingAssessment.employeeName} {reviewingAssessment.employeeLastName}</h2>
                  <p className="text-slate-500 text-sm font-medium">{reviewingAssessment.cycleName}</p>
                </div>
                <button onClick={() => setReviewingAssessment(null)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-6">
                {reviewingAssessment.selfRating && (
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs font-medium text-slate-500 mb-1">Self Rating</p>
                    <p className="text-sm font-medium text-slate-700">{reviewingAssessment.selfRating.replace(/_/g, ' ')}</p>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="label">Manager Rating</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(e.target.value)}
                    className="field"
                  >
                    <option value="">Select rating…</option>
                    {ratingScale.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="label">Comment</label>
                  <textarea
                    rows={5}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share context behind this rating…"
                    className="field resize-none"
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
                <button onClick={() => setReviewingAssessment(null)} className="btn btn-secondary">Cancel</button>
                <button
                  disabled={!reviewRating || submitReview.isPending}
                  onClick={handleSubmitReview}
                  className="btn btn-primary"
                >
                  {submitReview.isPending ? 'Saving…' : 'Submit Review'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Set Objective Modal */}
      <AnimatePresence>
        {showGoalModal && (
          <div className="fixed inset-0 z-modal flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowGoalModal(false)} className="absolute inset-0 bg-slate-900/40" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-white w-full max-w-xl rounded-xl shadow-xl overflow-hidden">
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Set Strategic Objective</h2>
                  <p className="text-slate-500 text-sm font-medium">You'll be listed as the sponsor — teams align under this.</p>
                </div>
                <button onClick={() => setShowGoalModal(false)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-6">
                {goalError && <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium">{goalError}</div>}
                <div className="space-y-2">
                  <label className="label">Objective Title</label>
                  <input
                    type="text"
                    value={goalForm.title}
                    onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                    placeholder="e.g. Africa's Leading Payroll Engine"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">Description</label>
                  <textarea
                    rows={3}
                    value={goalForm.description}
                    onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                    className="field resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="label">Scope</label>
                    <select
                      value={goalForm.scope}
                      onChange={(e) => setGoalForm({ ...goalForm, scope: e.target.value, departmentId: e.target.value === 'department' ? goalForm.departmentId : '' })}
                      className="field"
                    >
                      <option value="company">Company</option>
                      <option value="department">Department</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">Target Date</label>
                    <input type="date" value={goalForm.dueDate} onChange={(e) => setGoalForm({ ...goalForm, dueDate: e.target.value })} className="field" />
                  </div>
                </div>
                {goalForm.scope === 'department' && (
                  <div className="space-y-2">
                    <label className="label">Department</label>
                    <select
                      value={goalForm.departmentId}
                      onChange={(e) => setGoalForm({ ...goalForm, departmentId: e.target.value })}
                      className="field"
                    >
                      <option value="">Select a department…</option>
                      {departments.map((d: any) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-500 font-medium">Only visible to employees in this department, alongside any company-wide objectives.</p>
                  </div>
                )}
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
                <button onClick={() => setShowGoalModal(false)} className="btn btn-secondary">Cancel</button>
                <button
                  disabled={!goalForm.title.trim() || (goalForm.scope === 'department' && !goalForm.departmentId) || createCompanyGoal.isPending}
                  onClick={handleCreateGoal}
                  className="btn btn-primary"
                >
                  {createCompanyGoal.isPending ? 'Creating…' : 'Establish Objective'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Stage Timeline Editor */}
      <AnimatePresence>
        {editingStagesCycle && (
          <div className="fixed inset-0 z-modal flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditingStagesCycle(null)} className="absolute inset-0 bg-slate-900/40" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-white w-full max-w-2xl rounded-xl shadow-xl overflow-hidden max-h-dialog flex flex-col">
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Stage Timeline</h2>
                  <p className="text-slate-500 text-sm font-medium">{editingStagesCycle.name} — set each stage's window. Leave dates blank for "always open."</p>
                </div>
                <button onClick={() => setEditingStagesCycle(null)} className="btn btn-ghost btn-icon btn-sm"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-4 overflow-y-auto scrollbar-hide">
                {editingStages.map((stage: any) => {
                  const draft = stageDraftFor(stage);
                  return (
                    <div key={stage.id} className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                      <p className="flex-1 text-sm font-medium text-slate-700">{stage.name}</p>
                      <input
                        type="date"
                        value={draft.startDate}
                        onChange={(e) => setStageDrafts({ ...stageDrafts, [stage.id]: { ...draft, startDate: e.target.value } })}
                        className="field w-auto"
                      />
                      <span className="text-slate-400 text-xs">→</span>
                      <input
                        type="date"
                        value={draft.dueDate}
                        onChange={(e) => setStageDrafts({ ...stageDrafts, [stage.id]: { ...draft, dueDate: e.target.value } })}
                        className="field w-auto"
                      />
                    </div>
                  );
                })}
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4 shrink-0">
                <button onClick={() => setEditingStagesCycle(null)} className="btn btn-secondary">Cancel</button>
                <button
                  onClick={handleSaveStages}
                  className="btn btn-primary"
                >
                  Save Timeline
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PerformanceManagement;
