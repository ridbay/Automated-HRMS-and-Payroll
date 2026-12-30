import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  GraduationCap,
  PlayCircle,
  CheckCircle2,
  BookOpen,
  Loader2,
  Clock,
  BarChart2,
  Award,
  Search,
  Users,
  Send,
} from "lucide-react";
import { useMyCourses, useRemindLearner, useTeamCourses } from "../../api/learning.client";
import { TakeCourseModal } from "./TakeCourseModal";
import { fullName } from "../../utils/fullName";
import { useAuth } from "../../context/AuthContext";
import { CertificateModal } from "../lms/CertificateModal";

const progressColor = (pct: number) => {
  if (pct >= 100) return "bg-emerald-500";
  if (pct >= 50) return "bg-indigo-500";
  return "bg-amber-400";
};

const EmployeeLMS: React.FC = () => {
  const { user } = useAuth();
  const popupAlert = (msg: string) => window.alert(msg);

  const isManager = user?.role === "MANAGER";
  const [managerViewTab, setManagerViewTab] = useState<"my" | "team">("my");

  const { data: enrollments = [], isLoading } = useMyCourses();
  const { data: teamEnrollments = [], isLoading: isTeamLoading } = useTeamCourses(isManager);
  const remind = useRemindLearner();

  const [activeEnrollment, setActiveEnrollment] = useState<any | null>(null);
  const [selectedCertificate, setSelectedCertificate] = useState<any | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [teamSearch, setTeamSearch] = useState("");

  const completed = enrollments.filter(
    (e: any) => (e.enrollment?.progress ?? e.progress ?? 0) >= 100,
  );
  const inProgress = enrollments.filter((e: any) => {
    const p = e.enrollment?.progress ?? e.progress ?? 0;
    return p > 0 && p < 100;
  });
  const notStarted = enrollments.filter(
    (e: any) => (e.enrollment?.progress ?? e.progress ?? 0) === 0,
  );

  const filteredInProgress = inProgress.filter((e: any) => {
    const title = (e.course?.title || e.title || "").toLowerCase();
    return !searchQuery || title.includes(searchQuery.toLowerCase());
  });
  const filteredNotStarted = notStarted.filter((e: any) => {
    const title = (e.course?.title || e.title || "").toLowerCase();
    return !searchQuery || title.includes(searchQuery.toLowerCase());
  });
  const filteredCompleted = completed.filter((e: any) => {
    const title = (e.course?.title || e.title || "").toLowerCase();
    return !searchQuery || title.includes(searchQuery.toLowerCase());
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-panel">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
      </div>
    );
  }

  const CourseCard = ({ enrollment, i }: { enrollment: any; i: number }) => {
    const course = enrollment.course ?? enrollment;
    const progress =
      enrollment.enrollment?.progress ?? enrollment.progress ?? 0;
    const isDone = progress >= 100;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: i * 0.05 }}
        className={`bg-white rounded-xl border transition-all overflow-hidden group ${
          isDone
            ? "border-slate-200 opacity-80"
            : "border-slate-200 hover:border-indigo-200"
        }`}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div
              className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 transition-transform ${
                isDone
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-indigo-50 text-indigo-600"
              }`}
            >
              {isDone ? <CheckCircle2 size={20} /> : <BookOpen size={20} />}
            </div>
            <span
              className={`px-3 py-1 text-xs font-medium rounded-lg shrink-0 ${
                isDone
                  ? "bg-emerald-50 text-emerald-700"
                  : progress > 0
                    ? "bg-indigo-50 text-indigo-600"
                    : "bg-slate-50 text-slate-500"
              }`}
            >
              {isDone
                ? "Completed"
                : progress > 0
                  ? "In Progress"
                  : "Not Started"}
            </span>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 text-base">
              {course.title ?? course.name}
            </h3>
            {course.description && (
              <p className="text-xs text-slate-500 font-medium mt-2 line-clamp-2">
                {course.description}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <BarChart2 size={16} /> Progress
              </span>
              <span className="text-xs font-semibold text-slate-600">
                {Math.round(progress)}%
              </span>
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full ${progressColor(progress)}`}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            {course.duration ? (
              <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                <Clock size={16} /> {course.duration}
              </span>
            ) : (
              <span />
            )}
            {!isDone ? (
              <button
                onClick={() => setActiveEnrollment(enrollment)}
                className="btn btn-primary btn-sm"
              >
                <PlayCircle size={16} />
                {progress > 0 ? "Continue" : "Start"}
              </button>
            ) : (
              <button
                onClick={() =>
                  setSelectedCertificate({
                    recipientName: fullName(user),
                    courseTitle: course.title ?? course.name,
                    completedAt: enrollment.enrollment?.completedAt,
                    certificateId: enrollment.enrollment.id,
                    duration: course.duration,
                  })
                }
                className="btn btn-secondary btn-sm"
              >
                <Award size={16} className="text-emerald-700" /> Certificate
              </button>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Learning
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Courses assigned to you by your HR team.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium">
            <PlayCircle size={16} />
            <span>{inProgress.length} in progress</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium">
            <CheckCircle2 size={16} />
            <span>{completed.length} completed</span>
          </div>
        </div>
      </div>

      {/* Manager Tab Toggle */}
      {isManager && (
        <div className="tabs">
          <button
            onClick={() => setManagerViewTab("my")}
            className={`tab ${managerViewTab === "my" ? "tab-active" : ""}`}
          >
            <BookOpen size={16} /> My Learning ({enrollments.length})
          </button>
          <button
            onClick={() => setManagerViewTab("team")}
            className={`tab ${managerViewTab === "team" ? "tab-active" : ""}`}
          >
            <Users size={16} /> Team Learning Progress ({teamEnrollments.length}
            )
          </button>
        </div>
      )}

      {/* Manager Team Learning View */}
      {isManager && managerViewTab === "team" ? (
        <div className="bg-white rounded-xl p-6 border border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Team Learning & Compliance
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Monitor training progress and completions for your direct
                reports.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="text"
                placeholder="Search direct reports..."
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                className="field pl-12"
              />
            </div>
          </div>

          {isTeamLoading ? (
            <div className="py-12 flex justify-center text-indigo-600">
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : teamEnrollments.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <Users size={24} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">
                No direct reports currently enrolled in courses.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-500 font-medium text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-6">Employee</th>
                    <th className="py-3 px-6">Course</th>
                    <th className="py-3 px-6">Status</th>
                    <th className="py-3 px-6">Progress</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {teamEnrollments
                    .filter((item: any) => {
                      const name =
                        `${item.employee?.name || ""} ${item.employee?.lastName || ""}`.toLowerCase();
                      const courseTitle = (
                        item.course?.title || ""
                      ).toLowerCase();
                      const q = teamSearch.trim().toLowerCase();
                      return !q || name.includes(q) || courseTitle.includes(q);
                    })
                    .map((item: any) => {
                      const emp = item.employee;
                      const course = item.course;
                      const enr = item.enrollment;
                      const progress = enr?.progress ?? 0;
                      const isDone = progress >= 100;

                      return (
                        <tr
                          key={enr.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3 px-6 font-semibold text-slate-900">
                            {emp?.name} {emp?.lastName}
                          </td>
                          <td className="py-3 px-6 text-slate-700 font-medium">
                            {course?.title}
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
                            <div className="w-28">
                              <span className="text-xs font-medium text-slate-600 block mb-1">
                                {progress}%
                              </span>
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
                          <td className="py-3 px-6 text-right">
                            {!isDone && (
                              <button
                                onClick={() =>
                                  remind.mutate(
                                    { enrollmentId: item.enrollment.id },
                                    {
                                      onSuccess: () => popupAlert(`${fullName(emp)} has been reminded. It shows in their notifications.`),
                                      onError: (err: Error) => popupAlert(err.message),
                                    },
                                  )
                                }
                                disabled={remind.isPending}
                                className="btn btn-secondary btn-sm inline-flex"
                              >
                                <Send size={16} /> Remind
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Regular Employee Courses View */
        <>
          {enrollments.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-panel text-center">
              <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
                <GraduationCap size={24} className="text-indigo-300" />
              </div>
              <h2 className="text-xl font-semibold text-slate-700 mb-2">
                No courses assigned
              </h2>
              <p className="text-sm text-slate-500 font-medium max-w-xs">
                Your HR team hasn't enrolled you in any courses yet. Check back
                soon.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {inProgress.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-slate-500 mb-4">
                    In Progress
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredInProgress.map((e: any, i: number) => (
                      <React.Fragment key={e.id}>
                        <CourseCard enrollment={e} i={i} />
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {notStarted.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-slate-500 mb-4">
                    Not Started
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredNotStarted.map((e: any, i: number) => (
                      <React.Fragment key={e.id}>
                        <CourseCard enrollment={e} i={i} />
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {completed.length > 0 && (
                <div>
                  <h2 className="text-sm font-semibold text-slate-500 mb-4">
                    Completed
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredCompleted.map((e: any, i: number) => (
                      <React.Fragment key={e.id}>
                        <CourseCard enrollment={e} i={i} />
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <TakeCourseModal
        isOpen={!!activeEnrollment}
        onClose={() => setActiveEnrollment(null)}
        enrollment={activeEnrollment}
      />

      <CertificateModal
        isOpen={!!selectedCertificate}
        onClose={() => setSelectedCertificate(null)}
        certificate={selectedCertificate}
      />
    </div>
  );
};

export default EmployeeLMS;
