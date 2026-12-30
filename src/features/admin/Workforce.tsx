import { humanize } from '../../utils/humanize';
import React, { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
// Added Check icon to the imports from lucide-react to fix errors on lines 406, 478, and 485
// Added FileCheck icon to the imports to fix error on line 833
import {
  Search,
  Filter,
  UserPlus,
  X,
  Briefcase,
  User,
  DollarSign,
  ArrowRight,
  Upload,
  Camera,
  CheckCircle2,
  Send,
  ShieldAlert,
  Phone,
  Trash,
  Check,
  FileCheck,
  Pencil,
} from "lucide-react";
import { Avatar, PageHeader, StatusBadge } from "../../components/ui";
import { formatDate } from "../../utils/formatDate";
import { usePopup } from "../../components/PopupProvider";
import { Employee } from "../../types/index";
import { useEmployees, useCreateEmployee, useDeleteAdminEmployee, useUpdateAdminEmployee, useDepartments, useRoles } from "../../api/client";
import Celebration from "../../components/Celebration";
import EmployeeDetail from "./EmployeeDetail";

const Workforce: React.FC = () => {
  const { data: employees = [] } = useEmployees();
  const { data: departments = [] } = useDepartments();
  const { data: customRoles = [] } = useRoles();
  const createEmployeeMutation = useCreateEmployee();
  const deleteEmployeeMutation = useDeleteAdminEmployee();
  const updateEmployeeMutation = useUpdateAdminEmployee();
  const { alert: popupAlert, confirm } = usePopup();

  const [formData, setFormData] = useState<any>({
    role: "Software Engineer",
    department: "Engineering",
    employmentType: "Full-time",
    status: "active",
    salary: 120000,
    emergencyContacts: [{ name: "", relationship: "Spouse", phone: "", email: "", isPrimary: true }],
  });

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (sessionStorage.getItem("triggerOnboardingWizard") === "true") {
      setIsWizardOpen(true);
      setWizardStep(1);
      sessionStorage.removeItem("triggerOnboardingWizard");
    }
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [isFilterSidebarOpen, setIsFilterSidebarOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null,
  );
  const [celebrating, setCelebrating] = useState(false);
  const [createdEmployeePassword, setCreatedEmployeePassword] = useState<{name: string, pass: string} | null>(null);

  // Filters State
  const [filters, setFilters] = useState({
    dept: [] as string[],
    location: [] as string[],
    type: [] as string[],
    status: [] as string[],
  });

  const triggerCelebration = () => {
    setCelebrating(true);
    setTimeout(() => setCelebrating(false), 3000);
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchesSearch =
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDept =
        filters.dept.length === 0 || filters.dept.includes(emp.department);
      const matchesStatus =
        filters.status.length === 0 || filters.status.includes(emp.status);
      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [searchTerm, filters, employees]);

  const toggleSelect = (id: string) => {
    setSelectedEmployees((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const renderWizardStep = () => {
    switch (wizardStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <User size={20} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                1. Basic Information
              </h3>
            </div>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-40 h-40 bg-slate-50 border-4 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-500 group hover:border-indigo-400 transition-all cursor-pointer shrink-0">
                <Camera size={24} />
                <span className="text-xs font-medium mt-2">
                  Upload Photo
                </span>
              </div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="label">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={formData.name || ""}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (errors.name) setErrors({ ...errors, name: "" });
                    }}
                    placeholder="John"
                    className={`w-full px-6 py-4 bg-slate-50 rounded-lg font-semibold ${errors.name ? 'ring-2 ring-rose-500 bg-rose-50 text-rose-600' : ''}`}
                  />
                  {errors.name && <p className="text-rose-600 text-xs font-medium mt-1">{errors.name}</p>}
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Middle Name
                  </label>
                  <input
                    type="text"
                    placeholder="Quincy"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={formData.lastName || ""}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Doe"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Employee ID
                  </label>
                  <input
                    type="text"
                    disabled
                    placeholder="Auto-generated"
                    className="field"
                  />
                </div>
                <div className="space-y-2 col-span-1 md:col-span-2">
                  <label className="label">
                    Personal Email
                  </label>
                  <input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (errors.email) setErrors({ ...errors, email: "" });
                    }}
                    placeholder="john.doe@gmail.com"
                    className={`w-full px-6 py-4 bg-slate-50 rounded-lg font-semibold ${errors.email ? 'ring-2 ring-rose-500 bg-rose-50 text-rose-600' : ''}`}
                  />
                  {errors.email && <p className="text-rose-600 text-xs font-medium mt-1">{errors.email}</p>}
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phone || ""}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 (555) 000-0000"
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={formData.dob || ""}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="field"
                  />
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Gender
                  </label>
                  <select 
                    value={formData.gender || "Select..."}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="field"
                  >
                    <option>Select...</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Non-binary</option>
                    <option>Prefer not to say</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Marital Status
                  </label>
                  <select 
                    value={formData.maritalStatus || "Select..."}
                    onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                    className="field"
                  >
                    <option>Select...</option>
                    <option>Single</option>
                    <option>Married</option>
                    <option>Divorced</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="label">
                    Nationality
                  </label>
                  <select 
                    value={formData.nationality || "Select Country..."}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                    className="field"
                  >
                    <option>Select Country...</option>
                    <option>United States</option>
                    <option>United Kingdom</option>
                    <option>Nigeria</option>
                    <option>Canada</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Briefcase size={20} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                2. Employment Details
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="label">
                  Employment Type
                </label>
                <select 
                  value={formData.employmentType || "Full-time"}
                  onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                  className="field"
                >
                  <option>Full-time</option>
                  <option>Contract</option>
                  <option>Intern</option>
                  <option>Consultant</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">
                  Department
                </label>
                <select
                  value={formData.departmentId || ""}
                  onChange={(e) => {
                    const dept = departments.find((d: any) => d.id === e.target.value);
                    setFormData({
                      ...formData,
                      departmentId: e.target.value || undefined,
                      department: dept ? dept.name : formData.department,
                    });
                    if (errors.department) setErrors({ ...errors, department: "" });
                  }}
                  className={`w-full px-6 py-4 bg-slate-50 rounded-lg font-semibold appearance-none ${errors.department ? 'ring-2 ring-rose-500 bg-rose-50 text-rose-600' : ''}`}
                >
                  <option value="">Select department...</option>
                  {departments.map((d: any) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
                {errors.department && <p className="text-rose-600 text-xs font-medium mt-1">{errors.department}</p>}
              </div>
              <div className="space-y-2">
                <label className="label">
                  Custom Role (optional)
                </label>
                <select
                  value={formData.customRoleId || ""}
                  onChange={(e) => setFormData({ ...formData, customRoleId: e.target.value || null })}
                  className="field"
                >
                  <option value="">None — base role only</option>
                  {customRoles.map((r: any) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">
                  Job Title
                </label>
                <input
                  type="text"
                  value={formData.role || ""}
                  onChange={(e) => {
                    setFormData({ ...formData, role: e.target.value });
                    if (errors.role) setErrors({ ...errors, role: "" });
                  }}
                  placeholder="e.g. Senior Backend Dev"
                  className={`w-full px-6 py-4 bg-slate-50 rounded-lg font-semibold ${errors.role ? 'ring-2 ring-rose-500 bg-rose-50 text-rose-600' : ''}`}
                />
                {errors.role && <p className="text-rose-600 text-xs font-medium mt-1">{humanize(errors.role)}</p>}
              </div>
              <div className="space-y-2">
                <label className="label">
                  Work Location
                </label>
                <select 
                  value={formData.location || "HQ - New York"}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="field"
                >
                  <option>HQ - New York</option>
                  <option>Lagos Hub</option>
                  <option>London Office</option>
                  <option>Remote</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">
                  Date of Hire
                </label>
                <input
                  type="date"
                  value={formData.hireDate || ""}
                  onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                  className="field"
                />
              </div>
              <div className="space-y-2">
                <label className="label">
                  Probation Period (Months)
                </label>
                <input
                  type="number"
                  defaultValue={3}
                  className="field"
                />
              </div>
              <div className="space-y-2">
                <label className="label">
                  Employment Status
                </label>
                <select className="field">
                  <option>Active</option>
                  <option>Probation</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="label">
                  Reporting Manager
                </label>
                <input
                  type="text"
                  value={formData.managerName || ""}
                  onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                  placeholder="Search manager..."
                  className="field"
                />
              </div>
              <div className="space-y-2">
                <label className="label">
                  Work Email
                </label>
                <input
                  type="text"
                  placeholder="Auto-generated"
                  className="field"
                />
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <DollarSign size={20} />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                3. Compensation
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="label">
                    Salary Structure Template
                  </label>
                  <select className="field">
                    <option>Standard Corporate</option>
                    <option>Consultant Retainer</option>
                    <option>Executive Package</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="label">
                      Basic Salary
                    </label>
                    <input
                      type="number"
                      value={formData.salary || ""}
                      onChange={(e) => {
                        setFormData({ ...formData, salary: Number(e.target.value) });
                        if (errors.salary) setErrors({ ...errors, salary: "" });
                      }}
                      placeholder="0.00"
                      className={`w-full px-6 py-4 bg-slate-50 rounded-lg font-semibold text-indigo-600 ${errors.salary ? 'ring-2 ring-rose-500 bg-rose-50' : ''}`}
                    />
                    {errors.salary && <p className="text-rose-600 text-xs font-medium mt-1">{errors.salary}</p>}
                  </div>
                  <div className="space-y-2">
                    <label className="label">
                      Currency
                    </label>
                    <select className="field">
                      <option>NGN (₦)</option>
                      <option>USD ($)</option>
                      <option>GBP (£)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                <h4 className="text-sm font-semibold text-slate-500 mb-6">
                  Standard Allowances
                </h4>
                <div className="space-y-4">
                  {[
                    { l: "Housing Allowance", v: "20%" },
                    { l: "Transport Allowance", v: "10%" },
                    { l: "Utility Stipend", v: "Fixed ₦80,000" },
                  ].map((a, i) => (
                    <div
                      key={i}
                      className="flex justify-between items-center text-sm"
                    >
                      <span className="font-semibold text-slate-500">{a.l}</span>
                      <span className="font-semibold text-slate-900">{a.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
              <div className="w-20 h-20 bg-emerald-50 text-emerald-700 rounded-xl flex items-center justify-center">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Final Review & Sign-off
                </h2>
                <p className="text-slate-500 font-medium">
                  Verify all lifecycle configurations before formal commitment.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-6 relative overflow-hidden">
                  <h4 className="text-sm font-semibold text-slate-500 relative z-10">
                    Employee Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-6 relative z-10">
                    {[
                      { l: "Full Name", v: `${formData.name || 'Pending'} ${formData.lastName || ''}`.trim() || 'Pending' },
                      { l: "Email", v: formData.email || 'Pending' },
                      { l: "Phone", v: formData.phone || 'Pending' },
                      { l: "DOB", v: formData.dob || 'Pending' },
                      { l: "Gender", v: formData.gender || 'Pending' },
                      { l: "Nationality", v: formData.nationality || 'Pending' },
                      { l: "Marital Status", v: formData.maritalStatus || 'Pending' },
                      { l: "Role & Dept", v: `${formData.role || 'Pending'} • ${formData.department || 'Pending'}` },
                      { l: "Employment Type", v: formData.employmentType || 'Pending' },
                      { l: "Start Date", v: formData.hireDate || 'Pending' },
                      { l: "Location", v: formData.location || 'Pending' },
                      { l: "Direct Manager", v: formData.managerName || 'Pending' },
                    ].map((item, i) => (
                      <div key={i}>
                        <p className="text-xs font-medium text-slate-500 mb-1">
                          {item.l}
                        </p>
                        <p className="text-sm font-medium text-slate-900 break-all">
                          {item.v}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-6">
                  <h4 className="text-sm font-semibold text-slate-500">
                    Financial Setup
                  </h4>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-medium text-slate-500 text-xs">
                        Annual Gross Pay
                      </span>
                      <span className="font-semibold text-indigo-600 font-mono text-base">
                        {formData.salary ? `₦${Number(formData.salary).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : 'Pending'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-t border-slate-200 pt-4">
                      <span className="font-medium text-slate-500 text-xs">
                        Payout Method
                      </span>
                      <span className="font-semibold text-slate-900">{formData.payoutMethod || 'Pending'}</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-6">
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 space-y-6 relative overflow-hidden">
                  <h4 className="text-sm font-semibold text-slate-500 relative z-10">
                    Statutory & Banking
                  </h4>
                  <div className="grid grid-cols-2 gap-6 relative z-10">
                    {[
                      { l: "Tax ID (TIN)", v: formData.tin || 'Pending' },
                      { l: "PFA", v: formData.pfa || 'Pending' },
                      { l: "Pension ID", v: formData.pensionId || 'Pending' },
                      { l: "Bank Name", v: formData.bankName || 'Pending' },
                      { l: "Account No.", v: formData.accountNumber || 'Pending' },
                      { l: "Account Name", v: formData.accountName || 'Pending' },
                    ].map((item, i) => (
                      <div key={i}>
                        <p className="text-xs font-medium text-slate-500 mb-1">
                          {item.l}
                        </p>
                        <p className="text-sm font-medium text-slate-900 break-all">
                          {item.v}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card p-6 relative text-slate-900">
                  <h4 className="text-base font-semibold mb-6">
                    Onboarding Automation
                  </h4>
                  <div className="space-y-6 mb-6">
                    <div className="flex items-start gap-4">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500 flex items-center justify-center mt-1">
                        <Check size={16}  />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          Auto-generate Employment Contract
                        </p>
                        <p className="text-xs text-slate-500">
                          Based on Corporate Template V4
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="w-6 h-6 rounded-lg bg-indigo-500 flex items-center justify-center mt-1">
                        <Check size={16}  />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          Initiate Welcome Drip Sequence
                        </p>
                        <p className="text-xs text-slate-500">
                          7-day culture immersion emails
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 bg-slate-50 p-6 rounded-xl border border-slate-200">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="w-10 h-6 bg-emerald-500 rounded-full relative flex items-center px-1 transition-colors">
                        <div className="w-4 h-4 bg-white rounded-full ml-auto" />
                      </div>
                      <span className="text-xs font-medium">
                        Send Welcome Package Instantly
                      </span>
                    </label>
                  </div>
                </div>
                <div className="bg-amber-50 p-6 rounded-xl border border-amber-100 flex items-start gap-4">
                  <ShieldAlert className="text-amber-700 shrink-0" size={20} />
                  <p className="text-xs font-medium text-amber-800">
                    "Contract signing will be routed via ZenSign integration.
                    Background check will commence upon creation."
                  </p>
                </div>
              </section>
            </div>
          </div>
        );
      default:
        return (
          <div className="py-12 text-center text-slate-400 font-medium">
            Module under configuration...
          </div>
        );
    }
  };

  if (selectedEmployeeId) {
    const emp = employees.find((e) => e.id === selectedEmployeeId);
    return (
      <EmployeeDetail
        employee={emp!}
        onBack={() => setSelectedEmployeeId(null)}
      />
    );
  }

  return (
    <div className="space-y-6 pb-12 relative">
      <Celebration active={celebrating} />
      
      {/* Password Modal */}
      <AnimatePresence>
        {createdEmployeePassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-xl p-6 max-w-lg w-full shadow-xl"
            >
              <div className="w-20 h-20 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mb-6 mx-auto">
                <CheckCircle2 size={24} />
              </div>
              <h3 className="text-base font-semibold text-center mb-2 text-slate-900">Employee Created!</h3>
              <p className="text-sm font-medium text-slate-500 text-center mb-6">
                {createdEmployeePassword.name} has been successfully added to the workforce.
              </p>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6 text-center space-y-4">
                <p className="text-xs font-medium text-slate-500">Temporary Password</p>
                <p className="text-2xl font-mono font-semibold text-slate-500 select-all">
                  {createdEmployeePassword.pass}
                </p>
                <p className="text-xs font-medium text-amber-700 bg-amber-50 py-2 rounded-lg">
                  Please securely share this with the employee. They will be forced to change it on their first login.
                </p>
              </div>

              <button
                onClick={() => setCreatedEmployeePassword(null)}
                className="btn btn-primary w-full"
              >
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PageHeader
        title="Employees"
        description={
          filteredEmployees.length === employees.length
            ? `${employees.length} people`
            : `${filteredEmployees.length} of ${employees.length} people`
        }
        actions={
          <button
            onClick={() => {
              setIsWizardOpen(true);
              setWizardStep(1);
            }}
            className="btn btn-primary"
          >
            <UserPlus size={16} /> Add employee
          </button>
        }
      />

      <div className="card overflow-hidden">
        {selectedEmployees.length > 0 ? (
          <div className="flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-indigo-50 px-6">
            <p className="text-sm font-medium text-slate-900">{selectedEmployees.length} selected</p>
            <div className="flex gap-2">
              <button onClick={() => setSelectedEmployees([])} className="btn btn-ghost">
                Clear
              </button>
              <button
                onClick={async () => {
                  if (await confirm(`Are you sure you want to delete ${selectedEmployees.length} employees?`)) {
                    Promise.all(selectedEmployees.map(id => deleteEmployeeMutation.mutateAsync(id))).then(() => setSelectedEmployees([]));
                  }
                }}
                className="btn btn-danger-quiet"
              >
                <Trash size={16} /> Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-16 items-center gap-2 border-b border-slate-200 px-6">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="search"
                aria-label="Search employees"
                placeholder="Search by name, ID or email"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="field pl-12"
              />
            </div>
            <button onClick={() => setIsFilterSidebarOpen(true)} className="btn btn-secondary">
              <Filter size={16} /> Filters
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="w-12 py-3 pl-6">
                  <input
                    type="checkbox"
                    aria-label="Select everyone"
                    className="block h-4 w-4"
                    checked={filteredEmployees.length > 0 && filteredEmployees.every((e) => selectedEmployees.includes(e.id))}
                    onChange={(e) => setSelectedEmployees(e.target.checked ? filteredEmployees.map((x) => x.id) : [])}
                  />
                </th>
                <th className="px-3 py-3 font-medium">Name</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">Department</th>
                <th className="hidden px-3 py-3 font-medium lg:table-cell">Manager</th>
                <th className="hidden px-3 py-3 font-medium lg:table-cell">Joined</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="hidden py-3 pr-6 sm:table-cell"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredEmployees.map((emp) => {
                const fullName = [emp.name, emp.lastName].filter(Boolean).join(" ");
                return (
                  <tr
                    key={emp.id}
                    onClick={() => setSelectedEmployeeId(emp.id)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="py-3 pl-6" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={`Select ${fullName}`}
                        className="block h-4 w-4"
                        checked={selectedEmployees.includes(emp.id)}
                        onChange={() => toggleSelect(emp.id)}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={fullName} src={emp.avatar} />
                        <div className="min-w-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEmployeeId(emp.id);
                            }}
                            className="block text-left font-medium text-slate-900"
                          >
                            {fullName}
                          </button>
                          <p className="text-slate-500">{humanize(emp.role)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-3 py-3 md:table-cell">
                      <p className="text-slate-700">{emp.department || "—"}</p>
                      <p className="text-slate-500">{emp.location}</p>
                    </td>
                    <td className="hidden px-3 py-3 text-slate-700 lg:table-cell">{emp.managerName || "—"}</td>
                    <td className="hidden whitespace-nowrap px-3 py-3 tabular-nums text-slate-700 lg:table-cell">
                      {formatDate(emp.hireDate)}
                    </td>
                    <td className="px-3 py-3"><StatusBadge status={emp.status} /></td>
                    <td className="hidden py-3 pr-6 sm:table-cell">
                      <div className="flex justify-end gap-1">
                        <button
                          aria-label={`Edit ${fullName}`}
                          title="Edit"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFormData(emp);
                            setIsWizardOpen(true);
                            setWizardStep(1);
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          aria-label={`Delete ${fullName}`}
                          title="Delete"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (await confirm("Are you sure you want to delete this employee?")) {
                              deleteEmployeeMutation.mutate(emp.id);
                            }
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                        >
                          <Trash size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredEmployees.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              {employees.length === 0 ? "No employees yet. Add the first one to get started." : "No one matches this search."}
            </p>
          )}
        </div>
      </div>

      {/* Filters Sidebar Overlay */}
      <AnimatePresence>
        {isFilterSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterSidebarOpen(false)}
              className="fixed inset-0 z-dialog bg-slate-900/40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-dialog p-6 flex flex-col"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-slate-900">
                  Advanced Filters
                </h2>
                <button
                  onClick={() => setIsFilterSidebarOpen(false)}
                  className="btn btn-ghost btn-icon btn-sm"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-6 flex-1 overflow-y-auto scrollbar-hide">
                <section>
                  <h4 className="text-sm font-semibold text-slate-500 mb-6">
                    Departments
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {departments.map((dept: any) => dept.name).map((d: string) => (
                      <button
                        key={d}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            dept: prev.dept.includes(d)
                              ? prev.dept.filter((i) => i !== d)
                              : [...prev.dept, d],
                          }))
                        }
                        className={`px-4 py-3 rounded-lg text-xs font-medium border-2 transition-all ${filters.dept.includes(d) ? "bg-indigo-50 border-indigo-600 text-indigo-600" : "bg-slate-50 border-transparent text-slate-500"}`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </section>

                <section>
                  <h4 className="text-sm font-semibold text-slate-500 mb-6">
                    Employment Status
                  </h4>
                  <div className="space-y-3">
                    {["Active", "Probation", "Notice Period", "Inactive"].map(
                      (s) => (
                        <button
                          key={s}
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              status: prev.status.includes(s.toLowerCase())
                                ? prev.status.filter(
                                    (i) => i !== s.toLowerCase(),
                                  )
                                : [...prev.status, s.toLowerCase()],
                            }))
                          }
                          className={`w-full px-6 py-4 flex justify-between items-center rounded-lg border-2 transition-all ${filters.status.includes(s.toLowerCase()) ? "bg-indigo-50 border-indigo-600 text-indigo-600" : "bg-slate-50 border-transparent text-slate-500"}`}
                        >
                          <span className="text-xs font-medium">
                            {s}
                          </span>
                          {filters.status.includes(s.toLowerCase()) && (
                            <CheckCircle2 size={16} />
                          )}
                        </button>
                      ),
                    )}
                  </div>
                </section>
              </div>

              <div className="pt-6 border-t border-slate-200 flex gap-4">
                <button
                  onClick={() =>
                    setFilters({ dept: [], location: [], type: [], status: [] })
                  }
                  className="btn btn-secondary flex-1"
                >
                  Reset All
                </button>
                <button
                  onClick={() => setIsFilterSidebarOpen(false)}
                  className="btn btn-primary"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Hiring Wizard Modal */}
      <AnimatePresence>
        {isWizardOpen && (
          <div className="fixed inset-0 z-dialog flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsWizardOpen(false);
                setWizardStep(1);
              }}
              className="absolute inset-0 bg-slate-900/40"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-6xl max-h-dialog rounded-xl shadow-xl overflow-hidden flex flex-col"
            >
              <div className="bg-white border-b border-slate-200 p-6 flex justify-between items-start shrink-0 text-slate-900">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-indigo-600 rounded-xl flex items-center justify-center">
                    <UserPlus size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold">
                      Onboard New Talent
                    </h2>
                    <p className="text-slate-500 text-sm font-medium mt-1">
                      Step {wizardStep} of 4 • Employee Lifecycle Configuration
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((s) => (
                    <div
                      key={s}
                      className={`h-1.5 transition-all duration-500 rounded-full ${wizardStep >= s ? "w-10 bg-indigo-500" : "w-2 bg-slate-50"}`}
                    />
                  ))}
                </div>
              </div>

              {/* Step Navigation Progress Bar */}
              <div className="bg-slate-50 border-b border-slate-200 flex overflow-x-auto scrollbar-hide shrink-0">
                {[
                  { id: 1, label: "Identity", icon: <User size={16} /> },
                  {
                    id: 2,
                    label: "Job Details",
                    icon: <Briefcase size={16} />,
                  },
                  {
                    id: 3,
                    label: "Compensation",
                    icon: <DollarSign size={16} />,
                  },
                  {
                    id: 4,
                    label: "Finalize",
                    icon: <CheckCircle2 size={16} />,
                  },
                ].map((s) => (
                  <div
                    key={s.id}
                    className={`flex-1 min-w-32 flex items-center justify-center gap-2 py-4 text-xs font-medium border-b-2 transition-all ${wizardStep === s.id ? "bg-white border-indigo-600 text-indigo-600" : "border-transparent text-slate-500"}`}
                  >
                    {s.icon} {s.label}
                  </div>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={wizardStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                  >
                    {renderWizardStep()}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      setIsWizardOpen(false);
                      setWizardStep(1);
                      setFormData({
                        role: "Software Engineer",
                        department: "Engineering",
                        employmentType: "Full-time",
                        status: "active",
                        salary: 120000,
                        emergencyContacts: [{ name: "", relationship: "Spouse", phone: "", email: "", isPrimary: true }],
                      });
                    }}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setWizardStep((prev) => Math.max(1, prev - 1))}
                    className={`px-6 py-4 bg-white border border-slate-200 text-slate-600 rounded-lg font-medium text-xs transition-all ${wizardStep === 1 ? "opacity-30 pointer-events-none" : "hover:bg-slate-100"}`}
                  >
                    Go Back
                  </button>
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      if (!formData.name || !formData.lastName || !formData.email) {
                        popupAlert("Please fill in Name, Last Name, and Email to save a draft.");
                        return;
                      }
                      const payload = {
                        ...formData,
                        hireDate: formData.hireDate || new Date().toISOString().split("T")[0],
                        status: "draft",
                      };
                      const handleSuccess = (data: any) => {
                        setIsWizardOpen(false);
                        setWizardStep(1);
                        popupAlert("Draft saved successfully.");
                        setFormData({
                          role: "Software Engineer",
                          department: "Engineering",
                          employmentType: "Full-time",
                          status: "active",
                          salary: 120000,
                          emergencyContacts: [{ name: "", relationship: "Spouse", phone: "", email: "", isPrimary: true }],
                        });
                      };
                      const handleError = (error: any) => {
                        popupAlert(error.message || "An error occurred");
                      };

                      if (formData.id) {
                        updateEmployeeMutation.mutate({ id: formData.id, data: payload }, { onSuccess: handleSuccess, onError: handleError });
                      } else {
                        createEmployeeMutation.mutate(payload, { onSuccess: handleSuccess, onError: handleError });
                      }
                    }}
                    className="btn btn-secondary"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={createEmployeeMutation.isPending || updateEmployeeMutation.isPending}
                    onClick={() => {
                      if (wizardStep === 1) {
                        const newErrors: Record<string, string> = {};
                        if (!formData.name) newErrors.name = "First Name is required";
                        if (!formData.email) newErrors.email = "Personal Email is required";
                        if (Object.keys(newErrors).length > 0) {
                          setErrors(newErrors);
                          popupAlert("Please provide Name and Email to continue.");
                          return;
                        }
                      }
                      if (wizardStep === 2) {
                        const newErrors: Record<string, string> = {};
                        if (!formData.role) newErrors.role = "Job Title is required";
                        if (!formData.department) newErrors.department = "Department is required";
                        if (Object.keys(newErrors).length > 0) {
                          setErrors(newErrors);
                          popupAlert("Please provide Role and Department to continue.");
                          return;
                        }
                      }
                      if (wizardStep === 3) {
                        const newErrors: Record<string, string> = {};
                        if (!formData.salary) newErrors.salary = "Basic Salary is required";
                        if (Object.keys(newErrors).length > 0) {
                          setErrors(newErrors);
                          popupAlert("Please provide Basic Salary to continue.");
                          return;
                        }
                      }

                      setErrors({});
                      if (wizardStep < 4) setWizardStep((prev) => prev + 1);
                      else {
                        const payload = {
                          ...formData,
                          hireDate: formData.hireDate || new Date().toISOString().split("T")[0],
                          // New people and finished drafts start onboarding. Anyone else keeps their status.
                          status: formData.id && formData.status !== "draft" ? formData.status : "onboarding",
                        };
                        const handleSuccess = (data: any) => {
                          setIsWizardOpen(false);
                          setWizardStep(1);
                          triggerCelebration();
                          if (!formData.id && data && data.temporaryPassword) {
                            setCreatedEmployeePassword({
                              name: `${formData.name || ''} ${formData.lastName || ''}`.trim(),
                              pass: data.temporaryPassword
                            });
                          }
                          setFormData({
                            role: "Software Engineer",
                            department: "Engineering",
                            employmentType: "Full-time",
                            status: "active",
                            salary: 120000,
                            emergencyContacts: [{ name: "", relationship: "Spouse", phone: "", email: "", isPrimary: true }],
                          });
                        };

                        const handleError = (error: any) => {
                          popupAlert(error?.message || "An error occurred");
                        };

                        if (formData.id) {
                          updateEmployeeMutation.mutate({ id: formData.id, data: payload }, { onSuccess: handleSuccess, onError: handleError });
                        } else {
                          createEmployeeMutation.mutate(payload, { onSuccess: handleSuccess, onError: handleError });
                        }
                      }
                    }}
                    className={`px-12 py-4 rounded-lg font-medium text-xs transition-all flex items-center gap-3 ${
                      createEmployeeMutation.isPending || updateEmployeeMutation.isPending 
                        ? "bg-indigo-400 text-indigo-50 cursor-not-allowed" 
                        : "bg-indigo-600 text-white"
                    }`}
                  >
                    {createEmployeeMutation.isPending || updateEmployeeMutation.isPending ? "Processing..." : (
                      wizardStep === 4
                        ? (formData.id ? "Confirm & Update Employee" : "Confirm & Create Employee")
                        : "Next: " + (wizardStep === 3 ? "Finalize" : "Continue")
                    )}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Workforce;
