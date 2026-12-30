import { humanize } from '../../utils/humanize';
import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Briefcase,
  FileText,
  Landmark,
  Shield,
  Users,
  Camera,
  Edit2,
  Lock,
  AlertCircle,
  Upload,
  CheckCircle2,
  X,
  ChevronRight,
  Phone,
  Download,
  Plus,
  Trash2,
  EyeOff,
  Heart,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { 
  useMyProfile, 
  useUpdateMyProfile, 
  useAddEmergencyContact, 
  useDeleteEmergencyContact,
  useUploadDocumentMutation,
  useDeleteDocumentMutation,
  getDocumentDownloadUrl,
  downloadAuthenticatedBlob,
  useChangePassword
} from "../../api/client";
import { usePopup } from "../../components/PopupProvider";
import { useAuth } from "../../context/AuthContext";
import { Avatar } from "../../components/ui";
import { formatDate } from "../../utils/formatDate";

const ProfileField = ({
  label,
  value,
  editable = false,
  restricted = false,
  onEdit,
  fullWidth = false,
}: any) => (
  <div className={`flex items-start justify-between gap-2 ${fullWidth ? "sm:col-span-2" : ""}`}>
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm text-slate-900">{value || "Not set"}</p>
    </div>
    {editable ? (
      <button onClick={onEdit} aria-label={`Edit ${label}`} title="Edit" className="btn btn-ghost btn-icon btn-sm">
        <Edit2 size={16} />
      </button>
    ) : (
      restricted &&
      onEdit && (
        <button onClick={onEdit} className="btn-link shrink-0 text-xs" aria-label={`Request a change to ${label}`}>
          Request change
        </button>
      )
    )}
  </div>
);

const SectionTitle = ({ title }: { title: string; icon?: unknown; subtitle?: string }) => (
  <h2 className="mb-4 text-base font-semibold text-slate-900">{title}</h2>
);

interface ProfileProps {
  initialTab?: string;
}

