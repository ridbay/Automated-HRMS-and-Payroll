import { humanize } from '../../utils/humanize';
import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  Briefcase,
  Clock,
  TrendingUp,
  CheckCircle2,
  Loader2,
  ArrowRight,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useNavigation } from "../../context/NavigationContext";
import { useRecruitmentReport, useJobRequisitions } from "../../api/client";
import { StatStrip } from "../../components/ui";
import { CHART, axisTick, tooltipStyle, CHART_SERIES } from "../../utils/chart";

const PRIORITY_STYLES: Record<string, string> = {
  High: "bg-rose-50 text-rose-600",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-slate-50 text-slate-500",
};

const RecruiterDashboard: React.FC = () => {
  const { user } = useAuth();
  const { setActiveTab } = useNavigation();
  const { data: report, isLoading: reportLoading } = useRecruitmentReport();
  const { data: requisitions = [], isLoading: reqLoading } = useJobRequisitions();

  if (reportLoading || reqLoading) {
    return (
      <div className="flex h-panel items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
      </div>
    );
  }

  const {
    summary = { totalRequisitions: 0, openPositions: 0, filledThisMonth: 0, avgDaysOpen: 0, avgTimeToFill: null },
    statusBreakdown = [],
    byDepartment = [],
    monthlyTrend = [],
  } = report || {};

  const openRequisitions = requisitions
    .filter((r: any) => r.status === "Open")
    .sort((a: any, b: any) => (b.daysOpen || 0) - (a.daysOpen || 0));

  const stats = [
    {
      label: "Open Positions",
      value: summary.openPositions,
      icon: <Briefcase className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
    {
      label: "Total Requisitions",
      value: summary.totalRequisitions,
      icon: <Briefcase className="text-slate-600" />,
      bg: "bg-slate-100",
    },
    {
      label: "Filled This Month",
      value: summary.filledThisMonth,
      icon: <CheckCircle2 className="text-emerald-700" />,
      bg: "bg-emerald-50",
    },
    {
      label: "Avg Days Open",
      value: summary.avgDaysOpen,
      icon: <Clock className="text-amber-700" />,
      bg: "bg-amber-50",
    },
    {
      label: "Avg Time to Fill",
      value: summary.avgTimeToFill === null ? "—" : `${summary.avgTimeToFill}d`,
      icon: <TrendingUp className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
              Hiring
            </h1>
          <p className="mt-1 text-sm text-slate-500">
            {openRequisitions.length} open positions
          </p>
        </div>
        <button
          onClick={() => setActiveTab("recruitment")}
          className="btn btn-primary"
        >
          Open recruitment <ArrowRight size={16} />
        </button>
      </section>

      {/* KPI Cards */}
      <StatStrip items={stats.map((s) => ({ label: s.label, value: s.value }))} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Open Positions */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
              <h3 className="text-base font-semibold text-slate-900">
                Open Positions ({openRequisitions.length})
              </h3>
              <button
                onClick={() => setActiveTab("recruitment")}
                className="btn-link"
              >
                View All <ChevronRight size={16} />
              </button>
            </div>
            {openRequisitions.length === 0 ? (
              <div className="p-6 text-center text-slate-500">
                <Briefcase size={24} className="mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">No open positions right now.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {openRequisitions.slice(0, 6).map((req: any) => (
                  <div key={req.id} className="p-6 flex items-center justify-between gap-4 hover:bg-slate-50/50 transition-all">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{req.title}</p>
                      <p className="text-xs font-medium text-slate-500 flex items-center gap-1 mt-1">
                        {req.department} • <MapPin size={16} /> {req.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`px-2 py-1 rounded-sm text-xs font-medium ${PRIORITY_STYLES[req.priority] || "bg-slate-50 text-slate-500"}`}>
                        {humanize(req.priority)}
                      </span>
                      <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                        {req.daysOpen}d open
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Monthly Trend */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-6 flex items-center gap-3">
              <TrendingUp className="text-emerald-700" size={16} /> Requisitions Opened vs Filled (6mo)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="openedG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART.primary} stopOpacity={0.15} />
                      <stop offset="95%" stopColor={CHART.primary} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="filledG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART.positive} stopOpacity={0.15} />
                      <stop offset="95%" stopColor={CHART.positive} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={axisTick} />
                  <YAxis hide />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="opened" stroke={CHART.primary} strokeWidth={2} fillOpacity={1} fill="url(#openedG)" name="Opened" />
                  <Area type="monotone" dataKey="filled" stroke={CHART.positive} strokeWidth={2} fillOpacity={1} fill="url(#filledG)" name="Filled" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Right col */}
        <div className="space-y-6">
          {/* Status Breakdown */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              Requisition Status
            </h3>
            {statusBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500 font-medium">No requisitions yet.</p>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusBreakdown} innerRadius={55} outerRadius={75} paddingAngle={5} dataKey="value">
                      {statusBreakdown.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART_SERIES[index % CHART_SERIES.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-4">
              {statusBreakdown.map((s: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_SERIES[i % CHART_SERIES.length] }} />
                  {s.name} ({s.value})
                </div>
              ))}
            </div>
          </section>

          {/* By Department */}
          <section className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-base font-semibold text-slate-900 mb-6">
              By Department
            </h3>
            {byDepartment.length === 0 ? (
              <p className="text-xs text-slate-500 font-medium">No data yet.</p>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byDepartment} layout="vertical" margin={{ left: 10 }}>
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={90} tick={axisTick} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                      {byDepartment.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={CHART.primary} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default RecruiterDashboard;
