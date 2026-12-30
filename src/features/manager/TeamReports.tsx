import React from 'react';
import {
  Users,
  Clock,
  Target,
  CalendarDays,
  RefreshCw,
  AlertCircle,
  UserX,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, Legend,
} from 'recharts';
import { useTeamReport } from '../../api/client';
import { StatStrip, Avatar } from "../../components/ui";
import { CHART_SERIES, CHART, axisTick, tooltipStyle } from "../../utils/chart";


const Card: React.FC<{ title: string; icon?: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="bg-white p-6 rounded-xl border border-slate-200">
    <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">{icon}{title}</h3>
    {children}
  </div>
);

const Empty: React.FC<{ label?: string }> = ({ label }) => (
  <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-slate-400 gap-2">
    <AlertCircle size={24} />
    <p className="text-xs font-medium text-slate-500">{label || 'No data yet'}</p>
  </div>
);

const DistributionBar: React.FC<{ data: { name: string; value: number; fill?: string }[]; height?: number }> = ({ data, height = 240 }) => {
  if (!data || data.length === 0) return <Empty />;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24 }}>
          <CartesianGrid horizontal={false} stroke={CHART.grid} />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={100} axisLine={false} tickLine={false} tick={axisTick} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
            {data.map((d, i) => <Cell key={i} fill={CHART.primary} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

const DistributionPie: React.FC<{ data: { name: string; value: number; fill?: string }[]; height?: number }> = ({ data, height = 240 }) => {
  if (!data || data.length === 0) return <Empty />;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} innerRadius={55} outerRadius={85} paddingAngle={6} dataKey="value">
            {data.map((d, i) => <Cell key={i} fill={CHART_SERIES[i % CHART_SERIES.length]} />)}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

const TeamReports: React.FC = () => {
  const { data, isLoading, isError, refetch, isFetching } = useTeamReport();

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
        <p className="text-slate-500 font-semibold">Couldn't load your team's reports right now.</p>
        <button onClick={() => refetch()} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  const { teamSize, team, workforce, leaveAttendance, performance } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Team reports</h1>
          <p className="mt-1 text-sm text-slate-500">Insights for your {teamSize} direct report{teamSize === 1 ? '' : 's'}.</p>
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

      {teamSize === 0 ? (
        <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col items-center text-center gap-4">
          <UserX className="text-slate-400" size={24} />
          <h3 className="text-base font-semibold text-slate-900">No direct reports yet</h3>
          <p className="text-slate-500 font-medium max-w-sm">Once employees are assigned to you as their manager, their workforce, leave and performance insights will show up here.</p>
        </div>
      ) : (
        <div className="space-y-6 pb-12">
          <StatStrip
            items={[
              { label: "Team Size", value: teamSize },
              { label: "On Notice", value: workforce.summary.onNoticeCount },
              { label: "Avg. Tenure", value: `${workforce.summary.avgTenureYears}y` },
              { label: "Avg. Goal Progress", value: `${performance.avgGoalProgress}%` },
            ]}
          />

          <Card title="Team Roster" icon={<Users className="text-indigo-600" size={20} />}>
            <div className="flex flex-wrap gap-4">
              {team.map((m: any) => (
                <div key={m.id} className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                  <Avatar name={m.name} src={m.avatar} />
                  <div>
                    <p className="text-xs font-semibold text-slate-700">{m.name}</p>
                    <p className="text-xs font-medium text-slate-500">{m.department || m.role || '—'}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card title="Tenure" icon={<Clock className="text-indigo-600" size={20} />}>
              {workforce.tenureDistribution.every((d: any) => d.value === 0) ? <Empty /> : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={workforce.tenureDistribution}>
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={axisTick} />
                      <YAxis hide />
                      <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f8fafc' }} />
                      <Bar dataKey="value" fill={CHART.primary} radius={[4, 4, 0, 0]} barSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
            <Card title="Gender Mix" icon={<Users className="text-indigo-600" size={20} />}>
              <DistributionPie data={workforce.genderDistribution} />
            </Card>
            <Card title="Status" icon={<Users className="text-indigo-600" size={20} />}>
              <DistributionBar data={workforce.statusBreakdown} />
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card title="Leave Utilization (YTD)" icon={<CalendarDays className="text-amber-700" size={20} />}>
              <DistributionBar data={leaveAttendance.leaveByType} />
            </Card>
            <Card title="Goals by Status" icon={<Target className="text-emerald-700" size={20} />}>
              {performance.totalGoals === 0 ? <Empty label="No goals logged yet" /> : <DistributionPie data={performance.goalsByStatus} />}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamReports;
