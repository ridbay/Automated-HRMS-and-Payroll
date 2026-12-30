import { humanize } from '../../../utils/humanize';
import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  X,
  Briefcase,
  Trophy,
  Clock,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  Building2,
} from "lucide-react";
import { Avatar } from "../../../components/ui";

interface EmployeeDetailModalProps {
  employee: any;
  onClose: () => void;
  // Optional, manager-scoped extras the parent dashboard already has fetched —
  // there's no admin-level per-employee endpoint a manager is allowed to call,
  // so this modal only ever shows what the manager can legitimately see.
  goals?: any[];
  attendanceToday?: any;
}

const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  onClose,
  goals = [],
  attendanceToday,
}) => {
  const [activeTab, setActiveTab] = useState<
    "overview" | "performance" | "attendance"
  >("overview");

  const tabs = [
    { id: "overview", label: "Overview", icon: <Briefcase size={16} /> },
    { id: "performance", label: "Performance", icon: <Trophy size={16} /> },
    { id: "attendance", label: "Attendance", icon: <Clock size={16} /> },
  ];

  const renderOverview = () => (
    <div className="space-y-6 duration-500">
      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-1 space-y-6">
          <div className="p-6 bg-slate-50 rounded-xl space-y-4">
            <h4 className="text-sm font-semibold text-slate-500">
              Contact Info
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-slate-600">
                <Mail size={16} className="text-indigo-600 shrink-0" />
                <span className="text-sm font-medium truncate">
                  {employee.email || "Not provided"}
                </span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <Phone size={16} className="text-emerald-700 shrink-0" />
                <span className="text-sm font-medium">
                  {employee.phone || "Not provided"}
                </span>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <MapPin size={16} className="text-rose-600 shrink-0" />
                <span className="text-sm font-medium">
                  {employee.location || "Not provided"}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 bg-indigo-50 rounded-xl space-y-4">
            <h4 className="text-sm font-semibold text-indigo-600">
              Department
            </h4>
            <div className="flex items-center gap-3 text-indigo-900">
              <Building2 size={16} />
              <span className="text-sm font-medium">
                {employee.department || "Unassigned"}
              </span>
            </div>
          </div>
        </div>

        <div className="col-span-2 space-y-6">
          <div className="p-6 bg-white border border-slate-200 rounded-xl">
            <h4 className="text-sm font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <Briefcase size={16} /> Current Role
            </h4>
            <div className="relative">
              <h5 className="text-base font-semibold text-slate-900">
                {humanize(employee.role) || "—"}
              </h5>
              <p className="text-xs font-medium text-slate-500 mt-1">
                {employee.department || "Unassigned"} • Reports to {employee.managerName || "you"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPerformance = () => (
    <div className="space-y-6 duration-500">
      <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl">
        <p className="text-xs text-slate-500 font-medium">
          Individual rating history isn't exposed at the team-member level yet —
          check the <strong>Performance</strong> tab for your team's rating
          distribution and pending reviews.
        </p>
      </div>

      <div className="p-6 bg-white border border-slate-200 rounded-xl">
        <h4 className="text-sm font-semibold text-slate-900 mb-6">
          Goals ({goals.length})
        </h4>
        {goals.length === 0 ? (
          <p className="text-sm text-slate-500 font-medium">
            No goals assigned to {employee.name} yet.
          </p>
        ) : (
          <div className="space-y-4">
            {goals.map((g: any) => (
              <div key={g.id}>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-slate-700">{g.title}</span>
                  <span className="text-indigo-600">{g.progress ?? 0}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500"
                    style={{ width: `${g.progress ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderAttendance = () => {
    const statusMeta: Record<string, { label: string; color: string }> = {
      present: { label: "Present", color: "emerald" },
      late: { label: "Late", color: "amber" },
      "clocked-out": { label: "Done for the day", color: "slate" },
      absent: { label: "Absent", color: "rose" },
    };
    const meta = attendanceToday ? statusMeta[attendanceToday.status] || statusMeta.absent : null;

    return (
      <div className="space-y-6 duration-500">
        <div className={`p-6 bg-${meta?.color || "slate"}-50 rounded-xl border border-${meta?.color || "slate"}-100`}>
          <div className="flex items-center gap-4 mb-4">
            <ShieldCheck size={20} className={`text-${meta?.color || "slate"}-600`} />
            <div>
              <p className={`text-xs font-medium text-${meta?.color || "slate"}-500 `}>
                Today
              </p>
              <h4 className={`text-base font-semibold text-${meta?.color || "slate"}-900`}>
                {meta?.label || "No record yet"}
              </h4>
            </div>
          </div>
          {attendanceToday?.clockIn && (
            <p className="text-xs font-medium text-slate-500">
              Clocked in at {new Date(attendanceToday.clockIn).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}
              {attendanceToday.clockOut &&
                ` • out at ${new Date(attendanceToday.clockOut).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`}
            </p>
          )}
        </div>

        <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl">
          <p className="text-xs text-slate-500 font-medium">
            Full attendance history is available from the Team Calendar / Attendance
            module for a company-wide view.
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[150] overflow-hidden flex justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40"
      />

      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="relative w-full max-w-2xl bg-white shadow-xl flex flex-col h-full"
      >
        {/* Header */}
        <div className="p-6 bg-slate-50 border-b border-slate-200 shrink-0">
          <div className="flex justify-between items-start mb-6">
            <div className="flex items-center gap-6">
              <Avatar name={employee.name} src={employee.avatar} size="lg" />
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  {employee.name} {employee.lastName}
                </h2>
                <p className="text-sm font-medium text-indigo-600">
                  {humanize(employee.role)}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="btn btn-ghost btn-icon btn-sm"
            >
              <X size={20} />
            </button>
          </div>

          <div className="tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
          {activeTab === "overview" && renderOverview()}
          {activeTab === "performance" && renderPerformance()}
          {activeTab === "attendance" && renderAttendance()}
        </div>
      </motion.div>
    </div>
  );
};

export default EmployeeDetailModal;
