import React, { useState } from "react";
import { AlertTriangle, Briefcase, Calendar, CheckCircle2, ChevronRight, Download, FileText, Loader2, UserCheck, UserPlus, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";
import { useNavigation } from "../../context/NavigationContext";
import { useDashboardStats, downloadReportCsv } from "../../api/client";
import { EmptyNote, EmptyState, Meter, PageHeader, Section, StatStrip } from "../../components/ui";
import { PageSkeleton } from "../../components/Skeleton";
import { CHART, axisTick } from "../../utils/chart";
import { chartTooltip } from "../../components/Chart";

const ALERT_ICONS: Record<string, typeof Calendar> = { UserCheck, FileText, Wallet, Calendar, Briefcase };

const alertPath = (title: string) => {
  if (/leave/i.test(title)) return "leave-approvals";
  if (/tax|payroll|bank|compliance/i.test(title)) return "payroll";
  if (/onboard|probation|contract/i.test(title)) return "onboarding";
  return "workforce";
};

const HRDashboard: React.FC = () => {
  const { user } = useAuth();
  const { setActiveTab } = useNavigation();
  const [isExporting, setIsExporting] = useState(false);
  const { data: dashboardData, isLoading } = useDashboardStats();

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await downloadReportCsv("employees");
    } catch (err) {
      // Swallow — the export helper already surfaces network errors via the
      // fetch call itself; nothing more actionable to show here.
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return <PageSkeleton stats={5} />;
  }

  const {
    totalHeadcount = 0,
    newHires = 0,
    attritionRate = "0%",
    openPositions = 0,
    totalPayroll = 0,
    deptData = [],
    headcountTrend = [],
    alerts = [],
    recentActivity = [],
    events = { birthdays: [], anniversaries: [] },
  } = dashboardData || {};

  const largestDept = Math.max(1, ...deptData.map((d: any) => d.value));
  const departments = [...deptData].sort((a: any, b: any) => b.value - a.value);

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={`Welcome, ${user?.name || "Administrator"}`}
        description={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={
          <>
            <button onClick={handleExport} disabled={isExporting} className="btn btn-secondary">
              {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {isExporting ? "Exporting…" : "Export employees"}
            </button>
            <button onClick={() => setActiveTab("workforce")} className="btn btn-primary">
              <UserPlus size={16} /> Add employee
            </button>
          </>
        }
      />

      <StatStrip
        items={[
          { label: "Headcount", value: totalHeadcount, onClick: () => setActiveTab("workforce") },
          { label: "New hires this month", value: newHires, onClick: () => setActiveTab("onboarding") },
          { label: "Attrition, last 30 days", value: attritionRate, onClick: () => setActiveTab("reports") },
          { label: "Open positions", value: openPositions, onClick: () => setActiveTab("recruitment") },
          { label: "Annual salaries", value: `₦${(totalPayroll / 1000000).toFixed(1)}M`, onClick: () => setActiveTab("payroll") },
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Needs your attention" flush>
            {alerts.length > 0 ? (
              <ul className="divide-y divide-slate-200 border-t border-slate-200">
                {alerts.map((alert: any, i: number) => {
                  const Icon = ALERT_ICONS[alert.iconType] || AlertTriangle;
                  return (
                    <li key={i}>
                      <button
                        onClick={() => setActiveTab(alertPath(alert.title))}
                        className="flex w-full items-center gap-4 px-6 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2"
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                            alert.type === "red" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          <Icon size={20} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-slate-900">{alert.title}</span>
                          <span className="block text-sm text-slate-500">{alert.sub}</span>
                        </span>
                        <ChevronRight size={16} className="text-slate-400" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState icon={CheckCircle2} title="You’re all caught up." />
            )}
          </Section>

          <Section title="Headcount">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={headcountTrend} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
                  <defs>
                    <linearGradient id="headcountFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART.primary} stopOpacity={0.18} />
                      <stop offset="100%" stopColor={CHART.primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={axisTick} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={axisTick} />
                  <Tooltip {...chartTooltip} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Headcount"
                    stroke={CHART.primary}
                    strokeWidth={2}
                    fill="url(#headcountFill)"
                    activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="People by department">
            {departments.length === 0 && <EmptyNote>No departments yet.</EmptyNote>}
            <ul className="space-y-3">
              {departments.map((dept: any) => (
                <li key={dept.name}>
                  <div className="mb-1 flex justify-between gap-4 text-sm">
                    <span className="truncate text-slate-700">{dept.name}</span>
                    <span className="font-medium tabular-nums text-slate-900">{dept.value}</span>
                  </div>
                  <Meter value={dept.value} max={largestDept} />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Celebrations this month">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Birthdays</dt>
                <dd className="text-slate-900">
                  {events?.birthdays?.length > 0 ? events.birthdays.join(", ") : "No birthdays"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Work anniversaries</dt>
                <dd className="text-slate-900">
                  {events?.anniversaries?.length > 0 ? events.anniversaries.join(", ") : "No anniversaries"}
                </dd>
              </div>
            </dl>
          </Section>

          <Section title="Recent activity">
            {recentActivity.length === 0 && <EmptyNote>Nothing yet.</EmptyNote>}
            <ul className="space-y-4 border-l border-slate-200 pl-4">
              {recentActivity.map((entry: any, i: number) => (
                <li key={i}>
                  <p className="text-sm text-slate-700">{entry.ev}</p>
                  <p className="text-xs text-slate-500">{entry.t}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
};

export default HRDashboard;
