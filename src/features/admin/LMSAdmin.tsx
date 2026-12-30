import { humanize } from '../../utils/humanize';
import React, { useState, useMemo } from "react";
import {
  motion,
} from "framer-motion";
import {
  GraduationCap,
  Plus,
  Trash2,
  Pencil,
  BookOpen,
  Clock,
  PlayCircle,
  RefreshCw,
  Search,
  Users,
  Award,
  Filter,
  Eye,
  Send,
} from "lucide-react";
import { useAdminCourses, useDeleteCourse, useLMSOverview, useRemindLearner, useUnassignCourse } from "../../api/learning.client";
import { CourseModal } from "./CourseModal";
import { AssignCourseModal } from "./AssignCourseModal";
import { CourseDetailModal } from "./CourseDetailModal";
import { CertificateModal } from "../lms/CertificateModal";
import { fullName } from "../../utils/fullName";
import { formatDate } from "../../utils/formatDate";

const LMSAdmin: React.FC = () => {
  const popupAlert = (msg: string) => window.alert(msg);

  const [activeTab, setActiveTab] = useState<"courses" | "roster">("courses");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any | null>(null);
  const [assigningCourse, setAssigningCourse] = useState<{ id: string; title: string } | null>(null);
  const [selectedDetailCourse, setSelectedDetailCourse] = useState<any | null>(null);
  const [viewingCertificate, setViewingCertificate] = useState<any | null>(null);

  // Search & Filters for Courses Tab
  const [courseSearch, setCourseSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Search & Filters for Roster Tab
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterStatusFilter, setRosterStatusFilter] = useState("all");

  const { data: courses = [], isLoading: isCoursesLoading } = useAdminCourses();
  const deleteCourse = useDeleteCourse();
  const { data: overview, isLoading: isOverviewLoading } = useLMSOverview();
  const enrollmentsList: any[] = overview?.enrollments ?? [];
  const remind = useRemindLearner();
  const unassign = useUnassignCourse();

  // Compute stats
  const totalCourses = courses.length;
  const totalEnrollments = enrollmentsList.length;

  // Filtered courses
  const filteredCourses = useMemo(() => {
    return courses.filter((c: any) => {
      const q = courseSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (c.title || "").toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || (c.status || "").toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [courses, courseSearch, statusFilter]);

  // Filtered roster
  const filteredRoster = useMemo(() => {
    return enrollmentsList.filter((item: any) => {
      const emp = item.employee;
      const course = item.course;
      const q = rosterSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        `${emp?.name || ""} ${emp?.lastName || ""}`.toLowerCase().includes(q) ||
        (emp?.email || "").toLowerCase().includes(q) ||
        (course?.title || "").toLowerCase().includes(q) ||
        (emp?.department || "").toLowerCase().includes(q);

      const progress = item.enrollment?.progress ?? 0;
      const isDone = progress >= 100 || item.enrollment?.status === "completed";
      const isOngoing = progress > 0 && progress < 100;

      if (rosterStatusFilter === "completed") return matchesSearch && isDone;
      if (rosterStatusFilter === "in_progress") return matchesSearch && isOngoing;
      if (rosterStatusFilter === "not_started") return matchesSearch && progress === 0;
      return matchesSearch;
    });
  }, [enrollmentsList, rosterSearch, rosterStatusFilter]);

  const handleRemindLearner = (courseId: string, enrollmentId: string, empName: string) => {
    remind.mutate(
      { courseId, enrollmentId },
      {
        onSuccess: () => popupAlert(`${empName} has been reminded. It shows in their notifications.`),
        onError: (err: Error) => popupAlert(err.message),
      },
    );
  };

  const handleUnassignRoster = (courseId: string, enrollmentId: string, empName: string) => {
    if (window.confirm(`Unassign ${empName} from this course? Their progress will be lost.`)) {
      unassign.mutate({ courseId, enrollmentId }, { onError: (err: Error) => popupAlert(err.message) });
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Learning
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Courses your people can take.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setEditingCourse(null);
              setIsModalOpen(true);
            }}
            className="btn btn-primary"
          >
            <Plus size={16} /> Add Course
          </button>
        </div>
      </div>


      {/* Tabs */}
      <div className="tabs">
        <button
          onClick={() => setActiveTab("courses")}
          className={`tab ${activeTab === "courses" ? "tab-active" : ""}`}
        >
          <BookOpen size={16} /> Course Library ({totalCourses})
        </button>
        <button
          onClick={() => setActiveTab("roster")}
          className={`tab ${activeTab === "roster" ? "tab-active" : ""}`}
        >
          <Users size={16} /> Learner Rosters ({totalEnrollments})
        </button>
      </div>

      {/* Tab 1: Course Library */}
      {activeTab === "courses" && (
        <div className="bg-white rounded-xl p-6 border border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Course Library</h2>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  className="field pl-12"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="field w-auto"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {isCoursesLoading ? (
            <div className="py-12 flex justify-center text-indigo-600">
              <RefreshCw className="animate-spin" size={24} />
            </div>
          ) : courses.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <BookOpen size={24} className="mx-auto mb-4 opacity-40" />
              <p className="text-sm font-medium">No courses available.</p>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <BookOpen size={24} className="mx-auto mb-4 opacity-40" />
              <p className="text-sm font-medium">No courses matching your filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course: any) => {
                // Find enrollments for this course if overview is loaded
                const courseEnrollments = enrollmentsList.filter((e: any) => e.enrollment?.courseId === course.id);
                const courseDone = courseEnrollments.filter((e: any) => (e.enrollment?.progress ?? 0) >= 100).length;

                return (
                  <motion.div
                    key={course.id}
                    className="rounded-xl border border-slate-200 bg-white group transition-all relative overflow-hidden flex flex-col"
                  >
                    <div className="h-32 bg-indigo-50 flex items-center justify-center border-b border-indigo-100 relative">
                      <PlayCircle size={24} className="text-indigo-300 group-hover:text-indigo-600 transition-colors" />
                      <div className="absolute top-4 right-4 flex gap-2">
                        <button
                          onClick={() => {
                            setEditingCourse(course);
                            setIsModalOpen(true);
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Edit Course"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm("Are you sure you want to delete this course?")) {
                              deleteCourse.mutate(course.id);
                            }
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                          title="Delete Course"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-2">
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-medium ${
                            course.status === "active"
                              ? "bg-emerald-50 text-emerald-700"
                              : course.status === "draft"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {humanize(course.status)}
                        </span>
                        <span className="flex items-center gap-1 text-slate-500 text-xs font-medium">
                          <Clock size={16} />
                          {course.duration} mins
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 mb-2">{course.title}</h3>
                      {course.description && (
                        <p className="text-sm text-slate-500 mb-4 line-clamp-2 flex-1 font-medium">
                          {course.description}
                        </p>
                      )}

                      {courseEnrollments.length > 0 && (
                        <div className="my-2 p-3 bg-slate-50 rounded-lg">
                          <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
                            <span>{courseEnrollments.length} Enrolled</span>
                            <span>{courseDone} Completed</span>
                          </div>
                          <div className="h-1 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{
                                width: `${Math.round((courseDone / courseEnrollments.length) * 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="pt-4 mt-auto border-t border-slate-200 flex flex-col gap-2">
                        <button
                          onClick={() => setAssigningCourse({ id: course.id, title: course.title })}
                          className="btn btn-secondary w-full"
                        >
                          Manage Assignments
                        </button>
                        <button
                          onClick={() => setSelectedDetailCourse(course)}
                          className="btn btn-secondary w-full"
                        >
                          <Eye size={16} /> View Details & Roster
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Organization Learner Rosters */}
      {activeTab === "roster" && (
        <div className="bg-white rounded-xl p-6 border border-slate-200 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Learner Rosters & Enrollment Tracking</h2>
              <p className="text-xs text-slate-500 font-medium">
                Everyone's progress on the courses they were given.
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filter by learner, course, dept..."
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  className="field pl-12"
                />
              </div>

              <select
                value={rosterStatusFilter}
                onChange={(e) => setRosterStatusFilter(e.target.value)}
                className="field w-auto"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="in_progress">In Progress</option>
                <option value="not_started">Not Started</option>
              </select>
            </div>
          </div>

          {isOverviewLoading ? (
            <div className="py-12 flex justify-center text-indigo-600">
              <RefreshCw className="animate-spin" size={24} />
            </div>
          ) : filteredRoster.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <Users size={24} className="mx-auto mb-4 opacity-40" />
              <p className="text-sm font-medium">No learner enrollments found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-500 font-medium text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-6">Learner</th>
                    <th className="py-3 px-6">Department</th>
                    <th className="py-3 px-6">Course</th>
                    <th className="py-3 px-6">Status</th>
                    <th className="py-3 px-6">Progress</th>
                    <th className="py-3 px-6">Enrolled On</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRoster.map((item: any) => {
                    const emp = item.employee;
                    const course = item.course;
                    const enr = item.enrollment;
                    const progress = enr?.progress ?? 0;
                    const isDone = progress >= 100 || enr?.status === "completed";

                    return (
                      <tr key={enr.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-6">
                          <div className="font-semibold text-slate-900">
                            {emp?.name} {emp?.lastName}
                          </div>
                          <div className="text-xs text-slate-500">{emp?.email}</div>
                        </td>
                        <td className="py-3 px-6">
                          <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">
                            {emp?.department || "General"}
                          </span>
                        </td>
                        <td className="py-3 px-6">
                          <div className="font-semibold text-slate-900">{course?.title}</div>
                          <div className="text-xs text-slate-500">{course?.duration} mins</div>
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
                            {isDone ? "Completed" : progress > 0 ? "In Progress" : "Not Started"}
                          </span>
                        </td>
                        <td className="py-3 px-6">
                          <div className="w-28">
                            <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
                              <span>{progress}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isDone ? "bg-emerald-500" : progress > 0 ? "bg-indigo-500" : "bg-slate-300"
                                }`}
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-6 text-slate-500 font-medium">
                          {enr.enrolledAt ? formatDate(enr.enrolledAt) : "—"}
                        </td>
                        <td className="py-3 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isDone ? (
                              <button
                                onClick={() =>
                                  setViewingCertificate({
                                    recipientName: fullName(emp),
                                    courseTitle: course?.title,
                                    completedAt: enr.completedAt,
                                    certificateId: enr.id,
                                    duration: course?.duration,
                                  })
                                }
                                className="btn btn-secondary btn-sm"
                              >
                                <Award size={16} /> Certificate
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  handleRemindLearner(
                                    course.id,
                                    enr.id,
                                    fullName(emp),
                                  )
                                }
                                disabled={remind.isPending}
                                className="btn btn-secondary btn-sm"
                              >
                                <Send size={16} /> Remind
                              </button>
                            )}
                            <button
                              onClick={() =>
                                handleUnassignRoster(
                                  course?.id,
                                  enr.id,
                                  fullName(emp)
                                )
                              }
                              className="btn btn-ghost btn-sm"
                              title="Unassign"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}


      {/* Modals */}
      <CourseModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingCourse(null);
        }}
        course={editingCourse}
      />

      <AssignCourseModal course={assigningCourse} onClose={() => setAssigningCourse(null)} />

      {selectedDetailCourse && (
        <CourseDetailModal
          isOpen={true}
          onClose={() => setSelectedDetailCourse(null)}
          course={selectedDetailCourse}
          onOpenAssign={(c) => setAssigningCourse(c)}
          onViewCertificate={(cert) => setViewingCertificate(cert)}
        />
      )}

      {viewingCertificate && (
        <CertificateModal
          isOpen={true}
          onClose={() => setViewingCertificate(null)}
          certificate={viewingCertificate}
        />
      )}
    </div>
  );
};

export default LMSAdmin;
