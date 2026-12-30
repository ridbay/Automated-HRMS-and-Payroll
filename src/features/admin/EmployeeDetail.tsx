import { humanize } from '../../utils/humanize';
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  Download,
  Trash2,
  User,
  Briefcase,
  Clock,
  FileText,
  Wallet,
  Heart,
  BookOpen,
  AlertCircle,
  History,
  CheckCircle2,
  MapPin,
  Phone,
  Calendar,
  TrendingUp,
  Star,
  Plus,
  ShieldAlert,
  Shield,
  Umbrella,
  Box,
  Edit2,
  Save,
  X,
  XCircle,
  KeyRound,
} from "lucide-react";
import { getDocumentDownloadUrl, downloadAuthenticatedBlob, useEmployeeLeaveBalances, useUpdateLeaveBalances, useEmployeeProfile, useEmployeeDirectReports, useAddAdminEmergencyContact, useDeleteAdminEmergencyContact, useUploadEmployeeDocument, useDeleteEmployeeDocument, useUpdateAdminEmployee, useEmployeeAssessments, useCreateAssessment, useEmployeePayslips, useEmployeeBenefits, useUpdateEmployeeBenefits, useEmployeeTrainings, useAddEmployeeTraining, useEmployeeLeaveRequests, useEmployeeAuditLogs, useEmployeeAssets, useAddEmployeeAsset, useDeleteEmployeeAsset, useReviewCycles, useResetTemporaryPassword, useAdminAttendance } from "../../api/client";
import { usePopup } from "../../components/PopupProvider";
import { Employee } from "../../types/index";
import {
  Skeleton,
  CardSkeleton,
  ListSkeleton,
  ChartSkeleton,
} from "../../components/Skeleton";
import { Avatar, StatusBadge } from "../../components/ui";

interface Props {
  employee: Employee;
  onBack: () => void;
}

