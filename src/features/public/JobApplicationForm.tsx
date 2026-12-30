import React, { useState } from "react";
import { X, Upload, CheckCircle2, Loader2 } from "lucide-react";
import { JobRequisition } from "../../types/index";
import { useSubmitPublicApplication } from "../../api/client";

interface Props {
  companyIdentifier: string;
  position: JobRequisition;
  onClose: () => void;
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  location: "",
  currentTitle: "",
  currentEmployer: "",
  experienceYears: "",
  education: "",
  linkedinUrl: "",
  portfolioUrl: "",
  coverLetter: "",
};

const JobApplicationForm: React.FC<Props> = ({ companyIdentifier, position, onClose }) => {
  const [form, setForm] = useState(emptyForm);
  const [resume, setResume] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submit = useSubmitPublicApplication();

  const handleChange = (field: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const input = (field: keyof typeof emptyForm, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1">
      <label htmlFor={`apply-${field}`} className="label">{label}</label>
      <input id={`apply-${field}`} value={form[field]} onChange={handleChange(field)} className="field" {...props} />
    </div>
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email are required.");
      return;
    }
    setError(null);

    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => v && formData.append(k, String(v)));
    if (resume) formData.append("resume", resume);

    submit.mutate(
      { companyIdentifier, requisitionId: position.id, formData },
      { onError: (err: any) => setError(err.message || "Failed to submit your application.") }
    );
  };

  if (submit.isSuccess) {
    return (
      <div className="fixed inset-0 z-toast flex items-center justify-center scrim p-6">
        <div className="bg-white rounded-xl p-6 max-w-md w-full text-center shadow-xl">
          <CheckCircle2 size={24} className="mx-auto text-emerald-600 mb-4" />
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Application Received</h2>
          <p className="text-slate-500 font-medium mb-6">
            Thanks for applying to {position.title}. We'll be in touch if there's a match.
          </p>
          <button
            onClick={onClose}
            className="btn btn-primary"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="scrim fixed inset-0 z-toast flex items-center justify-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-label={`Apply for ${position.title}`} className="flex h-full w-full max-w-2xl flex-col bg-white shadow-xl sm:h-auto sm:max-h-dialog sm:rounded-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-4 sm:p-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Apply for {position.title}</h2>
            <p className="text-sm text-slate-500">{position.department} · {position.location}</p>
          </div>
          <button aria-label="Close" onClick={onClose} className="btn btn-ghost btn-icon btn-sm">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-8 overflow-y-auto p-4 sm:p-6">
          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>
          )}

          <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-base font-semibold text-slate-900">About you</legend>
            {input("name", "Full name *", { required: true, autoComplete: "name" })}
            {input("email", "Email *", { required: true, type: "email", autoComplete: "email" })}
            {input("phone", "Phone", { type: "tel", autoComplete: "tel" })}
            {input("location", "Location")}
          </fieldset>

          <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-base font-semibold text-slate-900">Experience</legend>
            {input("currentTitle", "Current title", { autoComplete: "organization-title" })}
            {input("currentEmployer", "Current employer", { autoComplete: "organization" })}
            {input("experienceYears", "Years of experience", { type: "number", min: "0" })}
            {input("education", "Education")}
          </fieldset>

          <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <legend className="mb-3 font-display text-base font-semibold text-slate-900">Your work</legend>
            {input("linkedinUrl", "LinkedIn URL")}
            {input("portfolioUrl", "Portfolio / GitHub URL")}
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="apply-coverLetter" className="label">Cover letter (optional)</label>
              <textarea
                id="apply-coverLetter"
                value={form.coverLetter}
                onChange={handleChange("coverLetter")}
                rows={4}
                className="field"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 transition-colors focus-within:border-indigo-600 hover:border-indigo-400 hover:bg-indigo-50/40 sm:col-span-2">
              {resume ? <CheckCircle2 size={20} className="text-emerald-600" /> : <Upload size={20} className="text-slate-500" />}
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">
                {resume ? resume.name : "Attach resume (PDF, optional)"}
              </span>
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="sr-only"
                onChange={(e) => setResume(e.target.files?.[0] || null)}
              />
            </label>
          </fieldset>
          </div>

          <div className="border-t border-slate-200 p-4 sm:px-6">
          <button
            type="submit"
            disabled={submit.isPending}
            className="btn btn-primary w-full"
          >
            {submit.isPending ? <Loader2 size={16} className="animate-spin" /> : null}
            {submit.isPending ? "Submitting…" : "Submit Application"}
          </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default JobApplicationForm;
