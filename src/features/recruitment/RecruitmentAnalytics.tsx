import React from 'react';
import {
  Briefcase,
  Layers,
  AlertCircle,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { useRecruitmentReport } from '../../api/client';
import { StatStrip } from "../../components/ui";
import { CHART_SERIES, CHART, axisTick, tooltipStyle } from "../../utils/chart";


const Card: React.FC<{ title: string; icon?: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <section className="bg-white p-6 rounded-xl border border-slate-200">
    <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">{icon}{title}</h3>
    {children}
  </section>
);

const Empty: React.FC<{ label?: string }> = ({ label }) => (
  <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-slate-400 gap-2">
    <AlertCircle size={24} />
    <p className="text-xs font-medium text-slate-500">{label || 'No data yet'}</p>
  </div>
);

const DistributionBar: React.FC<{ data: { name: string; value: number; fill?: string }[]; height?: number }> = ({ data, height = 260 }) => {
  if (!data || data.length === 0) return <Empty />;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
          <CartesianGrid horizontal={false} stroke={CHART.grid} />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={110} axisLine={false} tickLine={false} tick={axisTick} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
            {data.map((d, i) => <Cell key={i} fill={CHART.primary} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

const DistributionPie: React.FC<{ data: { name: string; value: number; fill?: string }[]; height?: number }> = ({ data, height = 260 }) => {
  if (!data || data.length === 0) return <Empty />;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} innerRadius={60} outerRadius={90} paddingAngle={6} dataKey="value">
            {data.map((d, i) => <Cell key={i} fill={CHART_SERIES[i % CHART_SERIES.length]} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

// Real, DB-backed recruitment analytics — every number comes from the
// job_requisitions table. There's no candidate/interview/offer tracking table
// yet, so metrics like cost-per-hire, offer acceptance or source
// effectiveness aren't shown here rather than being invented.
//
// `RecruitmentAnalyticsBody` renders just the KPIs/charts so it can be
// embedded inside Recruitment.tsx's own "Analytics" tab (which already has a
// page header); `RecruitmentAnalytics` wraps it with a header for the
// standalone sidebar route recruiters land on directly.
export const RecruitmentAnalyticsBody: React.FC = () => {
  const { data, isLoading, isError, refetch } = useRecruitmentReport();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="animate-spin text-indigo-600" size={24} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
        <AlertCircle className="text-rose-600" size={24} />
        <p className="text-slate-500 font-semibold">Couldn't load recruitment analytics right now.</p>
        <button onClick={() => refetch()} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <StatStrip
        items={[
          { label: "Total Requisitions", value: data.summary.totalRequisitions },
          { label: "Open Positions", value: data.summary.openPositions },
          { label: "Filled This Month", value: data.summary.filledThisMonth },
          { label: "Avg. Days Open", value: data.summary.avgDaysOpen },
          { label: "Avg. Time to Fill", value: data.summary.avgTimeToFill !== null ? `${data.summary.avgTimeToFill}d` : '—' },
        ]}
      />

      <Card title="Requisitions Opened vs. Filled" icon={<TrendingUp size={20} className="text-indigo-600" />}>
        {data.monthlyTrend.every((m: any) => m.opened === 0 && m.filled === 0) ? <Empty /> : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthlyTrend}>
                <CartesianGrid vertical={false} stroke={CHART.grid} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={axisTick} />
                <YAxis axisLine={false} tickLine={false} tick={axisTick} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="opened" name="Opened" fill={CHART.primary} radius={[4, 4, 0, 0]} barSize={18} />
                <Bar dataKey="filled" name="Filled" fill={CHART.positive} radius={[4, 4, 0, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="By Status" icon={<Briefcase size={20} className="text-indigo-600" />}>
          <DistributionBar data={data.statusBreakdown} height={220} />
        </Card>
        <Card title="By Department" icon={<Layers size={20} className="text-indigo-600" />}>
          <DistributionBar data={data.byDepartment} height={220} />
        </Card>
        <Card title="By Priority" icon={<AlertCircle size={20} className="text-amber-700" />}>
          <DistributionPie data={data.byPriority} height={220} />
        </Card>
      </div>
    </div>
  );
};

const RecruitmentAnalytics: React.FC = () => {
  const { isFetching, refetch } = useRecruitmentReport();

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Recruitment analytics</h1>
          <p className="mt-1 text-sm text-slate-500">Live hiring pipeline insights across every requisition.</p>
        </div>
        <button
          onClick={() => refetch()}
          className="btn btn-ghost btn-icon btn-sm"
          disabled={isFetching}
          title="Refresh"
        >
          <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
        </button>
      </div>

      <RecruitmentAnalyticsBody />
    </div>
  );
};

export default RecruitmentAnalytics;
