import React, { useState, useEffect } from 'react';
import { useSurveyDetails, useSubmitSurvey } from '../../api/survey.client';
import { X, Loader2 } from 'lucide-react';
import Celebration from '../../components/Celebration';

interface TakeSurveyModalProps {
  isOpen: boolean;
  onClose: () => void;
  surveyId: string | null;
}

export const TakeSurveyModal: React.FC<TakeSurveyModalProps> = ({ isOpen, onClose, surveyId }) => {
  const { data: survey, isLoading } = useSurveyDetails(surveyId || '');
  const submitSurvey = useSubmitSurvey();
  
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAnswers({});
      setShowCelebration(false);
    }
  }, [isOpen, surveyId]);

  if (!isOpen || !surveyId) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Format answers
    const formattedAnswers = Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      answer
    }));

    submitSurvey.mutate(
      { surveyId, answers: formattedAnswers },
      {
        onSuccess: () => {
          setShowCelebration(true);
          setTimeout(() => {
            onClose();
          }, 2500);
        }
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4">
      {showCelebration && <Celebration active={true} />}
      
      <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute right-6 top-6 text-slate-500 hover:text-slate-600"
        >
          <X size={20} />
        </button>

        {isLoading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="animate-spin text-indigo-600" size={24} />
          </div>
        ) : survey ? (
          <>
            <div className="mb-6 pr-12">
              <span className="px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-medium rounded-lg mb-4 inline-block">
                {survey.type === 'eNPS' ? 'eNPS Survey' : 'Pulse Check'}
              </span>
              <h2 className="text-xl font-semibold text-slate-900 mb-2">{survey.title}</h2>
              {survey.description && (
                <p className="text-slate-500 font-medium">{survey.description}</p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {survey.questions?.map((q: any, idx: number) => (
                <div key={q.id} className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900 mb-4">
                    <span className="text-indigo-600 mr-2">{idx + 1}.</span> 
                    {q.question}
                  </h3>

                  {q.type === 'rating' ? (
                    <div className="flex justify-between items-center max-w-md mx-auto mt-6">
                      <span className="text-xs font-medium text-slate-500">Strongly Disagree</span>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((val) => (
                          <button
                            type="button"
                            key={val}
                            onClick={() => setAnswers({ ...answers, [q.id]: val.toString() })}
                            className={`w-12 h-12 rounded-full font-semibold text-base transition-all ${
                              answers[q.id] === val.toString()
                                ? 'bg-indigo-600 text-white scale-110'
                                : 'bg-white border-2 border-slate-200 text-slate-500 hover:border-indigo-400 hover:text-indigo-600'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-medium text-slate-500">Strongly Agree</span>
                    </div>
                  ) : (
                    <textarea
                      required
                      className="field"
                      rows={3}
                      placeholder="Type your answer here..."
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    />
                  )}
                </div>
              ))}

              <button
                type="submit"
                disabled={submitSurvey.isPending || Object.keys(answers).length !== (survey.questions?.length || 0)}
                className="btn btn-primary w-full"
              >
                {submitSurvey.isPending ? 'Submitting...' : 'Submit Answers Anonymously'}
              </button>
            </form>
          </>
        ) : (
          <div className="py-12 text-center text-slate-500 font-semibold">
            Survey not found.
          </div>
        )}
      </div>
    </div>
  );
};
