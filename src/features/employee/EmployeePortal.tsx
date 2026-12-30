import { humanize } from '../../utils/humanize';
import React, { useState, useEffect, useMemo } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2, ThumbsUp, Wallet } from "lucide-react";
import Celebration from "../../components/Celebration";
import { EmptyNote, PageHeader, Section, StatStrip, StatusBadge } from "../../components/ui";
import { formatDateRange, formatDays } from "../../utils/formatDate";
import { useNavigation } from "../../context/NavigationContext";
import { useAuth } from "../../context/AuthContext";
import {
  useMyLeave,
  useMyAttendance,
  useMyPerformanceSummary,
  useMyPayslips,
  useShoutouts,
  useClockIn,
  useClockOut,
} from "../../api/client";
import { useMyAssets } from "../../api/asset.client";
import { useActiveSurveys } from "../../api/survey.client";
import { TakeSurveyModal } from "./TakeSurveyModal";
import { useMyCourses } from "../../api/learning.client";
import { TakeCourseModal } from "./TakeCourseModal";

const timeAgo = (iso?: string | null) => {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const periodLabel = (month?: number, year?: number) =>
  month && year ? new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long", year: "numeric" }) : "";

const EmployeePortal: React.FC = () => {
  const { setActiveTab } = useNavigation();
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [celebrating, setCelebrating] = useState(false);

  const me = user;
  const displayName = me?.name?.split(" ")[0] ?? "there";

  const { data: leaveData, isLoading: leaveLoading } = useMyLeave();
  const { data: attendanceData, isLoading: attendanceLoading } = useMyAttendance();
  const { data: perfSummary, isLoading: perfLoading } = useMyPerformanceSummary();
  const { data: payslips = [], isLoading: payslipsLoading } = useMyPayslips();
  const { data: shoutouts = [] } = useShoutouts();
  const { data: myAssets = [], isLoading: assetsLoading } = useMyAssets();
  const { data: activeSurveys = [], isLoading: surveysLoading } = useActiveSurveys();
  const { data: myCourses = [], isLoading: coursesLoading } = useMyCourses();
  
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);

  const clockIn = useClockIn();
  const clockOut = useClockOut();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) =>
    date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  const isClockedIn = !!attendanceData?.activeSession;
  const clockActionPending = clockIn.isPending || clockOut.isPending;

  const toggleClock = () => {
    if (isClockedIn) {
      clockOut.mutate({});
    } else {
      clockIn.mutate(
        {},
        {
          onSuccess: () => {
            setCelebrating(true);
          },
        },
      );
    }
  };

  // --- Leave balance ---------------------------------------------------
  const balances = leaveData?.balances || [];
  const primaryBalance = useMemo(
    () => balances.find((b: any) => b.type === "Annual Leave") || balances[0],
    [balances],
  );
  const remainingLeave = primaryBalance ? Math.max(0, (primaryBalance.total || 0) - (primaryBalance.used || 0)) : 0;

  // --- Attendance this month --------------------------------------------
  const monthKey = currentTime.toISOString().slice(0, 7);
  const monthRecords = (attendanceData?.history || []).filter((h: any) => h.date?.startsWith(monthKey));
  const onTimeCount = monthRecords.filter((h: any) => h.status === "present").length;
  const attendedCount = monthRecords.filter((h: any) => ["present", "late", "half_day"].includes(h.status)).length;
  const attendancePct = monthRecords.length > 0 ? Math.round((attendedCount / monthRecords.length) * 100) : null;

  // --- Performance --------------------------------------------------
  const rating = perfSummary?.avgRating ?? null;

  // --- Payroll --------------------------------------------------
  const latestPayslip = payslips?.[0];
  const nextPayDate = new Date();
  nextPayDate.setDate(25);
  if (nextPayDate < currentTime) nextPayDate.setMonth(nextPayDate.getMonth() + 1);
  const daysToPayroll = Math.max(0, Math.ceil((nextPayDate.getTime() - currentTime.getTime()) / 86400000));

  // --- Upcoming leave --------------------------------------------------
  const upcomingLeaves = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return (leaveData?.requests || [])
      .filter((r: any) => r.status !== "rejected" && r.status !== "cancelled" && r.endDate >= today)
      .sort((a: any, b: any) => a.startDate.localeCompare(b.startDate))
      .slice(0, 3);
  }, [leaveData]);

  // --- Recent activity feed (merged from leave, payslips, shoutouts) ---
  const activityFeed = useMemo(() => {
    const items: { title: string; time: string; ts: number; desc: string; icon: any }[] = [];

    for (const r of (leaveData?.requests || []).slice(0, 5)) {
      const ts = new Date(r.appliedOn || r.startDate).getTime() || 0;
      if (r.status === "approved") {
        items.push({
          title: "Leave approved",
          time: timeAgo(r.appliedOn),
          ts,
          desc: `Your ${r.type} request for ${formatDateRange(r.startDate, r.endDate)} was approved.`,
          icon: CheckCircle2,
        });
      } else if (r.status === "pending") {
        items.push({
          title: "Leave pending",
          time: timeAgo(r.appliedOn),
          ts,
          desc: `Your ${r.type} request for ${formatDateRange(r.startDate, r.endDate)} is awaiting approval.`,
          icon: AlertCircle,
        });
      } else if (r.status === "rejected") {
        items.push({
          title: "Leave declined",
          time: timeAgo(r.appliedOn),
          ts,
          desc: `Your ${r.type} request for ${formatDateRange(r.startDate, r.endDate)} was declined.`,
          icon: AlertCircle,
        });
      }
    }

    for (const p of (payslips || []).slice(0, 2)) {
      items.push({
        title: "New payslip",
        time: timeAgo(p.paidAt || p.createdAt),
        ts: new Date(p.paidAt || p.createdAt).getTime() || 0,
        desc: `Payslip for ${periodLabel(p.periodMonth, p.periodYear)} is now available.`,
        icon: Wallet,
      });
    }

    for (const s of (shoutouts || []).filter((s: any) => s.toEmployeeId === me?.id).slice(0, 5)) {
      items.push({
        title: "Recognition received",
        time: timeAgo(s.createdAt),
        ts: new Date(s.createdAt).getTime() || 0,
        desc: s.message,
        icon: ThumbsUp,
      });
    }

    return items.sort((a, b) => b.ts - a.ts).slice(0, 5);
  }, [leaveData, payslips, shoutouts, me?.id]);

  const isLoading = leaveLoading || attendanceLoading || perfLoading || payslipsLoading;

  const tasks = [
    ...activeSurveys.map((survey: any) => ({
      id: survey.id,
      title: survey.title,
      detail: survey.type === "eNPS" ? "Survey, one question" : "Survey, about 2 minutes",
      action: "Start",
      onClick: () => setSelectedSurveyId(survey.id),
    })),
    ...myCourses
      .filter((item: any) => item.enrollment.progress < 100)
      .map((item: any) => ({
        id: item.enrollment.id,
        title: item.course.title,
        detail: `Course, ${item.enrollment.progress}% complete`,
        action: item.enrollment.progress > 0 ? "Resume" : "Start",
        onClick: () => setSelectedCourse(item),
      })),
  ];

  const clockedInAt = attendanceData?.activeSession?.clockIn;

  return (
    <div className="space-y-6 pb-12">
      <Celebration active={celebrating} />

      <PageHeader title={`Welcome, ${displayName}`} description={formatDate(currentTime)} />

      <section className="ink on-ink flex flex-col gap-4 rounded-xl p-6 shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-3xl font-semibold tabular-nums text-white">{formatTime(currentTime)}</p>
          <p className="mt-1 flex items-center gap-2 text-sm text-white/70">
            <span className={`h-2 w-2 rounded-full ${isClockedIn ? "bg-emerald-400 ring-4 ring-emerald-400/20" : "bg-white/40"}`} />
            {isClockedIn && clockedInAt
              ? `Clocked in at ${formatTime(new Date(clockedInAt))}`
              : "You’re not clocked in"}
          </p>
        </div>
        <button
          onClick={toggleClock}
          disabled={clockActionPending || attendanceLoading}
          className={`btn w-full sm:w-auto ${isClockedIn ? "bg-white/10 text-white hover:bg-white/20" : "bg-white text-slate-900 hover:bg-slate-100"}`}
        >
          {clockActionPending ? <Loader2 size={16} className="animate-spin" /> : <Clock size={16} />}
          {clockActionPending ? "Please wait…" : isClockedIn ? "Clock out" : "Clock in"}
        </button>
      </section>

      <StatStrip
        items={[
          {
            label: `${humanize(primaryBalance?.type) || "Leave"} left`,
            value: leaveLoading ? "…" : formatDays(remainingLeave),
            hint: "Request leave",
            onClick: () => setActiveTab("leave"),
          },
          {
            label: "Attendance this month",
            value: attendanceLoading ? "…" : attendancePct === null ? "—" : `${attendancePct}%`,
            hint: `${onTimeCount} of ${monthRecords.length} days on time`,
            onClick: () => setActiveTab("attendance"),
          },
          {
            label: "Next payday",
            value: daysToPayroll === 0 ? "Today" : `In ${formatDays(daysToPayroll)}`,
            hint: latestPayslip
              ? `Last payslip: ${periodLabel(latestPayslip.periodMonth, latestPayslip.periodYear)}`
              : payslipsLoading
                ? "Loading payslips…"
                : "No payslips yet",
            onClick: () => setActiveTab("my-payroll"),
          },
          {
            label: "Performance rating",
            value: perfLoading ? "…" : rating === null ? "Not rated" : `${rating} / 5`,
            hint: "Goals and reviews",
            onClick: () => setActiveTab("performance"),
          },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {!surveysLoading && !coursesLoading && tasks.length > 0 && (
            <Section title="To do" flush>
              <ul className="divide-y divide-slate-200 border-t border-slate-200">
                {tasks.map((task) => (
                  <li key={task.id} className="flex items-center justify-between gap-4 px-6 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="text-sm text-slate-500">{task.detail}</p>
                    </div>
                    <button onClick={task.onClick} aria-label={`${task.action} ${task.title}`} className="btn btn-secondary btn-sm">
                      {task.action}
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Upcoming leave">
            {leaveLoading ? (
              <Loader2 className="animate-spin text-indigo-600" size={20} />
            ) : upcomingLeaves.length === 0 ? (
              <EmptyNote>No upcoming leave.</EmptyNote>
            ) : (
              <ul className="divide-y divide-slate-200">
                {upcomingLeaves.map((item: any) => (
                  <li key={item.id} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{humanize(item.type)}</p>
                      <p className="text-sm text-slate-500">
                        {formatDateRange(item.startDate, item.endDate)} · {formatDays(item.days)}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Equipment you hold">
            {assetsLoading ? (
              <Loader2 className="animate-spin text-indigo-600" size={20} />
            ) : myAssets.length === 0 ? (
              <EmptyNote>Nothing is assigned to you.</EmptyNote>
            ) : (
              <ul className="divide-y divide-slate-200">
                {myAssets.map((asset: any) => (
                  <li key={asset.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span className="font-medium text-slate-900">{asset.name}</span>
                    <span className="text-slate-500">{asset.condition} condition</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <Section title="Recent activity">
          {isLoading ? (
            <Loader2 className="animate-spin text-indigo-600" size={20} />
          ) : activityFeed.length === 0 ? (
            <EmptyNote>Nothing new yet.</EmptyNote>
          ) : (
            <ul className="space-y-4">
              {activityFeed.map((item, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                    <item.icon size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{item.title}</p>
                    <p className="text-sm text-slate-600">{item.desc}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <TakeSurveyModal 
        isOpen={!!selectedSurveyId}
        onClose={() => setSelectedSurveyId(null)}
        surveyId={selectedSurveyId}
      />

      <TakeCourseModal 
        isOpen={!!selectedCourse}
        onClose={() => setSelectedCourse(null)}
        enrollment={selectedCourse}
      />
    </div>
  );
};

export default EmployeePortal;
