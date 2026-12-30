import { Avatar, EmptyNote, PageHeader, Section, StatusBadge } from "../../components/ui";
import { formatDateRange, formatDays } from '../../utils/formatDate';
import { humanize } from '../../utils/humanize';
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { useMyLeave, useApplyLeave, useDirectory, useMyProfile, useTeamLeaves } from "../../api/client";
import { useNavigation } from "../../context/NavigationContext";
import Celebration from "../../components/Celebration";
import { usePopup } from "../../components/PopupProvider";

const Leave: React.FC = () => {
  const { setActiveTab } = useNavigation();
  const [activeTab, setLocalTab] = useState<
    "dashboard" | "apply" | "history" | "calendar"
  >("dashboard");
  const [showCelebration, setShowCelebration] = useState(false);

  const { alert: popupAlert } = usePopup();
  const { data: leaveData, isLoading } = useMyLeave();
  const applyLeaveMutation = useApplyLeave();
  const { data: teamLeavesData, isLoading: teamLeavesLoading } = useTeamLeaves();
  const { data: employees } = useDirectory();
  const { data: me } = useMyProfile();

  // Request Form State
  const [requestStep, setRequestStep] = useState(1);
  const [leaveType, setLeaveType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [reason, setReason] = useState("");
  const [handoverEmployee, setHandoverEmployee] = useState("");

  // Mock checking logic
  const calculateDays = () => {
    if (!startDate) return 0;
    if (!endDate && !isHalfDay) return 0;
    if (isHalfDay) return 0.5;

    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (end < start) return 0;

    let count = 0;
    let currentDate = new Date(start);
    
    while (currentDate <= end) {
      const day = currentDate.getDay();
      // 0 = Sunday, 6 = Saturday
      if (day !== 0 && day !== 6) {
        count++;
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return count;
  };

  const handleApply = () => {
    applyLeaveMutation.mutate(
      {
        type: leaveType,
        startDate,
        endDate: isHalfDay ? startDate : endDate,
        days: calculateDays(),
        reason,
      },
      {
        onSuccess: () => {
          setShowCelebration(true);
          setTimeout(() => {
            setShowCelebration(false);
            setLocalTab("dashboard");
            setRequestStep(1);
            // Reset form
            setLeaveType("");
            setStartDate("");
            setEndDate("");
            setReason("");
          }, 3000);
        },
        onError: (err: any) => {
          popupAlert(err.message || "Failed to apply for leave.", "Error");
        },
      },
    );
  };

  const renderDashboard = () => (
    <div className="space-y-6 pb-12">
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-indigo-600" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {leaveData?.balances?.map((balance: any) => {
              const left = balance.total - balance.used;
              return (
                <button
                  key={balance.type}
                  onClick={() => {
                    setLeaveType(balance.type);
                    setLocalTab("apply");
                  }}
                  aria-label={`Request ${balance.type}, ${formatDays(left)} left`}
                  className="card p-4 text-left transition-colors hover:border-slate-400"
                >
                  <span className="block text-sm text-slate-500">{humanize(balance.type)}</span>
                  <span className="mt-1 block text-xl font-semibold tabular-nums text-slate-900">
                    {left}
                    <span className="text-sm font-normal text-slate-500"> of {formatDays(balance.total)} left</span>
                  </span>
                  <span className="mt-3 block h-1 overflow-hidden rounded-full bg-slate-100">
                    <span
                      className="block h-full rounded-full bg-indigo-600"
                      style={{ width: `${balance.total ? (left / balance.total) * 100 : 0}%` }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <Section title="Your requests" flush className="lg:col-span-2">
              {!leaveData?.requests || leaveData.requests.length === 0 ? (
                <p className="px-6 pb-6 text-sm text-slate-500">You haven’t requested any leave yet.</p>
              ) : (
                <ul className="divide-y divide-slate-200 border-t border-slate-200">
                  {leaveData.requests.map((req: any, i: number) => (
                    <li key={req.id || i} className="flex items-center justify-between gap-4 px-6 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{humanize(req.type)}</p>
                        <p className="text-sm text-slate-500">
                          {formatDateRange(req.startDate, req.endDate)} · {formatDays(req.days)}
                        </p>
                      </div>
                      <StatusBadge status={req.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section
              title="Who’s away"
              action={
                <button onClick={() => setLocalTab("calendar")} className="btn-link">
                  Calendar
                </button>
              }
            >
              {(() => {
                const today = new Date().toISOString().slice(0, 10);
                const away = (teamLeavesData || []).filter(
                  (req: any) => req.status === "approved" && req.endDate >= today,
                );
                const nameOf = (req: any) => [req.name, req.lastName].filter(Boolean).join(" ") || "Colleague";
                if (away.length === 0) return <EmptyNote>No colleagues are away.</EmptyNote>;
                return (
                  <ul className="space-y-3">
                    {away.slice(0, 5).map((req: any, i: number) => (
                      <li key={req.id || i} className="flex items-center gap-3">
                        <Avatar name={nameOf(req)} src={req.avatar} />
                        <div>
                          <p className="text-sm font-medium text-slate-900">{nameOf(req)}</p>
                          <p className="text-sm text-slate-500">{formatDateRange(req.startDate, req.endDate)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                );
              })()}
            </Section>
          </div>
        </>
      )}
    </div>
  );

  const renderApplicationForm = () => (
    <div className="max-w-3xl mx-auto pb-12">
      <button
        onClick={() => setLocalTab("dashboard")}
        className="btn-link mb-6"
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-center relative text-slate-900">
          <div className="relative z-10">
            <h2 className="text-xl font-semibold mb-1">New Leave Request</h2>
            <p className="text-slate-500 text-sm font-medium">
              Step {requestStep} of 5
            </p>
          </div>
          {/* Step Indicator */}
          <div className="flex gap-2 relative z-10">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full ${i <= requestStep ? "bg-white" : "bg-slate-50"}`}
              />
            ))}
          </div>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {requestStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h3 className="text-base font-semibold text-slate-900">
                  Select Leave Type
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {leaveData?.balances?.map((type: any, i: number) => (
                    <button
                      key={i}
                      onClick={() => {
                        setLeaveType(type.type);
                        setRequestStep(2);
                      }}
                      className={`p-6 rounded-lg border-2 text-left transition-all ${
                        leaveType === type.type
                          ? "border-indigo-600 bg-indigo-50"
                          : "border-slate-200 hover:border-indigo-200"
                      }`}
                    >
                      <p
                        className={`text-sm font-medium mb-2 ${
                          leaveType === type.type
                            ? "text-indigo-700"
                            : "text-slate-600"
                        }`}
                      >
                        {humanize(type.type)}
                      </p>
                      <p className="text-xs text-slate-500 font-medium">
                        {type.total - type.used} Days Available
                      </p>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {requestStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h3 className="text-base font-semibold text-slate-900">Duration</h3>

                <div className="tabs">
                  <button
                    onClick={() => setIsHalfDay(false)}
                    className={`tab ${!isHalfDay ? "tab-active" : ""}`}
                  >
                    Full Days
                  </button>
                  <button
                    onClick={() => setIsHalfDay(true)}
                    className={`tab ${isHalfDay ? "tab-active" : ""}`}
                  >
                    Half Day
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <label className="label">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="field"
                    />
                  </div>
                  {!isHalfDay && (
                    <div className="space-y-4">
                      <label className="label">
                        End Date
                      </label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="field"
                      />
                    </div>
                  )}
                </div>

                {calculateDays() > 0 && (
                  <div className="p-4 bg-emerald-50 text-emerald-700 rounded-lg text-center text-sm font-medium flex items-center justify-center gap-2">
                    <Clock size={16} /> You are requesting {calculateDays()}{" "}
                    days.
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setRequestStep(1)}
                    className="btn btn-ghost flex-1"
                  >
                    Back
                  </button>
                  <button
                    disabled={calculateDays() === 0}
                    onClick={() => setRequestStep(3)}
                    className="btn btn-primary flex-1"
                  >
                    Next Step
                  </button>
                </div>
              </motion.div>
            )}

            {requestStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h3 className="text-base font-semibold text-slate-900">Reason</h3>

                <div className="flex gap-2 flex-wrap">
                  {[
                    "Family Emergency",
                    "Vacation",
                    "Medical Checkup",
                    "Personal",
                  ].map((t) => (
                    <button
                      key={t}
                      onClick={() => setReason(t)}
                      className="btn btn-secondary btn-sm"
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Please describe why you are requesting leave..."
                  className="field resize-none"
                />

                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setRequestStep(2)}
                    className="btn btn-ghost flex-1"
                  >
                    Back
                  </button>
                  <button
                    disabled={!reason}
                    onClick={() => setRequestStep(4)}
                    className="btn btn-primary flex-1"
                  >
                    Next Step
                  </button>
                </div>
              </motion.div>
            )}

            {requestStep === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h3 className="text-base font-semibold text-slate-900">
                  Handover (Optional)
                </h3>
                <p className="text-sm text-slate-500">
                  Select a colleague who will cover for you.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(employees || []).filter((e: any) => e.id !== me?.id).map((emp: any) => (
                    <button
                      key={emp.id}
                      onClick={() => setHandoverEmployee(emp.id)}
                      className={`p-4 rounded-lg border flex items-center gap-4 transition-all ${
                        handoverEmployee === emp.id
                          ? "border-indigo-600 bg-indigo-50"
                          : "border-slate-200 bg-white hover:border-slate-200"
                      }`}
                    >
                      <div
                        className="w-10 h-10 rounded-full bg-slate-200 bg-cover bg-center"
                        style={{ backgroundImage: `url(${emp.avatar || ''})` }}
                      />
                      <div className="text-left">
                        <p className="text-sm font-medium text-slate-900">
                          {emp.name}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {humanize(emp.role)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setRequestStep(3)}
                    className="btn btn-ghost flex-1"
                  >
                    Back
                  </button>
                  <button
                    onClick={() => setRequestStep(5)}
                    className="btn btn-primary flex-1"
                  >
                    Skip / Next
                  </button>
                </div>
              </motion.div>
            )}

            {requestStep === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <h3 className="text-base font-semibold text-slate-900">
                  Review Request
                </h3>

                <div className="bg-slate-50 p-6 rounded-xl space-y-4">
                  <div className="flex justify-between items-center py-2 border-b border-slate-200">
                    <span className="text-xs font-medium text-slate-500">
                      Leave Type
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {leaveType}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-200">
                    <span className="text-xs font-medium text-slate-500">
                      Duration
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {calculateDays()} Days ({startDate} -{" "}
                      {isHalfDay ? "Half Day" : endDate})
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-slate-200">
                    <span className="text-xs font-medium text-slate-500">
                      Reason
                    </span>
                    <span className="text-sm font-medium text-slate-900 max-w-48 text-right truncate">
                      {reason}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs font-medium text-slate-500">
                      Net Balance
                    </span>
                    <span className="text-sm font-semibold text-emerald-700">
                      12 Days → {12 - calculateDays()} Days
                    </span>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setRequestStep(4)}
                    className="btn btn-ghost flex-1"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleApply}
                    disabled={applyLeaveMutation.isPending}
                    className="btn btn-primary flex-1"
                  >
                    {applyLeaveMutation.isPending
                      ? "Applying..."
                      : "Submit Request"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto">
      <Celebration active={showCelebration} />

      {/* Header */}
      <div className="mb-6">
        <PageHeader
          title="Leave"
          actions={
            (activeTab === "dashboard" || activeTab === "history") && (
              <button onClick={() => setLocalTab("apply")} className="btn btn-primary">
                <Plus size={16} /> Request leave
              </button>
            )
          }
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === "dashboard" && renderDashboard()}
          {activeTab === "apply" && renderApplicationForm()}
          {activeTab === "history" && (
            <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
              <h2 className="text-xl font-semibold text-slate-400 mb-4">
                Leave History
              </h2>
              <button
                onClick={() => setLocalTab("dashboard")}
                className="btn-link"
              >
                Back to Dashboard
              </button>
            </div>
          )}
          {activeTab === "calendar" && (
            <div className="bg-white rounded-xl p-6 border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    Team Calendar
                  </h2>
                  <p className="text-slate-500 mt-1">Colleagues currently on leave or scheduled soon</p>
                </div>
                <button
                  onClick={() => setLocalTab("dashboard")}
                  className="btn btn-secondary btn-sm"
                >
                  Back to Dashboard
                </button>
              </div>

              {teamLeavesLoading ? (
                <div className="text-center py-12 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>
              ) : !teamLeavesData || teamLeavesData.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-lg border border-slate-200">
                  <CalendarIcon size={24} className="mx-auto text-slate-400 mb-4" />
                  <h3 className="text-base font-semibold text-slate-700">No leaves scheduled</h3>
                  <p className="text-slate-500 text-sm mt-1">Your team has no upcoming approved leaves.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {teamLeavesData.map((req: any) => (
                    <div key={req.id} className="bg-slate-50 border border-slate-200 p-6 rounded-xl flex flex-col items-center text-center">
                      <div className="w-16 h-16 rounded-full bg-indigo-100 border-4 border-white overflow-hidden mb-4 flex items-center justify-center font-semibold text-indigo-600 text-xl">
                        <Avatar name={`${req.name} ${req.lastName || ""}`} src={req.avatar} />
                      </div>
                      <h3 className="font-semibold text-slate-900 text-base">{req.name} {req.lastName}</h3>
                      <span className="px-3 py-1 bg-indigo-100 text-indigo-700 font-medium text-xs rounded-full mt-2 mb-4">{humanize(req.type)}</span>
                      <div className="text-sm text-slate-500 w-full flex flex-col gap-2">
                        <div className="flex justify-between border-b border-slate-200 pb-2">
                          <span className="font-medium text-slate-500">Duration</span>
                          <span className="font-semibold text-slate-700">{formatDays(req.days)}</span>
                        </div>
                        <div className="flex justify-between pt-1">
                          <span className="font-medium text-slate-500">Dates</span>
                          <span className="font-medium text-slate-700 text-xs">{formatDateRange(req.startDate, req.endDate)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default Leave;
