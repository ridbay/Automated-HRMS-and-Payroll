import React from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { Rosette } from "./Guilloche";
import { humanize } from "../utils/humanize";

/** Page title, one line of context, and at most one primary action. */
export const PageHeader: React.FC<{
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      {description && <div className="mt-1 text-sm text-slate-500">{description}</div>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </header>
);

export interface StatItem {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  /** Makes the whole tile the link, so there is no second "View" control to find. */
  onClick?: () => void;
}

const COLUMNS: Record<number, string> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-6",
};

/** One strip of figures instead of a row of separate cards, so they compare at a glance. */
export const StatStrip: React.FC<{ items: StatItem[] }> = ({ items }) => {
  // Four or fewer have room for the larger figure; naira totals in six columns do not.
  const size = items.length <= 4 ? "text-2xl" : "text-xl";
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-xs">
      <div className={`grid grid-cols-2 gap-px ${COLUMNS[items.length] || "lg:grid-cols-4"}`}>
        {items.map((item) => {
          const body = (
            <>
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className={`figure mt-2 break-words ${size}`}>{item.value}</p>
              {item.hint && <p className="mt-1 text-xs text-slate-500">{item.hint}</p>}
            </>
          );
          return item.onClick ? (
            <button
              key={item.label}
              onClick={item.onClick}
              className="group relative bg-white p-4 text-left transition-colors duration-100 hover:bg-slate-50 focus-visible:-outline-offset-2 max-lg:last:odd:col-span-2"
            >
              {body}
              <ArrowUpRight
                size={16}
                aria-hidden="true"
                className="absolute right-3 top-4 translate-y-1 text-indigo-600 opacity-0 transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
              />
            </button>
          ) : (
            <div key={item.label} className="bg-white p-4 max-lg:last:odd:col-span-2">
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const TONES = {
  positive: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  negative: "bg-rose-50 text-rose-700",
  info: "bg-indigo-50 text-indigo-700",
  neutral: "bg-slate-100 text-slate-600",
};

const DOTS: Record<keyof typeof TONES, string> = {
  positive: "bg-emerald-500",
  warning: "bg-amber-500",
  negative: "bg-rose-500",
  info: "bg-indigo-500",
  neutral: "bg-slate-400",
};

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  active: "positive",
  approved: "positive",
  present: "positive",
  paid: "positive",
  completed: "positive",
  pending: "warning",
  pending_approval: "warning",
  late: "warning",
  on_leave: "warning",
  rejected: "negative",
  absent: "negative",
  suspended: "negative",
  onboarding: "info",
};

/** A status always looks the same, whichever screen it appears on. */
export const StatusBadge: React.FC<{ status?: string | null }> = ({ status }) => {
  if (!status) return null;
  const tone = STATUS_TONE[status.toLowerCase()] || "neutral";
  return (
    <span className={`badge ${TONES[tone]}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${DOTS[tone]}`} />
      {humanize(status)}
    </span>
  );
};

const AVATAR_SIZE = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-16 w-16 text-xl" };

// Brand and neutral steps only: green, amber and red are kept for status.
const AVATAR_TINT = [
  "bg-indigo-50 text-indigo-700",
  "bg-slate-100 text-slate-600",
  "bg-indigo-100 text-indigo-800",
  "bg-slate-200 text-slate-700",
];

export const Avatar: React.FC<{
  name?: string | null;
  src?: string | null;
  size?: keyof typeof AVATAR_SIZE;
}> = ({ name, src, size = "md" }) => {
  // Generated initials images are replaced by local initials so every avatar matches.
  const photo = src && !src.includes("ui-avatars.com") ? src : null;
  if (photo) {
    return <img src={photo} alt="" className={`${AVATAR_SIZE[size]} shrink-0 rounded-full object-cover ring-1 ring-slate-900/5`} />;
  }
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  // The same person keeps the same tint everywhere, which makes long lists easier to scan.
  const tint = [...(name || "")].reduce((sum, c) => sum + c.charCodeAt(0), 0) % AVATAR_TINT.length;
  return (
    <span
      aria-hidden="true"
      className={`${AVATAR_SIZE[size]} inline-flex shrink-0 items-center justify-center rounded-full font-display font-medium ring-1 ring-inset ring-slate-900/5 ${AVATAR_TINT[tint]}`}
    >
      {initials}
    </span>
  );
};

/** Card with an optional header row. Body padding is always 24. */
export const Section: React.FC<{
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ title, description, action, flush, className = "", children }) => (
  <section className={`card overflow-hidden ${className}`}>
    <div className="flex min-h-12 items-center justify-between gap-4 px-6 pt-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
    <div className={flush ? "pt-3" : "px-6 pb-6 pt-3"}>{children}</div>
  </section>
);

export const EmptyNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="py-3 text-sm text-slate-500">{children}</p>
);

/** Nothing here yet: what the space is for and, where there is one, the next step. */
export const EmptyState: React.FC<{
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}> = ({ icon: Icon, title, children, action, className = "" }) => (
  <div className={`flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
    <div className="relative mb-4 flex h-24 w-24 items-center justify-center">
      <Rosette seal className="absolute inset-0 h-full w-full text-indigo-300" />
      <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm">
        <Icon size={20} />
      </span>
    </div>
    <p className="font-display text-base font-semibold text-slate-900">{title}</p>
    {children && <div className="mt-1 max-w-sm text-sm text-slate-500">{children}</div>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/** Where something is in a fixed sequence. `current` is the index in progress; steps.length means all done. */
export const Steps: React.FC<{ steps: string[]; current: number; label: string }> = ({ steps, current, label }) => (
  <ol aria-label={label} className="flex items-center gap-2">
    {steps.map((step, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <li key={step} aria-current={active ? "step" : undefined} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
              done
                ? "bg-indigo-600 text-white"
                : active
                  ? "bg-white text-indigo-700 ring-2 ring-indigo-600"
                  : "bg-slate-100 text-slate-500"
            }`}
          >
            {done ? <Check size={16} /> : i + 1}
          </span>
          <span className={`text-sm ${active ? "whitespace-nowrap font-medium text-slate-900" : "truncate text-slate-500 max-sm:sr-only"}`}>{step}</span>
          {i < steps.length - 1 && <span aria-hidden="true" className={`h-px min-w-2 flex-1 ${done ? "bg-indigo-600" : "bg-slate-200"}`} />}
        </li>
      );
    })}
  </ol>
);

/** Share of a whole. */
export const Meter: React.FC<{ value: number; max: number; label?: string }> = ({ value, max, label }) => {
  const share = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role={label ? "meter" : undefined}
      aria-label={label}
      aria-valuenow={label ? value : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? max : undefined}
      className="h-1.5 overflow-hidden rounded-full bg-slate-100"
    >
      <div className="h-full rounded-full bg-indigo-600 transition-all duration-500" style={{ width: `${share}%` }} />
    </div>
  );
};
