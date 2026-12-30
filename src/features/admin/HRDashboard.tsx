import React, { useState } from "react";
import { AlertTriangle, Briefcase, Calendar, ChevronRight, Download, FileText, Loader2, UserCheck, UserPlus, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";
import { useNavigation } from "../../context/NavigationContext";
import { useDashboardStats, downloadReportCsv } from "../../api/client";
import { EmptyNote, PageHeader, Section, StatStrip } from "../../components/ui";
import { CHART, axisTick, tooltipStyle } from "../../utils/chart";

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
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
      </div>
    );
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
                        <Icon size={20} className={alert.type === "red" ? "text-rose-600" : "text-amber-600"} />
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
              <p className="px-6 pb-6 text-sm text-slate-500">You’re all caught up.</p>
            )}
          </Section>

          <Section title="Headcount">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={headcountTrend} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={axisTick} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={axisTick} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Headcount"
                    stroke={CHART.primary}
                    strokeWidth={2}
                    fill={CHART.primary}
                    fillOpacity={0.08}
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
                  <div className="h-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${(dept.value / largestDept) * 100}%` }}
                    />
                  </div>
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
            <ul className="space-y-3">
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
