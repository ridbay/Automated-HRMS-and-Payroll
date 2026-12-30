import React, { useMemo, useState } from 'react';
import { X, Search, CheckCircle2, UserCheck, Trash2 } from 'lucide-react';
import { useAssignCourse, useCourseEnrollments } from '../../api/learning.client';
import { useDirectory } from '../../api/client';
import { usePopup } from '../../components/PopupProvider';

interface AssignCourseModalProps {
  course: { id: string; title: string } | null;
  onClose: () => void;
}

export const AssignCourseModal: React.FC<AssignCourseModalProps> = ({ course, onClose }) => {
  const { alert: popupAlert, confirm: popupConfirm } = usePopup();
  const { data: employees = [], isLoading: isDirectoryLoading } = useDirectory();
  const { data: enrollments = [], isLoading: isEnrollmentsLoading } = useCourseEnrollments(course?.id ?? null);
  const assignCourse = useAssignCourse();

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);

  const enrolledIds = useMemo(
    () => new Set((enrollments || []).map((e: any) => e.employee?.id).filter(Boolean)),
    [enrollments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (employees || []).filter((emp: any) => {
      if (enrolledIds.has(emp.id)) return false; // already assigned
      if (!q) return true;
      return `${emp.name} ${emp.lastName}`.toLowerCase().includes(q) || emp.email?.toLowerCase().includes(q) || emp.department?.toLowerCase().includes(q);
    });
  }, [employees, enrolledIds, search]);

  if (!course) return null;

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSelectAll = () => {
    if (selected.length === filtered.length && filtered.length > 0) {
      setSelected([]);
    } else {
      setSelected(filtered.map((e: any) => e.id));
    }
  };

  const handleAssign = () => {
    if (selected.length === 0) return;
    assignCourse.mutate(
      { courseId: course.id, employeeIds: selected },
      {
        onSuccess: () => {
          setSelected([]);
          popupAlert(`Assigned "${course.title}" to ${selected.length} employee(s).`, 'Assigned');
        },
        onError: (err: any) => popupAlert(err.message || 'Failed to assign course.', 'Error'),
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-xl relative max-h-[85vh] flex flex-col">
        <button onClick={onClose} className="absolute right-6 top-6 text-slate-500 hover:text-slate-600">
          <X size={20} />
        </button>
        <h2 className="text-xl font-semibold text-slate-900 mb-1">Manage Assignments</h2>
        <p className="text-sm text-slate-500 font-medium mb-6">{course.title}</p>

        {enrollments && enrollments.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Already assigned ({enrollments.length})
            </p>
            <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto pr-1">
              {enrollments.map((e: any) => (
                <span
                  key={e.enrollment.id}
                  className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium flex items-center gap-2"
                >
                  <CheckCircle2 size={16} /> {e.employee?.name} {e.employee?.lastName}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 mb-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              className="field pl-12"
              placeholder="Search employees to assign..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleSelectAll}
              className="btn btn-secondary"
            >
              {selected.length === filtered.length ? 'Deselect All' : 'Select All'}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 border border-slate-200 rounded-xl p-2 min-h-[140px]">
          {isDirectoryLoading || isEnrollmentsLoading ? (
            <p className="text-center text-slate-500 text-sm py-6">Loading...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-slate-500 text-sm py-6">No employees to assign.</p>
          ) : (
            filtered.map((emp: any) => (
              <label
                key={emp.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(emp.id)}
                  onChange={() => toggle(emp.id)}
                  className="w-4 h-4 accent-indigo-600 rounded-sm"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{emp.name} {emp.lastName}</p>
                  <p className="text-xs text-slate-500 truncate">{emp.department || emp.email}</p>
                </div>
              </label>
            ))
          )}
        </div>

        <button
          onClick={handleAssign}
          disabled={selected.length === 0 || assignCourse.isPending}
          className="btn btn-primary w-full mt-4"
        >
          {assignCourse.isPending ? 'Assigning...' : selected.length === 0 ? 'Assign to Employees' : `Assign to ${selected.length} Employee${selected.length === 1 ? '' : 's'}`}
        </button>
      </div>
    </div>
  );
};
