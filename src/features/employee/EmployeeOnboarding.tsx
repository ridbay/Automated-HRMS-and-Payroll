import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Receipt,
  Landmark,
  FileText,
  Users2,
  CheckCircle2,
  Upload,
  ArrowRight,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCompleteOnboarding, useMyProfile, useUploadDocumentMutation } from "../../api/client";
import { usePopup } from "../../components/PopupProvider";
import Celebration from "../../components/Celebration";

const BANKS = ["Access Bank", "Ecobank", "Fidelity Bank", "First Bank", "FCMB", "GTBank", "Stanbic IBTC", "Standard Chartered", "Sterling Bank", "UBA", "Union Bank", "Wema Bank", "Zenith Bank"];
const PFAS = ["ARM Pension", "Leadway Pensure", "Premium Pension", "Stanbic IBTC Pension"];
const FIELDS = ["tin", "pfa", "pensionId", "bankName", "accountNumber", "accountName"];
const REQUIRED_DOCUMENTS = ["Resume / CV", "National ID / Passport"];
const MAX_UPLOAD_MB = 9; // the API rejects uploads over 10 MB in total

const EmployeeOnboarding: React.FC = () => {
  const { user, logout, updateUser } = useAuth();
  const { data: me } = useMyProfile();
  const completeOnboarding = useCompleteOnboarding();
  const uploadDocument = useUploadDocumentMutation();
  const { alert: popupAlert } = usePopup();

  const [step, setStep] = useState(1);
  const [celebrating, setCelebrating] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  // Only what the person has typed. Everything else falls back to what HR already entered.
  const [edits, setFormData] = useState<any>({});
  const [contact, setContact] = useState({ name: "", relationship: "Spouse", phone: "", email: "" });
  const formData = {
    tin: "", pfa: "", pensionId: "", bankName: "", accountNumber: "", accountName: "",
    ...Object.fromEntries(FIELDS.map((f) => [f, me?.[f] ?? ""])),
    ...edits,
  };

  const uploaded = new Set((me?.employeeDocuments ?? []).map((d: any) => d.name));

  const handleUpload = (name: string, file?: File) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      popupAlert(`That file is too large. The limit is ${MAX_UPLOAD_MB} MB.`);
      return;
    }
    const body = new FormData();
    body.append("file", file);
    body.append("name", name);
    body.append("type", file.type.includes("pdf") ? "PDF" : "Image");
    setUploading(name);
    uploadDocument.mutate(body, {
      onError: (err: Error) => { popupAlert(err.message); },
      onSettled: () => setUploading(null),
    });
  };

  const handleSave = () => {
    if (!formData.bankName || !formData.accountNumber) {
      popupAlert("Please provide your Bank Name and Account Number to proceed.");
      return;
    }
    const missing = REQUIRED_DOCUMENTS.filter((d) => !uploaded.has(d));
    if (missing.length > 0) {
      popupAlert(`Please upload: ${missing.join(", ")}.`);
      return;
    }

    completeOnboarding.mutate(
      { ...formData, emergencyContact: contact },
      {
        onSuccess: () => {
          setCelebrating(true);
          popupAlert("Welcome aboard! Your profile is complete.");
          // Patches the current session. `status` is what moves App.tsx on to the portal.
          setTimeout(() => updateUser({ status: "active" }), 3000);
        },
        onError: (err: Error) => {
          popupAlert(err.message);
        },
      }
    );
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Receipt size={20} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">1. Tax & Statutory</h3>
            </div>
            <p className="text-slate-500 font-medium">Please provide your statutory details for payroll processing.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="label">Tax ID Number (TIN)</label>
                <input
                  type="text"
                  value={formData.tin}
                  onChange={(e) => setFormData({ ...edits, tin: e.target.value })}
                  placeholder="TIN-XXXXXX"
                  className="field"
                />
              </div>
              <div className="space-y-2">
                <label className="label">Pension Fund Admin (PFA)</label>
                <select
                  value={formData.pfa}
                  onChange={(e) => setFormData({ ...edits, pfa: e.target.value })}
                  className="field"
                >
                  <option value="">Select PFA...</option>
                  {formData.pfa && !PFAS.includes(formData.pfa) && <option>{formData.pfa}</option>}
                  {PFAS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">Pension ID (RSA PIN)</label>
                <input
                  type="text"
                  value={formData.pensionId}
                  onChange={(e) => setFormData({ ...edits, pensionId: e.target.value })}
                  placeholder="PEN-XXXXXX"
                  className="field"
                />
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Landmark size={20} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">2. Bank Details</h3>
            </div>
            <p className="text-slate-500 font-medium">Where should we send your salary?</p>
            <div className="max-w-md">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="label">Bank Name <span className="text-rose-600">*</span></label>
                  <select
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...edits, bankName: e.target.value })}
                    className="field"
                  >
                    <option value="">Select Bank...</option>
                    {formData.bankName && !BANKS.includes(formData.bankName) && <option>{formData.bankName}</option>}
                    {BANKS.map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="label">Account Number <span className="text-rose-600">*</span></label>
                  <input
                    type="text"
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...edits, accountNumber: e.target.value })}
                    placeholder="10 digits"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">Account Name</label>
                  <input
                    type="text"
                    value={formData.accountName}
                    onChange={(e) => setFormData({ ...edits, accountName: e.target.value })}
                    placeholder="Full name on account"
                    className="field"
                  />
                </div>
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <FileText size={20} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">3. Document Upload</h3>
            </div>
            <p className="text-slate-500 font-medium">Upload your supporting documents.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {REQUIRED_DOCUMENTS.map((name) => {
                const done = uploaded.has(name);
                return (
                  <label
                    key={name}
                    className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-6 transition-colors focus-within:border-indigo-600 hover:border-indigo-400"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{name}</span>
                      <span className="block text-xs text-slate-500">
                        {uploading === name ? "Uploading…" : done ? "Uploaded. Choose again to add another." : "Required. PDF, JPG or PNG."}
                      </span>
                    </span>
                    {done ? <CheckCircle2 size={20} className="text-emerald-700" /> : <Upload size={20} className="text-slate-500" />}
                    <input
                      type="file"
                      aria-label={name}
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={uploading !== null}
                      className="sr-only"
                      onChange={(e) => {
                        handleUpload(name, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                );
              })}
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Users2 size={20} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">4. Emergency Contacts</h3>
              </div>
            </div>
            <p className="text-slate-500 font-medium">Who should we contact in an emergency?</p>
            <div className="space-y-6">
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-2 h-full bg-indigo-600" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="label">Full Name</label>
                    <input
                      type="text"
                      value={contact.name}
                      onChange={(e) => setContact({ ...contact, name: e.target.value })}
                      className="field"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="label">Relationship</label>
                    <select
                      value={contact.relationship}
                      onChange={(e) => setContact({ ...contact, relationship: e.target.value })}
                      className="field"
                    >
                      <option>Spouse</option>
                      <option>Parent</option>
                      <option>Sibling</option>
                      <option>Friend</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="label">Phone Number</label>
                    <input
                      type="tel"
                      value={contact.phone}
                      onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                      className="field"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="label">Email Address</label>
                    <input
                      type="email"
                      value={contact.email}
                      onChange={(e) => setContact({ ...contact, email: e.target.value })}
                      className="field"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 relative">
      <Celebration active={celebrating} />
      
      {/* Absolute Header */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10">
        <div className="w-12 h-12 bg-indigo-600 rounded-lg flex items-center justify-center">
           <div className="w-6 h-6 border-4 border-white rounded-full border-t-transparent animate-spin" />
        </div>
        <button 
          onClick={logout}
          className="btn btn-secondary"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl bg-white rounded-xl shadow-xl overflow-hidden flex flex-col"
      >
        <div className="bg-white border-b border-slate-200 p-6 shrink-0 text-slate-900">
          <h1 className="text-2xl font-semibold mb-2">Welcome to ZenHR, {user?.name?.split(' ')[0]}!</h1>
          <p className="text-slate-500 font-medium text-base">Let's get your profile set up so you can access your portal.</p>
          <div className="mt-6 flex gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className={`h-1.5 transition-all duration-500 rounded-full ${step >= s ? "w-10 bg-indigo-500" : "w-2 bg-slate-50"}`} />
            ))}
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto max-h-panel">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              {renderStep()}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
          <button
            onClick={() => setStep(Math.max(1, step - 1))}
            className={`px-6 py-4 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs transition-all ${step === 1 ? "opacity-30 pointer-events-none" : "hover:bg-slate-100"}`}
          >
            Go Back
          </button>
          <button
            onClick={() => {
              if (step < 4) setStep(step + 1);
              else handleSave();
            }}
            disabled={completeOnboarding.isPending || celebrating}
            className="btn btn-primary"
          >
            {step === 4 ? "Complete Profile" : "Continue"} <ArrowRight size={16} />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default EmployeeOnboarding;
