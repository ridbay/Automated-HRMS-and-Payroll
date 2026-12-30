import { humanize } from '../../utils/humanize';
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Clock,
  Trophy,
  ChevronRight,
  Plus,
  X,
  Check,
  MoreHorizontal,
  CalendarDays,
  LayoutGrid,
  ShieldCheck,
  Target,
  FileText,
  ArrowRight,
  Video,
  ListChecks,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useNavigation } from "../../context/NavigationContext";
import { useAuth } from "../../context/AuthContext";
import {
  useTeamPendingLeaves,
  useUpdateTeamLeaveStatus,
  useMyJobRequisitions,
  useCreateJobRequisition,
  useDepartments,
  useLocations,
  useMyDirectReports,
  useMyTeamAttendanceToday,
  useTeamGoals,
  useAssignTeamGoal,
  useTeamPendingAssessments,
  useSubmitManagerReview,
  useTeamPerformanceAnalytics,
  useTeamPendingPeerApprovals,
  useApprovePeerNomination,
  useAssessmentEvidence,
  useActiveCycleAssessment,
} from "../../api/client";
import EmployeeDetailModal from "./components/EmployeeDetailModal";
import ApprovalCenter from "./components/ApprovalCenter";
import { StageTimeline, DeadlineBanner } from "../../components/StageTimeline";
import { StatStrip, Avatar } from "../../components/ui";
import { CHART, axisTick, tooltipStyle } from "../../utils/chart";

