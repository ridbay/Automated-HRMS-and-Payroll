import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ClipboardList,
  CheckCircle2,
  Clock,
  ChevronRight,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { useActiveSurveys } from '../../api/survey.client';
import { TakeSurveyModal } from './TakeSurveyModal';

const EmployeeSurveys: React.FC = () => {
  const { data: surveys = [], isLoading } = useActiveSurveys();
  const [activeSurveyId, setActiveSurveyId] = useState<string | null>(null);

  const pending = surveys.filter((s: any) => !s.hasResponded);
  const completed = surveys.filter((s: any) => s.hasResponded);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-indigo-600" size={24} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Surveys</h1>
          <p className="mt-1 text-sm text-slate-500">
            Share your feedback and help improve the workplace.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium">
            <Clock size={16} />
            <span>{pending.length} pending</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium">
            <CheckCircle2 size={16} />
            <span>{completed.length} completed</span>
          </div>
        </div>
      </div>

      {surveys.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
          <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
            <ClipboardList size={24} className="text-indigo-300" />
          </div>
          <h2 className="text-xl font-semibold text-slate-700 mb-2">No active surveys</h2>
          <p className="text-sm text-slate-500 font-medium max-w-xs">
            Your HR team hasn't published any surveys yet. Check back later.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {pending.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-500 mb-4">
                Awaiting Your Response
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {pending.map((survey: any, i: number) => (
                  <motion.div
                    key={survey.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white rounded-xl border border-slate-200 hover:border-indigo-200 transition-all overflow-hidden group"
                  >
                    <div className="p-6 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shrink-0 transition-transform">
                          <MessageSquare size={20} />
                        </div>
                        <span className="px-3 py-1 bg-amber-50 text-amber-700 text-xs font-medium rounded-lg shrink-0">
                          Pending
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900 text-base">{survey.title}</h3>
                        {survey.description && (
                          <p className="text-xs text-slate-500 font-medium mt-2 line-clamp-2">
                            {survey.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <span className="text-xs font-medium text-slate-500">
                          {survey.questionCount ?? survey.questions?.length ?? '—'} questions
                        </span>
                        <button
                          onClick={() => setActiveSurveyId(survey.id)}
                          className="btn btn-primary btn-sm"
                        >
                          Take Survey <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {completed.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-slate-500 mb-4">Completed</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {completed.map((survey: any, i: number) => (
                  <motion.div
                    key={survey.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-white rounded-xl border border-slate-200 opacity-75 overflow-hidden"
                  >
                    <div className="p-6 space-y-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="w-12 h-12 bg-emerald-50 text-emerald-700 rounded-lg flex items-center justify-center shrink-0">
                          <CheckCircle2 size={20} />
                        </div>
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-lg shrink-0">
                          Submitted
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-700 text-base">{survey.title}</h3>
                        {survey.description && (
                          <p className="text-xs text-slate-500 font-medium mt-2 line-clamp-2">
                            {survey.description}
                          </p>
                        )}
                      </div>
                      <div className="pt-2 border-t border-slate-200">
                        <span className="text-xs font-medium text-slate-500">
                          Thank you for your feedback
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <TakeSurveyModal
        isOpen={!!activeSurveyId}
        onClose={() => setActiveSurveyId(null)}
        surveyId={activeSurveyId}
      />
    </div>
  );
};

export default EmployeeSurveys;