const EmployeeDetail: React.FC<Props> = ({ employee: initialEmployee, onBack }) => {
  const { data: profile, isLoading: isProfileLoading } = useEmployeeProfile(initialEmployee.id);
  const { data: directReports } = useEmployeeDirectReports(initialEmployee.id);
  
  const addContactMutation = useAddAdminEmergencyContact();
  const deleteContactMutation = useDeleteAdminEmergencyContact();
  const uploadDocMutation = useUploadEmployeeDocument();
  const deleteDocMutation = useDeleteEmployeeDocument();
  const updateEmployeeMutation = useUpdateAdminEmployee();
  const resetTemporaryPasswordMutation = useResetTemporaryPassword();
  const [resetPassword, setResetPassword] = useState<string | null>(null);
  
  const { data: leaveBalancesData } = useEmployeeLeaveBalances(initialEmployee.id);
  const updateLeaveBalancesMutation = useUpdateLeaveBalances();
  
  const { data: assessmentsData } = useEmployeeAssessments(initialEmployee.id);
  const createAssessmentMutation = useCreateAssessment();
  const { data: reviewCyclesData } = useReviewCycles();
  const reviewCycles = reviewCyclesData?.cycles || [];
  const ratingScale = reviewCyclesData?.ratingScale || [];
  const activePerformanceCycle = reviewCycles.find((c: any) => c.status === "active");
  const [showLogReviewModal, setShowLogReviewModal] = useState(false);
  const emptyLogReviewForm = { cycleName: "", managerRating: "", managerComment: "" };
  const [logReviewForm, setLogReviewForm] = useState(emptyLogReviewForm);
  
  const { data: payslipsData } = useEmployeePayslips(initialEmployee.id);
  
  const { data: benefitsData } = useEmployeeBenefits(initialEmployee.id);
  const updateBenefitsMutation = useUpdateEmployeeBenefits();

  const { data: trainingsData } = useEmployeeTrainings(initialEmployee.id);
  const addTrainingMutation = useAddEmployeeTraining();

  const { data: leaveRequestsData } = useEmployeeLeaveRequests(initialEmployee.id);
  const { data: auditLogsData } = useEmployeeAuditLogs(initialEmployee.id);
  const { data: attendanceRecords = [] } = useAdminAttendance({ employeeId: initialEmployee.id });

  const { alert, confirm, prompt } = usePopup();

  const employee = profile || initialEmployee;
  const [activeTab, setActiveTab] = useState("personal");
  const [privateNotes, setPrivateNotes] = useState(employee.privateNotes || "");

  const { data: assetsData } = useEmployeeAssets(employee.id);
  const addAssetMutation = useAddEmployeeAsset();
  const deleteAssetMutation = useDeleteEmployeeAsset();
  const [isLoading, setIsLoading] = useState(false);

  // Simulated loading effect when switching tabs
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 600);
    return () => clearTimeout(timer);
  }, [activeTab]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
    }).format(val);

  // Profile Completion Logic
  const fullName = [employee.name, employee.lastName].filter(Boolean).join(" ");

  const handleResetTemporaryPassword = async () => {
    const confirmed = await confirm(
      employee.isPasswordChanged
        ? `${employee.name} already has an active password. Resetting will invalidate it and force them to sign in with a new temporary one — continue?`
        : `Generate a new temporary password for ${employee.name}? The old one (if not yet used) will stop working.`
    );
    if (!confirmed) return;

    try {
      const result = await resetTemporaryPasswordMutation.mutateAsync(employee.id);
      setResetPassword(result.temporaryPassword);
    } catch (err: any) {
      await alert(err.message || "Failed to reset temporary password.");
    }
  };

  const tabs = [
    { id: "personal", label: "Personal", icon: <User size={16} /> },
    { id: "employment", label: "Employment", icon: <Briefcase size={16} /> },
    { id: "attendance", label: "Time", icon: <Clock size={16} /> },
    { id: "leave", label: "Leave", icon: <Calendar size={16} /> },
    { id: "performance", label: "Performance", icon: <TrendingUp size={16} /> },
    { id: "payroll", label: "Payroll", icon: <Wallet size={16} /> },
    { id: "benefits", label: "Benefits", icon: <Heart size={16} /> },
    { id: "training", label: "Training", icon: <BookOpen size={16} /> },
    { id: "documents", label: "Documents", icon: <FileText size={16} /> },
    { id: "disciplinary", label: "Notes", icon: <AlertCircle size={16} /> },
    { id: "assets", label: "Assets", icon: <Box size={16} /> },
    { id: "activity", label: "Audit", icon: <History size={16} /> },
  ];

  return (
    <div className="space-y-6 pb-12">
      <button
        onClick={onBack}
        className="btn-link"
      >
        <ChevronLeft size={16} /> All employees
      </button>

      {/* Profile Header */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={fullName} src={employee.avatar} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold text-slate-900">{fullName}</h1>
              <StatusBadge status={employee.status} />
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {[humanize(employee.role), employee.department].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <button
          onClick={handleResetTemporaryPassword}
          disabled={resetTemporaryPasswordMutation.isPending}
          title="Reset Temporary Password"
          className="btn btn-secondary"
        >
          <KeyRound size={16} /> Reset password
        </button>
      </header>

      <section className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </section>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="min-h-[500px]"
        >
          {isLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <CardSkeleton height="h-64" />
                <div className="grid grid-cols-2 gap-6">
                  <CardSkeleton height="h-48" />
                  <CardSkeleton height="h-48" />
                </div>
              </div>
              <CardSkeleton height="h-[500px]" />
            </div>
          ) : (
            <>
              {activeTab === "compensation" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    <section className="card p-6 relative group text-slate-900">
                      <p className="text-xs font-medium text-indigo-600 mb-4">
                        Annual Remuneration
                      </p>
                      <h2 className="text-3xl font-semibold tabular-nums mb-6">
                        {formatCurrency(employee.salary * 12)}
                      </h2>
                      <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-6">
                        <div>
                          <p className="text-xs font-medium text-slate-500 mb-2">
                            Monthly Gross
                          </p>
                          <p className="text-xl font-semibold">
                            {formatCurrency(employee.salary)}
                          </p>
                        </div>
                        
                      </div>
                    </section>

                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-xl border border-slate-200">
                        <h4 className="text-sm font-semibold text-slate-500 mb-6">
                          Payroll Method
                        </h4>
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                            <Wallet size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {employee.payoutMethod || "Automated Wallet"}
                            </p>
                            <p className="text-xs font-medium text-slate-500">
                              {employee.bankName || "Instant Disbursal"}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-white p-6 rounded-xl border border-slate-200">
                        <h4 className="text-sm font-semibold text-slate-500 mb-6">
                          Tax Compliance
                        </h4>
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-emerald-50 text-emerald-700 rounded-lg flex items-center justify-center">
                            <Shield size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {employee.tin
                                ? "LIRS Verified"
                                : "Pending Verification"}
                            </p>
                            <p className="text-xs font-medium text-slate-500">
                              {employee.tin ? "TIN Registered" : "TIN Required"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <CardSkeleton height="h-[300px]">
                      <h4 className="text-sm font-semibold text-slate-500 mb-6">
                        Allowances
                      </h4>
                      <div className="space-y-4">
                        {["Housing", "Transport", "Utilities"].map((a) => (
                          <div
                            key={a}
                            className="flex justify-between items-center text-sm font-medium border-b border-slate-200 pb-3"
                          >
                            <span className="text-slate-500">{a}</span>
                            <span className="text-slate-900">15%</span>
                          </div>
                        ))}
                      </div>
                    </CardSkeleton>
                  </div>
                </div>
              )}

              {activeTab === "personal" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    <section className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
                      <h3 className="text-base font-semibold text-slate-900 text-slate-500">
                        Identity Details
                      </h3>
                      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                        {[
                          {
                            l: "Full Legal Name",
                            v: `${employee.name} ${employee.lastName}`,
                          },
                          {
                            l: "Birth Date",
                            v: employee.dob || "Not Provided",
                          },
                          { l: "Personal Email", v: employee.email },
                          {
                            l: "Phone Number",
                            v: employee.phone || "Not Provided",
                          },
                          {
                            l: "Nationality",
                            v: employee.nationality || "Not Provided",
                          },
                          {
                            l: "Marital Status",
                            v: employee.maritalStatus || "Not Provided",
                          },
                        ].map((item, i) => (
                          <div
                            key={i}
                            className="min-w-0"
                          >
                            <p className="text-xs font-medium text-slate-500 mb-1">
                              {item.l}
                            </p>
                            <p className="text-sm font-medium text-slate-900">
                              {item.v}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                      <h3 className="text-base font-semibold text-slate-900 mb-6">
                        Home Address
                      </h3>
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-2">
                          Address
                        </p>
                        <div className="flex items-start gap-4 p-6 bg-slate-50 rounded-xl">
                          <MapPin className="text-indigo-600 mt-1" size={20} />
                          <p className="text-sm font-medium text-slate-700">
                            {employee.location || "No address provided"}
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>

                  <div className="space-y-6">
                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                      <h3 className="text-base font-semibold text-slate-900 mb-6">
                        Emergency Contacts
                      </h3>
                      <div className="space-y-4">
                        {(employee.emergencyContacts || []).length > 0 ? (
                          employee.emergencyContacts?.map((contact: any, i: number) => (
                            <div
                              key={i}
                              className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center group"
                            >
                              <div>
                                <p className="text-xs font-semibold text-slate-900">
                                  {contact.name}
                                </p>
                                <p className="text-xs font-medium text-slate-500">
                                  {contact.relationship} • {contact.phone}
                                </p>
                              </div>
                              <button
                                onClick={async () => {
                                  if (await confirm("Delete this contact?")) {
                                    deleteContactMutation.mutate({
                                      employeeId: employee.id, contactId: contact.id });
                                  }
                                }}
                                className="btn btn-ghost btn-icon btn-sm opacity-0 group-hover:opacity-100"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="p-6 border-2 border-dashed border-slate-200 rounded-lg text-center text-slate-500 font-medium text-xs">
                            No contacts added
                          </div>
                        )}
                        <button 
                          onClick={async () => {
                            const name = await prompt("Contact Name:");
                            if (!name) return;
                            const phone = await prompt("Contact Phone:");
                            if (!phone) return;
                            const relationship = await prompt("Relationship:");
                            if (!relationship) return;
                            addContactMutation.mutate({
                              employeeId: employee.id,
                              data: { name, phone, relationship: relationship || "Family", isPrimary: employee.emergencyContacts?.length === 0 }
                            });
                          }}
                          className="btn btn-secondary w-full"
                          disabled={addContactMutation.isPending}
                        >
                          {addContactMutation.isPending ? "Adding..." : "+ Add New Contact"}
                        </button>
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {activeTab === "performance" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                        <TrendingUp className="text-indigo-600" /> Performance Reviews
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-1">Manage employee assessments and ratings</p>
                    </div>
                    <button
                      onClick={() => {
                        setLogReviewForm({ ...emptyLogReviewForm, cycleName: activePerformanceCycle?.name || "" });
                        setShowLogReviewModal(true);
                      }}
                      className="btn btn-primary"
                    >
                      + Log Review
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-6">
                    {(!assessmentsData || assessmentsData.length === 0) ? (
                      <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                        <Star className="mx-auto text-slate-400 mb-4" size={24} />
                        <p className="text-slate-500 font-medium">No performance reviews logged yet.</p>
                      </div>
                    ) : (
                      assessmentsData.map((a: any, i: number) => (
                        <div key={i} className="bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden group">
                          <div className="flex justify-between items-start mb-6">
                            <div>
                              <p className="text-xs font-medium text-indigo-600 mb-1">{a.cycleName}</p>
                              <h4 className="text-base font-semibold text-slate-900">{a.managerRating}</h4>
                            </div>
                            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-medium rounded-lg border border-emerald-100">
                              {humanize(a.status)}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-600 mb-6 bg-slate-50 p-4 rounded-lg">{a.managerComment}</p>
                          <div className="flex justify-between items-center text-xs font-medium text-slate-500">
                            <span>Reviewed on {new Date(a.reviewedAt || a.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <AnimatePresence>
                {showLogReviewModal && (
                  <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowLogReviewModal(false)}
                      className="absolute inset-0 bg-slate-900/40"
                    />
                    <motion.div
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.9, opacity: 0 }}
                      className="relative bg-white w-full max-w-lg rounded-xl shadow-xl overflow-hidden"
                    >
                      <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start text-slate-900">
                        <div>
                          <h2 className="text-xl font-semibold mb-1">Log Performance Review</h2>
                          <p className="text-indigo-600 text-sm font-medium">
                            {employee.name} {employee.lastName}
                          </p>
                        </div>
                        <button onClick={() => setShowLogReviewModal(false)} className="btn btn-ghost btn-icon btn-sm">
                          <X size={20} />
                        </button>
                      </div>
                      <div className="p-6 space-y-6">
                        <div className="space-y-2">
                          <label className="label">Cycle</label>
                          {reviewCycles.length > 0 ? (
                            <select
                              value={logReviewForm.cycleName}
                              onChange={(e) => setLogReviewForm({ ...logReviewForm, cycleName: e.target.value })}
                              className="field"
                            >
                              <option value="">Select a cycle…</option>
                              {reviewCycles.map((c: any) => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={logReviewForm.cycleName}
                              onChange={(e) => setLogReviewForm({ ...logReviewForm, cycleName: e.target.value })}
                              placeholder="e.g. H1 2026"
                              className="field"
                            />
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="label">Rating</label>
                          <select
                            value={logReviewForm.managerRating}
                            onChange={(e) => setLogReviewForm({ ...logReviewForm, managerRating: e.target.value })}
                            className="field"
                          >
                            <option value="">Select rating…</option>
                            {ratingScale.map((r) => (
                              <option key={r.value} value={r.value}>{r.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="label">Comment</label>
                          <textarea
                            rows={4}
                            value={logReviewForm.managerComment}
                            onChange={(e) => setLogReviewForm({ ...logReviewForm, managerComment: e.target.value })}
                            className="field resize-none"
                          />
                        </div>
                      </div>
                      <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
                        <button onClick={() => setShowLogReviewModal(false)} className="btn btn-secondary">
                          Cancel
                        </button>
                        <button
                          disabled={!logReviewForm.cycleName.trim() || !logReviewForm.managerRating || createAssessmentMutation.isPending}
                          onClick={() => {
                            createAssessmentMutation.mutate(
                              { employeeId: employee.id, data: logReviewForm },
                              { onSuccess: () => setShowLogReviewModal(false) }
                            );
                          }}
                          className="btn btn-primary"
                        >
                          {createAssessmentMutation.isPending ? "Logging…" : "Log Review"}
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {activeTab === "documents" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-base font-semibold text-slate-900">
                      Digital Document Vault
                    </h3>
                    <div className="relative">
                      <input 
                        type="file" 
                        id="document-upload" 
                        className="hidden" 
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const name = await prompt("Document Name (e.g. ID Card, Resume):", file.name);
                          if (!name) return;
                          const type = await prompt("Document Type (e.g. Identity, Tax, Contract):", "Identity");
                          if (!type) return;
                          uploadDocMutation.mutate({ employeeId: employee.id, file, name, type });
                        }}
                      />
                      <label 
                        htmlFor="document-upload"
                        className="px-6 py-3 bg-indigo-50 text-indigo-600 rounded-lg font-medium text-xs hover:bg-indigo-100 transition-all cursor-pointer flex items-center gap-2"
                      >
                        {uploadDocMutation.isPending ? "Uploading..." : "+ Upload Document"}
                      </label>
                    </div>
                  </div>
                  {employee?.employeeDocuments?.length === 0 ||
                  !employee?.employeeDocuments ? (
                    <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200">
                      <FileText
                        className="mx-auto text-slate-400 mb-4"
                        size={24}
                      />
                      <p className="text-slate-500 font-medium">
                        No documents uploaded yet.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {employee?.employeeDocuments?.map((doc: any) => (
                        <div
                          key={doc.id}
                          className="p-6 bg-slate-50 rounded-xl border border-slate-200 hover:border-indigo-200 hover:bg-white transition-all group relative overflow-hidden"
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div className="p-3 bg-white rounded-lg text-indigo-600">
                              <FileText size={20} />
                            </div>
                            <span
                              className={`px-2 py-1 rounded-lg text-xs font-medium bg-slate-200 text-slate-500`}
                            >
                              {humanize(doc.status)}
                            </span>
                          </div>
                          <h4 className="font-semibold text-slate-900 mb-1">
                            {doc.name}
                          </h4>
                          <p className="text-xs font-medium text-slate-500">
                            {humanize(doc.type)} •{" "}
                            {new Date(doc.createdAt).toLocaleDateString()}
                          </p>
                          <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                            <button
                              onClick={async () => {
                                if (await confirm("Delete this document?")) {
                                  deleteDocMutation.mutate({ employeeId: employee.id, documentId: doc.id });
                                }
                              }}
                              className="btn btn-danger-quiet btn-icon"
                            >
                              <Trash2 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadAuthenticatedBlob(
                                getDocumentDownloadUrl(
                                  doc.id,
                                  employee.companyId,
                                  employee.id,
                                ),
                                doc.name || 'document'
                              )}
                              className="btn btn-primary btn-icon"
                              title="Download document"
                            >
                              <Download size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "employment" && (
                <div className="space-y-6">
                  <section className="bg-white p-6 rounded-xl border border-slate-200">
                    <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                      <Briefcase className="text-indigo-600" /> Career Timeline
                    </h3>
                    <div className="space-y-6 relative pl-6 border-l-2 border-slate-200">
                      <div className="relative">
                        <div className="absolute -left-[41px] w-5 h-5 bg-indigo-600 rounded-full border-4 border-white"></div>
                        <h4 className="text-base font-semibold text-slate-900">
                          {humanize(employee.role) || "Employee"}
                        </h4>
                        <p className="text-xs font-medium text-slate-500 mb-2">
                          {employee.hireDate ? new Date(employee.hireDate).toLocaleDateString() : 'Date Unknown'} - Present
                        </p>
                        <p className="text-sm font-medium text-slate-600 max-w-xl">
                          Current position at the company.
                        </p>
                      </div>
                    </div>
                  </section>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="bg-white p-6 rounded-xl border border-slate-200">
                      <div className="flex justify-between items-center mb-6">
                        <h4 className="text-sm font-semibold text-slate-500">
                          Contract Status
                        </h4>
                        <button
                          onClick={async () => {
                            const employmentType = await prompt("Employment Type (e.g. Permanent, Contract):", employee.employmentType || "");
                            if (employmentType === null) return;
                            const status = await prompt("Status (e.g. Active, Terminated, On Leave):", employee.status || "");
                            if (status === null) return;
                            const probationEnd = await prompt("Probation End Date (YYYY-MM-DD):", employee.probationEnd || "");
                            if (probationEnd === null) return;
                            
                            // useUpdateAdminEmployee is available? wait, I need to make sure useUpdateAdminEmployee is imported and initialized.
                            // I will initialize it at the top of the component.
                            updateEmployeeMutation.mutate({ id: employee.id, data: { employmentType, status, probationEnd: probationEnd || null } });
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="flex items-center gap-4 mb-6">
                        <div className="p-3 bg-emerald-50 text-emerald-700 rounded-lg">
                          <CheckCircle2 size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {employee.employmentType || "Permanent"}
                          </p>
                          <p className="text-xs text-slate-500 font-medium">
                            {humanize(employee.status) || "Active"}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-xs font-medium border-b border-slate-200 pb-2">
                          <span className="text-slate-500">Notice Period</span>
                          <span className="text-slate-900">Standard</span>
                        </div>
                        <div className="flex justify-between text-xs font-medium border-b border-slate-200 pb-2">
                          <span className="text-slate-500">Probation Ends</span>
                          <span className="text-slate-900">{employee.probationEnd ? new Date(employee.probationEnd).toLocaleDateString() : "N/A"}</span>
                        </div>
                      </div>
                    </section>
                    <section className="bg-slate-50 p-6 rounded-xl border border-slate-200 flex flex-col justify-center items-center text-center">
                      <h4 className="text-sm font-semibold text-slate-900 mb-1">
                        Direct Reports
                      </h4>
                      <p className="text-xl font-semibold text-indigo-600 mb-4">
                        {directReports?.length || 0}
                      </p>
                      {directReports && directReports.length > 0 && (
                        <div className="flex -space-x-2">
                          {directReports.slice(0, 5).map((r: any, i: number) => (
                            <Avatar key={i} name={r.name} src={r.avatar} size="sm" />
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}

            {activeTab === "attendance" && (() => {
              const presentCount = attendanceRecords.filter((r: any) => r.status === "present" || r.status === "early").length;
              const score = attendanceRecords.length > 0 ? Math.round((presentCount / attendanceRecords.length) * 100) : null;
              const fmtTime = (iso?: string | null) => iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
              return (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <section className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-200">
                    <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2 mb-6">
                      <Clock className="text-emerald-700" /> Timesheets and Attendance Logs
                    </h3>
                    {attendanceRecords.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 font-medium text-sm">
                        No records logged for this employee yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                              <th className="pb-3">Date</th>
                              <th className="pb-3">Clock In</th>
                              <th className="pb-3">Clock Out</th>
                              <th className="pb-3">Status</th>
                              <th className="pb-3">Location</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-xs">
                            {attendanceRecords.map((r: any) => (
                              <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3 font-semibold text-slate-900">{r.date}</td>
                                <td className="py-3 font-medium text-slate-600">{fmtTime(r.clockIn)}</td>
                                <td className="py-3 font-medium text-slate-600">{fmtTime(r.clockOut)}</td>
                                <td className="py-3">
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${r.status === 'present' ? 'bg-emerald-50 text-emerald-700' : r.status === 'late' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                                    {humanize(r.status)}
                                  </span>
                                </td>
                                <td className="py-3 text-slate-500">{r.locationIn || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                  <section className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col items-center justify-center text-center">
                    {score !== null ? (
                      <>
                        <div className="w-40 h-40 rounded-full border-[12px] border-emerald-100 flex items-center justify-center relative mb-6">
                          <span className="text-3xl font-semibold text-emerald-700">
                            {score}%
                          </span>
                          <div className="absolute top-0 left-0 w-full h-full border-[12px] border-emerald-500 rounded-full border-t-transparent border-l-transparent rotate-45" />
                        </div>
                        <h4 className="text-base font-semibold text-slate-900">
                          Punctuality Score
                        </h4>
                        <p className="text-xs font-medium text-slate-500 mt-2 max-w-[200px]">
                          {score >= 90 ? "Consistently clocks in on time." : "Attendance records recorded."}
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="w-40 h-40 rounded-full border-[12px] border-slate-200 flex items-center justify-center relative mb-6">
                          <span className="text-2xl font-semibold text-slate-400">--</span>
                        </div>
                        <h4 className="text-base font-semibold text-slate-900">
                          Punctuality Score
                        </h4>
                        <p className="text-xs font-medium text-slate-500 mt-2 max-w-[200px]">
                          No records for the current period.
                        </p>
                      </>
                    )}
                  </section>
                </div>
              );
            })()}

              {activeTab === "leave" && (
                <div className="space-y-6">
                  <section className="bg-white p-6 rounded-xl border border-slate-200">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                        <Clock className="text-amber-700" /> Leave Balances
                      </h3>
                      <button
                        onClick={async () => {
                          const type = await prompt("Leave Type to Edit (e.g. Annual, Sick, Casual):");
                          if (!type) return;
                          const totalStr = await prompt("New Total Days:");
                          if (!totalStr || isNaN(parseInt(totalStr))) return;
                          
                          const currentBalances = leaveBalancesData || [];
                          const existingIndex = currentBalances.findIndex((b: any) => b.type.toLowerCase() === type.toLowerCase());
                          let newBalances = [...currentBalances];
                          if (existingIndex >= 0) {
                            newBalances[existingIndex] = { ...newBalances[existingIndex], total: parseInt(totalStr) };
                          } else {
                            newBalances.push({ type, total: parseInt(totalStr), color: "indigo" });
                          }
                          
                          updateLeaveBalancesMutation.mutate({ employeeId: employee.id, balances: newBalances });
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        Edit Balances
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {(!leaveBalancesData || leaveBalancesData.length === 0) ? (
                        <div className="col-span-3 py-6 text-center text-slate-500 text-sm font-medium">No leave balances set</div>
                      ) : leaveBalancesData.map((l: any, i: number) => (
                        <div
                          key={i}
                          className="p-6 bg-slate-50 rounded-xl border border-slate-200 relative overflow-hidden"
                        >
                          <div
                            className={`absolute top-0 left-0 h-1 w-full bg-${l.color}-600`}
                          />
                          <p className="text-xs font-medium text-slate-500 mb-4">
                            {humanize(l.type)}
                          </p>
                          <div className="flex items-end gap-2">
                            <span className="text-3xl font-semibold text-slate-900">
                              {l.total}
                            </span>
                            <span className="text-xs font-medium text-slate-500 mb-2">
                              Days Total
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6">
                      <h4 className="text-sm font-semibold text-slate-900 mb-6">
                        Recent Activity
                      </h4>
                      <div className="space-y-4">
                        {(!leaveRequestsData || leaveRequestsData.length === 0) ? (
                           <div className="p-4 border border-slate-200 rounded-xl text-slate-500 font-medium text-sm text-center">No recent leave requests</div>
                        ) : leaveRequestsData.slice(0, 5).map((req: any, i: number) => (
                          <div key={i} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                                <Calendar size={20} />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {humanize(req.type)}
                                </p>
                                <p className="text-xs font-medium text-slate-500">
                                  {req.startDate} {req.startDate !== req.endDate ? `- ${req.endDate}` : ''} • {req.days} days
                                </p>
                              </div>
                            </div>
                            <span className={`text-xs font-medium px-3 py-1 rounded-lg ${req.status === 'approved' ? 'text-emerald-700 bg-emerald-50' : req.status === 'rejected' ? 'text-rose-600 bg-rose-50' : 'text-amber-700 bg-amber-50'}`}>
                              {humanize(req.status)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === "payroll" && (
                <div className="space-y-6">
                  <section className="bg-white p-6 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                        <Wallet className="text-emerald-700" /> Payslip History
                      </h3>
                      <button className="btn btn-secondary">
                        Download YTD Statement
                      </button>
                    </div>
                    <table className="w-full text-left">
                      <thead className="text-xs font-medium text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="pb-4 pl-4">Period</th>
                          <th className="pb-4">Basic</th>
                          <th className="pb-4">Allowances</th>
                          <th className="pb-4">Deductions</th>
                          <th className="pb-4">Net Pay</th>
                          <th className="pb-4 text-right pr-4">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(!payslipsData || payslipsData.length === 0) ? (
                          <tr>
                            <td colSpan={6} className="py-3 text-center text-slate-500 font-medium text-xs">No payslips found</td>
                          </tr>
                        ) : payslipsData.map((row: any) => (
                          <tr key={row.id} className="group hover:bg-slate-50/50">
                            <td className="py-3 pl-4 font-semibold text-slate-900">
                              {new Date(row.periodYear, row.periodMonth - 1).toLocaleString('default', { month: 'short', year: 'numeric' })}
                            </td>
                            <td className="py-3 font-medium text-slate-600">
                              {formatCurrency(row.basicSalary)}
                            </td>
                            <td className="py-3 font-medium text-emerald-700">
                              {formatCurrency(row.allowances)}
                            </td>
                            <td className="py-3 font-medium text-rose-600">
                              -{formatCurrency(row.taxDeductions + row.pensionDeductions)}
                            </td>
                            <td className="py-3 font-semibold text-slate-900">
                              {formatCurrency(row.netPay)}
                            </td>
                            <td className="py-3 text-right pr-4">
                              <button className="btn btn-ghost btn-icon btn-sm">
                                <Download size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                </div>
              )}

              {activeTab === "benefits" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[
                    {
                      name: "Health Insurance",
                      prov: benefitsData?.healthProvider || "N/A",
                      plan: benefitsData?.healthPlan || "N/A",
                      status: benefitsData?.healthProvider ? "Active" : "Pending",
                      icon: <Heart size={20} />,
                      color: "rose",
                    },
                    {
                      name: "Pension",
                      prov: "RSA Setup",
                      plan: "Standard",
                      status: "Active",
                      icon: <Shield size={20} />,
                      color: "indigo",
                    },
                    {
                      name: "Life Assurance",
                      prov: "Company Group Life",
                      plan: "Standard",
                      status: "Active",
                      icon: <Umbrella size={20} />,
                      color: "emerald",
                    },
                  ].map((b, i) => (
                    <div
                      key={i}
                      className={`bg-white p-6 rounded-xl border border-slate-200 relative overflow-hidden group`}
                    >
                      <div
                        className={`w-12 h-12 rounded-lg mb-6 flex items-center justify-center bg-${b.color}-50 text-${b.color}-600`}
                      >
                        {b.icon}
                      </div>
                      <h4 className="text-base font-semibold text-slate-900 mb-1">
                        {b.name}
                      </h4>
                      <p className="text-xs font-medium text-slate-500 mb-6">
                        {b.prov} • {b.plan}
                      </p>
                      <div className="flex justify-between items-center">
                        <span className={`px-3 py-1 text-xs font-medium rounded-lg ${b.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {humanize(b.status)}
                        </span>
                      </div>
                    </div>
                  ))}
                  <button 
                    onClick={async () => {
                      const healthProvider = await prompt("Health Provider (e.g. AXA Mansard):", benefitsData?.healthProvider || "");
                      if (healthProvider === null) return;
                      const healthPlan = await prompt("Health Plan (e.g. Gold Plan):", benefitsData?.healthPlan || "");
                      if (healthPlan === null) return;
                      updateBenefitsMutation.mutate({ employeeId: employee.id, data: { healthProvider, healthPlan } });
                    }}
                    className="h-full min-h-[200px] border-4 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:border-indigo-200 hover:text-indigo-600 transition-all font-medium gap-2"
                  >
                    <Plus size={24} /> {updateBenefitsMutation.isPending ? "Encoding..." : "Encode Benefit"}
                  </button>
                </div>
              )}

              {activeTab === "training" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-slate-200">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                        <BookOpen className="text-indigo-600" /> Learning Journey
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-1">Track assigned courses and development</p>
                    </div>
                    <button 
                      onClick={async () => {
                        const courseName = await prompt("Course Name:");
                        if (!courseName) return;
                        const provider = await prompt("Provider (e.g. Frontend Masters):");
                        if (!provider) return;
                        addTrainingMutation.mutate({ employeeId: employee.id, data: { courseName, provider, status: 'in_progress', date: new Date().toISOString().split('T')[0] } });
                      }}
                      className="btn btn-primary"
                    >
                      {addTrainingMutation.isPending ? "Assigning..." : "+ Assign Course"}
                    </button>
                  </div>
                  <section className="bg-white p-6 rounded-xl border border-slate-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {(!trainingsData || trainingsData.length === 0) ? (
                        <div className="col-span-2 py-12 text-center text-slate-500 font-medium text-xs">No training records found.</div>
                      ) : trainingsData.map((c: any, i: number) => (
                        <div
                          key={i}
                          className="flex gap-4 p-6 bg-slate-50 rounded-xl border border-slate-200 items-center"
                        >
                          <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center text-indigo-600 font-medium text-xl">
                            {c.courseName.charAt(0)}
                          </div>
                          <div className="flex-1">
                            <h4 className="text-sm font-semibold text-slate-900">
                              {c.courseName}
                            </h4>
                            <p className="text-xs font-medium text-slate-500 mb-2">
                              {c.provider} • {c.date}
                            </p>
                            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${c.status === "completed" ? "bg-emerald-500 w-full" : "bg-amber-500 w-1/2"}`}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {activeTab === "disciplinary" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="bg-slate-50 p-6 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-slate-500 font-medium text-sm min-h-[200px]">
                      No disciplinary records found.
                    </div>
                  </div>
                  <div className="bg-amber-50 p-6 rounded-xl border border-amber-100">
                    <h4 className="text-sm font-semibold text-amber-800 mb-4 flex items-center gap-2">
                      <ShieldAlert size={16} /> HR Private Notes
                    </h4>
                    <textarea
                      value={privateNotes}
                      onChange={(e) => setPrivateNotes(e.target.value)}
                      className="field resize-none mb-4"
                      placeholder="Add private administrative notes here..."
                    />
                    <button 
                      onClick={() => updateEmployeeMutation.mutate({ id: employee.id, data: { privateNotes } })}
                      disabled={updateEmployeeMutation.isPending}
                      className="btn btn-primary w-full"
                    >
                      {updateEmployeeMutation.isPending ? "Saving..." : "Save Note"}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === "activity" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                    <History className="text-slate-500" /> System Audit Trail
                  </h3>
                  <div className="space-y-6 pl-6 border-l-2 border-slate-200">
                    {(!auditLogsData || auditLogsData.length === 0) ? (
                      <p className="text-slate-500 font-medium text-sm">No audit logs available.</p>
                    ) : (
                      auditLogsData.map((log: any, i: number) => (
                        <div key={i} className="relative">
                          <div className="absolute -left-[39px] w-4 h-4 bg-slate-200 rounded-full border-4 border-white" />
                          <p className="text-sm font-semibold text-slate-900">
                            {log.action}
                          </p>
                          <p className="text-xs font-medium text-slate-500 mt-1">
                            {log.details}
                          </p>
                          <p className="text-xs font-medium text-slate-500 mt-1">
                            By {log.actorName} • {new Date(log.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === "assets" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200">
                  <h3 className="text-base font-semibold text-slate-900 mb-6 flex items-center gap-2">
                    <Box className="text-indigo-600" /> Assigned Assets
                  </h3>
                  <div className="space-y-6">
                    {(assetsData && assetsData.length > 0) ? (
                      assetsData.map((asset: any) => (
                        <div
                          key={asset.id}
                          className="flex items-center gap-6 p-6 bg-slate-50 rounded-xl border border-slate-200 relative group"
                        >
                          <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center shrink-0 border border-slate-200 overflow-hidden">
                            {asset.image ? (
                              <img
                                src={asset.image}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Box className="text-slate-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <h4 className="text-sm font-semibold text-slate-900">
                              {asset.name}
                            </h4>
                            <p className="text-xs font-medium text-slate-500">
                              {humanize(asset.category)} • SN: {asset.serialNumber || 'N/A'}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-lg text-xs font-medium">
                              {asset.condition}
                            </span>
                            <p className="text-xs font-medium text-slate-500 mt-1">
                              {asset.purchaseDate || 'No Date'}
                            </p>
                          </div>
                          <button
                            onClick={async () => {
                              if (await confirm(`Are you sure you want to unassign and delete ${asset.name}?`)) {
                                deleteAssetMutation.mutate({ employeeId: employee.id, assetId: asset.id });
                              }
                            }}
                            className="btn btn-ghost btn-icon btn-sm absolute top-4 right-4 opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Box className="text-slate-400" />
                        </div>
                        <p className="text-slate-500 font-medium text-sm">
                          No assets assigned to this employee.
                        </p>
                      </div>
                    )}
                    <button 
                      onClick={async () => {
                        const name = await prompt("Asset Name (e.g. MacBook Pro):", "");
                        if (!name) return;
                        const category = await prompt("Category (e.g. Laptop, Phone):", "Laptop");
                        if (!category) return;
                        const serialNumber = await prompt("Serial Number:", "");
                        const condition = await prompt("Condition (e.g. New, Good, Fair):", "Good");
                        
                        addAssetMutation.mutate({
                          employeeId: employee.id,
                          data: {
                            name,
                            category,
                            serialNumber,
                            condition
                          }
                        });
                      }}
                      className="btn btn-secondary btn-sm mt-4 block mx-auto"
                    >
                      Assign Asset
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Reset Temporary Password Modal */}
      <AnimatePresence>
        {resetPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-xl p-6 max-w-lg w-full shadow-xl"
            >
              <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                <KeyRound size={24} />
              </div>
              <h3 className="text-base font-semibold text-center mb-2 text-slate-900">Password Reset</h3>
              <p className="text-sm font-medium text-slate-500 text-center mb-6">
                A new temporary password has been generated for {employee.name}. Their previous password no longer works.
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6 text-center space-y-4">
                <p className="text-xs font-medium text-slate-500">Temporary Password</p>
                <p className="text-2xl font-mono font-semibold text-indigo-600 select-all">
                  {resetPassword}
                </p>
                <p className="text-xs font-medium text-amber-700 bg-amber-50 py-2 rounded-lg">
                  Please securely share this with the employee. They will be forced to change it on their next login.
                </p>
              </div>

              <button
                onClick={() => setResetPassword(null)}
                className="btn btn-primary w-full"
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Component for the Leaves Tab content
const EmployeeLeaveTab = ({ employeeId }: { employeeId: string }) => {
  const { data: balances, isLoading } = useEmployeeLeaveBalances(employeeId);
  const updateBalances = useUpdateLeaveBalances();
  
  const [localBalances, setLocalBalances] = useState<any[]>([]);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (balances) {
      setLocalBalances(JSON.parse(JSON.stringify(balances)));
    }
  }, [balances]);

  const handleSave = () => {
    updateBalances.mutate({ employeeId, balances: localBalances }, {
      onSuccess: () => setIsEditing(false)
    });
  };

  const handleUpdateBalance = (index: number, field: string, value: any) => {
    const updated = [...localBalances];
    if (field === 'total') {
      updated[index].total = Number(value);
    } else {
      updated[index][field] = value;
    }
    setLocalBalances(updated);
  };

  const handleAddLeaveType = () => {
    setLocalBalances([...localBalances, { type: 'Custom Leave', total: 0, color: 'indigo', used: 0 }]);
  };

  const handleRemoveLeaveType = (index: number) => {
    setLocalBalances(localBalances.filter((_, i) => i !== index));
  };

  if (isLoading) {
    return <div className="p-6 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Leave Balances & Policies
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Configure allowed leave types and maximum durations for this employee.
            </p>
          </div>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <button 
                  onClick={() => {
                    setLocalBalances(JSON.parse(JSON.stringify(balances)));
                    setIsEditing(false);
                  }}
                  className="btn btn-ghost btn-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave}
                  disabled={updateBalances.isPending}
                  className="btn btn-primary btn-sm"
                >
                  <Save size={16} /> Save Changes
                </button>
              </>
            ) : (
              <button 
                onClick={() => setIsEditing(true)}
                className="btn btn-secondary btn-sm"
              >
                <Edit2 size={16} /> Edit Allowances
              </button>
            )}
          </div>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {localBalances.map((balance, idx) => (
              <div key={idx} className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex-1 grid grid-cols-3 gap-4">
                  <div>
                    <label className="label block mb-1">Leave Type</label>
                    {isEditing ? (
                      <input 
                        type="text" 
                        value={balance.type} 
                        onChange={(e) => handleUpdateBalance(idx, 'type', e.target.value)}
                        className="field" 
                      />
                    ) : (
                      <div className="text-sm font-medium text-slate-900 py-2">{humanize(balance.type)}</div>
                    )}
                  </div>
                  <div>
                    <label className="label block mb-1">Total Days Allowed</label>
                    {isEditing ? (
                      <input 
                        type="number" 
                        value={balance.total} 
                        onChange={(e) => handleUpdateBalance(idx, 'total', e.target.value)}
                        className="field" 
                      />
                    ) : (
                      <div className="text-sm font-medium text-slate-900 py-2">{balance.total} Days</div>
                    )}
                  </div>
                  <div>
                    <label className="label block mb-1">Days Used</label>
                    <div className="text-sm font-medium text-slate-500 py-2">{balance.used || 0} Days (Calculated automatically)</div>
                  </div>
                </div>
                {isEditing && (
                  <button 
                    onClick={() => handleRemoveLeaveType(idx)}
                    className="btn btn-ghost btn-icon btn-sm mt-4"
                  >
                    <XCircle size={20} />
                  </button>
                )}
              </div>
            ))}
          </div>

          {isEditing && (
            <button 
              onClick={handleAddLeaveType}
              className="btn btn-secondary btn-sm mt-4 w-full"
            >
              <Plus size={16} /> Add Custom Leave Type
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDetail;
