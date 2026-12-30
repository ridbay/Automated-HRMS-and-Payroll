import { humanize } from '../../utils/humanize';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Plus,
  X,
  Star,
  Target,
  Award,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Save,
  Send,
  FileText,
  Upload,
} from 'lucide-react';

interface AssessmentWizardProps {
  isOpen: boolean;
  onClose: () => void;
  cycleName: string;
  existingAssessment?: any;
  goals?: { id: string; title: string; progress: number }[];
  evidence?: { id: string; name: string; type: string }[];
  onUploadEvidence?: (file: File, name: string, type: string) => void;
  uploadingEvidence?: boolean;
  onSave: (data: any) => void;
  onSubmit: (id: string) => void;
}

const AssessmentWizard: React.FC<AssessmentWizardProps> = ({
  isOpen,
  onClose,
  cycleName,
  existingAssessment,
  goals = [],
  evidence = [],
  onUploadEvidence,
  uploadingEvidence,
  onSave,
  onSubmit
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [assessmentData, setAssessmentData] = useState({
    achievements: existingAssessment?.achievements || [''],
    challenges: existingAssessment?.challenges || [''],
    goalsProgress: existingAssessment?.goalsProgress?.length
      ? existingAssessment.goalsProgress
      : goals.map((g) => ({ goalId: g.id, title: g.title, progress: g.progress, comment: '' })),
    skillRatings: existingAssessment?.skillRatings || [
      { skill: 'Technical Skills', rating: 4, comment: '' },
      { skill: 'Communication', rating: 4, comment: '' },
      { skill: 'Leadership', rating: 3, comment: '' },
      { skill: 'Problem Solving', rating: 4, comment: '' },
    ],
    selfRating: existingAssessment?.selfRating || '',
    selfComment: existingAssessment?.selfComment || '',
    developmentGoals: existingAssessment?.developmentGoals || [{ title: '', category: 'Technical', targetDate: '' }],
  });

  const steps = [
    { id: 'achievements', title: 'Achievements', icon: <Award size={20} /> },
    { id: 'evidence', title: 'Evidence', icon: <FileText size={20} /> },
    { id: 'challenges', title: 'Challenges', icon: <AlertCircle size={20} /> },
    { id: 'goals', title: 'Goals Progress', icon: <Target size={20} /> },
    { id: 'skills', title: 'Skill Ratings', icon: <Star size={20} /> },
    { id: 'self', title: 'Self Assessment', icon: <TrendingUp size={20} /> },
    { id: 'development', title: 'Development Goals', icon: <Sparkles size={20} /> },
  ];

  const addAchievement = () => setAssessmentData(prev => ({ ...prev, achievements: [...prev.achievements, ''] }));
  const updateAchievement = (index: number, value: string) => {
    const updated = [...assessmentData.achievements];
    updated[index] = value;
    setAssessmentData(prev => ({ ...prev, achievements: updated }));
  };
  const removeAchievement = (index: number) => {
    const updated = assessmentData.achievements.filter((_, i) => i !== index);
    setAssessmentData(prev => ({ ...prev, achievements: updated }));
  };

  const addChallenge = () => setAssessmentData(prev => ({ ...prev, challenges: [...prev.challenges, ''] }));
  const updateChallenge = (index: number, value: string) => {
    const updated = [...assessmentData.challenges];
    updated[index] = value;
    setAssessmentData(prev => ({ ...prev, challenges: updated }));
  };
  const removeChallenge = (index: number) => {
    const updated = assessmentData.challenges.filter((_, i) => i !== index);
    setAssessmentData(prev => ({ ...prev, challenges: updated }));
  };

  const updateGoalProgressEntry = (index: number, field: string, value: any) => {
    const updated = [...assessmentData.goalsProgress];
    updated[index] = { ...updated[index], [field]: value };
    setAssessmentData(prev => ({ ...prev, goalsProgress: updated }));
  };

  const updateSkillRating = (index: number, field: string, value: any) => {
    const updated = [...assessmentData.skillRatings];
    updated[index] = { ...updated[index], [field]: value };
    setAssessmentData(prev => ({ ...prev, skillRatings: updated }));
  };

  const addDevelopmentGoal = () => setAssessmentData(prev => ({
    ...prev,
    developmentGoals: [...prev.developmentGoals, { title: '', category: 'Technical', targetDate: '' }]
  }));
  const updateDevelopmentGoal = (index: number, field: string, value: string) => {
    const updated = [...assessmentData.developmentGoals];
    updated[index] = { ...updated[index], [field]: value };
    setAssessmentData(prev => ({ ...prev, developmentGoals: updated }));
  };
  const removeDevelopmentGoal = (index: number) => {
    const updated = assessmentData.developmentGoals.filter((_, i) => i !== index);
    setAssessmentData(prev => ({ ...prev, developmentGoals: updated }));
  };

  const handleSave = () => {
    onSave(assessmentData);
  };

  const handleSubmit = () => {
    if (existingAssessment?.id) {
      onSubmit(existingAssessment.id);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">Key Achievements</h3>
              <p className="text-slate-500 text-sm">List your most significant accomplishments during this review period.</p>
            </div>
            <div className="space-y-4">
              {assessmentData.achievements.map((achievement, index) => (
                <div key={index} className="flex gap-3">
                  <textarea
                    value={achievement}
                    onChange={(e) => updateAchievement(index, e.target.value)}
                    placeholder="Describe your achievement..."
                    className="field flex-1 resize-none"
                  />
                  {assessmentData.achievements.length > 1 && (
                    <button aria-label="Close"
                      onClick={() => removeAchievement(index)}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addAchievement}
                className="btn-link"
              >
                <Plus size={16} /> Add Achievement
              </button>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">KPI Evidence</h3>
              <p className="text-slate-500 text-sm">Attach supporting documents for your achievements — your manager uses these to validate your score.</p>
            </div>
            {!existingAssessment?.id ? (
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-6 text-center">
                <p className="text-sm text-amber-700 font-medium">
                  Save a draft first (button below) — evidence can be attached once your assessment exists.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-3">
                  {evidence.length === 0 ? (
                    <p className="text-sm text-slate-500">No evidence uploaded yet.</p>
                  ) : (
                    evidence.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between bg-slate-50 px-4 py-4 rounded-lg">
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText size={16} className="text-indigo-600 shrink-0" />
                          <span className="text-sm font-medium text-slate-700 truncate">{doc.name}</span>
                        </div>
                        <span className="text-xs text-slate-500 shrink-0">{humanize(doc.type)}</span>
                      </div>
                    ))
                  )}
                </div>
                <label className="flex items-center justify-center gap-2 py-4 border-2 border-dashed border-slate-200 rounded-lg text-indigo-600 font-medium text-sm cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/50 transition-all">
                  <Upload size={16} />
                  {uploadingEvidence ? 'Uploading…' : 'Upload Evidence'}
                  <input
                    type="file"
                    className="hidden"
                    disabled={uploadingEvidence}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file || !onUploadEvidence) return;
                      onUploadEvidence(file, file.name, 'KPI Evidence');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">Challenges Faced</h3>
              <p className="text-slate-500 text-sm">What obstacles did you encounter and how did you overcome them?</p>
            </div>
            <div className="space-y-4">
              {assessmentData.challenges.map((challenge, index) => (
                <div key={index} className="flex gap-3">
                  <textarea
                    value={challenge}
                    onChange={(e) => updateChallenge(index, e.target.value)}
                    placeholder="Describe a challenge..."
                    className="field flex-1 resize-none"
                  />
                  {assessmentData.challenges.length > 1 && (
                    <button aria-label="Close"
                      onClick={() => removeChallenge(index)}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addChallenge}
                className="btn-link"
              >
                <Plus size={16} /> Add Challenge
              </button>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">Goals Progress</h3>
              <p className="text-slate-500 text-sm">Review your active goals and document your progress this cycle.</p>
            </div>
            {assessmentData.goalsProgress.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center">
                <p className="text-sm text-slate-500">
                  You don't have any goals set yet — add some from the Objectives tab first, or skip this step.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {assessmentData.goalsProgress.map((gp: any, index: number) => (
                  <div key={gp.goalId || index} className="bg-slate-50 p-4 rounded-lg space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="font-semibold text-slate-900">{gp.title}</h4>
                      <span className="text-sm font-semibold text-indigo-600">{gp.progress}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={gp.progress}
                      onChange={(e) => updateGoalProgressEntry(index, 'progress', Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                    <textarea
                      value={gp.comment}
                      onChange={(e) => updateGoalProgressEntry(index, 'comment', e.target.value)}
                      placeholder="Any context on this goal's progress..."
                      className="field resize-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">Skill Self-Ratings</h3>
              <p className="text-slate-500 text-sm">Rate your skills and provide comments.</p>
            </div>
            <div className="space-y-4">
              {assessmentData.skillRatings.map((skill, index) => (
                <div key={index} className="bg-slate-50 p-4 rounded-lg">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-semibold text-slate-900">{skill.skill}</h4>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button aria-label="Rate" title="Rate"
                          key={rating}
                          onClick={() => updateSkillRating(index, 'rating', rating)}
                          className={`transition-all ${rating <= skill.rating ? 'text-amber-700' : 'text-slate-300'}`}
                        >
                          <Star size={20} fill={rating <= skill.rating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={skill.comment}
                    onChange={(e) => updateSkillRating(index, 'comment', e.target.value)}
                    placeholder="Add a comment about this skill..."
                    className="field resize-none"
                  />
                </div>
              ))}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">Overall Self-Assessment</h3>
              <p className="text-slate-500 text-sm">Provide your overall rating and comments.</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label mb-1 block">
                  Overall Rating
                </label>
                <select
                  value={assessmentData.selfRating}
                  onChange={(e) => setAssessmentData(prev => ({ ...prev, selfRating: e.target.value }))}
                  className="field"
                >
                  <option value="">Select rating...</option>
                  <option value="exceptional">Exceptional</option>
                  <option value="exceeds_expectations">Exceeds Expectations</option>
                  <option value="meets_expectations">Meets Expectations</option>
                  <option value="needs_improvement">Needs Improvement</option>
                </select>
              </div>
              <div>
                <label className="label mb-1 block">
                  Self-Comment
                </label>
                <textarea
                  value={assessmentData.selfComment}
                  onChange={(e) => setAssessmentData(prev => ({ ...prev, selfComment: e.target.value }))}
                  placeholder="Share your overall thoughts about your performance..."
                  className="field resize-none"
                />
              </div>
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">Development Goals</h3>
              <p className="text-slate-500 text-sm">Set your goals for the next review period.</p>
            </div>
            <div className="space-y-4">
              {assessmentData.developmentGoals.map((goal, index) => (
                <div key={index} className="bg-slate-50 p-4 rounded-lg space-y-3">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={goal.title}
                      onChange={(e) => updateDevelopmentGoal(index, 'title', e.target.value)}
                      placeholder="Goal title..."
                      className="field flex-1"
                    />
                    {assessmentData.developmentGoals.length > 1 && (
                      <button aria-label="Close"
                        onClick={() => removeDevelopmentGoal(index)}
                        className="btn btn-ghost btn-icon btn-sm"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={goal.category}
                      onChange={(e) => updateDevelopmentGoal(index, 'category', e.target.value)}
                      className="field w-auto"
                    >
                      <option value="Technical">Technical</option>
                      <option value="Leadership">Leadership</option>
                      <option value="Soft Skills">Soft Skills</option>
                      <option value="Certification">Certification</option>
                    </select>
                    <input
                      type="date"
                      value={goal.targetDate}
                      onChange={(e) => updateDevelopmentGoal(index, 'targetDate', e.target.value)}
                      className="field w-auto"
                    />
                  </div>
                </div>
              ))}
              <button
                onClick={addDevelopmentGoal}
                className="btn-link"
              >
                <Plus size={16} /> Add Development Goal
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-modal flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 scrim"
        />
        <motion.div
          initial={{ scale: 0.98, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.98, opacity: 0 }}
          className="relative bg-white w-full max-w-3xl rounded-xl shadow-xl overflow-hidden max-h-dialog flex flex-col"
        >
          <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
            <div>
              <h2 className="text-xl font-semibold mb-1">
                Self-Assessment: {cycleName}
              </h2>
              <p className="text-slate-500 text-sm">
                Step {currentStep + 1} of {steps.length}
              </p>
            </div>
            <button aria-label="Close"
              onClick={onClose}
              className="btn btn-ghost btn-icon btn-sm"
            >
              <X size={20} />
            </button>
          </div>

          {/* Progress Steps */}
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 shrink-0">
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className={`flex items-center gap-2 ${index < steps.length - 1 ? 'flex-1' : ''}`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                      index <= currentStep
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {index < currentStep ? <CheckCircle2 size={16} /> : step.icon}
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      index <= currentStep ? 'text-indigo-600' : 'text-slate-500'
                    }`}
                  >
                    {step.title}
                  </span>
                  {index < steps.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-4 ${
                        index < currentStep ? 'bg-indigo-600' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
            >
              {renderStep()}
            </motion.div>
          </div>

          {/* Footer */}
          <div className="p-6 bg-slate-50 border-t border-slate-200 shrink-0 flex justify-between items-center">
            <button
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
              className="btn btn-secondary"
            >
              <ChevronLeft size={16} /> Back
            </button>
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                className="btn btn-secondary"
              >
                <Save size={16} /> Save Draft
              </button>
              {currentStep === steps.length - 1 ? (
                <button
                  onClick={handleSubmit}
                  className="btn btn-primary"
                >
                  <Send size={16} /> Submit
                </button>
              ) : (
                <button
                  onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
                  className="btn btn-primary"
                >
                  Next <ChevronRight size={16} />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AssessmentWizard;
