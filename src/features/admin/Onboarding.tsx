import { humanize } from '../../utils/humanize';
import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  CheckCircle2,
  Clock,
  ChevronRight,
  Calendar,
  Plus,
  UserPlus,
  UserMinus,
  X,
  Loader2,
  Ban,
  Trash2,
  Sparkles,
} from "lucide-react";
import { Transition, TransitionTask } from "../../types";
import { useNavigation } from "../../context/NavigationContext";
import {
  useEmployees,
  useTransitions,
  useCreateTransition,
  useUpdateTransitionTask,
  useCancelTransition,
} from "../../api/client";
import { usePopup } from "../../components/PopupProvider";
import { StatStrip, Avatar } from "../../components/ui";
import { formatDate } from "../../utils/formatDate";

const DEVICE_CHECKLIST_ITEMS = ["MacBook Pro", "Office Keys", "ID Card", "Corporate Credit Card"];

// Read-only preview of the checklist the backend will generate for a new
// onboarding journey — kept in sync manually with transition.service.ts's
// buildDefaultTasks() Onboarding branch. Purely informational in the wizard.
const ONBOARDING_PREVIEW_TASKS: { title: string; category: string }[] = [
  { title: "Sign Offer Letter", category: "HR" },
  { title: "Complete Documentation (Bank, Tax, Pension)", category: "HR" },
  { title: "Provision IT Accounts & Equipment", category: "IT" },
  { title: "HR Orientation Session", category: "HR" },
  { title: "Team Introduction", category: "Admin" },
  { title: "Benefits Enrollment", category: "HR" },
];

const todayISO = () => new Date().toISOString().split("T")[0];
const plusDaysISO = (days: number) => new Date(Date.now() + days * 86400000).toISOString().split("T")[0];

