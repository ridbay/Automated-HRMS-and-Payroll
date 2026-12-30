import { humanize } from '../../utils/humanize';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Users,
  ShieldCheck,
  Zap,
  Globe,
  Mail,
  Bell,
  Lock,
  Database,
  History,
  Plus,
  Search,
  ChevronRight,
  Save,
  Trash2,
  Upload,
  Monitor,
  Calendar,
  MapPin,
  Smartphone,
  ArrowRight,
  UserPlus,
  LayoutGrid,
  Code,
  Copy,
  KeyRound,
  Loader2,
  Workflow,
  X,
  ChevronDown,
  Crown,
  Star,
  Link2,
  Unlink,
  HardDrive,
  ListChecks,
  Download,
  CalendarPlus,
  CheckCheck,
  Palette,
  Check,
} from "lucide-react";
import { usePopup } from '../../components/PopupProvider';
import {
  useSettings, useUpdateSettings, useApiKeys, useCreateApiKey, useDeleteApiKey,
  useCompany, useUpdateCompany, useUploadCompanyLogo, useDeleteCompanyLogo, resolveCompanyLogoUrl,
  useDepartments, useCreateDepartment, useDeleteDepartment, useUpdateDepartment,
  useDepartmentMembers, useAssignDepartmentMember, useRemoveDepartmentMember,
  useLocations, useCreateLocation, useDeleteLocation,
  useRoles, useCreateRole, useUpdateRole, useDeleteRole,
  useEmployees,
  useHolidays, useCreateHoliday, useDeleteHoliday,
  useEmailTemplates, useUpdateEmailTemplate, useTestEmailTemplate,
  useIntegrations, useToggleIntegration,
  useConnectSlack, useDisconnectSlack, useTestSlack,
  useConnectMailgun, useDisconnectMailgun, useTestMailgun,
  useIntegrationEvents,
  useWorkflows, useUpdateWorkflow, useWorkflowExecutions,
  useDataStats, exportCompanyData,
  useAuditLogs, exportAuditLogsCsv,
} from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useBranding } from '../../context/BrandingContext';
import { CURATED_PRESETS, DEFAULT_PRIMARY_COLOR, isValidHexColor } from '../../utils/themeColors';
import { StatStrip } from "../../components/ui";

const WEEKDAYS = [
  { iso: 1, label: 'M' }, { iso: 2, label: 'T' }, { iso: 3, label: 'W' }, { iso: 4, label: 'T' },
  { iso: 5, label: 'F' }, { iso: 6, label: 'S' }, { iso: 7, label: 'S' },
];

const AUDIT_MODULES = [
  { key: 'company', label: 'Company' },
  { key: 'settings', label: 'Settings' },
  { key: 'roles', label: 'Roles' },
  { key: 'departments', label: 'Departments' },
  { key: 'locations', label: 'Locations' },
  { key: 'workforce', label: 'Workforce' },
  { key: 'integrations', label: 'Integrations' },
  { key: 'workflows', label: 'Workflows' },
  { key: 'api', label: 'API' },
  { key: 'email', label: 'Email' },
];