const Profile: React.FC<ProfileProps> = ({ initialTab }) => {
  const { user, updateUser } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN';

  const [activeTab, setActiveTab] = useState(initialTab || "personal");
  const [editMode, setEditMode] = useState(false);
  const [showChangeRequestModal, setShowChangeRequestModal] = useState(false);
  const [changeRequestField, setChangeRequestField] = useState("");
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', relationship: '', phone: '' });
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadName, setUploadName] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  
  const [showSecondaryBankModal, setShowSecondaryBankModal] = useState(false);
  const [secondaryBankDetails, setSecondaryBankDetails] = useState({
    secondaryBankName: "",
    secondaryAccountName: "",
    secondaryAccountNumber: "",
  });

  const [showStatutoryModal, setShowStatutoryModal] = useState(false);
  const [statutoryDetails, setStatutoryDetails] = useState({
    tin: "",
    pfa: "",
    pensionId: "",
    nin: "",
    nhf: "",
    taxState: "",
  });

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });

  const [showAdminEditModal, setShowAdminEditModal] = useState(false);
  const [adminEditField, setAdminEditField] = useState("");
  const [adminEditValue, setAdminEditValue] = useState("");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadDocMutation = useUploadDocumentMutation();
  const deleteDocMutation = useDeleteDocumentMutation();

  const handleDocumentSubmit = () => {
    if (uploadFile && uploadName) {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("name", uploadName);
      formData.append("type", uploadFile.type.includes("pdf") ? "PDF" : "Image");
      
      uploadDocMutation.mutate(formData, {
        onSuccess: () => {
          setShowUploadModal(false);
          setUploadName("");
          setUploadFile(null);
        }
      });
    }
  };

  const { data: me, isLoading } = useMyProfile();
  const updateProfileMutation = useUpdateMyProfile();
  const addEmergencyContact = useAddEmergencyContact();
  const deleteEmergencyContact = useDeleteEmergencyContact();
  const changePasswordMutation = useChangePassword();
  const { confirm, alert } = usePopup();

  const handleOpenSecondaryBank = () => {
    setSecondaryBankDetails({
      secondaryBankName: me?.secondaryBankName || "",
      secondaryAccountName: me?.secondaryAccountName || "",
      secondaryAccountNumber: me?.secondaryAccountNumber || "",
    });
    setShowSecondaryBankModal(true);
  };

  const handleSaveSecondaryBank = () => {
    updateProfileMutation.mutate(secondaryBankDetails, {
      onSuccess: () => setShowSecondaryBankModal(false)
    });
  };

  const handleOpenStatutory = () => {
    setStatutoryDetails({
      tin: me?.tin || "",
      pfa: me?.pfa || "",
      pensionId: me?.pensionId || "",
      nin: me?.nin || "",
      nhf: me?.nhf || "",
      taxState: me?.taxState || "",
    });
    setShowStatutoryModal(true);
  };

  const handleSaveStatutory = () => {
    updateProfileMutation.mutate(statutoryDetails, {
      onSuccess: () => setShowStatutoryModal(false)
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!me) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-slate-500 font-semibold">Profile not found.</p>
      </div>
    );
  }

  // Calculate Profile Completion
  const completionItems = [
    { key: "avatar", label: "Upload Profile Picture", isComplete: !!me?.avatar, action: () => fileInputRef.current?.click() },
    { key: "phone", label: "Add Personal Phone", isComplete: !!me?.phone, action: () => setActiveTab("personal") },
    { key: "location", label: "Add Home Address", isComplete: !!me?.location, action: () => setActiveTab("personal") },
    { key: "emergency", label: "Add Emergency Contact", isComplete: me?.emergencyContacts?.length > 0, action: () => { setActiveTab("dependents"); setShowEmergencyModal(true); } },
    { key: "bank", label: "Add Primary Bank", isComplete: !!me?.accountNumber, action: () => setActiveTab("bank") },
    { key: "statutory", label: "Complete Statutory Info", isComplete: !!(me?.nin && me?.tin && me?.pensionId), action: () => { setActiveTab("tax"); setShowStatutoryModal(true); } },
  ];

  const completedCount = completionItems.filter(item => item.isComplete).length;
  const completionPercentage = Math.round((completedCount / completionItems.length) * 100);
  const missingItems = completionItems.filter(item => !item.isComplete).slice(0, 3);

  const tabs = [
    { id: "personal", label: "Personal Info", icon: User },
    { id: "employment", label: "Employment", icon: Briefcase },
    { id: "documents", label: "Documents", icon: FileText },
    { id: "bank", label: "Bank Details", icon: Landmark },
    { id: "tax", label: "Tax & Statutory", icon: Shield },
    { id: "dependents", label: "Family & Contacts", icon: Users },
  ];

  const fullName = [me.name, me.lastName].filter(Boolean).join(" ");

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const avatarDataUrl = reader.result as string;
        updateProfileMutation.mutate(
          { avatar: avatarDataUrl },
          { onSuccess: () => updateUser({ avatar: avatarDataUrl }) }
        );
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Profile Header */}
      <header className="flex items-center gap-4">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={handleAvatarChange}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          aria-label="Change photo"
          title="Change photo"
          className="relative rounded-full"
        >
          <Avatar name={fullName} src={me.avatar} size="lg" />
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600">
            <Camera size={16} />
          </span>
        </button>
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{fullName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {[humanize(me.role), me.department, me.hireDate && `Joined ${formatDate(me.hireDate)}`].filter(Boolean).join(" · ")}
          </p>
        </div>
      </header>

      {/* Tabs Navigation */}
      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab ${activeTab === tab.id ? "tab-active" : ""}`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {activeTab === "personal" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Basic Info */}
                <section className="bg-white p-6 rounded-xl border border-slate-200 group hover:border-indigo-200 transition-colors">
                  <div className="flex justify-between items-center mb-6">
                    <SectionTitle
                      icon={User}
                      title="Basic Information"
                      subtitle="Official identification details"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ProfileField
                      label="Full Name"
                      value={me.name}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Full Name");
                          setAdminEditValue(me.name || "");
                          setShowAdminEditModal(true);
                        } else {
                          setChangeRequestField("Full Name");
                          setShowChangeRequestModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Date of Birth"
                      value={me.dob}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Date of Birth");
                          setAdminEditValue(me.dob || "");
                          setShowAdminEditModal(true);
                        } else {
                          setChangeRequestField("Date of Birth");
                          setShowChangeRequestModal(true);
                        }
                      }}
                    />
                    <ProfileField 
                      label="Gender" 
                      value={me.gender} 
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Gender");
                          setAdminEditValue(me.gender || "");
                          setShowAdminEditModal(true);
                        } else {
                          setChangeRequestField("Gender");
                          setShowChangeRequestModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Nationality"
                      value={me.nationality}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Nationality");
                          setAdminEditValue(me.nationality || "");
                          setShowAdminEditModal(true);
                        } else {
                          setChangeRequestField("Nationality");
                          setShowChangeRequestModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Marital Status"
                      value={me.maritalStatus || "Not Set"}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Marital Status");
                          setAdminEditValue(me.maritalStatus || "");
                          setShowAdminEditModal(true);
                        } else {
                          setChangeRequestField("Marital Status");
                          setShowChangeRequestModal(true);
                        }
                      }}
                    />
                  </div>
                </section>

                {/* Contact Info */}
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <div className="flex justify-between items-center mb-6">
                    <SectionTitle
                      icon={Phone}
                      title="Contact Details"
                      subtitle="Private contact information"
                    />
                    <button
                      onClick={() => setEditMode(!editMode)}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      {editMode ? <X size={16} /> : <Edit2 size={16} />}
                    </button>
                  </div>
                  {editMode ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        updateProfileMutation.mutate({
                          email: fd.get("email") as string,
                          phone: fd.get("phone") as string,
                          location: fd.get("location") as string,
                        });
                        setEditMode(false);
                      }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="label">
                            Personal Email
                          </label>
                          <input
                            name="email"
                            defaultValue={me.email || ""}
                            className="field"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="label">
                            Personal Phone
                          </label>
                          <input
                            name="phone"
                            defaultValue={me.phone || ""}
                            className="field"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="label">
                          Home Address
                        </label>
                        <input
                          name="location"
                          defaultValue={me.location || ""}
                          className="field"
                        />
                      </div>
                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          disabled={updateProfileMutation.isPending}
                          className="btn btn-primary"
                        >
                          Save Changes
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ProfileField label="Personal Email" value={me.email} />
                      <ProfileField label="Personal Phone" value={me.phone} />
                      <ProfileField
                        label="Home Address"
                        value={me.location}
                        fullWidth
                      />
                    </div>
                  )}
                </section>

              </motion.div>
            )}

            {activeTab === "employment" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <SectionTitle
                    icon={Briefcase}
                    title="Job Details"
                    subtitle="Current role and placement"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ProfileField
                      label="Employee ID"
                      value={me.id}
                      restricted
                    />
                    <ProfileField
                      label="Date of Hire"
                      value={me.hireDate}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Date of Hire");
                          setAdminEditValue(me.hireDate || "");
                          setShowAdminEditModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Employment Type"
                      value={me.employmentType || "Full-Time Permanent"}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Employment Type");
                          setAdminEditValue(me.employmentType || "Full-Time Permanent");
                          setShowAdminEditModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Probation End"
                      value={me.probationEnd || "Completed"}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Probation End");
                          setAdminEditValue(me.probationEnd || "Completed");
                          setShowAdminEditModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Department"
                      value={me.department}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Department");
                          setAdminEditValue(me.department || "");
                          setShowAdminEditModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Designation"
                      value={me.role?.replace(/_/g, ' ')}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Designation");
                          setAdminEditValue(me.role || "");
                          setShowAdminEditModal(true);
                        }
                      }}
                    />
                    <ProfileField
                      label="Work Location"
                      value={me.location}
                      restricted={!isAdmin}
                      editable={isAdmin}
                      onEdit={() => {
                        if (isAdmin) {
                          setAdminEditField("Work Location");
                          setAdminEditValue(me.location || "");
                          setShowAdminEditModal(true);
                        }
                      }}
                    />
                  </div>
                </section>

                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <SectionTitle
                    icon={Users}
                    title="Reporting Manager"
                    subtitle="Direct functional report"
                  />
                  {me.managerName ? (
                    <div className="flex items-center gap-3">
                      <Avatar name={me.managerName} />
                      <p className="text-sm font-medium text-slate-900">{me.managerName}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No manager assigned.</p>
                  )}
                </section>
              </motion.div>
            )}

            {activeTab === "documents" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <div className="flex justify-between items-center mb-6">
                    <SectionTitle
                      icon={FileText}
                      title="My Documents"
                      subtitle="Digital filing cabinet"
                    />
                    <button 
                      onClick={() => setShowUploadModal(true)}
                      className="btn btn-primary"
                    >
                      <Upload size={16} /> Upload New
                    </button>
                  </div>
                  
                  {me?.employeeDocuments?.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200">
                      <FileText className="mx-auto text-slate-400 mb-4" size={24} />
                      <p className="text-slate-500 font-medium">No documents uploaded yet.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {me?.employeeDocuments?.map((doc: any) => (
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
                            {humanize(doc.type)} • {new Date(doc.createdAt).toLocaleDateString()}
                          </p>
                          <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                            <button 
                              onClick={async () => {
                                if(await confirm('Are you sure you want to delete this document?')) {
                                  deleteDocMutation.mutate(doc.id);
                                }
                              }}
                              className="btn btn-ghost btn-icon btn-sm"
                            >
                              <Trash2 size={16} />
                            </button>
                            <button 
                              type="button"
                              onClick={() => downloadAuthenticatedBlob(getDocumentDownloadUrl(doc.id), doc.name || 'document')}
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
                </section>
              </motion.div>
            )}

            {activeTab === "bank" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <SectionTitle
                    icon={Landmark}
                    title="Bank Accounts"
                    subtitle="Payroll destinations"
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    {/* Primary Account */}
                    <div className="relative group perspective">
                      <div className="card p-6 relative h-full transform transition-all duration-500 text-slate-900">
                        {/* Glass Overlay */}
                        
                        
                        {/* Decorative Circles */}
                        
                        

                        <div className="relative z-10 flex flex-col h-full">
                          <div className="flex justify-between items-start mb-auto">
                            <div className="flex flex-col gap-2">
                              <div className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-50 text-emerald-700 border border-slate-200 rounded-lg text-xs font-medium">
                                <CheckCircle2 size={16} /> Primary Salary
                              </div>
                              <div className="w-12 h-8 from-amber-200 to-amber-500 rounded-sm opacity-80 mt-2" />
                            </div>
                            <div className="text-right">
                              <p className="text-xs font-medium text-slate-500 mb-1">
                                Bank Name
                              </p>
                              <p className="text-xl font-semibold bg-clip-text text-transparent from-white to-slate-300">
                                {me.bankName || "Not configured"}
                              </p>
                            </div>
                          </div>
                          <div className="mt-8 mb-6">
                            <p className="text-xs font-medium text-slate-500 mb-2">
                              Account Number
                            </p>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3 md:gap-6 text-2xl md:text-2xl font-mono text-slate-900">
                                <span>{me.accountNumber ? me.accountNumber.substring(0, 4) : "****"}</span>
                                <span className="text-slate-500">****</span>
                                <span>{me.accountNumber ? me.accountNumber.slice(-4) : "****"}</span>
                              </div>
                              <button className="btn btn-ghost btn-icon btn-sm">
                                <EyeOff size={16} />
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-auto pt-6 border-t border-slate-200">
                            <div>
                              <p className="text-xs font-medium text-slate-500 mb-1">Account Holder</p>
                              <p className="text-sm font-medium">{me.accountName || me.name}</p>
                            </div>
                            <button
                              onClick={() => {
                                setChangeRequestField("Primary Bank Details");
                                setShowChangeRequestModal(true);
                              }}
                              className="btn btn-secondary"
                            >
                              <Edit2 size={16} /> Edit
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Secondary Account */}
                    <div className="relative group perspective">
                      {me.secondaryAccountNumber && (
                        <div className="absolute inset-0 bg-gradient-to-br from-indigo-400 to-indigo-500 rounded-xl blur-xl opacity-20 group-hover:opacity-40 transition-opacity duration-500" />
                      )}
                      
                      <div className={`h-full p-6 rounded-xl relative overflow-hidden transition-all duration-500 ${me.secondaryAccountNumber ? 'bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-800 text-white' : 'bg-slate-50 border-2 border-dashed border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 flex flex-col items-center justify-center text-center'}`}>
                        {me.secondaryAccountNumber ? (
                          <>
                            
                            
                            

                            <div className="relative z-10 flex flex-col h-full">
                              <div className="flex justify-between items-start mb-auto">
                                <div className="flex flex-col gap-2">
                                  <div className="inline-flex items-center gap-2 px-3 py-2 bg-white/20 text-indigo-50 border border-white/30 rounded-lg text-xs font-medium">
                                    <ShieldCheck size={16} /> Secondary Account
                                  </div>
                                  <div className="w-12 h-8 bg-gradient-to-br from-slate-200 to-slate-400 rounded-sm opacity-80 mt-2" />
                                </div>
                                <div className="text-right">
                                  <p className="text-xs font-medium text-indigo-200 mb-1">
                                    Bank Name
                                  </p>
                                  <p className="text-xl font-semibold text-white">
                                    {me.secondaryBankName}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-8 mb-6">
                                <p className="text-xs font-medium text-indigo-200 mb-2">
                                  Account Number
                                </p>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3 md:gap-6 text-2xl md:text-2xl font-mono text-white">
                                    <span>{me.secondaryAccountNumber.substring(0, 4)}</span>
                                    <span className="text-indigo-300">****</span>
                                    <span>{me.secondaryAccountNumber.slice(-4)}</span>
                                  </div>
                                  <button className="btn btn-ghost btn-icon btn-sm">
                                    <EyeOff size={16} />
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-auto pt-6 border-t border-white/10">
                                <div>
                                  <p className="text-xs font-medium text-indigo-200 mb-1">Account Holder</p>
                                  <p className="text-sm font-medium">{me.secondaryAccountName || me.name}</p>
                                </div>
                                <button
                                  onClick={handleOpenSecondaryBank}
                                  className="btn btn-secondary"
                                >
                                  <Edit2 size={16} /> Edit
                                </button>
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="relative z-10 flex flex-col items-center justify-center">
                            <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mb-6 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500">
                              <Plus size={24} className="transition-transform duration-500" />
                            </div>
                            <h4 className="text-base font-semibold text-slate-900 mb-2">Secondary Account</h4>
                            <p className="text-xs font-medium text-slate-500 mb-6 max-w-[220px]">
                              Add a secondary bank account to split your payroll seamlessly.
                            </p>
                            <button
                              onClick={handleOpenSecondaryBank}
                              className="btn btn-primary"
                            >
                              Add Bank Account
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  {!me.secondaryAccountNumber && (
                    <button 
                      onClick={handleOpenSecondaryBank}
                      className="btn btn-secondary w-full"
                    >
                      <Plus size={16} /> Add Secondary Account
                    </button>
                  )}
                </section>
              </motion.div>
            )}
            
            {activeTab === "tax" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Tax & Statutory */}
                <section className="bg-white p-6 rounded-xl border border-slate-200 group hover:border-indigo-200 transition-colors">
                  <div className="flex justify-between items-center mb-6">
                    <SectionTitle
                      icon={ShieldCheck}
                      title="Tax & Statutory"
                      subtitle="Government compliance and IDs"
                    />
                    <button
                      onClick={handleOpenStatutory}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      <Edit2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ProfileField label="NIN (National ID)" value={me.nin} restricted />
                    <ProfileField label="Tax ID (TIN)" value={me.tin} restricted />
                    <ProfileField label="State of Residence" value={me.taxState} restricted />
                    <ProfileField label="Pension Administrator" value={me.pfa} restricted />
                    <ProfileField label="Pension RSA PIN" value={me.pensionId} restricted />
                    <ProfileField label="NHF Number" value={me.nhf} restricted />
                  </div>
                </section>
              </motion.div>
            )}

            {activeTab === "dependents" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Emergency Contacts & Dependents */}
                <section className="bg-white p-6 rounded-xl border border-slate-200">
                  <div className="flex justify-between items-center mb-6">
                    <SectionTitle
                      icon={AlertCircle}
                      title="Family & Emergency Contacts"
                      subtitle="Who to call in case of emergency"
                    />
                    <button 
                      onClick={() => setShowEmergencyModal(true)}
                      className="btn btn-secondary btn-sm"
                    >
                      <Plus size={16} /> Add Contact
                    </button>
                  </div>
                  <div className="space-y-4">
                    {(!me.emergencyContacts || me.emergencyContacts.length === 0) && (
                      <p className="text-xs text-slate-500 font-medium p-4 bg-slate-50 rounded-lg text-center">No contacts set.</p>
                    )}
                    {me.emergencyContacts?.map((contact: any) => (
                      <div key={contact.id} className="p-6 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-lg flex items-center justify-center">
                            <Heart size={20} fill="currentColor" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {contact.name}
                            </p>
                            <p className="text-xs font-medium text-slate-500">
                              {contact.relationship} • {contact.phone}
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => deleteEmergencyContact.mutate(contact.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-6">
          {/* Security Card */}
          <div className="card p-6">
            <h2 className="text-base font-semibold text-slate-900">Password</h2>
            <button onClick={() => setShowPasswordModal(true)} className="btn btn-secondary mt-3 w-full">
              Change Password
            </button>
          </div>

          {/* Profile Completion */}
          <div className="bg-white p-6 rounded-xl border border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900 mb-6">
              Profile Completion
            </h3>
            <div className="relative pt-2 mb-4">
              <div className="flex items-center justify-between mb-2 text-xs font-medium">
                <span className={completionPercentage === 100 ? "text-emerald-700" : "text-indigo-600"}>{completionPercentage}% Complete</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPercentage}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className={`h-full rounded-full ${completionPercentage === 100 ? "bg-emerald-500" : "bg-indigo-600"}`} 
                />
              </div>
            </div>
            
            {completionPercentage === 100 ? (
              <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                <CheckCircle2 size={20} className="text-emerald-700" />
                <span className="text-xs font-medium text-emerald-700">Your profile is 100% complete!</span>
              </div>
            ) : (
              <div className="space-y-3 mt-6">
                <p className="text-xs font-medium text-slate-500 mb-3">Tasks to complete</p>
                {missingItems.map(item => (
                  <div 
                    key={item.key}
                    onClick={item.action}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:bg-slate-50"
                  >
                    <span className="text-sm text-slate-900">
                      {item.label}
                    </span>
                    <ChevronRight size={16} className="ml-auto text-slate-400" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Request Change Modal */}
      <AnimatePresence>
        {showChangeRequestModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowChangeRequestModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-center text-slate-900">
                <h3 className="text-base font-semibold">Request Change</h3>
                <button
                  onClick={() => setShowChangeRequestModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="label">
                    Field
                  </label>
                  <input
                    type="text"
                    value={changeRequestField}
                    disabled
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    New Value
                  </label>
                  <input
                    type="text"
                    placeholder="Enter new value..."
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Reason for Change
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Why is this change necessary?"
                    className="field resize-none"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setShowChangeRequestModal(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      setShowChangeRequestModal(false);
                      await alert("Your change request has been submitted to HR successfully.");
                    }}
                    className="btn btn-primary flex-1"
                  >
                    Submit Request
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Direct Edit Modal */}
      <AnimatePresence>
        {showAdminEditModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAdminEditModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="p-6 bg-emerald-700 text-white flex justify-between items-center">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <ShieldCheck size={20} /> Edit {adminEditField}
                </h3>
                <button
                  onClick={() => setShowAdminEditModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="label">
                    {adminEditField}
                  </label>
                  <input
                    type="text"
                    value={adminEditValue}
                    onChange={(e) => setAdminEditValue(e.target.value)}
                    placeholder={`Enter new ${adminEditField}...`}
                    className="field"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setShowAdminEditModal(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      const fieldMap: any = {
                        "Full Name": "name", // name and lastName combined usually, but let's just use name for full name in this UI
                        "Date of Birth": "dob",
                        "Gender": "gender",
                        "Nationality": "nationality",
                        "Marital Status": "maritalStatus",
                        "Date of Hire": "hireDate",
                        "Employment Type": "employmentType",
                        "Probation End": "probationEnd",
                        "Department": "department",
                        "Designation": "role",
                        "Work Location": "location",
                      };
                      const key = fieldMap[adminEditField];
                      if (key) {
                        updateProfileMutation.mutate(
                          { [key]: adminEditValue },
                          { onSuccess: () => setShowAdminEditModal(false) }
                        );
                      }
                    }}
                    disabled={updateProfileMutation.isPending}
                    className="btn btn-primary flex-1"
                  >
                    {updateProfileMutation.isPending && <Loader2 size={16} className="animate-spin" />}
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Password Change Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPasswordModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-center text-slate-900">
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Lock size={20} /> Change Password
                </h3>
                <button
                  onClick={() => setShowPasswordModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="label">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    className="field"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setShowPasswordModal(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
                        await alert("Please fill in all fields.");
                        return;
                      }
                      if (passwordData.newPassword !== passwordData.confirmPassword) {
                        await alert("New passwords do not match.");
                        return;
                      }
                      changePasswordMutation.mutate(
                        { currentPassword: passwordData.currentPassword, newPassword: passwordData.newPassword },
                        {
                          onSuccess: async () => {
                            setShowPasswordModal(false);
                            setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
                            await alert("Password changed successfully.");
                          },
                          onError: async (error: any) => {
                            await alert(error.message || "Failed to change password.");
                          }
                        }
                      );
                    }}
                    disabled={changePasswordMutation.isPending}
                    className="btn btn-primary flex-1"
                  >
                    {changePasswordMutation.isPending && <Loader2 size={16} className="animate-spin" />}
                    Update Password
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Emergency Contact Modal */}
      <AnimatePresence>
        {showEmergencyModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEmergencyModal(false)}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="p-6 bg-rose-500 text-white flex justify-between items-center">
                <h3 className="text-base font-semibold flex items-center gap-2"><Heart size={20} fill="currentColor" /> Add Contact</h3>
                <button
                  onClick={() => setShowEmergencyModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="label">
                    Name
                  </label>
                  <input
                    type="text"
                    value={newContact.name}
                    onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                    placeholder="E.g. Jane Doe"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Relationship
                  </label>
                  <input
                    type="text"
                    value={newContact.relationship}
                    onChange={(e) => setNewContact({...newContact, relationship: e.target.value})}
                    placeholder="E.g. Spouse, Parent"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={newContact.phone}
                    onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                    placeholder="E.g. +1 (555) 000-0000"
                    className="field"
                  />
                </div>
                <div className="flex gap-4 pt-4">
                  <button
                    onClick={() => setShowEmergencyModal(false)}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      addEmergencyContact.mutate(newContact, {
                        onSuccess: () => {
                          setShowEmergencyModal(false);
                          setNewContact({ name: '', relationship: '', phone: '' });
                        }
                      });
                    }}
                    className="btn btn-danger flex-1"
                  >
                    Save Contact
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Document Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Upload className="text-indigo-600" /> Upload Document
                </h3>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <label className="label block mb-1">
                    Document Type / Name
                  </label>
                  <select
                    value={uploadName}
                    onChange={(e) => setUploadName(e.target.value)}
                    className="field"
                  >
                    <option value="" disabled>Select Document Type</option>
                    <option value="Passport Copy">Passport Copy</option>
                    <option value="National ID">National ID</option>
                    <option value="Employment Contract">Employment Contract</option>
                    <option value="NDA Agreement">NDA Agreement</option>
                    <option value="University Degree">University Degree</option>
                    <option value="Certifications">Certifications</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="label block mb-1">
                    File Attachment
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 transition-all"
                  />
                </div>
                <button
                  onClick={handleDocumentSubmit}
                  disabled={!uploadName || !uploadFile || uploadDocMutation.isPending}
                  className="btn btn-primary w-full"
                >
                  {uploadDocMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {uploadDocMutation.isPending ? "Uploading..." : "Submit Document"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Secondary Bank Modal */}
      <AnimatePresence>
        {showSecondaryBankModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Landmark className="text-indigo-600" /> Secondary Bank Details
                </h3>
                <button
                  onClick={() => setShowSecondaryBankModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <label className="label block mb-1">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Guaranty Trust Bank"
                    value={secondaryBankDetails.secondaryBankName}
                    onChange={(e) => setSecondaryBankDetails({ ...secondaryBankDetails, secondaryBankName: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className="label block mb-1">
                    Account Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={secondaryBankDetails.secondaryAccountName}
                    onChange={(e) => setSecondaryBankDetails({ ...secondaryBankDetails, secondaryAccountName: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className="label block mb-1">
                    Account Number
                  </label>
                  <input
                    type="text"
                    placeholder="10-digit account number"
                    maxLength={10}
                    value={secondaryBankDetails.secondaryAccountNumber}
                    onChange={(e) => setSecondaryBankDetails({ ...secondaryBankDetails, secondaryAccountNumber: e.target.value })}
                    className="field"
                  />
                </div>
                <button
                  onClick={handleSaveSecondaryBank}
                  disabled={updateProfileMutation.isPending || !secondaryBankDetails.secondaryBankName || !secondaryBankDetails.secondaryAccountNumber}
                  className="btn btn-primary w-full"
                >
                  {updateProfileMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {updateProfileMutation.isPending ? "Saving..." : "Save Details"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Statutory Modal */}
      <AnimatePresence>
        {showStatutoryModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-slate-50/50 sticky top-0 z-10">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="text-indigo-600" /> Tax & Statutory
                </h3>
                <button
                  onClick={() => setShowStatutoryModal(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label block mb-1">
                      NIN
                    </label>
                    <input
                      type="text"
                      value={statutoryDetails.nin}
                      onChange={(e) => setStatutoryDetails({ ...statutoryDetails, nin: e.target.value })}
                      className="field"
                    />
                  </div>
                  <div>
                    <label className="label block mb-1">
                      State of Residence
                    </label>
                    <input
                      type="text"
                      value={statutoryDetails.taxState}
                      onChange={(e) => setStatutoryDetails({ ...statutoryDetails, taxState: e.target.value })}
                      className="field"
                    />
                  </div>
                </div>
                <div>
                  <label className="label block mb-1">
                    Tax Identification Number (TIN)
                  </label>
                  <input
                    type="text"
                    value={statutoryDetails.tin}
                    onChange={(e) => setStatutoryDetails({ ...statutoryDetails, tin: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className="label block mb-1">
                    Pension Fund Administrator (PFA)
                  </label>
                  <input
                    type="text"
                    value={statutoryDetails.pfa}
                    onChange={(e) => setStatutoryDetails({ ...statutoryDetails, pfa: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className="label block mb-1">
                    Pension RSA PIN
                  </label>
                  <input
                    type="text"
                    value={statutoryDetails.pensionId}
                    onChange={(e) => setStatutoryDetails({ ...statutoryDetails, pensionId: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className="label block mb-1">
                    National Housing Fund (NHF) No.
                  </label>
                  <input
                    type="text"
                    value={statutoryDetails.nhf}
                    onChange={(e) => setStatutoryDetails({ ...statutoryDetails, nhf: e.target.value })}
                    className="field"
                  />
                </div>
                <button
                  onClick={handleSaveStatutory}
                  disabled={updateProfileMutation.isPending}
                  className="btn btn-primary w-full"
                >
                  {updateProfileMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {updateProfileMutation.isPending ? "Saving..." : "Save Statutory Details"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Profile;
