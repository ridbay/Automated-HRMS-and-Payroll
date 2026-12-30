import React from "react";
import { Zap } from "lucide-react";
import { EngravedBand } from "../../components/Guilloche";

// The remittances ZenHR schedules when a payroll run is marked as paid. The dates
// mirror markRunPaid in api/src/services/payroll.service.ts; change both together.
const REMITTANCES = [
  { name: "Pension", detail: "Pension fund administrators", due: "7th" },
  { name: "PAYE", detail: "State internal revenue service", due: "10th" },
  { name: "NHF", detail: "Federal Mortgage Bank", due: "30th" },
  { name: "NSITF", detail: "After each quarter", due: "30th" },
  { name: "ITF", detail: "After year end", due: "30th" },
];

const Wordmark: React.FC<{ onInk?: boolean }> = ({ onInk }) => (
  <div className="flex items-center gap-3">
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white ring-1 ring-inset ring-white/20">
      <Zap size={16} fill="currentColor" />
    </span>
    <span className={`font-display text-xl font-semibold ${onInk ? "text-white" : "text-slate-900"}`}>ZenHR</span>
  </div>
);

/** Form on one side, what the product takes care of on the other. */
const AuthLayout: React.FC<{ title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }> = ({
  title,
  description,
  children,
  footer,
  wide,
}) => (
  <div className="flex min-h-screen bg-white">
    <main className="flex min-w-0 flex-1 flex-col px-6 py-6 md:px-12 md:py-8">
      <Wordmark />
      <div className={`settle mx-auto flex w-full flex-1 flex-col justify-center py-12 ${wide ? "max-w-lg" : "max-w-sm"}`}>
        <h1 className="text-3xl font-semibold text-slate-900">{title}</h1>
        {description && <p className="mt-2 text-base text-slate-500">{description}</p>}
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-8 border-t border-slate-200 pt-6 text-sm text-slate-500">{footer}</div>}
      </div>
    </main>

    <aside className="ink relative hidden w-1/2 max-w-3xl flex-col justify-between overflow-hidden p-12 lg:flex xl:p-16">
      <EngravedBand className="absolute inset-x-0 top-0 h-2/5 w-full text-indigo-400/80" />
      <div aria-hidden="true" className="h-1/3" />
      <div className="relative">
        <p className="max-w-lg font-display text-4xl font-semibold text-white">Pay your people. The remittances are already on the calendar.</p>
        <p className="mt-4 max-w-md text-base text-white/70">
          Mark a run as paid and ZenHR works out what is owed, to whom, and when it falls due the following month.
        </p>
        <dl className="mt-12 max-w-lg border-t border-white/15">
          {REMITTANCES.map((r) => (
            <div key={r.name} className="flex items-baseline gap-4 border-b border-white/15 py-3">
              <dt className="w-20 shrink-0 font-display text-base font-medium text-white">{r.name}</dt>
              <dd className="flex-1 text-sm text-white/60">{r.detail}</dd>
              <dd className="font-display text-base font-medium tabular-nums text-indigo-300">{r.due}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  </div>
);

export default AuthLayout;