const Settings: React.FC = () => {
  const [activeSection, setActiveSection] = useState('profile');
  const [newKeyName, setNewKeyName] = useState('');
  const { prompt, confirm, alert: popupAlert } = usePopup();

  // These sections (Company Profile, Departments & Locations, Roles & Permissions,
  // API Access) are backed by admin-only endpoints. Every role's nav links to this
  // same Settings page, so guard the underlying queries rather than let non-admins
  // hit a wall of 403s.
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'HR_ADMIN';

  const { data: settings, isLoading: isSettingsLoading } = useSettings(isAdmin);
  const updateSettingsMutation = useUpdateSettings();
  const { data: apiKeys, isLoading: isKeysLoading } = useApiKeys(isAdmin);
  const createApiKeyMutation = useCreateApiKey();
  const deleteApiKeyMutation = useDeleteApiKey();
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const sections = [
    { id: 'profile', name: 'Company Profile', icon: <Building2 size={16} />, group: 'General' },
    { id: 'org', name: 'Departments & Locations', icon: <Globe size={16} />, group: 'General' },
    { id: 'roles', name: 'Roles & Permissions', icon: <ShieldCheck size={16} />, group: 'General' },
    { id: 'workflows', name: 'Workflows', icon: <Zap size={16} />, group: 'Automation' },
    { id: 'integrations', name: 'Integrations', icon: <LayoutGrid size={16} />, group: 'Automation' },
    { id: 'email', name: 'Email Templates', icon: <Mail size={16} />, group: 'Communications' },
    { id: 'notifications', name: 'Notifications', icon: <Bell size={16} />, group: 'Communications' },
    { id: 'security', name: 'Security & Privacy', icon: <Lock size={16} />, group: 'Compliance' },
    { id: 'data', name: 'Data & Backup', icon: <Database size={16} />, group: 'Compliance' },
    { id: 'audit', name: 'Audit Logs', icon: <History size={16} />, group: 'Compliance' },
    { id: 'api', name: 'API Access', icon: <Code size={16} />, group: 'Advanced' },
  ];

  const { data: company, isLoading: isCompanyLoading } = useCompany(isAdmin);
  const updateCompanyMutation = useUpdateCompany();
  const uploadLogoMutation = useUploadCompanyLogo();
  const deleteLogoMutation = useDeleteCompanyLogo();
  const { setPrimaryColor: applyGlobalColor } = useBranding();

  const [selectedColor, setSelectedColor] = useState<string>(DEFAULT_PRIMARY_COLOR);
  const [customHexInput, setCustomHexInput] = useState<string>(DEFAULT_PRIMARY_COLOR);

  const { data: departments, isLoading: isDeptsLoading } = useDepartments(isAdmin);
  const { data: locations, isLoading: isLocsLoading } = useLocations(isAdmin);
  const { data: employees = [] } = useEmployees(isAdmin);
  const createDept = useCreateDepartment();
  const deleteDept = useDeleteDepartment();
  const updateDept = useUpdateDepartment();
  const assignDeptMember = useAssignDepartmentMember();
  const removeDeptMember = useRemoveDepartmentMember();
  const createLoc = useCreateLocation();
  const deleteLoc = useDeleteLocation();
  const { data: roles, isLoading: isRolesLoading } = useRoles(isAdmin);
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const [expandedDeptId, setExpandedDeptId] = useState<string | null>(null);
  const [newMemberByDept, setNewMemberByDept] = useState<Record<string, string>>({});
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [permissionsDraft, setPermissionsDraft] = useState<Record<string, Record<string, boolean>>>({});
  const { data: deptMembers, isLoading: isDeptMembersLoading } = useDepartmentMembers(expandedDeptId || undefined);

  // Company Profile extras: branding, working calendar, public holidays
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [workingDaysDraft, setWorkingDaysDraft] = useState<number[]>([1, 2, 3, 4, 5]);
  const [showHolidays, setShowHolidays] = useState(false);
  const { data: holidays, isLoading: isHolidaysLoading } = useHolidays(isAdmin && showHolidays);
  const createHoliday = useCreateHoliday();
  const deleteHoliday = useDeleteHoliday();

  useEffect(() => {
    if (settings?.workingDays) setWorkingDaysDraft(settings.workingDays);
  }, [settings?.workingDays]);

  useEffect(() => {
    if (company?.id && company?.logoUrl) {
      setLogoPreview(resolveCompanyLogoUrl(company.id, company.logoUrl));
    } else if (company && !company.logoUrl) {
      setLogoPreview(null);
    }
  }, [company?.id, company?.logoUrl]);

  useEffect(() => {
    if (company?.primaryColor && isValidHexColor(company.primaryColor)) {
      setSelectedColor(company.primaryColor);
      setCustomHexInput(company.primaryColor);
    }
  }, [company?.primaryColor]);

  // Email Templates
  const { data: emailTemplates, isLoading: isTemplatesLoading } = useEmailTemplates(isAdmin);
  const updateEmailTemplate = useUpdateEmailTemplate();
  const testEmailTemplate = useTestEmailTemplate();
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string | null>(null);
  const [templateDraft, setTemplateDraft] = useState<{ subject: string; body: string } | null>(null);
  const [isTestingTemplate, setIsTestingTemplate] = useState(false);

  // Integrations
  const { data: integrations, isLoading: isIntegrationsLoading } = useIntegrations(isAdmin);
  const toggleIntegration = useToggleIntegration();
  const connectSlack = useConnectSlack();
  const disconnectSlack = useDisconnectSlack();
  const testSlack = useTestSlack();
  const [showSlackModal, setShowSlackModal] = useState(false);
  const [slackWebhookUrl, setSlackWebhookUrl] = useState('');
  const [slackError, setSlackError] = useState<string | null>(null);
  const slackConnected = integrations?.find((i: any) => i.key === 'slack')?.status === 'connected';
  const { data: slackEvents } = useIntegrationEvents('slack', isAdmin && slackConnected);

  const connectMailgun = useConnectMailgun();
  const disconnectMailgun = useDisconnectMailgun();
  const testMailgun = useTestMailgun();
  const [showMailgunModal, setShowMailgunModal] = useState(false);
  const [mailgunApiKey, setMailgunApiKey] = useState('');
  const [mailgunDomain, setMailgunDomain] = useState('');
  const [mailgunFrom, setMailgunFrom] = useState('');
  const [mailgunError, setMailgunError] = useState<string | null>(null);
  const mailgunConnected = integrations?.find((i: any) => i.key === 'mailgun')?.status === 'connected';
  const { data: mailgunEvents } = useIntegrationEvents('mailgun', isAdmin && mailgunConnected);

  // Workflows
  const { data: workflows, isLoading: isWorkflowsLoading } = useWorkflows(isAdmin);
  const updateWorkflow = useUpdateWorkflow();
  const [expandedWorkflowKey, setExpandedWorkflowKey] = useState<string | null>(null);
  const [workflowStepsDraft, setWorkflowStepsDraft] = useState<{ id: string; name: string; assignee: string }[]>([]);
  const [newStepName, setNewStepName] = useState('');
  const [newStepAssignee, setNewStepAssignee] = useState('');
  const [showExecutionLog, setShowExecutionLog] = useState(false);
  const [executionLogKey, setExecutionLogKey] = useState<string | undefined>(undefined);
  const { data: workflowExecutions, isLoading: isExecutionsLoading } = useWorkflowExecutions(
    executionLogKey,
    isAdmin && showExecutionLog
  );

  // Data & Backup
  const { data: dataStats, isLoading: isDataStatsLoading } = useDataStats(isAdmin && activeSection === 'data');
  const [isExporting, setIsExporting] = useState(false);

  // Audit Logs
  const [auditSearch, setAuditSearch] = useState('');
  const [auditModule, setAuditModule] = useState('');
  const { data: auditLogs, isLoading: isAuditLoading } = useAuditLogs(
    { module: auditModule || undefined, search: auditSearch || undefined },
    isAdmin && activeSection === 'audit'
  );
  const [isExportingAudit, setIsExportingAudit] = useState(false);

  const handleSaveProfile = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateCompanyMutation.mutate({
      name: formData.get('name') as string,
      registrationNumber: formData.get('registrationNumber') as string,
      industry: formData.get('industry') as string,
      fiscalYearStart: formData.get('fiscalYearStart') as string,
      address: formData.get('address') as string,
      primaryColor: selectedColor,
    }, {
      onSuccess: () => {
        popupAlert('Company identity and branding saved successfully!', 'Settings Saved');
        // Notify BrandingContext to re-fetch and apply the new primary color
        window.dispatchEvent(new Event('zenhr:branding_updated'));
      },
      onError: (err: any) => {
        popupAlert(err.message || 'Failed to update company settings', 'Error');
      }
    });
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      popupAlert('Logo must be 5MB or smaller.', 'File Too Large');
      e.target.value = '';
      return;
    }
    // Show an instant local preview while the real R2 upload is in flight.
    const localPreview = URL.createObjectURL(file);
    setLogoPreview(localPreview);
    uploadLogoMutation.mutate(file, {
      onSuccess: (data: any) => {
        URL.revokeObjectURL(localPreview);
        if (company?.id) setLogoPreview(resolveCompanyLogoUrl(company.id, data.logoUrl));
      },
      onError: (err: any) => {
        URL.revokeObjectURL(localPreview);
        popupAlert(err.message || 'Failed to upload logo.', 'Error');
        setLogoPreview(company?.id ? resolveCompanyLogoUrl(company.id, company.logoUrl) : null);
      },
    });
    e.target.value = '';
  };

  const handleRemoveLogo = async () => {
    if (await confirm('Are you sure you want to remove the custom company logo? This will revert back to the default brand icon.', 'Remove Logo')) {
      deleteLogoMutation.mutate(undefined, {
        onSuccess: () => {
          setLogoPreview(null);
          popupAlert('Company logo removed successfully.', 'Logo Removed');
        },
        onError: (err: any) => {
          popupAlert(err.message || 'Failed to remove logo.', 'Error');
        }
      });
    }
  };

  const handleColorChange = (hex: string) => {
    setSelectedColor(hex);
    setCustomHexInput(hex);
    applyGlobalColor(hex);
  };

  const toggleWorkingDay = (iso: number) => {
    const next = workingDaysDraft.includes(iso)
      ? workingDaysDraft.filter((d) => d !== iso)
      : [...workingDaysDraft, iso].sort((a, b) => a - b);
    setWorkingDaysDraft(next);
    updateSettingsMutation.mutate({ workingDays: next });
  };

  const renderProfile = () => {
    if (isCompanyLoading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>;

    return (
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Company profile</h2>
            <p className="text-sm text-slate-500 font-medium">Manage your organization's core details and branding.</p>
          </div>
          <button
            type="submit"
            disabled={updateCompanyMutation.isPending}
            className="btn btn-primary"
          >
            {updateCompanyMutation.isPending ? <span className="flex items-center gap-2"><Zap size={16} /> Saving...</span> : 'Save Changes'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            {/* Company Logo Card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-col items-center text-center relative overflow-hidden">
                <label className="relative group cursor-pointer mb-4">
                  <div className="w-32 h-32 bg-slate-50 rounded-xl flex items-center justify-center border-2 border-dashed border-slate-200 group-hover:border-indigo-500 transition-all overflow-hidden p-2">
                      {uploadLogoMutation.isPending || deleteLogoMutation.isPending ? (
                        <Loader2 className="animate-spin text-indigo-600" size={24} />
                      ) : logoPreview ? (
                        <img src={logoPreview} alt="Company logo" className="w-full h-full object-contain" />
                      ) : (
                        <Building2 size={24} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
                      )}
                  </div>
                  <div className="absolute inset-0 bg-indigo-900/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex flex-col items-center justify-center text-white">
                      <Upload size={20} className="mb-1" />
                      <span className="text-xs font-medium">
                        {logoPreview ? 'Change' : 'Upload'}
                      </span>
                  </div>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    className="hidden"
                    disabled={uploadLogoMutation.isPending || deleteLogoMutation.isPending}
                    onChange={handleLogoChange}
                  />
                </label>
                <h3 className="font-semibold text-slate-900 text-sm">Company Logo</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">SVG, PNG, JPG, WebP (Max 5MB)</p>

                {logoPreview && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    disabled={deleteLogoMutation.isPending}
                    className="btn btn-danger-quiet btn-sm mt-4 inline-flex"
                  >
                    <Trash2 size={16} />
                    <span>Remove Logo</span>
                  </button>
                )}
            </div>

            {/* Sitewide Brand & Theme Color Card */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <Palette size={16} />
                    </div>
                    <h3 className="font-semibold text-slate-900 text-sm">Brand Color</h3>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    Customizes buttons, navigation highlights, badges, and focus rings across ZenHR.
                  </p>
                </div>

                {/* Preset Palettes */}
                <div className="space-y-2">
                  <label className="label block">
                    Colours
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CURATED_PRESETS.map((preset) => {
                      const isSelected = selectedColor.toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.name}
                          aria-label={preset.name}
                          aria-pressed={isSelected}
                          onClick={() => handleColorChange(preset.hex)}
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-white ${
                            isSelected ? 'ring-2 ring-slate-900 ring-offset-2' : ''
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        >
                          {isSelected && <Check size={16} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Color Input */}
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <label className="label block">
                    Custom colour
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <input
                        type="color"
                        value={isValidHexColor(selectedColor) ? selectedColor : DEFAULT_PRIMARY_COLOR}
                        onChange={(e) => handleColorChange(e.target.value)}
                        className="w-10 h-10 rounded-lg cursor-pointer border-2 border-slate-200 p-1 bg-white"
                        title="Pick custom color"
                      />
                    </div>
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-medium text-slate-500 text-xs">
                        #
                      </span>
                      <input
                        type="text"
                        value={customHexInput.replace(/^#/, '')}
                        maxLength={6}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9A-Fa-f]/g, '');
                          setCustomHexInput(`#${val}`);
                          if (val.length === 6 || val.length === 3) {
                            handleColorChange(`#${val}`);
                          }
                        }}
                        placeholder="4F46E5"
                        className="field font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Live UI Preview Card */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      Live UI Preview
                    </span>
                    <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-1 rounded-sm">
                      Active
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                      >
                        Primary Action
                      </button>
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium">
                        Verified
                      </span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
                      <Zap size={16} fill="currentColor" />
                      <span>Sidebar Highlight</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 text-center">
                    Instant preview. Save Changes to apply company-wide.
                  </p>
                </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                      <label className="label">Registered Name</label>
                      <input name="name" type="text" defaultValue={company?.name || ''} className="field" />
                  </div>
                  <div className="space-y-2">
                      <label className="label">Registration Number</label>
                      <input name="registrationNumber" type="text" defaultValue={company?.registrationNumber || ''} className="field" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                      <label className="label">Industry</label>
                      <select name="industry" defaultValue={company?.industry || 'Technology & SaaS'} className="field">
                        <option value="Fintech / Financial Services">Fintech / Financial Services</option>
                        <option value="Technology & SaaS">Technology & SaaS</option>
                        <option value="Manufacturing">Manufacturing</option>
                        <option value="Retail">Retail</option>
                      </select>
                  </div>
                  <div className="space-y-2">
                      <label className="label">Fiscal Year Start</label>
                      <select name="fiscalYearStart" defaultValue={company?.fiscalYearStart || 'January'} className="field">
                        <option value="January">January</option>
                        <option value="April">April</option>
                        <option value="June">June</option>
                      </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="label">Headquarters Address</label>
                  <textarea name="address" rows={3} defaultValue={company?.address || ''} className="field resize-none" />
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900 mb-6">Operational Calendar</h3>
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Calendar size={16} className="text-indigo-600" />
                        <span className="text-xs font-medium text-slate-700">Working Days</span>
                      </div>
                      <div className="flex gap-2">
                        {WEEKDAYS.map(({ iso, label }) => (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => toggleWorkingDay(iso)}
                            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${workingDaysDraft.includes(iso) ? 'bg-indigo-600 text-white' : 'bg-white text-slate-500 border border-slate-200'}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHolidays((v) => !v)}
                    className="btn btn-secondary w-full"
                  >
                      <CalendarPlus size={16} /> {showHolidays ? 'Hide Public Holidays' : 'Manage Public Holidays'}
                      <ChevronDown size={16} className={`transition-transform ${showHolidays ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {showHolidays && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const fd = new FormData(e.currentTarget);
                              const name = fd.get('name') as string;
                              const date = fd.get('date') as string;
                              if (name && date) createHoliday.mutate({ name, date });
                              e.currentTarget.reset();
                            }}
                            className="flex gap-3"
                          >
                            <input name="name" placeholder="Holiday name (e.g. New Year's Day)" className="field flex-1" required />
                            <input name="date" type="date" className="field w-auto" required />
                            <button type="submit" disabled={createHoliday.isPending} className="btn btn-primary shrink-0">
                              Add
                            </button>
                          </form>

                          <div className="space-y-2">
                            {isHolidaysLoading ? (
                              <Loader2 className="animate-spin text-indigo-600 mx-auto" size={16} />
                            ) : holidays?.length ? (
                              holidays.map((h: any) => (
                                <div key={h.id} className="flex justify-between items-center px-4 py-3 bg-white rounded-lg border border-slate-200">
                                  <div className="flex items-center gap-3">
                                    <Calendar size={16} className="text-indigo-600" />
                                    <span className="text-xs font-medium text-slate-700">{h.name}</span>
                                    <span className="text-xs font-medium text-slate-500">{h.date}</span>
                                  </div>
                                  <button
                                    onClick={async () => {
                                      if (await confirm(`Remove "${h.name}" from the holiday calendar?`, 'Remove Holiday')) {
                                        deleteHoliday.mutate(h.id);
                                      }
                                    }}
                                    className="text-slate-400 hover:text-rose-600"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-500 font-medium text-center py-3">No holidays added yet</p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
            </div>
          </div>
        </div>
      </form>
    );
  };

  const renderOrg = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Departments & Locations</h2>
            <p className="text-sm text-slate-500 font-medium">Manage your organizational structure and office locations.</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
          <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2"><Globe className="text-indigo-600" /> Departments</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              if (fd.get('name')) {
                createDept.mutate({
                  name: fd.get('name') as string,
                  description: fd.get('description') as string,
                  managerId: (fd.get('managerId') as string) || undefined,
                  teamLeadId: (fd.get('teamLeadId') as string) || undefined,
                });
              }
              e.currentTarget.reset();
            }}
            className="space-y-3 mb-6 p-6 bg-slate-50 rounded-lg border border-slate-200"
          >
            <div className="flex gap-4">
              <input name="name" placeholder="Name (e.g. Engineering)" className="field" required />
              <input name="description" placeholder="Description" className="field" />
            </div>
            <div className="flex gap-4">
              <select name="managerId" defaultValue="" className="field">
                <option value="">Manager (optional)</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>)}
              </select>
              <select name="teamLeadId" defaultValue="" className="field">
                <option value="">Team Lead (optional)</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>)}
              </select>
            </div>
            <button type="submit" disabled={createDept.isPending} className="btn btn-primary w-full">+ Add Department</button>
          </form>

          <div className="space-y-3">
            {isDeptsLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : departments?.map((d: any) => {
              const isExpanded = expandedDeptId === d.id;
              return (
                <div key={d.id} className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden">
                  <div className="flex justify-between items-start p-4 gap-4">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-slate-900 truncate">{d.name}</h4>
                      <p className="text-xs font-medium text-slate-500 truncate">{d.description || 'No description'}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-500">
                        {d.memberCount || 0} {d.memberCount === 1 ? 'member' : 'members'}
                      </span>
                      <button aria-label="Delete" title="Delete"
                        onClick={async () => {
                          if (await confirm(`Delete "${d.name}"? Members will be unassigned, not deleted.`, 'Delete Department')) {
                            deleteDept.mutate(d.id);
                          }
                        }}
                        className="text-rose-600 hover:text-rose-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="px-4 pb-4 grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 flex items-center gap-1"><Crown size={16} /> Manager</label>
                      <select
                        value={d.managerId || ''}
                        onChange={(e) => updateDept.mutate({ id: d.id, data: { managerId: e.target.value || null } })}
                        className="field"
                      >
                        <option value="">Unassigned</option>
                        {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-500 flex items-center gap-1"><Star size={16} /> Team Lead</label>
                      <select
                        value={d.teamLeadId || ''}
                        onChange={(e) => updateDept.mutate({ id: d.id, data: { teamLeadId: e.target.value || null } })}
                        className="field"
                      >
                        <option value="">Unassigned</option>
                        {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>)}
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={() => setExpandedDeptId(isExpanded ? null : d.id)}
                    className="btn btn-secondary w-full"
                  >
                    {isExpanded ? 'Hide Members' : 'Manage Members'}
                    <ChevronDown size={16} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-slate-200 bg-white"
                      >
                        <div className="p-4 space-y-3">
                          <div className="flex gap-2">
                            <select
                              value={newMemberByDept[d.id] || ''}
                              onChange={(e) => setNewMemberByDept((prev) => ({ ...prev, [d.id]: e.target.value }))}
                              className="field flex-1"
                            >
                              <option value="">Add existing employee...</option>
                              {employees.filter((e: any) => e.departmentId !== d.id).map((e: any) => (
                                <option key={e.id} value={e.id}>{e.name} {e.lastName}</option>
                              ))}
                            </select>
                            <button
                              onClick={() => {
                                const employeeId = newMemberByDept[d.id];
                                if (!employeeId) return;
                                assignDeptMember.mutate({ departmentId: d.id, employeeId });
                                setNewMemberByDept((prev) => ({ ...prev, [d.id]: '' }));
                              }}
                              disabled={!newMemberByDept[d.id] || assignDeptMember.isPending}
                              className="btn btn-primary btn-sm"
                            >
                              Add
                            </button>
                          </div>

                          <div className="space-y-2">
                            {isDeptMembersLoading ? (
                              <Loader2 className="animate-spin text-indigo-600 mx-auto" size={16} />
                            ) : deptMembers?.length ? (
                              deptMembers.map((m: any) => (
                                <div key={m.id} className="flex justify-between items-center px-3 py-2 bg-slate-50 rounded-lg border border-slate-200">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-xs font-medium text-slate-700 truncate">{m.name} {m.lastName}</span>
                                    {m.id === d.managerId && <span className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-sm text-xs font-medium">Manager</span>}
                                    {m.id === d.teamLeadId && <span className="px-2 py-1 bg-amber-50 text-amber-700 rounded-sm text-xs font-medium">Lead</span>}
                                  </div>
                                  <button
                                    onClick={() => removeDeptMember.mutate({ departmentId: d.id, employeeId: m.id })}
                                    className="text-slate-400 hover:text-rose-600 shrink-0"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-slate-500 font-medium text-center py-3">No members yet</p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-6">
          <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2"><MapPin className="text-indigo-600" /> Locations</h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              if (fd.get('name')) createLoc.mutate({ name: fd.get('name') as string, address: fd.get('address') as string, city: fd.get('city') as string, country: fd.get('country') as string });
              e.currentTarget.reset();
            }}
            className="space-y-3 mb-6"
          >
            <div className="flex gap-4">
              <input name="name" placeholder="Name (e.g. HQ)" className="field" required />
              <input name="city" placeholder="City" className="field" />
            </div>
            <div className="flex gap-4">
              <input name="country" placeholder="Country" className="field" />
              <input name="address" placeholder="Full Address" className="field" required />
            </div>
            <button type="submit" disabled={createLoc.isPending} className="btn btn-primary w-full">Add Location</button>
          </form>
          <div className="space-y-3">
            {isLocsLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : locations?.map((l: any) => (
              <div key={l.id} className="flex justify-between items-center p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <h4 className="font-semibold text-slate-900">{l.name}</h4>
                  <p className="text-xs font-medium text-slate-500">{l.city}, {l.country}</p>
                </div>
                <button aria-label="Delete" title="Delete"
                  onClick={async () => {
                    if (await confirm(`Remove location "${l.name}"?`, 'Remove Location')) {
                      deleteLoc.mutate(l.id);
                    }
                  }}
                  className="text-rose-600 hover:text-rose-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Mirrors the module/action shape enforced server-side (requirePermission in
  // api/src/middlewares/role.middleware.ts). A blank cell means that action
  // has no real route behind it for this module — kept off rather than faked.
  const PERMISSION_MODULES: { key: string; label: string; actions: string[] }[] = [
    { key: 'workforce', label: 'Workforce', actions: ['view', 'create', 'edit', 'delete'] },
    { key: 'payroll', label: 'Payroll', actions: ['view', 'approve'] },
    { key: 'performance', label: 'Performance', actions: ['view', 'create', 'edit'] },
    { key: 'leave', label: 'Leave & Time Off', actions: ['view', 'approve'] },
    { key: 'attendance', label: 'Time & Attendance', actions: ['view', 'edit', 'approve'] },
    { key: 'settings', label: 'Settings', actions: ['view', 'edit'] },
  ];
  const PERMISSION_COLUMNS: { key: string; label: string }[] = [
    { key: 'view', label: 'View' },
    { key: 'create', label: 'Create' },
    { key: 'edit', label: 'Edit' },
    { key: 'delete', label: 'Delete' },
    { key: 'approve', label: 'Approve' },
  ];

  const selectedRole = roles?.find((r: any) => r.id === selectedRoleId) || null;

  const selectRole = (role: any) => {
    setSelectedRoleId(role.id);
    setPermissionsDraft(role.permissions && typeof role.permissions === 'object' ? role.permissions : {});
  };

  const togglePermission = (moduleKey: string, action: string) => {
    setPermissionsDraft((prev) => ({
      ...prev,
      [moduleKey]: { ...(prev[moduleKey] || {}), [action]: !prev[moduleKey]?.[action] },
    }));
  };

  const handleDeleteRole = async (role: any) => {
    const usageWarning = role.usersCount > 0 ? ` ${role.usersCount} employee${role.usersCount === 1 ? '' : 's'} currently ${role.usersCount === 1 ? 'has' : 'have'} it assigned and will fall back to their base role.` : '';
    if (await confirm(`Delete the "${role.name}" role?${usageWarning}`, 'Delete Role')) {
      deleteRole.mutate(role.id);
      if (selectedRoleId === role.id) {
        setSelectedRoleId(null);
        setPermissionsDraft({});
      }
    }
  };

  const renderRoles = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">RBAC Controls</h2>
              <p className="text-sm text-slate-500 font-medium">Define access layers and administrative permissions. Custom roles narrow what an employee's base role already allows — they can't grant more.</p>
            </div>
            <button
              onClick={async () => {
                const name = await prompt("Enter role name:");
                if (name) createRole.mutate({ name, permissions: {}, color: 'indigo', description: 'Custom role' });
              }}
              disabled={createRole.isPending}
              className="btn btn-primary"
            >
              <Plus size={16} /> {createRole.isPending ? 'Creating...' : 'Create Custom Role'}
            </button>
        </div>

        {isRolesLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {roles?.map((role: any) => (
              <motion.div
                key={role.id}
                onClick={() => selectRole(role)}
                className={`bg-white p-6 rounded-xl border relative group cursor-pointer transition-all ${selectedRoleId === role.id ? 'border-indigo-600 ring-4 ring-indigo-500/10' : 'border-slate-200'}`}
              >
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteRole(role); }}
                    className="absolute top-6 right-6 text-slate-400 hover:text-rose-600 transition-colors z-10"
                    title="Delete role"
                  >
                    <Trash2 size={16} />
                  </button>
                  <h3 className="text-base font-semibold text-slate-900 mb-2 pr-6">{role.name}</h3>
                  <p className="text-xs text-slate-500 font-medium mb-6">{role.description || 'No description'}</p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-xs font-medium text-slate-500">{role.usersCount || 0} Users</span>
                    <button className={`p-2 transition-all ${selectedRoleId === role.id ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'}`}>
                        <ChevronRight size={20} />
                    </button>
                  </div>
              </motion.div>
            ))}
            {roles && roles.length === 0 && (
              <p className="col-span-full text-center text-sm text-slate-500 font-medium py-6">No custom roles yet — every employee is governed by their base role only.</p>
            )}
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-semibold text-slate-900 text-sm">
                Permission Matrix {selectedRole ? `(${selectedRole.name})` : ''}
              </h3>
              {selectedRole && (
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setPermissionsDraft(selectedRole.permissions || {})}
                    className="btn-link"
                  >
                    Discard Changes
                  </button>
                  <button
                    onClick={() => updateRole.mutate({ id: selectedRole.id, data: { permissions: permissionsDraft } })}
                    disabled={updateRole.isPending}
                    className="btn btn-primary"
                  >
                    <Save size={16} /> {updateRole.isPending ? 'Saving...' : 'Save Permissions'}
                  </button>
                </div>
              )}
            </div>

            {!selectedRole ? (
              <div className="p-6 text-center">
                <ShieldCheck className="mx-auto text-slate-300 mb-4" size={24} />
                <p className="text-sm font-medium text-slate-500">Select a role above to view and edit its permissions.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-slate-50/50 text-xs font-medium text-slate-500 border-b border-slate-200">
                      <tr>
                          <th className="px-6 py-3">Module</th>
                          {PERMISSION_COLUMNS.map((col) => (
                            <th key={col.key} className="px-6 py-3 text-center">{col.label}</th>
                          ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {PERMISSION_MODULES.map((mod) => (
                          <tr key={mod.key} className="hover:bg-slate-50/50 transition-all">
                            <td className="px-6 py-3">
                                <span className="text-xs font-medium text-slate-700">{mod.label}</span>
                            </td>
                            {PERMISSION_COLUMNS.map((col) => (
                              <td key={col.key} className="px-6 py-3 text-center">
                                  <div className="flex justify-center">
                                    {mod.actions.includes(col.key) ? (
                                      <input
                                        type="checkbox"
                                        checked={!!permissionsDraft[mod.key]?.[col.key]}
                                        onChange={() => togglePermission(mod.key, col.key)}
                                        className="w-5 h-5 rounded-lg border-2 border-slate-200 text-indigo-600 transition-all cursor-pointer accent-indigo-600"
                                      />
                                    ) : (
                                      <span className="text-slate-300">—</span>
                                    )}
                                  </div>
                              </td>
                            ))}
                          </tr>
                      ))}
                    </tbody>
                </table>
              </div>
            )}
        </div>
      </div>
    );
  };

  const renderIntegrations = () => (
    <div className="space-y-6">
       <div>
          <h2 className="text-xl font-semibold text-slate-900">App Ecosystem</h2>
          <p className="text-sm text-slate-500 font-medium">Connect ZenHR with your existing productivity and finance stack.</p>
       </div>

       {isIntegrationsLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : (
         <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {integrations?.map((app: any) => {
              const isConnected = app.status === 'connected';
              const isSlack = app.key === 'slack';
              const isMailgun = app.key === 'mailgun';
              // Slack (an Incoming Webhook) and Mailgun (API key + domain) both
              // have a real connection behind them — everything else is still
              // just this on/off catalog state, so it's labeled honestly rather
              // than implying a live handshake that doesn't exist.
              const isReal = isSlack || isMailgun;
              const ICONS: Record<string, React.ReactNode> = {
                google_calendar: <Calendar />, slack: <Smartphone />, paystack: <Globe />,
                outlook: <Mail />, zoom: <Monitor />, quickbooks: <Database />, mailgun: <Mail />,
              };
              return (
                <motion.div
                  key={app.id}
                  className="bg-white p-6 rounded-xl border border-slate-200 relative group"
                >
                   <div className="flex justify-between items-start mb-6">
                      <div className="w-14 h-14 bg-slate-50 text-indigo-600 rounded-lg flex items-center justify-center transition-transform">
                         {ICONS[app.key] || <LayoutGrid />}
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        isConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-500'
                      }`}>
                        {isConnected ? 'Connected' : 'Available'}
                      </span>
                   </div>
                   <h3 className="text-base font-semibold text-slate-900 mb-1">{app.name}</h3>
                   <p className="text-xs text-slate-500 font-medium mb-2">{humanize(app.category)}</p>
                   {!isReal && (
                     <p className="text-xs text-amber-700 font-medium mb-4">Requires setup — not live yet</p>
                   )}
                   {isSlack && isConnected && app.lastError && (
                     <p className="text-xs text-rose-600 font-medium mb-4">Last delivery failed: {app.lastError}</p>
                   )}
                   {isMailgun && isConnected && app.lastError && (
                     <p className="text-xs text-rose-600 font-medium mb-4">Last delivery failed: {app.lastError}</p>
                   )}

                   {isSlack ? (
                     isConnected ? (
                       <div className="space-y-2">
                         <button
                           onClick={() => testSlack.mutate(undefined, { onError: (e: any) => popupAlert(e.message, 'Test Failed') })}
                           disabled={testSlack.isPending}
                           className="btn btn-secondary w-full"
                         >
                           {testSlack.isPending ? 'Sending…' : 'Send Test Message'}
                         </button>
                         <button
                           onClick={() => disconnectSlack.mutate()}
                           disabled={disconnectSlack.isPending}
                           className="btn btn-secondary w-full"
                         >
                           <Unlink size={16} /> Disconnect
                         </button>
                       </div>
                     ) : (
                       <button
                         onClick={() => { setSlackWebhookUrl(''); setSlackError(null); setShowSlackModal(true); }}
                         className="btn btn-primary w-full"
                       >
                         <Link2 size={16} /> Connect Slack
                       </button>
                     )
                   ) : isMailgun ? (
                     isConnected ? (
                       <div className="space-y-2">
                         <button
                           onClick={() => testMailgun.mutate(undefined, { onError: (e: any) => popupAlert(e.message, 'Test Failed') })}
                           disabled={testMailgun.isPending}
                           className="btn btn-secondary w-full"
                         >
                           {testMailgun.isPending ? 'Sending…' : 'Send Test Email'}
                         </button>
                         <button
                           onClick={() => disconnectMailgun.mutate()}
                           disabled={disconnectMailgun.isPending}
                           className="btn btn-secondary w-full"
                         >
                           <Unlink size={16} /> Disconnect
                         </button>
                       </div>
                     ) : (
                       <button
                         onClick={() => { setMailgunApiKey(''); setMailgunDomain(''); setMailgunFrom(''); setMailgunError(null); setShowMailgunModal(true); }}
                         className="btn btn-primary w-full"
                       >
                         <Link2 size={16} /> Connect Mailgun
                       </button>
                     )
                   ) : (
                     <button
                       onClick={() => toggleIntegration.mutate(app.key)}
                       disabled={toggleIntegration.isPending}
                       className={`w-full py-3 rounded-lg font-medium text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                         isConnected ? 'bg-slate-50 text-slate-600 hover:bg-rose-50 hover:text-rose-600' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                       }`}
                     >
                       {isConnected ? <><Unlink size={16} /> Disconnect</> : <><Link2 size={16} /> Connect Account</>}
                     </button>
                   )}
                </motion.div>
              );
            })}
         </div>
       )}

       {slackConnected && slackEvents?.length > 0 && (
         <div className="bg-white p-6 rounded-xl border border-slate-200">
           <h3 className="text-sm font-semibold text-slate-900 mb-6">Recent Slack Activity</h3>
           <div className="space-y-2">
             {slackEvents.slice(0, 8).map((e: any) => (
               <div key={e.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                 <span className="text-xs font-medium text-slate-600 truncate">{e.payloadSummary}</span>
                 <span className={`text-xs font-medium px-2 py-1 rounded-lg shrink-0 ml-3 ${
                   e.status === 'sent' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                 }`}>{humanize(e.status)}</span>
               </div>
             ))}
           </div>
         </div>
       )}

       {mailgunConnected && mailgunEvents?.length > 0 && (
         <div className="bg-white p-6 rounded-xl border border-slate-200">
           <h3 className="text-sm font-semibold text-slate-900 mb-6">Recent Mailgun Activity</h3>
           <div className="space-y-2">
             {mailgunEvents.slice(0, 8).map((e: any) => (
               <div key={e.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                 <span className="text-xs font-medium text-slate-600 truncate">{e.payloadSummary}</span>
                 <span className={`text-xs font-medium px-2 py-1 rounded-lg shrink-0 ml-3 ${
                   e.status === 'sent' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                 }`}>{humanize(e.status)}</span>
               </div>
             ))}
           </div>
         </div>
       )}

       {showSlackModal && (
         <div className="fixed inset-0 z-toast flex items-center justify-center bg-slate-900/40 p-6">
           <div className="bg-white rounded-xl p-6 max-w-lg w-full shadow-xl">
             <h3 className="text-base font-semibold text-slate-900 mb-2">Connect Slack</h3>
             <p className="text-sm text-slate-500 font-medium mb-6">
               In Slack, create an{' '}
               <a href="https://api.slack.com/messaging/webhooks" target="_blank" rel="noreferrer" className="text-indigo-600 underline">
                 Incoming Webhook
               </a>{' '}
               for the channel you want notifications in, then paste the URL below.
             </p>
             {slackError && <p className="text-xs font-medium text-rose-600 mb-4">{slackError}</p>}
             <input
               value={slackWebhookUrl}
               onChange={(e) => setSlackWebhookUrl(e.target.value)}
               placeholder="https://hooks.slack.com/services/…"
               className="field mb-6"
             />
             <div className="flex gap-3">
               <button
                 onClick={() => setShowSlackModal(false)}
                 className="btn btn-secondary flex-1"
               >
                 Cancel
               </button>
               <button
                 disabled={connectSlack.isPending}
                 onClick={() =>
                   connectSlack.mutate(slackWebhookUrl, {
                     onSuccess: () => setShowSlackModal(false),
                     onError: (e: any) => setSlackError(e.message || 'Failed to connect Slack'),
                   })
                 }
                 className="btn btn-primary flex-1"
               >
                 {connectSlack.isPending ? 'Connecting…' : 'Connect'}
               </button>
             </div>
           </div>
         </div>
       )}

       {showMailgunModal && (
         <div className="fixed inset-0 z-toast flex items-center justify-center bg-slate-900/40 p-6">
           <div className="bg-white rounded-xl p-6 max-w-lg w-full shadow-xl">
             <h3 className="text-base font-semibold text-slate-900 mb-2">Connect Mailgun</h3>
             <p className="text-sm text-slate-500 font-medium mb-6">
               Paste your{' '}
               <a href="https://app.mailgun.com/app/account/security/api_keys" target="_blank" rel="noreferrer" className="text-indigo-600 underline">
                 Mailgun API key
               </a>{' '}
               and sending domain to enable transactional email delivery (leave requests, payslips, etc.).
             </p>
             {mailgunError && <p className="text-xs font-medium text-rose-600 mb-4">{mailgunError}</p>}
             <div className="space-y-3 mb-6">
               <input
                 value={mailgunApiKey}
                 onChange={(e) => setMailgunApiKey(e.target.value)}
                 placeholder="Mailgun API Key"
                 type="password"
                 className="field"
               />
               <input
                 value={mailgunDomain}
                 onChange={(e) => setMailgunDomain(e.target.value)}
                 placeholder="mg.yourcompany.com"
                 className="field"
               />
               <input
                 value={mailgunFrom}
                 onChange={(e) => setMailgunFrom(e.target.value)}
                 placeholder="From address (optional) — hr@yourcompany.com"
                 className="field"
               />
             </div>
             <div className="flex gap-3">
               <button
                 onClick={() => setShowMailgunModal(false)}
                 className="btn btn-secondary flex-1"
               >
                 Cancel
               </button>
               <button
                 disabled={connectMailgun.isPending}
                 onClick={() =>
                   connectMailgun.mutate(
                     { apiKey: mailgunApiKey, domain: mailgunDomain, from: mailgunFrom || undefined },
                     {
                       onSuccess: () => setShowMailgunModal(false),
                       onError: (e: any) => setMailgunError(e.message || 'Failed to connect Mailgun'),
                     }
                   )
                 }
                 className="btn btn-primary flex-1"
               >
                 {connectMailgun.isPending ? 'Connecting…' : 'Connect'}
               </button>
             </div>
           </div>
         </div>
       )}
    </div>
  );

  const renderAudit = () => {
    const severityColor = (sev: string) => sev === 'warning' ? 'text-amber-700' : 'text-slate-600';
    return (
      <div className="space-y-6">
         <div className="flex flex-col md:flex-row justify-between md:items-end gap-4">
            <div>
               <h2 className="text-xl font-semibold text-slate-900">Security Audit Logs</h2>
               <p className="text-sm text-slate-500 font-medium">Immutable record of administrative actions across the org (latest 200).</p>
            </div>
            <div className="flex gap-3">
               <div className="relative">
                  <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Search actor, action, details..."
                    className="field pl-12 w-56"
                  />
               </div>
               <select
                 value={auditModule}
                 onChange={(e) => setAuditModule(e.target.value)}
                 className="field w-auto"
               >
                 <option value="">All Modules</option>
                 {AUDIT_MODULES.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
               </select>
               <button
                 onClick={async () => {
                   setIsExportingAudit(true);
                   try { await exportAuditLogsCsv(); } catch (e: any) { popupAlert(e.message, 'Export Failed'); }
                   setIsExportingAudit(false);
                 }}
                 disabled={isExportingAudit}
                 className="btn btn-secondary shrink-0"
               >
                  <Download size={16} /> {isExportingAudit ? 'Exporting...' : 'Export CSV'}
               </button>
            </div>
         </div>

         <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
               <table className="w-full text-left">
                  <thead className="bg-slate-50/50 text-xs font-medium text-slate-500 border-b border-slate-200">
                     <tr>
                        <th className="px-6 py-3">Timestamp</th>
                        <th className="px-6 py-3">Actor</th>
                        <th className="px-6 py-3">Action</th>
                        <th className="px-6 py-3">Module</th>
                        <th className="px-6 py-3">IP Address</th>
                        <th className="px-6 py-3">Details</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                     {isAuditLoading ? (
                       <tr><td colSpan={6} className="py-12 text-center"><Loader2 className="animate-spin text-indigo-600 mx-auto" /></td></tr>
                     ) : auditLogs?.length ? auditLogs.map((log: any) => (
                       <tr key={log.id} className="hover:bg-slate-50/50 transition-all group">
                          <td className="px-6 py-3">
                             <span className="text-xs font-medium text-slate-500 font-mono whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</span>
                          </td>
                          <td className="px-6 py-3">
                             <div className="flex items-center gap-2">
                                <div className="w-6 h-6 bg-indigo-100 text-indigo-600 rounded-sm flex items-center justify-center text-xs font-semibold shrink-0">
                                   {log.actorName?.[0] || '?'}
                                </div>
                                <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">{log.actorName}</span>
                             </div>
                          </td>
                          <td className="px-6 py-3">
                             <span className={`text-xs font-medium ${severityColor(log.severity)}`}>{log.action}</span>
                          </td>
                          <td className="px-6 py-3">
                             <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-sm text-xs font-medium whitespace-nowrap">{log.module || '—'}</span>
                          </td>
                          <td className="px-6 py-3">
                             <span className="text-xs font-medium text-slate-500 font-mono">{log.ipAddress || '—'}</span>
                          </td>
                          <td className="px-6 py-3 max-w-xs">
                             <span className="text-xs font-medium text-slate-500 line-clamp-1" title={log.details}>{log.details || '—'}</span>
                          </td>
                       </tr>
                     )) : (
                       <tr><td colSpan={6} className="py-12 text-center text-sm font-medium text-slate-500">No audit activity matches these filters yet.</td></tr>
                     )}
                  </tbody>
               </table>
            </div>
         </div>
      </div>
    );
  };

  const renderSecurity = () => {
    if (isSettingsLoading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>;
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Security & Privacy</h2>
            <p className="text-sm text-slate-500 font-medium">Configure access controls, MFA requirements, and password policies.</p>
          </div>
          <button
            onClick={() => updateSettingsMutation.mutate({
              require2fa: !settings?.require2fa,
              passwordMinLength: settings?.passwordMinLength || 12,
              sessionTimeoutMins: settings?.sessionTimeoutMins || 60
            })}
            disabled={updateSettingsMutation.isPending}
            className="btn btn-primary"
          >
            {updateSettingsMutation.isPending ? <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={16} /> Saving...</span> : 'Save Changes'}
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div className="flex items-center justify-between p-6 border-2 border-slate-200 rounded-lg">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-lg flex items-center justify-center">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h4 className="font-semibold text-slate-900">Require Two-Factor Authentication (2FA)</h4>
                <p className="text-xs font-medium text-slate-500">Enforce MFA for all admin and employee accounts.</p>
              </div>
            </div>
            <button
              onClick={() => updateSettingsMutation.mutate({ require2fa: !settings?.require2fa })}
              className={`w-14 h-8 rounded-full transition-colors relative ${settings?.require2fa ? 'bg-indigo-500' : 'bg-slate-200'}`}
            >
              <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${settings?.require2fa ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="label">Password Minimum Length</label>
              <input
                type="number"
                value={settings?.passwordMinLength || 12}
                onChange={(e) => updateSettingsMutation.mutate({ passwordMinLength: parseInt(e.target.value) })}
                className="field"
              />
            </div>
            <div className="space-y-2">
              <label className="label">Session Timeout (Minutes)</label>
              <input
                type="number"
                value={settings?.sessionTimeoutMins || 60}
                onChange={(e) => updateSettingsMutation.mutate({ sessionTimeoutMins: parseInt(e.target.value) })}
                className="field"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderNotifications = () => {
    if (isSettingsLoading) return <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={24} /></div>;

    const NOTIF_ROWS: { key: string; label: string; desc: string; icon: React.ReactNode }[] = [
      { key: 'notifyLeaveRequests', label: 'Leave Requests', desc: 'Alert HR/Managers when an employee submits or updates a leave request.', icon: <Calendar size={20} /> },
      { key: 'notifyPayrollRuns', label: 'Payroll Runs', desc: 'Notify admins when a payroll run is submitted, approved, or paid.', icon: <Zap size={20} /> },
      { key: 'notifyNewHires', label: 'New Hires', desc: 'Notify the team when a new employee is onboarded.', icon: <UserPlus size={20} /> },
      { key: 'notifyComplianceAlerts', label: 'Compliance Alerts', desc: 'Statutory remittance deadlines and compliance task reminders.', icon: <ShieldCheck size={20} /> },
      { key: 'notifyWeeklyDigest', label: 'Weekly Digest', desc: 'A weekly summary email of workforce, payroll, and recruitment activity.', icon: <Mail size={20} /> },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Notification Preferences</h2>
          <p className="text-sm text-slate-500 font-medium">Choose which events trigger notifications for your admin team.</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          {NOTIF_ROWS.map((row) => {
            const enabled = !!(settings as any)?.[row.key];
            return (
              <div key={row.key} className="flex items-center justify-between p-6 border-2 border-slate-200 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                    {row.icon}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900">{row.label}</h4>
                    <p className="text-xs font-medium text-slate-500">{row.desc}</p>
                  </div>
                </div>
                <button
                  onClick={() => updateSettingsMutation.mutate({ [row.key]: !enabled })}
                  className={`w-14 h-8 rounded-full transition-colors relative shrink-0 ${enabled ? 'bg-indigo-500' : 'bg-slate-200'}`}
                >
                  <div className={`w-6 h-6 bg-white rounded-full absolute top-1 transition-transform ${enabled ? 'translate-x-7' : 'translate-x-1'}`} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderEmailTemplates = () => {
    const selected = emailTemplates?.find((t: any) => t.key === selectedTemplateKey) || emailTemplates?.[0] || null;
    const activeKey = selectedTemplateKey || selected?.key;
    const draft = templateDraft || { subject: selected?.subject || '', body: selected?.body || '' };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Email Templates</h2>
          <p className="text-sm text-slate-500 font-medium">Customize the transactional emails ZenHR sends on your behalf. Use <code className="px-1 bg-slate-100 rounded-sm text-indigo-600">{'{{variables}}'}</code> to personalize.</p>
        </div>

        {isTemplatesLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 h-fit">
              {emailTemplates?.map((t: any) => (
                <button
                  key={t.key}
                  onClick={() => {
                    setSelectedTemplateKey(t.key);
                    setTemplateDraft(null);
                  }}
                  className={`w-full text-left px-4 py-4 rounded-lg transition-all ${activeKey === t.key ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  <span className="font-semibold text-sm block">{t.name}</span>
                  <span className={`text-xs font-medium ${activeKey === t.key ? 'text-indigo-200' : 'text-slate-500'}`}>{t.key}</span>
                </button>
              ))}
            </div>

            <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 space-y-6">
              {!selected ? (
                <p className="text-sm font-medium text-slate-500 text-center py-12">Select a template to edit.</p>
              ) : (
                <>
                  <div className="flex justify-between items-start gap-3">
                    <h3 className="text-base font-semibold text-slate-900">{selected.name}</h3>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          setIsTestingTemplate(true);
                          try {
                            await testEmailTemplate.mutateAsync({ key: selected.key });
                            popupAlert('Test email sent! Check your inbox (or the configured "from" address).', 'Test Sent');
                          } catch (e: any) {
                            popupAlert(e.message || 'Failed to send test email.', 'Test Failed');
                          } finally {
                            setIsTestingTemplate(false);
                          }
                        }}
                        disabled={isTestingTemplate}
                        className="btn btn-secondary"
                      >
                        <Mail size={16} /> {isTestingTemplate ? 'Sending…' : 'Send Test'}
                      </button>
                      <button
                        onClick={() => updateEmailTemplate.mutate({
                          key: selected.key,
                          data: { subject: draft.subject, body: draft.body },
                        })}
                        disabled={updateEmailTemplate.isPending}
                        className="btn btn-primary"
                      >
                        <Save size={16} /> {updateEmailTemplate.isPending ? 'Saving...' : 'Save Template'}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="label">Subject</label>
                    <input
                      value={draft.subject}
                      onChange={(e) => setTemplateDraft({ ...draft, subject: e.target.value })}
                      className="field"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="label">Body</label>
                    <textarea
                      rows={12}
                      value={draft.body}
                      onChange={(e) => setTemplateDraft({ ...draft, body: e.target.value })}
                      className="field resize-none"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  const openWorkflow = (wf: any) => {
    const isOpen = expandedWorkflowKey === wf.key;
    setExpandedWorkflowKey(isOpen ? null : wf.key);
    if (!isOpen) setWorkflowStepsDraft(wf.steps || []);
  };

  const renderWorkflows = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">HR Workflows & Automations</h2>
          <p className="text-sm text-slate-500 font-medium">Configure automated task pipelines for onboarding and offboarding.</p>
        </div>
      </div>

      {isWorkflowsLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {workflows?.map((wf: any) => {
            const isExpanded = expandedWorkflowKey === wf.key;
            return (
              <div key={wf.key} className="bg-white rounded-xl border border-slate-200 hover:border-indigo-300 transition-all relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-xl -z-10" />
                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <Workflow className="text-indigo-600" size={24} />
                    <button
                      onClick={() => updateWorkflow.mutate({ key: wf.key, data: { enabled: !wf.enabled } })}
                      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 ${wf.enabled ? 'bg-indigo-500' : 'bg-slate-200'}`}
                      title={wf.enabled ? 'Enabled' : 'Disabled'}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-transform ${wf.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mb-2">{wf.name}</h3>
                  <p className="text-xs font-medium text-slate-500 mb-6">{wf.description}</p>
                  <button onClick={() => openWorkflow(wf)} className="btn-link">
                    {isExpanded ? 'Close Pipeline' : 'Edit Pipeline'}
                    {isExpanded ? <ChevronDown size={16} /> : <ArrowRight size={16} />}
                  </button>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden border-t border-slate-200 bg-slate-50/50"
                    >
                      <div className="p-6 space-y-3">
                        {workflowStepsDraft.map((step, i) => (
                          <div key={step.id} className="flex items-center gap-2 bg-white p-3 rounded-lg border border-slate-200">
                            <ListChecks size={16} className="text-indigo-600 shrink-0" />
                            <input
                              value={step.name}
                              onChange={(e) => setWorkflowStepsDraft((prev) => prev.map((s, idx) => idx === i ? { ...s, name: e.target.value } : s))}
                              className="flex-1 text-xs font-medium text-slate-700 min-w-0"
                            />
                            <input
                              value={step.assignee}
                              onChange={(e) => setWorkflowStepsDraft((prev) => prev.map((s, idx) => idx === i ? { ...s, assignee: e.target.value } : s))}
                              className="w-28 text-xs font-medium text-indigo-600 text-right shrink-0"
                            />
                            <button onClick={() => setWorkflowStepsDraft((prev) => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-rose-600 shrink-0">
                              <X size={16} />
                            </button>
                          </div>
                        ))}

                        <div className="flex gap-2">
                          <input
                            value={newStepName}
                            onChange={(e) => setNewStepName(e.target.value)}
                            placeholder="New step..."
                            className="field flex-1 min-w-0"
                          />
                          <input
                            value={newStepAssignee}
                            onChange={(e) => setNewStepAssignee(e.target.value)}
                            placeholder="Assignee"
                            className="field w-28 shrink-0"
                          />
                          <button aria-label="Add" title="Add"
                            onClick={() => {
                              if (!newStepName.trim()) return;
                              setWorkflowStepsDraft((prev) => [...prev, { id: `s${Date.now()}`, name: newStepName.trim(), assignee: newStepAssignee.trim() || 'Unassigned' }]);
                              setNewStepName('');
                              setNewStepAssignee('');
                            }}
                            className="btn btn-primary btn-sm shrink-0"
                          >
                            <Plus size={16} />
                          </button>
                        </div>

                        <button
                          onClick={() => updateWorkflow.mutate({ key: wf.key, data: { steps: workflowStepsDraft } })}
                          disabled={updateWorkflow.isPending}
                          className="btn btn-primary w-full"
                        >
                          <Save size={16} /> {updateWorkflow.isPending ? 'Saving...' : 'Save Pipeline'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {/* Execution History Panel */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <button
          onClick={() => setShowExecutionLog((v) => !v)}
          className="btn btn-ghost w-full"
        >
          <div className="flex items-center gap-3">
            <History className="text-indigo-600" size={20} />
            <h3 className="font-semibold text-slate-900 text-sm">Execution History</h3>
            <span className="text-xs text-slate-500 font-medium">(last 20 runs)</span>
          </div>
          <ChevronDown size={16} className={`text-slate-500 transition-transform ${showExecutionLog ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>
          {showExecutionLog && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-200"
            >
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <label className="label">
                    Filter by Workflow:
                  </label>
                  <select
                    value={executionLogKey ?? ''}
                    onChange={(e) => setExecutionLogKey(e.target.value || undefined)}
                    className="field w-auto"
                  >
                    <option value="">All Workflows</option>
                    {workflows?.map((wf: any) => (
                      <option key={wf.key} value={wf.key}>{wf.name}</option>
                    ))}
                  </select>
                </div>
                {isExecutionsLoading ? (
                  <div className="flex justify-center py-6"><Loader2 className="animate-spin text-indigo-600" size={20} /></div>
                ) : workflowExecutions?.length === 0 || !workflowExecutions ? (
                  <p className="text-sm font-medium text-slate-500 text-center py-6">No executions recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {workflowExecutions.map((exec: any) => (
                      <div
                        key={exec.id}
                        className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            exec.status === 'completed' ? 'bg-emerald-500' :
                            exec.status === 'failed' ? 'bg-rose-500' :
                            'bg-amber-400'
                          }`} />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-700 truncate">{exec.workflowName ?? exec.workflowKey}</p>
                            {exec.triggerEvent && (
                              <p className="text-xs font-medium text-slate-500 truncate">{exec.triggerEvent}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 shrink-0 ml-4">
                          <span className={`px-2 py-1 text-xs font-medium rounded-lg ${
                            exec.status === 'completed' ? 'bg-emerald-50 text-emerald-700' :
                            exec.status === 'failed' ? 'bg-rose-50 text-rose-600' :
                            'bg-amber-50 text-amber-700'
                          }`}>
                            {humanize(exec.status)}
                          </span>
                          <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                            {new Date(exec.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );

  const renderApi = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">API Access & Webhooks</h2>
          <p className="text-sm text-slate-500 font-medium">Manage developer API keys and real-time event webhooks.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
        <h3 className="font-semibold text-slate-900 text-base">Generate New Key</h3>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Key Description (e.g., Zapier Integration)"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="field flex-1"
          />
          <button
            onClick={() => {
              if (newKeyName) {
                createApiKeyMutation.mutate({ name: newKeyName });
                setNewKeyName('');
              }
            }}
            disabled={createApiKeyMutation.isPending || !newKeyName}
            className="btn btn-primary"
          >
            {createApiKeyMutation.isPending ? 'Generating...' : 'Create Key'}
          </button>
        </div>

        <div className="mt-6">
          <h3 className="font-semibold text-slate-900 text-base mb-6">Active API Keys</h3>
          {isKeysLoading ? (
            <Loader2 className="animate-spin text-indigo-600" />
          ) : (
            <div className="space-y-4">
              {apiKeys?.length === 0 && <p className="text-sm font-medium text-slate-500">No active API keys found.</p>}
              {apiKeys?.map((key: any) => (
                <div key={key.id} className="flex items-center justify-between p-6 bg-slate-50 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-4">
                    <KeyRound className="text-indigo-600" size={20} />
                    <div>
                      <h4 className="font-semibold text-slate-900">{key.name}</h4>
                      <p className="text-xs font-mono font-medium text-slate-500 mt-1">
                        {key.key.substring(0, 8)}...{key.key.substring(key.key.length - 4)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(key.key);
                        setCopiedKeyId(key.id);
                        setTimeout(() => setCopiedKeyId((c) => (c === key.id ? null : c)), 1500);
                      }}
                      className="p-3 bg-white text-slate-500 hover:text-indigo-600 rounded-lg transition-colors border border-slate-200"
                      title="Copy key"
                    >
                      {copiedKeyId === key.id ? <CheckCheck size={16} className="text-emerald-700" /> : <Copy size={16} />}
                    </button>
                    <button aria-label="Delete" title="Delete"
                      onClick={async () => {
                        if (await confirm(`Revoke API key "${key.name}"? Anything using it will stop working immediately.`, 'Revoke API Key')) {
                          deleteApiKeyMutation.mutate(key.id);
                        }
                      }}
                      className="btn btn-ghost btn-icon btn-sm"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderData = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Data & Backup</h2>
          <p className="text-sm text-slate-500 font-medium">A snapshot of what's stored, and an on-demand export of your company's records.</p>
        </div>
        <button
          onClick={async () => {
            setIsExporting(true);
            try { await exportCompanyData(); } catch (e: any) { popupAlert(e.message, 'Export Failed'); }
            setIsExporting(false);
          }}
          disabled={isExporting}
          className="btn btn-primary"
        >
          <Download size={16} /> {isExporting ? 'Preparing Export...' : 'Export Full Backup (JSON)'}
        </button>
      </div>

      {isDataStatsLoading ? <Loader2 className="animate-spin text-indigo-600 mx-auto" /> : (
        <StatStrip
          items={[
            { label: 'Employees', value: dataStats?.employees ?? 0, sub: `${dataStats?.activeEmployees ?? 0} active` },
            { label: 'Departments', value: dataStats?.departments ?? 0 },
            { label: 'Locations', value: dataStats?.locations ?? 0 },
            { label: 'Documents', value: dataStats?.documents ?? 0 },
            { label: 'Payroll Runs', value: dataStats?.payrollRuns ?? 0 },
            { label: 'Job Requisitions', value: dataStats?.jobRequisitions ?? 0 },
          ].map((s) => ({ label: s.label, value: s.value.toLocaleString(), hint: s.sub }))}
        />
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6 flex items-center gap-6">
        <div className="w-14 h-14 bg-slate-50 text-slate-500 rounded-lg flex items-center justify-center shrink-0">
          <HardDrive size={24} />
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">About this export</h4>
          <p className="text-xs font-medium text-slate-500 mt-1">
            Downloads a sanitized JSON snapshot of company profile, settings, employees, departments, locations, roles, and payroll runs.
            Password hashes and raw document files are never included. Every export is recorded in the Audit Logs.
          </p>
        </div>
      </div>
    </div>
  );

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-12 px-4 min-h-panel">
        <div className="w-28 h-28 bg-indigo-50 rounded-full flex items-center justify-center mb-6 border-4 border-white">
          <ShieldCheck size={24} className="text-indigo-300" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900 mb-3">Org Setup is Admin-Only</h2>
        <p className="text-slate-500 font-medium max-w-md">
          Company profile, roles &amp; permissions, integrations, and other organization-wide settings are managed by your Super Admin or HR Admin. Reach out to them if something needs to change.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 pb-12">
       {/* Settings Sidebar */}
      <nav aria-label="Settings" className="shrink-0 lg:w-48">
        <h1 className="mb-6 text-2xl font-semibold text-slate-900">Settings</h1>
        <div className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-4">
          {['General', 'Automation', 'Communications', 'Compliance', 'Advanced'].map(group => (
            <div key={group} className="flex gap-1 lg:block">
              <h2 className="mb-1 hidden px-3 text-xs font-medium text-slate-500 lg:block">{group}</h2>
              {sections.filter(s => s.group === group).map(section => (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  aria-current={activeSection === section.id ? 'page' : undefined}
                  className={`w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                    activeSection === section.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {section.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      </nav>

       {/* Settings Content Area */}
       <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
             <motion.div
               key={activeSection}
               initial={{ opacity: 0, x: 20 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -20 }}
               transition={{ duration: 0.3 }}
             >
                {activeSection === 'profile' && renderProfile()}
                {activeSection === 'roles' && renderRoles()}
                {activeSection === 'integrations' && renderIntegrations()}
                {activeSection === 'audit' && renderAudit()}
                {activeSection === 'security' && renderSecurity()}
                {activeSection === 'workflows' && renderWorkflows()}
                {activeSection === 'api' && renderApi()}
                {activeSection === 'org' && renderOrg()}
                {activeSection === 'notifications' && renderNotifications()}
                {activeSection === 'email' && renderEmailTemplates()}
                {activeSection === 'data' && renderData()}
             </motion.div>
          </AnimatePresence>
       </main>
    </div>
  );
};

export default Settings;