const Onboarding: React.FC = () => {
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"Onboarding" | "Offboarding">("Onboarding");

  const { setActiveTab: setMainTab } = useNavigation();
  const { alert: popupAlert, confirm } = usePopup();

  const { data: employees, isLoading: isEmployeesLoading } = useEmployees();
  const { data: workflows = [], isLoading: isWorkflowsLoading } = useTransitions(activeTab);

  const createTransitionMutation = useCreateTransition();
  const updateTaskMutation = useUpdateTransitionTask();
  const cancelTransitionMutation = useCancelTransition();

  const selectedWorkflow: Transition | undefined = useMemo(
    () => workflows.find((w: Transition) => w.id === selectedWorkflowId),
    [workflows, selectedWorkflowId],
  );

  // --- Onboarding wizard state ---
  const [isOnboardingWizardOpen, setIsOnboardingWizardOpen] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardingData, setOnboardingData] = useState<any>({
    startDate: todayISO(),
    targetDate: plusDaysISO(14),
    extraTasks: [] as { title: string; category: string }[],
  });
  const [extraTaskTitle, setExtraTaskTitle] = useState("");

  // --- Offboarding wizard state ---
  const [isOffboardingWizardOpen, setIsOffboardingWizardOpen] = useState(false);
  const [offboardingStep, setOffboardingStep] = useState(1);
  const [offboardingData, setOffboardingData] = useState<any>({
    reason: "Resignation",
    lastWorkingDay: plusDaysISO(14),
    exitInterviewScheduled: false,
    deviceChecklist: [] as string[],
  });

  const resetOnboardingWizard = () => {
    setIsOnboardingWizardOpen(false);
    setOnboardingStep(1);
    setOnboardingData({ startDate: todayISO(), targetDate: plusDaysISO(14), extraTasks: [] });
    setExtraTaskTitle("");
  };

  const resetOffboardingWizard = () => {
    setIsOffboardingWizardOpen(false);
    setOffboardingStep(1);
    setOffboardingData({
      reason: "Resignation",
      lastWorkingDay: plusDaysISO(14),
      exitInterviewScheduled: false,
      deviceChecklist: [],
    });
  };

  const handleStartNew = () => {
    if (activeTab === "Onboarding") {
      setIsOnboardingWizardOpen(true);
      setOnboardingStep(1);
    } else {
      setIsOffboardingWizardOpen(true);
      setOffboardingStep(1);
    }
  };

  // Employees already mid-journey (in the currently loaded, same-type list)
  // are excluded from the picker so HR can't accidentally start a duplicate.
  const activeJourneyEmployeeIds = useMemo(
    () => new Set(workflows.filter((w: Transition) => w.status === "Active").map((w: Transition) => w.employeeId)),
    [workflows],
  );

  const onboardingCandidates = useMemo(
    () => (employees || []).filter((e) => !activeJourneyEmployeeIds.has(e.id)),
    [employees, activeJourneyEmployeeIds],
  );

  const offboardingCandidates = useMemo(
    () => (employees || []).filter((e) => e.status === "active" && !activeJourneyEmployeeIds.has(e.id)),
    [employees, activeJourneyEmployeeIds],
  );

  const handleConfirmOnboarding = () => {
    createTransitionMutation.mutate(
      {
        employeeId: onboardingData.employeeId,
        type: "Onboarding",
        startDate: onboardingData.startDate,
        targetDate: onboardingData.targetDate || undefined,
        extraTasks: onboardingData.extraTasks,
      },
      {
        onSuccess: () => resetOnboardingWizard(),
        onError: (err: any) => popupAlert(err.message || "Failed to start onboarding.", "Error"),
      },
    );
  };

  const handleConfirmOffboarding = () => {
    createTransitionMutation.mutate(
      {
        employeeId: offboardingData.employeeId,
        type: "Offboarding",
        startDate: todayISO(),
        targetDate: offboardingData.lastWorkingDay,
        reason: offboardingData.reason,
        handoverToId: offboardingData.handoverToId,
        handoverToName: offboardingData.handoverToName,
        exitInterviewScheduled: offboardingData.exitInterviewScheduled,
        assetChecklist: offboardingData.deviceChecklist,
      },
      {
        onSuccess: () => resetOffboardingWizard(),
        onError: (err: any) => popupAlert(err.message || "Failed to start offboarding.", "Error"),
      },
    );
  };

  const handleToggleTask = (task: TransitionTask) => {
    if (!selectedWorkflow) return;
    updateTaskMutation.mutate({
      transitionId: selectedWorkflow.id,
      taskId: task.id,
      status: task.status === "completed" ? "pending" : "completed",
    });
  };

  const handleCancelWorkflow = async () => {
    if (!selectedWorkflow) return;
    const ok = await confirm(
      `Cancel this ${selectedWorkflow.type.toLowerCase()} journey for ${selectedWorkflow.employeeName}? This can't be undone.`,
      "Cancel Journey",
    );
    if (!ok) return;
    cancelTransitionMutation.mutate(selectedWorkflow.id, {
      onSuccess: () => setSelectedWorkflowId(null),
      onError: (err: any) => popupAlert(err.message || "Failed to cancel.", "Error"),
    });
  };

  const visibleWorkflows = workflows.filter((w: Transition) => w.status !== "Cancelled");

  const stats = [
    {
      label: "Active Workflows",
      value: workflows.filter((w: Transition) => w.status === "Active").length,
      icon: <Clock size={20} className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
    {
      label: "Tasks Pending",
      value: workflows.reduce(
        (acc: number, w: Transition) => acc + w.tasks.filter((t) => t.status === "pending").length,
        0,
      ),
      icon: <CheckCircle2 size={20} className="text-amber-700" />,
      bg: "bg-amber-50",
    },
    {
      label: "Completed",
      value: workflows.filter((w: Transition) => w.status === "Completed").length,
      icon: <Users size={20} className="text-emerald-700" />,
      bg: "bg-emerald-50",
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Onboarding and offboarding
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage employee onboarding and offboarding journeys.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <div className="tabs">
          <button
            onClick={() => setActiveTab("Onboarding")}
            className={`tab ${activeTab === "Onboarding" ? "tab-active" : ""}`}
          >
            Onboarding
          </button>
          <button
            onClick={() => setActiveTab("Offboarding")}
            className={`tab ${activeTab === "Offboarding" ? "tab-active" : ""}`}
          >
            Offboarding
          </button>
        </div>
        <button onClick={handleStartNew} className="btn btn-primary">
          <Plus size={16} /> Start {activeTab.toLowerCase()}
        </button>
        </div>
      </div>

      {/* Stats */}
      <StatStrip items={stats.map((s) => ({ label: s.label, value: s.value }))} />

      {/* Workflow List */}
      {isWorkflowsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="animate-spin text-indigo-600" size={24} />
        </div>
      ) : visibleWorkflows.length === 0 ? (
        <div className="bg-white p-6 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center mb-4">
            {activeTab === "Onboarding" ? <UserPlus size={24} /> : <UserMinus size={24} />}
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-1">
            No {activeTab.toLowerCase()} journeys yet
          </h3>
          <p className="text-slate-500 font-medium text-sm max-w-sm">
            Start one to track its tasks and progress here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleWorkflows.map((workflow: Transition) => (
            <motion.div
              key={workflow.id}
              layoutId={workflow.id}
              onClick={() => setSelectedWorkflowId(workflow.id)}
              className="group bg-white p-6 rounded-xl border border-slate-200 transition-all cursor-pointer relative overflow-hidden"
            >
              <div className="flex flex-col md:flex-row items-center gap-6">
                {/* Profile */}
                <div className="flex items-center gap-4 w-full md:w-1/4">
                  <Avatar name={workflow.employeeName} src={workflow.employee?.avatar} />
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 truncate">
                      {workflow.employeeName}
                    </h3>
                    <p className="text-xs font-medium text-slate-500">
                      {humanize(workflow.employee?.role) || "Unknown"}
                    </p>
                  </div>
                </div>

                {/* Progress */}
                <div className="flex-1 w-full space-y-2">
                  <div className="flex justify-between text-xs font-medium text-slate-500">
                    <span className="flex items-center gap-2">
                      Stage:{" "}
                      <span className="text-indigo-600">{humanize(workflow.stage)}</span>
                      {workflow.status === "Completed" && (
                        <span className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded-sm">Completed</span>
                      )}
                    </span>
                    <span>{workflow.progress}% Complete</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${
                        workflow.status === "Completed"
                          ? "bg-emerald-500"
                          : "bg-indigo-600"
                      }`}
                      style={{ width: `${workflow.progress}%` }}
                    />
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-6 w-full md:w-auto">
                  <div className="text-center">
                    <p className="text-xl font-semibold text-slate-900">
                      {workflow.tasks.filter((t) => t.status === "completed").length}
                      <span className="text-slate-400 text-sm">
                        / {workflow.tasks.length}
                      </span>
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      Tasks
                    </p>
                  </div>
                  <div className="text-center hidden md:block">
                    <p className="text-base font-semibold text-slate-900">
                      {new Date(workflow.startDate).toLocaleDateString(
                        undefined,
                        { month: "short", day: "numeric" },
                      )}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      Start Date
                    </p>
                  </div>
                  <div className="p-3 bg-slate-50 text-slate-500 rounded-lg group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                    <ChevronRight size={20} />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Details Slide-over */}
      <AnimatePresence>
        {selectedWorkflow && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedWorkflowId(null)}
              className="fixed inset-0 bg-slate-900/40 z-40"
            />
            <motion.div
              layoutId={selectedWorkflow.id}
              className="fixed inset-y-0 right-0 w-full max-w-2xl bg-white shadow-xl z-50 overflow-y-auto"
            >
              <div className="p-6 space-y-6">
                <button
                  onClick={() => setSelectedWorkflowId(null)}
                  className="btn btn-ghost btn-icon btn-sm absolute top-8 right-8"
                >
                  <X size={20} />
                </button>

                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium mb-4">
                    {humanize(selectedWorkflow.type)} Journey
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900 mb-2">
                    {selectedWorkflow.employeeName}
                  </h2>
                  <p className="text-slate-500 font-medium">
                    Current Stage: {humanize(selectedWorkflow.stage)}
                  </p>
                  {selectedWorkflow.type === "Offboarding" && selectedWorkflow.reason && (
                    <p className="text-slate-500 text-xs font-medium mt-2">
                      Reason: {selectedWorkflow.reason}
                      {selectedWorkflow.targetDate && ` · Last Day: ${formatDate(selectedWorkflow.targetDate)}`}
                    </p>
                  )}
                </div>

                {/* Progress Card */}
                <div className="card p-6 relative text-slate-900">
                  <h3 className="text-base font-semibold mb-1">
                    {selectedWorkflow.progress}%
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mb-6">
                    Workflow Completion
                  </p>
                  <div className="w-full h-3 bg-slate-50 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500"
                      style={{ width: `${selectedWorkflow.progress}%` }}
                    />
                  </div>
                </div>

                {/* Tasks */}
                <div className="space-y-6">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-indigo-600" />{" "}
                    Action Items
                  </h3>
                  <div className="space-y-3">
                    {selectedWorkflow.tasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => handleToggleTask(task)}
                        className="group p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-4 hover:border-indigo-200 transition-colors cursor-pointer"
                      >
                        <button
                          disabled={updateTaskMutation.isPending}
                          className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${task.status === "completed" ? "bg-indigo-600 border-indigo-600 text-white" : "border-slate-300 bg-white group-hover:border-indigo-400"}`}
                        >
                          {task.status === "completed" && (
                            <CheckCircle2 size={16} />
                          )}
                        </button>
                        <div className="flex-1">
                          <h4
                            className={`text-sm font-semibold ${task.status === "completed" ? "text-slate-500 line-through" : "text-slate-900"}`}
                          >
                            {task.title}
                          </h4>
                          <div className="flex items-center gap-4 mt-2">
                            <span className="text-xs font-medium text-slate-500 bg-white px-2 py-1 rounded-sm border border-slate-200">
                              {humanize(task.category)}
                            </span>
                            {task.dueDate && (
                              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                                <Calendar size={16} /> Due{" "}
                                {formatDate(task.dueDate)}
                              </span>
                            )}
                            {task.assignedTo && (
                              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                                <Users size={16} /> {task.assignedTo}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedWorkflow.status === "Active" && (
                  <button
                    onClick={handleCancelWorkflow}
                    disabled={cancelTransitionMutation.isPending}
                    className="btn btn-danger-quiet w-full"
                  >
                    {cancelTransitionMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Ban size={16} />}
                    Cancel This Journey
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Onboarding Wizard Modal */}
      <AnimatePresence>
        {isOnboardingWizardOpen && (
          <div className="fixed inset-0 z-dialog flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetOnboardingWizard}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-4xl max-h-dialog rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-indigo-500 rounded-lg flex items-center justify-center">
                    <UserPlus size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">
                      Start Onboarding
                    </h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">
                      Step {onboardingStep} of 4 • New Hire Journey
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 transition-all duration-500 rounded-full ${onboardingStep >= s ? "w-10 bg-indigo-500" : "w-2 bg-slate-50"}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={onboardingStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    {onboardingStep === 1 && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <h3 className="text-base font-semibold text-slate-900">Select Employee</h3>
                        <p className="text-slate-500 font-medium">Choose who this onboarding journey is for.</p>
                        <div className="space-y-4 max-h-96 overflow-y-auto scrollbar-hide pr-1">
                          {isEmployeesLoading ? (
                            <div className="flex items-center justify-center py-6">
                              <Loader2 className="animate-spin text-indigo-600" size={24} />
                            </div>
                          ) : onboardingCandidates.length === 0 ? (
                            <p className="text-sm font-medium text-slate-500 text-center py-6">
                              Everyone already has an active onboarding journey.
                            </p>
                          ) : (
                            onboardingCandidates.map((emp) => (
                              <div
                                key={emp.id}
                                onClick={() => setOnboardingData({ ...onboardingData, employeeId: emp.id })}
                                className={`p-6 rounded-lg border-2 flex items-center gap-6 cursor-pointer transition-all ${onboardingData.employeeId === emp.id ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-slate-300 bg-white"}`}
                              >
                                <Avatar name={emp.name} src={emp.avatar} />
                                <div>
                                  <h4 className="font-semibold text-slate-900">{emp.name} {emp.lastName}</h4>
                                  <p className="text-xs font-medium text-slate-500">{humanize(emp.role) || "Employee"} · {emp.department}</p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                        <button
                          onClick={() => {
                            sessionStorage.setItem("triggerOnboardingWizard", "true");
                            setMainTab("workforce");
                          }}
                          className="btn-link"
                        >
                          Don't see them? Add a new employee →
                        </button>
                      </div>
                    )}
                    {onboardingStep === 2 && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <h3 className="text-base font-semibold text-slate-900">Journey Details</h3>
                        <div className="space-y-6">
                          <div>
                            <label className="label block mb-1">Start Date</label>
                            <input
                              type="date"
                              value={onboardingData.startDate}
                              onChange={(e) => setOnboardingData({ ...onboardingData, startDate: e.target.value })}
                              className="field"
                            />
                          </div>
                          <div>
                            <label className="label block mb-1">Target Completion Date</label>
                            <input
                              type="date"
                              value={onboardingData.targetDate}
                              onChange={(e) => setOnboardingData({ ...onboardingData, targetDate: e.target.value })}
                              className="field"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                    {onboardingStep === 3 && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <h3 className="text-base font-semibold text-slate-900">Checklist</h3>
                        <p className="text-slate-500 font-medium">A standard checklist is generated automatically. Add anything extra below.</p>
                        <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                          {ONBOARDING_PREVIEW_TASKS.map((t) => (
                            <div key={t.title} className="flex items-center gap-3">
                              <CheckCircle2 size={16} className="text-slate-400 shrink-0" />
                              <span className="font-medium text-slate-700 text-sm flex-1">{t.title}</span>
                              <span className="text-xs font-medium text-slate-500 bg-white px-2 py-1 rounded-sm border border-slate-200">{humanize(t.category)}</span>
                            </div>
                          ))}
                          {onboardingData.extraTasks.map((t: any, idx: number) => (
                            <div key={`extra-${idx}`} className="flex items-center gap-3">
                              <Sparkles size={16} className="text-indigo-600 shrink-0" />
                              <span className="font-medium text-slate-700 text-sm flex-1">{t.title}</span>
                              <button aria-label="Delete" title="Delete"
                                onClick={() =>
                                  setOnboardingData({
                                    ...onboardingData,
                                    extraTasks: onboardingData.extraTasks.filter((_: any, i: number) => i !== idx),
                                  })
                                }
                                className="text-slate-400 hover:text-rose-600 transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-3">
                          <input
                            type="text"
                            value={extraTaskTitle}
                            onChange={(e) => setExtraTaskTitle(e.target.value)}
                            placeholder="Add an extra task..."
                            className="field flex-1"
                          />
                          <button
                            onClick={() => {
                              if (!extraTaskTitle.trim()) return;
                              setOnboardingData({
                                ...onboardingData,
                                extraTasks: [...onboardingData.extraTasks, { title: extraTaskTitle.trim(), category: "Admin" }],
                              });
                              setExtraTaskTitle("");
                            }}
                            className="btn btn-primary"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    )}
                    {onboardingStep === 4 && (
                      <div className="space-y-6 max-w-2xl mx-auto text-center">
                        <div className="w-24 h-24 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                          <UserPlus size={24} />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900">Confirm Onboarding</h3>
                        <p className="text-slate-500 font-medium">
                          This will create the onboarding journey and notify HR &amp; IT to start on their checklist items.
                        </p>
                        <div className="bg-slate-50 p-6 rounded-xl text-left border border-slate-200 mt-6 space-y-3">
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500 font-medium text-xs">Employee</span>
                            <span className="font-semibold text-slate-900">
                              {employees?.find((e) => e.id === onboardingData.employeeId)?.name}{" "}
                              {employees?.find((e) => e.id === onboardingData.employeeId)?.lastName}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500 font-medium text-xs">Start Date</span>
                            <span className="font-semibold text-slate-900">{onboardingData.startDate}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-500 font-medium text-xs">Checklist Items</span>
                            <span className="font-semibold text-slate-900">{ONBOARDING_PREVIEW_TASKS.length + onboardingData.extraTasks.length}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
                <button
                  onClick={() => setOnboardingStep((prev) => Math.max(1, prev - 1))}
                  className={`px-6 py-4 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs transition-all ${onboardingStep === 1 ? "opacity-30 pointer-events-none" : "hover:bg-slate-50"}`}
                >
                  Go Back
                </button>
                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      if (onboardingStep < 4) setOnboardingStep((prev) => prev + 1);
                      else handleConfirmOnboarding();
                    }}
                    disabled={
                      (onboardingStep === 1 && !onboardingData.employeeId) ||
                      (onboardingStep === 4 && createTransitionMutation.isPending)
                    }
                    className="btn btn-primary"
                  >
                    {createTransitionMutation.isPending && <Loader2 size={16} className="animate-spin" />}
                    {onboardingStep === 4 ? "Confirm Onboarding" : "Continue"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Offboarding Wizard Modal */}
      <AnimatePresence>
        {isOffboardingWizardOpen && (
          <div className="fixed inset-0 z-dialog flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetOffboardingWizard}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-4xl max-h-dialog rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-rose-500 rounded-lg flex items-center justify-center">
                    <UserMinus size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">
                      Initiate Offboarding
                    </h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">
                      Step {offboardingStep} of 4 • Employee Departure
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 transition-all duration-500 rounded-full ${offboardingStep >= s ? "w-10 bg-rose-500" : "w-2 bg-slate-50"}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={offboardingStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    {offboardingStep === 1 && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <h3 className="text-base font-semibold text-slate-900">Select Employee</h3>
                        <p className="text-slate-500 font-medium">Choose an active employee to initiate the offboarding journey.</p>
                        <div className="space-y-4 max-h-96 overflow-y-auto scrollbar-hide pr-1">
                          {isEmployeesLoading ? (
                            <div className="flex items-center justify-center py-6">
                              <Loader2 className="animate-spin text-rose-600" size={24} />
                            </div>
                          ) : offboardingCandidates.length === 0 ? (
                            <p className="text-sm font-medium text-slate-500 text-center py-6">
                              No active employees available to offboard.
                            </p>
                          ) : (
                            offboardingCandidates.map((emp) => (
                              <div key={emp.id}
                                onClick={() => setOffboardingData({ ...offboardingData, employeeId: emp.id })}
                                className={`p-6 rounded-lg border-2 flex items-center gap-6 cursor-pointer transition-all ${offboardingData.employeeId === emp.id ? 'border-rose-500 bg-rose-50' : 'border-slate-200 hover:border-slate-300 bg-white'}`}>
                                <Avatar name={emp.name} src={emp.avatar} />
                                <div>
                                  <h4 className="font-semibold text-slate-900">{emp.name} {emp.lastName}</h4>
                                  <p className="text-xs font-medium text-slate-500">{humanize(emp.role) || 'Employee'}</p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                    {offboardingStep === 2 && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <h3 className="text-base font-semibold text-slate-900">Exit Details</h3>
                        <div className="space-y-6">
                          <div>
                            <label className="label block mb-1">Reason for Leaving</label>
                            <select
                              value={offboardingData.reason}
                              onChange={(e) => setOffboardingData({ ...offboardingData, reason: e.target.value })}
                              className="field"
                            >
                              <option>Resignation</option>
                              <option>Termination</option>
                              <option>Contract Ended</option>
                              <option>Retirement</option>
                            </select>
                          </div>
                          <div>
                            <label className="label block mb-1">Last Working Day</label>
                            <input
                              type="date"
                              value={offboardingData.lastWorkingDay}
                              onChange={(e) => setOffboardingData({ ...offboardingData, lastWorkingDay: e.target.value })}
                              className="field"
                            />
                          </div>
                          <label className="flex items-center gap-3 p-4 border border-slate-200 rounded-lg bg-white cursor-pointer hover:bg-slate-50">
                            <input
                              type="checkbox"
                              checked={offboardingData.exitInterviewScheduled}
                              onChange={(e) => setOffboardingData({ ...offboardingData, exitInterviewScheduled: e.target.checked })}
                              className="w-5 h-5 rounded-sm border-slate-300 text-rose-600"
                            />
                            <span className="font-medium text-sm text-slate-700">Schedule Exit Interview</span>
                          </label>
                        </div>
                      </div>
                    )}
                    {offboardingStep === 3 && (
                      <div className="space-y-6 max-w-2xl mx-auto">
                        <h3 className="text-base font-semibold text-slate-900">Handover & Assets</h3>
                        <div className="space-y-6">
                          <div>
                            <label className="label block mb-1">Handover Responsibilities To</label>
                            <select
                              value={offboardingData.handoverToId || ""}
                              onChange={(e) => {
                                const emp = employees?.find((x) => x.id === e.target.value);
                                setOffboardingData({
                                  ...offboardingData,
                                  handoverToId: e.target.value || undefined,
                                  handoverToName: emp ? `${emp.name} ${emp.lastName}` : undefined,
                                });
                              }}
                              className="field"
                            >
                              <option value="">Select Employee...</option>
                              {employees?.filter((e) => e.id !== offboardingData.employeeId).map((e) => (
                                <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>
                              ))}
                            </select>
                          </div>
                          <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                            <h4 className="text-sm font-semibold text-slate-900">Device Return Checklist</h4>
                            {DEVICE_CHECKLIST_ITEMS.map((item) => (
                              <label key={item} className="flex items-center gap-3 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={offboardingData.deviceChecklist.includes(item)}
                                  onChange={(e) => {
                                    const next = e.target.checked
                                      ? [...offboardingData.deviceChecklist, item]
                                      : offboardingData.deviceChecklist.filter((i: string) => i !== item);
                                    setOffboardingData({ ...offboardingData, deviceChecklist: next });
                                  }}
                                  className="w-5 h-5 rounded-sm border-slate-300 text-rose-600"
                                />
                                <span className="font-medium text-slate-700 text-sm">{item}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    {offboardingStep === 4 && (
                      <div className="space-y-6 max-w-2xl mx-auto text-center">
                        <div className="w-24 h-24 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-6">
                          <UserMinus size={24} />
                        </div>
                        <h3 className="text-base font-semibold text-slate-900">Confirm Offboarding</h3>
                        <p className="text-slate-500 font-medium">You are about to initiate the offboarding process. This will generate the necessary tasks and notify relevant departments.</p>
                        <div className="bg-slate-50 p-6 rounded-xl text-left border border-slate-200 mt-6">
                          <p className="text-sm font-medium text-slate-900 mb-4">Next Steps Automated:</p>
                          <ul className="text-sm text-slate-600 space-y-4">
                            <li className="flex items-center gap-3"><CheckCircle2 size={16} className="text-emerald-700"/> Revoke IT access on Last Working Day</li>
                            <li className="flex items-center gap-3"><CheckCircle2 size={16} className="text-emerald-700"/> Notify payroll for final settlement calculation</li>
                            <li className="flex items-center gap-3"><CheckCircle2 size={16} className="text-emerald-700"/> {offboardingData.exitInterviewScheduled ? "Conduct" : "Schedule"} exit interview</li>
                            <li className="flex items-center gap-3"><CheckCircle2 size={16} className="text-emerald-700"/> Send asset recovery instructions{offboardingData.deviceChecklist.length > 0 && ` (${offboardingData.deviceChecklist.length} items)`}</li>
                          </ul>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
                <button
                  onClick={() => setOffboardingStep((prev) => Math.max(1, prev - 1))}
                  className={`px-6 py-4 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs transition-all ${offboardingStep === 1 ? "opacity-30 pointer-events-none" : "hover:bg-slate-50"}`}
                >
                  Go Back
                </button>
                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      if (offboardingStep < 4) setOffboardingStep((prev) => prev + 1);
                      else handleConfirmOffboarding();
                    }}
                    disabled={
                      (offboardingStep === 1 && !offboardingData.employeeId) ||
                      (offboardingStep === 4 && createTransitionMutation.isPending)
                    }
                    className="btn btn-danger"
                  >
                    {createTransitionMutation.isPending && <Loader2 size={16} className="animate-spin" />}
                    {offboardingStep === 4 ? "Confirm Offboarding" : "Continue"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Onboarding;
