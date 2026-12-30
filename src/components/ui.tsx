import React from "react";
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
      {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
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

/** One bordered strip of figures instead of a row of separate cards. */
export const StatStrip: React.FC<{ items: StatItem[] }> = ({ items }) => (
  <div
    className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 ${COLUMNS[items.length] || "lg:grid-cols-4"}`}
  >
    {items.map((item) => {
      const body = (
        <>
          <p className="text-xs font-medium text-slate-500">{item.label}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{item.value}</p>
          {item.hint && <p className="mt-1 text-xs text-slate-500">{item.hint}</p>}
        </>
      );
      return item.onClick ? (
        <button
          key={item.label}
          onClick={item.onClick}
          className="bg-white p-4 text-left max-lg:last:odd:col-span-2 transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2"
        >
          {body}
        </button>
      ) : (
        <div key={item.label} className="bg-white p-4 max-lg:last:odd:col-span-2">
          {body}
        </div>
      );
    })}
  </div>
);

const TONES = {
  positive: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  negative: "bg-rose-50 text-rose-700",
  info: "bg-indigo-50 text-indigo-700",
  neutral: "bg-slate-100 text-slate-600",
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
export const StatusBadge: React.FC<{ status?: string | null }> = ({ status }) =>
  status ? (
    <span className={`badge ${TONES[STATUS_TONE[status.toLowerCase()] || "neutral"]}`}>
      {humanize(status)}
    </span>
  ) : null;

const AVATAR_SIZE = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-16 w-16 text-xl" };

export const Avatar: React.FC<{
  name?: string | null;
  src?: string | null;
  size?: keyof typeof AVATAR_SIZE;
}> = ({ name, src, size = "md" }) => {
  // Generated initials images are replaced by local initials so every avatar matches.
  const photo = src && !src.includes("ui-avatars.com") ? src : null;
  if (photo) {
    return <img src={photo} alt="" className={`${AVATAR_SIZE[size]} shrink-0 rounded-full object-cover`} />;
  }
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className={`${AVATAR_SIZE[size]} inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-medium text-slate-600`}
    >
      {initials}
    </span>
  );
};

/** Card with an optional header row. Body padding is always 24. */
export const Section: React.FC<{
  title: string;
  action?: React.ReactNode;
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ title, action, flush, className = "", children }) => (
  <section className={`card overflow-hidden ${className}`}>
    <div className="flex min-h-12 items-center justify-between gap-4 px-6 pt-4">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {action}
    </div>
    <div className={flush ? "pt-2" : "px-6 pb-6 pt-3"}>{children}</div>
  </section>
);

export const EmptyNote: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="py-3 text-sm text-slate-500">{children}</p>
);
