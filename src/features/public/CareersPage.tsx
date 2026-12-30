import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Briefcase, MapPin, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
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
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-center p-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 mb-2">Careers page not found</h1>
          <p className="mt-1 text-sm text-slate-500">This company doesn't have a public careers page, or the link is incorrect.</p>
        </div>
      </div>
    );
  }

  const { company, positions } = listData;
  const logoUrl = resolveCompanyLogoUrl(company.id, company.logoUrl);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-6 flex items-center gap-4">
          {logoUrl ? (
            <img src={logoUrl} alt={company.name} className="w-14 h-14 rounded-lg object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Briefcase size={20} />
            </div>
          )}
          <div>
            <p className="text-xs font-medium text-indigo-600">Careers at</p>
            <h1 className="text-2xl font-semibold text-slate-900">{company.name}</h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        {selectedId && detailData ? (
          <div>
            <button
              onClick={() => setSelectedId(null)}
              className="btn-link mb-6"
            >
              <ArrowLeft size={16} /> Back to all roles
            </button>

            {detailLoading ? (
              <Loader2 className="animate-spin text-indigo-600" size={24} />
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <h2 className="text-xl font-semibold text-slate-900 mb-3">{detailData.position.title}</h2>
                <div className="flex flex-wrap gap-3 mb-6">
                  <span className="px-4 py-2 bg-slate-50 text-slate-600 rounded-lg text-xs font-medium flex items-center gap-1">
                    <Briefcase size={16} /> {detailData.position.department}
                  </span>
                  <span className="px-4 py-2 bg-slate-50 text-slate-600 rounded-lg text-xs font-medium flex items-center gap-1">
                    <MapPin size={16} /> {detailData.position.location}
                  </span>
                  {detailData.position.employmentType && (
                    <span className="px-4 py-2 bg-slate-50 text-slate-600 rounded-lg text-xs font-medium">
                      {detailData.position.employmentType}
                    </span>
                  )}
                </div>

                {detailData.position.description ? (
                  <p className="text-slate-600 whitespace-pre-line mb-6">{detailData.position.description}</p>
                ) : (
                  <p className="text-slate-500 mb-6">No description provided for this role yet.</p>
                )}

                {detailData.position.requirements && (
                  <>
                    <h3 className="text-sm font-semibold text-slate-500 mb-3">Requirements</h3>
                    <p className="text-slate-600 whitespace-pre-line mb-6">{detailData.position.requirements}</p>
                  </>
                )}

                <button
                  onClick={() => setShowApply(true)}
                  className="btn btn-primary"
                >
                  Apply for this role <ArrowRight size={16} />
                </button>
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
            <h2 className="text-xl font-semibold text-slate-900 mb-6">
              {positions.length} Open Position{positions.length === 1 ? "" : "s"}
            </h2>
            {positions.length === 0 ? (
              <p className="text-slate-500 font-medium">No open positions right now — check back soon.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {positions.map((p) => (
                  <motion.button
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className="text-left bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-300 transition-all"
                  >
                    <h3 className="text-base font-semibold text-slate-900 mb-2">{p.title}</h3>
                    <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-500 mb-4">
                      <span className="flex items-center gap-1"><Briefcase size={16} /> {p.department}</span>
                      <span className="flex items-center gap-1"><MapPin size={16} /> {p.location}</span>
                    </div>
                    <span className="text-indigo-600 text-xs font-medium flex items-center gap-1">
                      View role <ArrowRight size={16} />
                    </span>
                  </motion.button>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default CareersPage;
