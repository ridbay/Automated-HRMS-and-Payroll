import React, { useEffect, useState } from "react";
import { EngravedBand } from "../../components/Guilloche";
import { EmptyState } from "../../components/ui";
import { Briefcase, MapPin, ArrowRight, ArrowLeft, Clock, Loader2, SearchX } from "lucide-react";
import { usePublicCareers, usePublicPosition, resolveCompanyLogoUrl } from "../../api/client";
import { applyThemeColor, DEFAULT_PRIMARY_COLOR } from "../../utils/themeColors";
import JobApplicationForm from "./JobApplicationForm";

interface Props {
  companyIdentifier: string;
  initialRequisitionId?: string | null;
}

// Standalone, unauthenticated page — no Sidebar/Header chrome, reachable at
// /careers/:companyIdentifier[/:requisitionId] via the minimal pre-auth path
// check in App.tsx. Navigation between the list and a single posting is
// handled with local state rather than further URL changes, since the app
// has no client-side router elsewhere to hook into.
const CareersPage: React.FC<Props> = ({ companyIdentifier, initialRequisitionId }) => {
  const [selectedId, setSelectedId] = useState<string | null>(initialRequisitionId || null);
  const [showApply, setShowApply] = useState(false);

  const { data: listData, isLoading: listLoading, error: listError } = usePublicCareers(companyIdentifier);
  const { data: detailData, isLoading: detailLoading } = usePublicPosition(companyIdentifier, selectedId);

  // Unauthenticated visitors never go through BrandingContext, so this page
  // applies the company's brand color itself. All bg-indigo-600/text-indigo-600
  // classes below already resolve to the CSS vars this sets (tailwind.config.js).
  useEffect(() => {
    applyThemeColor(listData?.company.primaryColor || DEFAULT_PRIMARY_COLOR, false);
    return () => {
      applyThemeColor(DEFAULT_PRIMARY_COLOR, false);
    };
  }, [listData?.company.primaryColor]);

  if (listLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
      </div>
    );
  }

  if (listError || !listData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <EmptyState icon={SearchX} title="Careers page not found">
          This company doesn't have a public careers page, or the link is incorrect.
        </EmptyState>
      </div>
    );
  }

  const { company, positions } = listData;
  const logoUrl = resolveCompanyLogoUrl(company.id, company.logoUrl);

  const facts = (p: { department?: string; location?: string; employmentType?: string | null }) =>
    [
      { icon: Briefcase, text: p.department },
      { icon: MapPin, text: p.location },
      { icon: Clock, text: p.employmentType },
    ].filter((f) => f.text);

  return (
    <div className="min-h-screen bg-white">
      <header className="ink on-ink relative overflow-hidden">
        <EngravedBand className="absolute inset-x-0 bottom-0 h-3/4 w-full text-indigo-400/60" />
        <div className={`relative mx-auto max-w-5xl px-6 ${selectedId ? "py-6" : "py-12 md:py-16"}`}>
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <img src={logoUrl} alt={company.name} className="h-10 w-10 rounded-lg bg-white object-contain p-px" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white ring-1 ring-inset ring-white/20">
                <Briefcase size={20} />
              </div>
            )}
            <p className="text-sm text-white/70">Careers at</p>
          </div>
          <h1 className={`settle font-semibold text-white ${selectedId ? "mt-2 text-xl" : "mt-6 text-3xl md:text-4xl"}`}>{company.name}</h1>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8 md:py-12">
        {selectedId && detailData ? (
          <div className="settle max-md:pb-16">
            <button onClick={() => setSelectedId(null)} className="btn-link mb-8">
              <ArrowLeft size={16} /> Back to all roles
            </button>

            {detailLoading ? (
              <Loader2 className="animate-spin text-indigo-600" size={24} />
            ) : (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-12">
                <article className="md:col-span-2">
                  <h2 className="text-3xl font-semibold text-slate-900">{detailData.position.title}</h2>
                  <h3 className="mt-8 text-xl font-semibold text-slate-900">About the role</h3>
                  {detailData.position.description ? (
                    <p className="mt-3 whitespace-pre-line text-base text-slate-700">{detailData.position.description}</p>
                  ) : (
                    <p className="mt-3 text-base text-slate-500">No description provided for this role yet.</p>
                  )}
                  {detailData.position.requirements && (
                    <>
                      <h3 className="mt-8 text-xl font-semibold text-slate-900">Requirements</h3>
                      <p className="mt-3 whitespace-pre-line text-base text-slate-700">{detailData.position.requirements}</p>
                    </>
                  )}
                </article>

                <aside className="h-fit border-slate-200 max-md:order-first max-md:border-y max-md:py-4 md:sticky md:top-8 md:border-l md:pl-8">
                  <ul className="space-y-3 text-sm text-slate-700">
                    {facts(detailData.position).map((f) => (
                      <li key={f.text} className="flex items-center gap-3">
                        <f.icon size={16} className="text-slate-500" /> {f.text}
                      </li>
                    ))}
                  </ul>
                  <div className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-slate-200 max-md:bg-white max-md:p-4 md:mt-6">
                    <button onClick={() => setShowApply(true)} className="btn btn-primary w-full">
                      Apply for this role <ArrowRight size={16} />
                    </button>
                  </div>
                </aside>
              </div>
            )}

            {showApply && detailData && (
              <JobApplicationForm
                companyIdentifier={companyIdentifier}
                position={detailData.position}
                onClose={() => setShowApply(false)}
              />
            )}
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold text-slate-900">
              {positions.length} Open Position{positions.length === 1 ? "" : "s"}
            </h2>
            {positions.length === 0 ? (
              <EmptyState icon={Briefcase} title="No open positions right now — check back soon." />
            ) : (
              <ul className="mt-4 divide-y divide-slate-200 border-y border-slate-200">
                {positions.map((p) => (
                  <li key={p.id}>
                    <button
                      onClick={() => setSelectedId(p.id)}
                      className="group flex w-full items-center gap-6 py-6 text-left focus-visible:-outline-offset-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-semibold text-slate-900 transition-colors group-hover:text-indigo-700">
                          {p.title}
                        </span>
                        <span className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-500">
                          {facts(p).map((f) => (
                            <span key={f.text} className="flex items-center gap-2">
                              <f.icon size={16} /> {f.text}
                            </span>
                          ))}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-sm font-medium text-indigo-600">
                        <span className="max-sm:sr-only">View role</span>
                        <ArrowRight size={20} className="transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default CareersPage;
