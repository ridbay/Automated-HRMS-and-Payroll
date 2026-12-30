import { humanize } from '../../utils/humanize';
import React, { useState } from "react";
import {
  X,
  BookOpen,
  Clock,
  CheckCircle2,
  Users,
  PlayCircle,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Search,
  UserCheck,
  Award,
} from "lucide-react";
import * as learningClient from "../../api/learning.client";

interface CourseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: any;
  onOpenAssign: (course: { id: string; title: string }) => void;
  onViewCertificate?: (cert: any) => void;
}

export const CourseDetailModal: React.FC<CourseDetailModalProps> = ({
  isOpen,
  onClose,
  course,
  onOpenAssign,
  onViewCertificate,
}) => {
  const popupAlert = (msg: string) => window.alert(msg);
  const popupConfirm = (msg: string) => Promise.resolve(window.confirm(msg));
  const { data: enrollments = [], isLoading } =
    learningClient.useCourseEnrollments(course?.id ?? null);
  const unassign = learningClient.useUnassignCourse
    ? learningClient.useUnassignCourse()
    : { mutate: (_p: any, c?: any) => c?.onSuccess?.() };
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  if (!isOpen || !course) return null;

  const total = enrollments.length;
  const completed = enrollments.filter(
    (e: any) =>
      (e.enrollment?.progress ?? 0) >= 100 ||
      e.enrollment?.status === "completed",
  );
  const inProgress = enrollments.filter((e: any) => {
    const p = e.enrollment?.progress ?? 0;
    return p > 0 && p < 100;
  });
  const notStarted = enrollments.filter(
    (e: any) => (e.enrollment?.progress ?? 0) === 0,
  );
  const completionRate =
    total > 0 ? Math.round((completed.length / total) * 100) : 0;

  const filteredEnrollments = enrollments.filter((e: any) => {
    const name =
      `${e.employee?.name || ""} ${e.employee?.lastName || ""}`.toLowerCase();
    const email = (e.employee?.email || "").toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || name.includes(q) || email.includes(q);

    const progress = e.enrollment?.progress ?? 0;
    const isDone = progress >= 100 || e.enrollment?.status === "completed";
    const isOngoing = progress > 0 && progress < 100;

    if (statusFilter === "completed") return matchesSearch && isDone;
    if (statusFilter === "in_progress") return matchesSearch && isOngoing;
    if (statusFilter === "not_started") return matchesSearch && progress === 0;
    return matchesSearch;
  });

  const handleUnassign = async (enrollmentId: string, employeeName: string) => {
    if (popupConfirm) {
      const ok = await popupConfirm(
        `Remove ${employeeName} from "${course.title}"? Their progress will be deleted.`,
      );
      if (!ok) return;
    }
    unassign.mutate(
      { courseId: course.id, enrollmentId },
      {
        onSuccess: () =>
          popupAlert(`Removed ${employeeName} from the course roster.`),
        onError: (err: any) => popupAlert(err.message || "Failed to unassign."),
      },
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl shadow-xl relative max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header Hero */}
        <div className="bg-white border-b border-slate-200 p-6 relative text-slate-900">
          <button
            onClick={onClose}
            className="btn btn-ghost btn-icon btn-sm absolute right-6 top-6"
          >
            <X size={20} />
          </button>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-slate-50 rounded-lg text-xs font-medium text-indigo-600">
                  {humanize(course.status)}
                </span>
                <span className="flex items-center gap-1 text-indigo-600 text-xs font-medium">
                  <Clock size={16} /> {course.duration} minutes
                </span>
              </div>
              <h2 className="text-xl md:text-xl font-semibold">
                {course.title}
              </h2>
              {course.description && (
                <p className="text-sm text-indigo-600 max-w-2xl font-medium">
                  {course.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {course.url && (
                <a
                  href={course.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-slate-50 hover:bg-slate-50 text-slate-900 rounded-lg text-xs font-medium transition-colors flex items-center gap-2"
                >
                  <ExternalLink size={16} /> Open Material
                </a>
              )}
              <button
                onClick={() => {
                  onClose();
                  onOpenAssign({ id: course.id, title: course.title });
                }}
                className="btn btn-primary"
              >
                <Users size={16} /> Assign Learners
              </button>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-200 text-slate-900">
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <span className="text-xs font-medium text-indigo-600">
                Total Enrolled
              </span>
              <p className="text-xl font-semibold mt-1">{total}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <span className="text-xs font-medium text-emerald-700">
                Completed
              </span>
              <p className="text-xl font-semibold mt-1">{completed.length}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <span className="text-xs font-medium text-amber-700">
                In Progress
              </span>
              <p className="text-xl font-semibold mt-1">{inProgress.length}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <span className="text-xs font-medium text-indigo-600">
                Completion Rate
              </span>
              <p className="text-xl font-semibold mt-1">{completionRate}%</p>
            </div>
          </div>
        </div>

        {/* Content Body / Roster */}
        <div className="p-6 md:p-6 flex-1 flex flex-col overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Learner Roster
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Track individual employee progress and completion status.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  placeholder="Filter roster..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="field pl-12"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="field w-auto"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="in_progress">In Progress</option>
                <option value="not_started">Not Started</option>
              </select>
            </div>
          </div>

          {/* Roster Table */}
          <div className="flex-1 overflow-y-auto border border-slate-200 rounded-lg">
            {isLoading ? (
              <div className="py-12 text-center text-slate-500 text-sm font-medium">
                Loading roster...
              </div>
            ) : filteredEnrollments.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                <Users size={24} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">
                  No learners found matching criteria.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-500 font-medium text-xs sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-6">Learner</th>
                    <th className="py-3 px-6">Status</th>
                    <th className="py-3 px-6">Progress</th>
                    <th className="py-3 px-6">Enrolled On</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredEnrollments.map((item: any) => {
                    const emp = item.employee;
                    const enr = item.enrollment;
                    const progress = enr?.progress ?? 0;
                    const isDone =
                      progress >= 100 || enr?.status === "completed";

                    return (
                      <tr
                        key={enr.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3 px-6">
                          <div className="font-semibold text-slate-900">
                            {emp?.name} {emp?.lastName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {emp?.email}
                          </div>
                        </td>
                        <td className="py-3 px-6">
                          <span
                            className={`px-2 py-1 rounded-lg text-xs font-medium ${
                              isDone
                                ? "bg-emerald-50 text-emerald-700"
                                : progress > 0
                                  ? "bg-indigo-50 text-indigo-600"
                                  : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {isDone
                              ? "Completed"
                              : progress > 0
                                ? "In Progress"
                                : "Not Started"}
                          </span>
                        </td>
                        <td className="py-3 px-6">
                          <div className="w-32">
                            <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
                              <span>{progress}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isDone
                                    ? "bg-emerald-500"
                                    : progress > 0
                                      ? "bg-indigo-500"
                                      : "bg-slate-300"
                                }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6 text-slate-500 font-medium">
                          {enr.enrolledAt
                            ? new Date(enr.enrolledAt).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isDone && onViewCertificate && (
                              <button
                                onClick={() =>
                                  onViewCertificate({
                                    recipientName: `${emp?.name} ${emp?.lastName}`,
                                    courseTitle: course.title,
                                    completedAt:
                                      enr.completedAt || enr.enrolledAt,
                                    duration: course.duration,
                                  })
                                }
                                className="btn btn-secondary btn-sm"
                              >
                                <Award size={16} /> Certificate
                              </button>
                            )}
                            <button
                              onClick={() =>
                                handleUnassign(
                                  enr.id,
                                  `${emp?.name} ${emp?.lastName}`,
                                )
                              }
                              className="btn btn-ghost btn-sm"
                            >
                              Unassign
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
