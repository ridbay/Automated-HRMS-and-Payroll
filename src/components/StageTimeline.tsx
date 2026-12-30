import React from "react";
import { Check, Clock } from "lucide-react";
import { formatDate, formatDateRange } from "../utils/formatDate";

export interface CycleStage {
  id: string;
  key: string;
  name: string;
  order: number;
  startDate?: string | null;
  dueDate?: string | null;
}

const todayStr = () => new Date().toISOString().slice(0, 10);

type StageStatus = "done" | "current" | "upcoming" | "unscheduled";

const statusOf = (stage: CycleStage): StageStatus => {
  if (!stage.startDate && !stage.dueDate) return "unscheduled";
  const today = todayStr();
  if (stage.dueDate && today > stage.dueDate) return "done";
  if ((!stage.startDate || today >= stage.startDate) && (!stage.dueDate || today <= stage.dueDate)) return "current";
  return "upcoming";
};

const daysBetween = (a: string, b: string) => {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
};

// A short, plain-language "what's happening / what's next" line computed
// entirely client-side from the cycle's stage dates — no email or push
// notifications are sent; this is the in-app equivalent.
export const getDeadlineMessage = (stages: CycleStage[]): string | null => {
  const sorted = [...stages].sort((a, b) => a.order - b.order);
  const today = todayStr();

  const current = sorted.find((s) => statusOf(s) === "current" && s.dueDate);
  if (current) {
    const days = daysBetween(today, current.dueDate!);
    if (days === 0) return `${current.name} closes today.`;
    if (days > 0) return `${current.name} closes in ${days} day${days === 1 ? "" : "s"} (${formatDate(current.dueDate)}).`;
  }

  const next = sorted.find((s) => s.startDate && s.startDate > today);
  if (next) {
    const days = daysBetween(today, next.startDate!);
    return `${next.name} opens in ${days} day${days === 1 ? "" : "s"} (${formatDate(next.startDate)}).`;
  }

  return null;
};

export const DeadlineBanner: React.FC<{ stages?: CycleStage[]; cycleName?: string }> = ({ stages, cycleName }) => {
  if (!stages || stages.length === 0) return null;
  const message = getDeadlineMessage(stages);
  if (!message) return null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-indigo-800">
      <Clock size={16} className="shrink-0" />
      <p className="text-sm font-medium">
        {cycleName && <span className="text-indigo-600 mr-2">{cycleName}</span>}
        {message}
      </p>
    </div>
  );
};

export const StageTimeline: React.FC<{ stages?: CycleStage[] }> = ({ stages }) => {
  if (!stages || stages.length === 0) return null;
  const sorted = [...stages].sort((a, b) => a.order - b.order);

  return (
    <div className="flex items-start gap-1 overflow-x-auto scrollbar-hide px-px pb-2 pt-1">
      {sorted.map((stage, idx) => {
        const status = statusOf(stage);
        return (
          <div key={stage.id} aria-current={status === "current" ? "step" : undefined} className={`flex items-start ${idx < sorted.length - 1 ? "flex-1 min-w-32" : ""}`}>
            <div className="flex w-24 shrink-0 flex-col items-center text-center">
              <div
                className={`mb-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  status === "done"
                    ? "bg-indigo-600 text-white"
                    : status === "current"
                      ? "bg-white text-indigo-700 ring-2 ring-indigo-600"
                      : "bg-slate-100 text-slate-500"
                }`}
              >
                {status === "done" ? <Check size={16} /> : idx + 1}
              </div>
              <p className={`text-xs font-medium ${status === "current" ? "text-indigo-700" : "text-slate-700"}`}>
                {stage.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stage.startDate && stage.dueDate
                  ? formatDateRange(stage.startDate, stage.dueDate)
                  : stage.startDate || stage.dueDate
                    ? formatDate(stage.startDate || stage.dueDate)
                    : "Not scheduled"}
              </p>
            </div>
            {idx < sorted.length - 1 && (
              <div className={`mt-3 h-px flex-1 ${status === "done" ? "bg-indigo-600" : "bg-slate-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default StageTimeline;
