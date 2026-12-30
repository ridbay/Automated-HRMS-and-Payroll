import { humanize } from '../../../utils/humanize';
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Umbrella, History } from "lucide-react";
import { Avatar } from "../../../components/ui";

interface ApprovalCenterProps {
  approvals: any;
  onLeaveAction?: (id: string, status: "approved" | "rejected", managerComment?: string) => void;
  isLeaveActionPending?: boolean;
}

const ApprovalCenter: React.FC<ApprovalCenterProps> = ({
  approvals,
  onLeaveAction,
  isLeaveActionPending,
}) => {
  const [activeTab, setActiveTab] = useState<"pending" | "history">("pending");
  const [comments, setComments] = useState<Record<string, string>>({});

  const handleAction = (id: string, status: "approved" | "rejected") => {
    const comment = comments[id]?.trim();
    if (comment) {
      onLeaveAction?.(id, status, comment);
    } else {
      onLeaveAction?.(id, status);
    }
  };

  const renderLeaveCard = (req: any) => (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-white p-6 rounded-xl border border-slate-200 group"
    >
      <div className="flex flex-col md:flex-row justify-between gap-6 mb-6">
        <div className="flex items-start gap-4">
          <Avatar name={req.name} src={req.avatar} />
          <div>
            <h3 className="text-base font-semibold text-slate-900">{req.name}</h3>
            <p className="text-xs font-medium text-indigo-600 mb-1">
              {humanize(req.type)}
            </p>
            <p className="text-xs text-slate-500">
              {req.range} • {req.days} Days
            </p>
          </div>
        </div>

        {req.impact && (
          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 max-w-xs">
            <p className="text-xs font-medium text-amber-700 mb-2">
              Team Impact
            </p>
            <p className="text-xs font-medium text-slate-700">
              {req.impact}
            </p>
          </div>
        )}
      </div>

      <div className="p-4 bg-slate-50 rounded-lg mb-4">
        <p className="text-xs text-slate-600">"{req.reason}"</p>
      </div>

      <div className="mb-6">
        <label className="label block mb-1">
          Manager Comment (Optional)
        </label>
        <input
          type="text"
          value={comments[req.id] || ""}
          onChange={(e) => setComments({ ...comments, [req.id]: e.target.value })}
          placeholder="Add reason or handover note..."
          disabled={isLeaveActionPending}
          className="field"
        />
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => handleAction(req.id, "rejected")}
          disabled={isLeaveActionPending}
          className="btn btn-secondary flex-1"
        >
          Reject
        </button>
        <button
          onClick={() => handleAction(req.id, "approved")}
          disabled={isLeaveActionPending}
          className="btn btn-primary flex-1"
        >
          Approve
        </button>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      {/* Header / Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Approvals Center
          </h2>
          <p className="text-sm text-slate-500 font-medium">
            Manage team requests efficiently.
          </p>
        </div>

        <div className="tabs">
          <button
            onClick={() => setActiveTab("pending")}
            className={`tab ${activeTab === "pending" ? "tab-active" : ""}`}
          >
            Pending ({approvals.leave?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`tab ${activeTab === "history" ? "tab-active" : ""}`}
          >
            <History size={16} /> History
          </button>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-12">
        <AnimatePresence mode="popLayout">
          {activeTab === "pending" && (
            <>
              {approvals.leave.length === 0 ? (
                <div className="col-span-full p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <Umbrella className="mx-auto w-16 h-16 text-slate-400 mb-4" />
                  <h4 className="text-slate-500 font-semibold">
                    Nothing pending
                  </h4>
                  <p className="text-xs text-slate-500 mt-2">
                    Your team's leave requests will show up here.
                  </p>
                </div>
              ) : (
                approvals.leave.map((l: any) => (
                  <div key={l.id}>{renderLeaveCard(l)}</div>
                ))
              )}
            </>
          )}

          {activeTab === "history" && (
            <div className="col-span-full p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <History className="mx-auto w-16 h-16 text-slate-400 mb-4" />
              <h4 className="text-slate-500 font-semibold">
                No recent history
              </h4>
              <p className="text-xs text-slate-500 mt-2">
                Past approvals will appear here.
              </p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ApprovalCenter;
