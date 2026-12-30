import React, { useState } from 'react';
import { useAdminLeaveRequests, useEmployees, useUpdateLeaveRequest } from '../../api/client';
import { Search } from 'lucide-react';
import { Avatar, PageHeader, StatusBadge } from '../../components/ui';
import { humanize } from '../../utils/humanize';
import { formatDate, formatDateRange, formatDays } from '../../utils/formatDate';

const AdminLeaveRequests = () => {
  const { data: requests = [], isLoading } = useAdminLeaveRequests();
  const { data: employees = [] } = useEmployees();
  const updateLeaveMutation = useUpdateLeaveRequest();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  
  const [approvedDays, setApprovedDays] = useState<number>(0);
  const [managerComment, setManagerComment] = useState('');

  const employeeById = new Map<string, any>(employees.map((e: any) => [e.id, e]));
  const nameOf = (id: string) => {
    const employee = employeeById.get(id);
    return employee ? [employee.name, employee.lastName].filter(Boolean).join(' ') : id;
  };

  const term = searchTerm.trim().toLowerCase();
  // Undecided requests first: they are the reason to open this page.
  const filteredRequests = requests
    .filter((req: any) => [nameOf(req.employeeId), req.type, req.status, req.id].some((v) => String(v).toLowerCase().includes(term)))
    .sort((a: any, b: any) => Number(b.status === 'pending') - Number(a.status === 'pending'));
  const pendingCount = requests.filter((req: any) => req.status === 'pending').length;

  const handleReview = (req: any) => {
    setSelectedRequest(req);
    setApprovedDays(req.days);
    setManagerComment(req.managerComment || '');
  };

  const handleAction = (status: 'approved' | 'rejected') => {
    if (!selectedRequest) return;
    updateLeaveMutation.mutate({
      id: selectedRequest.id,
      status,
      days: approvedDays,
      managerComment,
    }, {
      onSuccess: () => {
        setSelectedRequest(null);
      }
    });
  };

  if (isLoading) {
    return <div className="p-6 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Leave requests"
        description={pendingCount > 0 ? `${pendingCount} waiting for a decision` : 'Nothing waiting for a decision'}
        actions={
          <div className="relative w-64">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              aria-label="Search leave requests"
              placeholder="Search by name, type or status"
              className="field pl-12"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        }
      />

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="px-6 py-3 font-medium">Employee</th>
              <th className="px-6 py-3 font-medium">Type</th>
              <th className="px-6 py-3 font-medium">Dates</th>
              <th className="px-6 py-3 text-right font-medium">Length</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3"><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredRequests.map((req: any) => (
              <tr key={req.id} className="hover:bg-slate-50">
                <td className="px-6 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={nameOf(req.employeeId)} src={employeeById.get(req.employeeId)?.avatar} />
                    <div>
                      <p className="font-medium text-slate-900">{nameOf(req.employeeId)}</p>
                      <p className="text-slate-500">{employeeById.get(req.employeeId)?.department}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-3 text-slate-700">{humanize(req.type)}</td>
                <td className="whitespace-nowrap px-6 py-3 text-slate-700">{formatDateRange(req.startDate, req.endDate)}</td>
                <td className="whitespace-nowrap px-6 py-3 text-right tabular-nums text-slate-700">{formatDays(req.days)}</td>
                <td className="px-6 py-3"><StatusBadge status={req.status} /></td>
                <td className="px-6 py-3 text-right">
                  <button
                    onClick={() => handleReview(req)}
                    className={`btn btn-sm ${req.status === 'pending' ? 'btn-secondary' : 'btn-ghost'}`}
                  >
                    {req.status === 'pending' ? 'Review' : 'Change'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredRequests.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-500">
            {requests.length === 0 ? 'No leave requests yet.' : 'No leave requests found.'}
          </p>
        )}
      </div>

      {/* Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-dialog">
            <div className="border-b border-slate-200 p-6">
              <h2 className="text-xl font-semibold text-slate-900">{nameOf(selectedRequest.employeeId)}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {humanize(selectedRequest.type)} · {formatDateRange(selectedRequest.startDate, selectedRequest.endDate)} · {formatDays(selectedRequest.days)}
              </p>
            </div>

            <div className="space-y-6 overflow-y-auto p-6">
              <div>
                <p className="label mb-1">Reason</p>
                <p className="text-sm text-slate-700">{selectedRequest.reason || 'No reason given.'}</p>
                {selectedRequest.appliedOn && (
                  <p className="mt-1 text-xs text-slate-500">Requested {formatDate(selectedRequest.appliedOn)}</p>
                )}
              </div>

              <div>
                <label htmlFor="approved-days" className="label mb-1 block">Days to approve</label>
                <div className="flex items-center gap-3">
                  <input
                    id="approved-days"
                    type="number"
                    step="0.5"
                    min="0"
                    value={approvedDays}
                    onChange={(e) => setApprovedDays(Number(e.target.value))}
                    className="field w-24"
                  />
                  <span className="text-sm text-slate-500">of {formatDays(selectedRequest.days)} requested</span>
                </div>
              </div>

              <div>
                <label htmlFor="leave-comment" className="label mb-1 block">Comment (optional)</label>
                <textarea
                  id="leave-comment"
                  rows={3}
                  value={managerComment}
                  onChange={(e) => setManagerComment(e.target.value)}
                  placeholder="The employee will see this"
                  className="field resize-none"
                />
              </div>
            </div>

            <div className="p-6 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                onClick={() => setSelectedRequest(null)}
                className="btn btn-ghost"
                disabled={updateLeaveMutation.isPending}
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction('rejected')}
                className="btn btn-danger-quiet"
                disabled={updateLeaveMutation.isPending}
              >
                Decline
              </button>
              <button
                onClick={() => handleAction('approved')}
                className="btn btn-primary"
                disabled={updateLeaveMutation.isPending}
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLeaveRequests;