const ManagerDashboard: React.FC = () => {
  // -------------------------------------------------------------------------
  // STATE & DATA
  // -------------------------------------------------------------------------
  const { activeTab } = useNavigation();
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<
    "dashboard" | "team" | "approvals" | "performance" | "meetings"
  >("dashboard");
  const [activeApprovalTab, setActiveApprovalTab] = useState<
    "leave" | "expenses" | "time" | "requisition"
  >("leave"); // Kept for legacy if needed, but ApprovalCenter handles internal state

  React.useEffect(() => {
    if (activeTab === "workforce") setActiveSection("team");
    else if (activeTab === "approvals") setActiveSection("approvals");
    else if (activeTab === "performance") setActiveSection("performance");
    else if (activeTab === "goals") setActiveSection("performance");
    else if (activeTab === "reports") setActiveSection("performance");
    else if (activeTab === "manager-dashboard") setActiveSection("dashboard");
  }, [activeTab]);
  const [viewingEmployee, setViewingEmployee] = useState<any>(null);

  // Real direct reports — replaces the old hardcoded mock roster everywhere
  // in this dashboard (team grid, presence widget, approval avatars, etc).
  const { data: teamMembers = [] } = useMyDirectReports();
  const { data: teamAttendanceToday = [] } = useMyTeamAttendanceToday();

  const { data: teamPendingLeaves = [] } = useTeamPendingLeaves();
  const updateLeaveStatus = useUpdateTeamLeaveStatus();

  // Performance & Growth: direct reports' goals, pending self-assessment
  // reviews, and this manager's team rating distribution.
  const { data: teamGoals = [] } = useTeamGoals();
  const assignGoal = useAssignTeamGoal();
  const { data: teamPendingData } = useTeamPendingAssessments();
  const pendingReviews = teamPendingData?.pending || [];
  const ratingScale = teamPendingData?.ratingScale || [];
  const submitManagerReview = useSubmitManagerReview();
  const { data: teamAnalytics } = useTeamPerformanceAnalytics();

  // 360 reviews: peer nominees awaiting this manager's approval, and the
  // cycle timeline (reused from the employee-facing "my active cycle" call
  // — a manager is also an employee with their own self-review to do).
  const { data: pendingPeerApprovals = [] } = useTeamPendingPeerApprovals();
  const approvePeerNomination = useApprovePeerNomination();
  const { data: cycleData } = useActiveCycleAssessment();
  const activeCycle = cycleData?.activeCycle;

  const [showAssignGoalModal, setShowAssignGoalModal] = useState(false);
  const emptyAssignGoalForm = { employeeId: "", title: "", description: "", priority: "medium", dueDate: "" };
  const [assignGoalForm, setAssignGoalForm] = useState(emptyAssignGoalForm);

  const [reviewingAssessment, setReviewingAssessment] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const { data: reviewingEvidence = [] } = useAssessmentEvidence(reviewingAssessment?.id);

  const handleAssignGoal = () => {
    if (!assignGoalForm.employeeId || !assignGoalForm.title.trim()) return;
    assignGoal.mutate(assignGoalForm, {
      onSuccess: () => {
        setShowAssignGoalModal(false);
        setAssignGoalForm(emptyAssignGoalForm);
      },
    });
  };

  const handleSubmitManagerReview = () => {
    if (!reviewingAssessment || !reviewRating) return;
    submitManagerReview.mutate(
      { id: reviewingAssessment.id, managerRating: reviewRating, managerComment: reviewComment },
      {
        onSuccess: () => {
          setReviewingAssessment(null);
          setReviewRating("");
          setReviewComment("");
        },
      }
    );
  };

  // Requisitions ("Requirement" requests) this manager has raised, plus the
  // form to submit a new one. HR Admin/Super Admin review & approve these
  // from the Recruitment module.
  const [showRequisitionModal, setShowRequisitionModal] = useState(false);
  const emptyReqForm = {
    title: "",
    department: "",
    location: "",
    priority: "Medium" as "High" | "Medium" | "Low",
    targetHireDate: "",
    budgetRange: "",
    justification: "",
  };
  const [reqForm, setReqForm] = useState(emptyReqForm);
  const [reqFormError, setReqFormError] = useState<string | null>(null);

  const { data: myRequisitions = [], isLoading: myRequisitionsLoading } = useMyJobRequisitions();
  const { data: departments = [] } = useDepartments();
  const { data: locations = [] } = useLocations();
  const createRequisition = useCreateJobRequisition();

  const handleSubmitRequisition = () => {
    if (!reqForm.title.trim() || !reqForm.department || !reqForm.location) {
      setReqFormError("Job title, department and location are required.");
      return;
    }
    setReqFormError(null);
    createRequisition.mutate(
      {
        title: reqForm.title.trim(),
        department: reqForm.department,
        location: reqForm.location,
        priority: reqForm.priority,
        targetHireDate: reqForm.targetHireDate || undefined,
        budgetRange: reqForm.budgetRange.trim() || undefined,
        justification: reqForm.justification.trim() || undefined,
      } as any,
      {
        onSuccess: () => {
          setShowRequisitionModal(false);
          setReqForm(emptyReqForm);
        },
        onError: (err: any) => setReqFormError(err.message || "Failed to submit request."),
      },
    );
  };

  // Real, manager-scoped pending leave requests (see LeaveService.getPendingTeamLeaveRequests).
  // `impact` has no backing data yet — the card falls back gracefully.
  // Expense/time-correction/requisition approval queues aren't backed by any
  // schema in this app yet, so they're intentionally left out here rather
  // than shown with fabricated, non-functional data.
  const approvalsData = {
    leave: (teamPendingLeaves || []).map((r: any) => ({
      id: r.id,
      name: `${r.name} ${r.lastName || ""}`.trim(),
      type: r.type,
      range: `${r.startDate} - ${r.endDate}`,
      days: r.days,
      reason: r.reason,
      avatar: r.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.name || "Employee")}&background=random`,
    })),
  };

  // No meeting-scheduling feature exists in the backend yet — the tab shows
  // an honest empty state rather than fabricated 1-on-1s.
  const meetings: { id: string; with: string; date: string; type: string }[] = [];

  const pendingApprovalsCount =
    teamPendingLeaves.length + pendingReviews.length + pendingPeerApprovals.length;

  const presentTodayCount = teamAttendanceToday.filter((t: any) =>
    ["present", "late", "clocked-out"].includes(t.status),
  ).length;
  const lateTodayCount = teamAttendanceToday.filter((t: any) => t.status === "late").length;
  const presencePct = teamMembers.length > 0 ? Math.round((presentTodayCount / teamMembers.length) * 100) : null;

  const openRequisitionsCount = myRequisitions.filter((r: any) => r.status === "Open" || r.status === "Pending Approval").length;


  // -------------------------------------------------------------------------
  // RENDER LARGGETS SECTIONS
  // -------------------------------------------------------------------------

  const renderDashboard = () => (
    <div className="space-y-6">
      {/* 1. Welcome & Stats */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Your team
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {pendingApprovalsCount > 0
              ? `${pendingApprovalsCount} ${pendingApprovalsCount === 1 ? "request" : "requests"} waiting for you`
              : "Nothing is waiting for you."}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveSection("meetings")}
            className="btn btn-primary"
          >
            <Plus size={16} /> Schedule meeting
          </button>
        </div>
      </section>

      {/* 2. Quick Stats Grid */}
      <StatStrip
        items={[
          {
            label: "Team Size",
            val: teamMembers.length,
            sub: `${presentTodayCount} present today`,
          },
          {
            label: "Pending",
            val: pendingApprovalsCount,
            sub: "Approvals Needed",
          },
          {
            label: "Presence",
            val: presencePct === null ? "—" : `${presencePct}%`,
            sub: lateTodayCount > 0 ? `${lateTodayCount} Late Arrivals` : "No late arrivals",
          },
          {
            label: "Avg Rating",
            val: teamAnalytics?.avgRating ?? "—",
            sub: teamAnalytics?.avgRating ? "This cycle" : "No ratings yet",
          },
          {
            label: "Hiring",
            val: openRequisitionsCount,
            sub: `${myRequisitions.length} total requests`,
          },
        ].map((s) => ({ label: s.label, value: s.val, hint: s.sub }))}
      />

      {/* 3. Main Content: Approvals & Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Waiting for you */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-base font-semibold text-slate-900">
                Waiting for you
              </h3>
              <button
                onClick={() => setActiveSection("approvals")}
                className="btn-link"
              >
                View all <ChevronRight size={16} />
              </button>
            </div>
            <div className="divide-y divide-slate-200">
              {approvalsData.leave.slice(0, 2).map((req) => (
                <div
                  key={req.id}
                  className="p-6 hover:bg-slate-50/50 transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-6">
                    <Avatar name={req.name} src={req.avatar} />
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="text-sm font-semibold text-slate-900">
                          {req.name}
                        </h4>
                        
                      </div>
                      <p className="text-xs font-medium text-slate-500">
                        {humanize(req.type)} • {req.range}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateLeaveStatus.mutate({ id: req.id, status: "rejected" })}
                      disabled={updateLeaveStatus.isPending}
                      className="btn btn-secondary btn-sm"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => updateLeaveStatus.mutate({ id: req.id, status: "approved" })}
                      disabled={updateLeaveStatus.isPending}
                      className="btn btn-primary btn-sm"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Team Attendance Widget */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              Team Presence Today
            </h3>
            {teamAttendanceToday.length === 0 ? (
              <div className="py-6 text-center text-slate-500">
                <Users size={24} className="mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">No direct reports yet.</p>
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                {teamAttendanceToday.map((m: any) => {
                  const statusMeta: Record<string, { dot: string; label: string }> = {
                    present: { dot: "bg-emerald-500", label: "Present" },
                    late: { dot: "bg-amber-500", label: "Late" },
                    "clocked-out": { dot: "bg-slate-400", label: "Done" },
                    absent: { dot: "bg-rose-400", label: "Absent" },
                  };
                  const meta = statusMeta[m.status] || statusMeta.absent;
                  return (
                    <div
                      key={m.employeeId}
                      className="min-w-[80px] flex flex-col items-center"
                    >
                      <div className="relative">
                        <Avatar name={m.name} src={m.avatar} size="lg" />
                        <div
                          className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${meta.dot}`}
                        />
                      </div>
                      <p className="text-xs font-medium text-slate-700 text-center">
                        {m.name?.split(" ")[0]}
                      </p>
                      <p className="text-xs font-medium text-slate-500">
                        {meta.label}
                      </p>
                    </div>
                  );
                })}
                <button
                  onClick={() => setActiveSection("team")}
                  className="min-w-[80px] h-[100px] rounded-lg border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-500 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                >
                  <CalendarDays size={20} />
                  <span className="text-xs font-medium mt-2">
                    View Team
                  </span>
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right Col */}
        <div className="space-y-6">
          {/* My Hiring Requests ("Requirement" requests) */}
          <section className="card p-6 relative text-slate-900">
            <div className="flex items-center justify-between mb-6 relative">
              <h3 className="text-base font-semibold">My Hiring Requests</h3>
              <button
                onClick={() => setShowRequisitionModal(true)}
                className="btn btn-ghost btn-icon btn-sm"
                title="Request a new hire"
              >
                <Plus size={16} />
              </button>
            </div>
            <div className="space-y-4 mb-6 max-h-64 overflow-y-auto scrollbar-hide relative">
              {myRequisitionsLoading && (
                <p className="text-xs text-indigo-600 font-medium">Loading…</p>
              )}
              {!myRequisitionsLoading && myRequisitions.length === 0 && (
                <p className="text-xs text-indigo-600 font-medium">
                  No requests yet — raise one below to open a new position.
                </p>
              )}
              {myRequisitions.slice(0, 4).map((req) => (
                <div
                  key={req.id}
                  className="bg-slate-50 p-4 rounded-xl border border-slate-200"
                >
                  <p className="text-sm font-medium">{req.title}</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-xs font-medium text-indigo-600">
                      {req.department}
                    </span>
                    <span
                      className={`px-2 py-1 rounded-sm text-xs font-medium ${
                        req.status === "Open"
                          ? "bg-emerald-50 text-emerald-700"
                          : req.status === "Rejected"
                            ? "bg-rose-50 text-rose-600"
                            : req.status === "Pending Approval"
                              ? "bg-indigo-50 text-indigo-600"
                              : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {humanize(req.status)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setShowRequisitionModal(true)}
              className="btn btn-primary w-full"
            >
              + Request New Hire
            </button>
          </section>

          {/* Performance Snapshot */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <Trophy size={16} className="text-indigo-600" /> Team Pulse
            </h3>
            {teamAnalytics?.avgRating ? (
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Trophy size={24} />
                </div>
                <div>
                  <p className="text-xl font-semibold text-slate-900">
                    {teamAnalytics.avgRating} / 5.0
                  </p>
                  <p className="text-xs text-slate-500 font-medium">
                    Team average rating this cycle
                  </p>
                </div>
                <button
                  onClick={() => setActiveSection("performance")}
                  className="btn-link ml-auto"
                >
                  Details
                </button>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-xs text-slate-500 font-medium">
                  No rated reviews yet this cycle.
                </p>
                <button
                  onClick={() => setActiveSection("performance")}
                  className="btn-link mt-3"
                >
                  Go to Performance
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );

  const renderTeam = () => (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            My Direct Reports
          </h2>
          <p className="text-sm text-slate-500 font-medium">
            Managing performance and growth for {teamMembers.length} members.
          </p>
        </div>
      </div>

      {teamMembers.length === 0 ? (
        <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <Users className="mx-auto w-16 h-16 text-slate-400 mb-4" />
          <h4 className="text-slate-500 font-semibold">
            No direct reports yet
          </h4>
          <p className="text-xs text-slate-500 mt-2">
            Employees assigned to you as their manager will show up here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {teamMembers.map((emp: any) => {
            const attendance = teamAttendanceToday.find((t: any) => t.employeeId === emp.id);
            const isPresent = attendance ? ["present", "late", "clocked-out"].includes(attendance.status) : false;
            const empGoals = teamGoals.filter((g: any) => g.employeeId === emp.id);
            const avgProgress = empGoals.length
              ? Math.round(empGoals.reduce((sum: number, g: any) => sum + (g.progress || 0), 0) / empGoals.length)
              : null;
            return (
              <motion.div
                key={emp.id}
                onClick={() => setViewingEmployee(emp)}
                className="bg-white p-6 rounded-xl border border-slate-200 transition-all cursor-pointer relative group overflow-hidden"
              >
                <div className="relative mb-6 pt-4">
                  <div className="relative mx-auto w-24 h-24">
                    <Avatar name={emp.name} src={emp.avatar} />
                    <div
                      className={`absolute -bottom-1 -right-1 w-6 h-6 border-2 border-white rounded-lg flex items-center justify-center ${isPresent ? "bg-emerald-500" : "bg-amber-500"}`}
                    >
                      <ShieldCheck size={16} className="text-white" />
                    </div>
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-base font-semibold text-slate-900 mb-1">
                    {emp.name} {emp.lastName}
                  </h3>
                  <p className="text-xs font-medium text-indigo-600 mb-6">
                    {humanize(emp.role)}
                  </p>

                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between items-center text-xs font-medium text-slate-500">
                      <span>Goal Progress</span>
                      <span className="text-slate-900 font-semibold">
                        {avgProgress === null ? "No goals" : `${avgProgress}%`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${avgProgress ?? 0}%` }} />
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewingEmployee(emp);
                    }}
                    className="btn btn-secondary w-full"
                  >
                    View Details
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderPerformance = () => (
    <div className="space-y-6 pb-12">
      {activeCycle?.stages?.length > 0 && (
        <div className="space-y-4">
          <DeadlineBanner stages={activeCycle.stages} cycleName={activeCycle.name} />
          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <StageTimeline stages={activeCycle.stages} />
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Team Performance
          </h2>
          <p className="text-sm text-slate-500 font-medium">
            Goals, reviews and growth for your direct reports.
          </p>
        </div>
        <button
          onClick={() => setShowAssignGoalModal(true)}
          className="btn btn-primary"
        >
          <Plus size={16} /> Assign Goal
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-base font-semibold text-slate-900 mb-6">
            Team Rating Distribution
          </h3>
          <div className="h-64 w-full">
            {teamAnalytics?.distribution?.some((d: any) => d.count > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teamAnalytics.distribution}>
                  <CartesianGrid stroke={CHART.grid} />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={axisTick}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="count"
                    fill="var(--brand-primary)"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 text-sm font-medium text-center px-6">
                No completed reviews for your team yet this cycle.
              </div>
            )}
          </div>
        </section>

        <section className="bg-white p-6 rounded-xl border border-slate-200">
          <h3 className="text-base font-semibold text-slate-900 mb-6">
            Pending Reviews {pendingReviews.length > 0 && <span className="text-indigo-600">({pendingReviews.length})</span>}
          </h3>
          <div className="space-y-6">
            {pendingReviews.length === 0 ? (
              <p className="text-sm text-slate-500 font-medium">
                No self-assessments waiting on your review right now.
              </p>
            ) : (
              pendingReviews.map((a: any) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-lg"
                >
                  <div className="flex items-center gap-4">
                    <Avatar name={a.employeeName || "Employee"} src={a.avatar} />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {a.employeeName} {a.employeeLastName}
                      </p>
                      <p className="text-xs text-slate-500 font-medium">
                        {a.cycleName}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setReviewingAssessment(a);
                      setReviewRating("");
                      setReviewComment("");
                    }}
                    className="btn btn-secondary btn-sm"
                  >
                    Review
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-base font-semibold text-slate-900 mb-6">Team Goals & OKRs</h3>
        {teamGoals.length === 0 ? (
          <p className="text-sm text-slate-500 font-medium">
            No goals set for your direct reports yet — assign one to get started.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {teamGoals.map((g: any) => (
              <div key={g.id} className="p-6 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-medium text-indigo-600">
                    {g.employeeName} {g.employeeLastName}
                  </p>
                  <span className={`px-2 py-1 rounded-sm text-xs font-medium ${g.status === "completed" ? "bg-emerald-100 text-emerald-700" : g.status === "at_risk" ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-600"}`}>
                    {humanize(g.status)}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-slate-900 mb-3">{g.title}</h4>
                <div className="w-full h-2 bg-white rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600" style={{ width: `${g.progress}%` }} />
                </div>
                <p className="text-right text-xs font-semibold text-slate-600 mt-2">{g.progress}%</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white p-6 rounded-xl border border-slate-200">
        <h3 className="text-base font-semibold text-slate-900 mb-6">
          Peer Reviewer Approvals {pendingPeerApprovals.length > 0 && <span className="text-indigo-600">({pendingPeerApprovals.length})</span>}
        </h3>
        {pendingPeerApprovals.length === 0 ? (
          <p className="text-sm text-slate-500 font-medium">
            No peer reviewer nominations waiting on your approval.
          </p>
        ) : (
          <div className="space-y-4">
            {pendingPeerApprovals.map((n: any) => (
              <div key={n.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <p className="text-sm font-medium text-slate-700">
                  <span className="font-semibold text-slate-900">{n.revieweeName} {n.revieweeLastName}</span> nominated{" "}
                  <span className="font-semibold text-slate-900">{n.reviewerName} {n.reviewerLastName}</span> as a peer reviewer
                </p>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={() => approvePeerNomination.mutate({ id: n.id, approve: false })}
                    className="btn btn-ghost btn-icon btn-sm"
                  >
                    <X size={16} />
                  </button>
                  <button
                    onClick={() => approvePeerNomination.mutate({ id: n.id, approve: true })}
                    className="btn btn-primary btn-icon"
                  >
                    <Check size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );

  const renderMeetings = () => (
    <div className="space-y-6 pb-12">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            1-on-1 Meetings
          </h2>
          <p className="text-sm text-slate-500 font-medium">
            Manage syncs and performance discussions.
          </p>
        </div>
      </div>

      {meetings.length === 0 ? (
        <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
          <Video className="mx-auto w-16 h-16 text-slate-400 mb-4" />
          <h4 className="text-slate-500 font-semibold">
            No meetings scheduled
          </h4>
          <p className="text-xs text-slate-500 mt-2">
            Sync scheduling isn't wired up yet — check back soon.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {meetings.map((m) => (
          <div
            key={m.id}
            className="bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-200 transition-colors group"
          >
            <div className="flex justify-between items-start mb-6">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-lg transition-transform">
                <Video size={20} />
              </div>
              <button className="text-slate-400 hover:text-rose-600">
                <MoreHorizontal />
              </button>
            </div>
            <h4 className="text-base font-semibold text-slate-900 mb-2">{m.with}</h4>
            <p className="text-xs font-medium text-slate-500 mb-6">
              {humanize(m.type)}
            </p>

            <div className="flex items-center gap-2 text-slate-600 mb-6">
              <Clock size={16} />
              <span className="text-sm font-medium">{m.date}</span>
            </div>

            <div className="flex gap-3">
              <button className="btn btn-secondary flex-1">
                View Notes
              </button>
              <button className="btn btn-primary">
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="tabs">
        {[
          {
            id: "dashboard",
            label: "Overview",
            icon: <LayoutGrid size={16} />,
          },
          { id: "team", label: "My Team", icon: <Users size={16} /> },
          {
            id: "approvals",
            label: "Approvals",
            icon: <ListChecks size={16} />,
          },
          {
            id: "performance",
            label: "Performance",
            icon: <Trophy size={16} />,
          },
          { id: "meetings", label: "Meetings", icon: <Video size={16} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id as any)}
            className={`tab ${activeSection === tab.id ? "tab-active" : ""}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.4 }}
        >
          {activeSection === "dashboard" && renderDashboard()}
          {activeSection === "team" && renderTeam()}
          {activeSection === "approvals" && (
            <ApprovalCenter
              approvals={approvalsData}
              onLeaveAction={(id, status, managerComment) => updateLeaveStatus.mutate({ id, status, managerComment })}
              isLeaveActionPending={updateLeaveStatus.isPending}
            />
          )}
          {activeSection === "performance" && renderPerformance()}
          {activeSection === "meetings" && renderMeetings()}
        </motion.div>
      </AnimatePresence>

      {/* Employee Detail Modal */}
      <AnimatePresence>
        {viewingEmployee && (
          <EmployeeDetailModal
            employee={viewingEmployee}
            onClose={() => setViewingEmployee(null)}
            goals={teamGoals.filter((g: any) => g.employeeId === viewingEmployee.id)}
            attendanceToday={teamAttendanceToday.find((t: any) => t.employeeId === viewingEmployee.id)}
          />
        )}
      </AnimatePresence>

      {/* Request New Hire ("Requirement") Modal */}
      <AnimatePresence>
        {showRequisitionModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRequisitionModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-2xl max-h-[90vh] rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">
                    Request New Hire
                  </h2>
                  <p className="text-indigo-600 text-sm font-medium">
                    Submit a headcount request for HR/Admin review.
                  </p>
                </div>
                <button
                  onClick={() => setShowRequisitionModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
                {reqFormError && (
                  <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium">
                    {reqFormError}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="label">
                    Job Title
                  </label>
                  <input
                    type="text"
                    value={reqForm.title}
                    onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                    placeholder="e.g. Senior Product Designer"
                    className="field"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="label">
                      Department
                    </label>
                    <select
                      value={reqForm.department}
                      onChange={(e) => setReqForm({ ...reqForm, department: e.target.value })}
                      className="field"
                    >
                      <option value="">Select department</option>
                      {departments.map((d: any) => (
                        <option key={d.id} value={d.name}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Location
                    </label>
                    <select
                      value={reqForm.location}
                      onChange={(e) => setReqForm({ ...reqForm, location: e.target.value })}
                      className="field"
                    >
                      <option value="">Select location</option>
                      {locations.map((l: any) => (
                        <option key={l.id} value={l.name}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="label">
                      Urgency
                    </label>
                    <select
                      value={reqForm.priority}
                      onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value as any })}
                      className="field"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Target Hire Date
                    </label>
                    <input
                      type="date"
                      value={reqForm.targetHireDate}
                      onChange={(e) => setReqForm({ ...reqForm, targetHireDate: e.target.value })}
                      className="field"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="label">
                    Budget Range (optional)
                  </label>
                  <input
                    type="text"
                    value={reqForm.budgetRange}
                    onChange={(e) => setReqForm({ ...reqForm, budgetRange: e.target.value })}
                    placeholder="e.g. ₦1.2M - ₦1.8M"
                    className="field"
                  />
                </div>

                <div className="space-y-2">
                  <label className="label">
                    Justification
                  </label>
                  <textarea
                    rows={4}
                    value={reqForm.justification}
                    onChange={(e) => setReqForm({ ...reqForm, justification: e.target.value })}
                    placeholder="Why is this hire needed right now?"
                    className="field resize-none"
                  />
                </div>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4 shrink-0">
                <button
                  onClick={() => {
                    setShowRequisitionModal(false);
                    setReqForm(emptyReqForm);
                    setReqFormError(null);
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  disabled={createRequisition.isPending}
                  onClick={handleSubmitRequisition}
                  className="btn btn-primary"
                >
                  {createRequisition.isPending ? "Submitting…" : "Submit Request"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Assign Goal Modal */}
      <AnimatePresence>
        {showAssignGoalModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAssignGoalModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Assign Goal</h2>
                  <p className="text-indigo-600 text-sm font-medium">Set a new objective for a direct report.</p>
                </div>
                <button onClick={() => setShowAssignGoalModal(false)} className="btn btn-ghost btn-icon btn-sm">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="label">Team Member</label>
                  <select
                    value={assignGoalForm.employeeId}
                    onChange={(e) => setAssignGoalForm({ ...assignGoalForm, employeeId: e.target.value })}
                    className="field"
                  >
                    <option value="">Select a direct report…</option>
                    {teamMembers.map((r: any) => (
                      <option key={r.id} value={r.id}>{r.name} {r.lastName}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="label">Goal Title</label>
                  <input
                    type="text"
                    value={assignGoalForm.title}
                    onChange={(e) => setAssignGoalForm({ ...assignGoalForm, title: e.target.value })}
                    placeholder="e.g. Ship the Q3 billing revamp"
                    className="field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="label">Priority</label>
                    <select
                      value={assignGoalForm.priority}
                      onChange={(e) => setAssignGoalForm({ ...assignGoalForm, priority: e.target.value })}
                      className="field"
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">Due Date</label>
                    <input
                      type="date"
                      value={assignGoalForm.dueDate}
                      onChange={(e) => setAssignGoalForm({ ...assignGoalForm, dueDate: e.target.value })}
                      className="field"
                    />
                  </div>
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
                <button onClick={() => setShowAssignGoalModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button
                  disabled={!assignGoalForm.employeeId || !assignGoalForm.title.trim() || assignGoal.isPending}
                  onClick={handleAssignGoal}
                  className="btn btn-primary"
                >
                  {assignGoal.isPending ? "Assigning…" : "Assign Goal"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Manager Review Modal */}
      <AnimatePresence>
        {reviewingAssessment && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReviewingAssessment(null)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white w-full max-w-xl rounded-xl shadow-xl overflow-hidden"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start text-slate-900">
                <div>
                  <h2 className="text-xl font-semibold mb-1">
                    Review {reviewingAssessment.employeeName} {reviewingAssessment.employeeLastName}
                  </h2>
                  <p className="text-indigo-600 text-sm font-medium">{reviewingAssessment.cycleName}</p>
                </div>
                <button onClick={() => setReviewingAssessment(null)} className="btn btn-ghost btn-icon btn-sm">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                {reviewingAssessment.selfComment && (
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs font-medium text-slate-500 mb-1">Self Comment</p>
                    <p className="text-sm font-medium text-slate-700">{reviewingAssessment.selfComment}</p>
                  </div>
                )}
                {reviewingAssessment.selfRating && (
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-xs font-medium text-slate-500 mb-1">Self Rating</p>
                    <p className="text-sm font-medium text-slate-700">{reviewingAssessment.selfRating.replace(/_/g, " ")}</p>
                  </div>
                )}
                <div className="p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 mb-3">KPI Evidence</p>
                  {reviewingEvidence.length === 0 ? (
                    <p className="text-xs text-slate-500 font-medium">No evidence documents were submitted for this assessment.</p>
                  ) : (
                    <div className="space-y-2">
                      {reviewingEvidence.map((doc: any) => (
                        <div key={doc.id} className="flex items-center justify-between bg-white px-4 py-3 rounded-lg">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText size={16} className="text-indigo-600 shrink-0" />
                            <span className="text-xs font-medium text-slate-700 truncate">{doc.name}</span>
                          </div>
                          <span className="text-xs text-slate-500 font-medium shrink-0">{humanize(doc.type)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="label">Your Rating</label>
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
                    placeholder="What stood out this cycle?"
                    className="field resize-none"
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
                <button onClick={() => setReviewingAssessment(null)} className="btn btn-secondary">
                  Cancel
                </button>
                <button
                  disabled={!reviewRating || submitManagerReview.isPending}
                  onClick={handleSubmitManagerReview}
                  className="btn btn-primary"
                >
                  {submitManagerReview.isPending ? "Saving…" : "Submit Review"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ManagerDashboard;
