import { humanize } from '../../utils/humanize';
import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  MessageSquare,
  Plus,
  Trash2,
  PieChart,
  Target,
  RefreshCw,
  Users
} from "lucide-react";
import { useAdminSurveys, useDeleteSurvey } from "../../api/survey.client";
import { SurveyModal } from "./SurveyModal";

const SurveysAdmin: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data: surveys = [], isLoading } = useAdminSurveys();
  const deleteSurvey = useDeleteSurvey();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-emerald-100 text-emerald-700";
      case "closed":
        return "bg-slate-100 text-slate-500";
      default:
        return "bg-amber-100 text-amber-700";
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Surveys
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage employee engagement surveys and eNPS campaigns.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
        >
          <Plus size={16} /> New Survey
        </button>
      </div>

      <div className="bg-white rounded-xl p-6 border border-slate-200">
        <div className="flex items-center gap-2 mb-6">
          <MessageSquare className="text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">All Surveys</h2>
        </div>

        {isLoading ? (
          <div className="py-12 flex justify-center text-indigo-600">
            <RefreshCw className="animate-spin" size={24} />
          </div>
        ) : surveys.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            <PieChart size={24} className="mx-auto mb-4 opacity-40" />
            <p className="text-sm font-medium">No surveys created yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {surveys.map((survey: any) => (
              <motion.div
                key={survey.id}
                className="p-6 rounded-xl border border-slate-200 bg-slate-50 group transition-all relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`px-3 py-1 rounded-lg text-xs font-medium ${getStatusColor(survey.status)}`}>
                    {humanize(survey.status)}
                  </div>
                  <button aria-label="Delete" title="Delete" 
                    onClick={() => {
                      if (window.confirm("Are you sure you want to delete this survey?")) {
                        deleteSurvey.mutate(survey.id);
                      }
                    }}
                    className="btn btn-ghost btn-icon btn-sm"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <h3 className="text-base font-semibold text-slate-900 mb-2">{survey.title}</h3>
                {survey.description && (
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">{survey.description}</p>
                )}

                <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                  <div className="flex items-center gap-1">
                    <Target size={16} />
                    {humanize(survey.type)}
                  </div>
                  <div className="flex items-center gap-1">
                    <Users size={16} />
                    {survey.targetAudience === 'all' ? 'Everyone' : 'Specific'}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <SurveyModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default SurveysAdmin;
