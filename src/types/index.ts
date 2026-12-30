
export type UserRole = 'SUPER_ADMIN' | 'HR_ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'PAYROLL_OFFICER' | 'RECRUITER';

export interface User {
  id: string;
  name: string;
  lastName?: string;
  email: string;
  role: UserRole;
  avatar?: string;
  companyId?: string;
  status?: 'active' | 'onboarding' | 'on_leave' | 'terminated' | 'probation' | 'notice';
}

export interface JobRequisition {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType?: 'Full-time' | 'Contract' | 'Intern' | 'Consultant';
  hiringManager: string;
  managerAvatar?: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending Approval' | 'Open' | 'On Hold' | 'Filled' | 'Cancelled' | 'Rejected';
  dateOpened: string;
  targetHireDate: string;
  daysOpen: number;
  justification?: string;
  budgetRange?: string;
  // Public careers page copy — see api/src/models/misc.model.ts.
  description?: string;
  requirements?: string;
  isPubliclyListed?: boolean;
  requestedById?: string;
  requestedByName?: string;
  reviewedById?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  applicantsByStage: {
    applied: number;
    screening: number;
    interview: number;
    offer: number;
    hired: number;
  };
}

// Matches api/src/models/ats.model.ts's `candidates` table + AtsService.getCandidate's
// joined shape (timeline/interviews/offers) — see api/src/services/ats.service.ts.
export interface Candidate {
  id: string;
  companyId?: string;
  requisitionId?: string | null;
  name: string;
  currentTitle?: string;
  currentEmployer?: string;
  email: string;
  phone?: string;
  location?: string;
  experienceYears?: number | null;
  education?: string;
  avatar?: string;
  source: 'LinkedIn' | 'Referral' | 'Job Board' | 'Career Page';
  rating?: number | null; // 1-5
  skills: string[];
  salaryExpectation?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  coverLetter?: string;
  // R2 object key (see candidateResumeUrl in src/api/client.ts for the download route) — not a URL.
  resumeFileKey?: string | null;
  status: 'applied' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected';
  appliedDate: string;
  timeline?: {
    id?: string;
    event: string;
    note?: string;
    actorName?: string;
    createdAt: string;
  }[];
  interviews?: Interview[];
  offers?: Offer[];
}

export interface Interview {
  id: string;
  companyId?: string;
  candidateId: string;
  // Populated client-side by joining against the candidates list where
  // needed (the API doesn't denormalize it onto the interview row) — see
  // usages in src/features/recruitment/Recruitment.tsx.
  candidateName?: string;
  requisitionId?: string | null;
  type: 'Phone' | 'Video' | 'In-person' | 'Panel';
  stage: 'Screening' | 'Technical' | 'Cultural' | 'Final';
  dateTime: string;
  durationMinutes: number;
  interviewerIds: string[];
  meetingLink?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  scorecards?: {
    id: string;
    interviewerId?: string;
    interviewerName?: string;
    technical?: number | null;
    communication?: number | null;
    cultural?: number | null;
    notes?: string;
    recommendation?: 'Hire' | 'Maybe' | 'No Hire';
  }[];
}

export interface Offer {
  id: string;
  companyId?: string;
  candidateId: string;
  requisitionId?: string | null;
  title: string;
  department?: string;
  salary: number;
  currency: string;
  startDate?: string;
  expiryDate?: string;
  status: 'draft' | 'pending_approval' | 'sent' | 'accepted' | 'declined' | 'rescinded';
  letterBody?: string;
  sentAt?: string;
  respondedAt?: string;
}

// ... existing types below
export interface Badge {
  id: string;
  name: string;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'legendary';
  description: string;
  unlockedAt?: string;
}

export interface Employee {
  id: string;
  name: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone?: string;
  dob?: string;
  gender?: string;
  nationality?: string;
  maritalStatus?: string;
  role: string;
  department: string;
  departmentId?: string;
  location?: string;
  employmentType: 'Full-time' | 'Contract' | 'Intern' | 'Consultant';
  status: 'active' | 'onboarding' | 'on_leave' | 'terminated' | 'probation' | 'notice';
  salary: number;
  avatar?: string;
  baseSalary?: number;
  hireDate: string;
  probationEnd?: string;
  managerId?: string;
  managerName?: string;
  workEmail?: string;
  badges?: Badge[];
  emergencyContacts?: EmergencyContact[];
  education?: EducationRecord[];
  experience?: ExperienceRecord[];
  salaryHistory?: SalaryHistoryRecord[];
  performanceRating?: number;
  bankDetails?: BankDetails;
  isPasswordChanged?: boolean;
}

export interface DepartmentMember {
  id: string;
  name: string;
  avatar?: string | null;
}

export interface Department {
  id: string;
  companyId: string;
  name: string;
  description?: string | null;
  headCount?: number;
  memberCount: number;
  managerId?: string | null;
  teamLeadId?: string | null;
  manager: DepartmentMember | null;
  teamLead: DepartmentMember | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  accountName: string;
  method: 'Bank transfer' | 'Cash' | 'Cheque' | 'Automated Wallet';
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  address?: string;
  isPrimary: boolean;
}

export interface EducationRecord {
  institution: string;
  degree: string;
  field: string;
  year: string;
}

export interface ExperienceRecord {
  company: string;
  role: string;
  duration: string;
  description?: string;
}

export interface SalaryHistoryRecord {
  date: string;
  amount: number;
  reason: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  clockIn: string;
  clockOut?: string;
  status: 'present' | 'late' | 'absent' | 'on_leave' | 'half_day';
  locationIn?: string;
  locationOut?: string;
  workHours: number;
  overtime: number;
  notes?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: 'annual' | 'sick' | 'personal' | 'unpaid' | 'maternity';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  attachment?: string;
  appliedOn: string;
}

export interface LeaveBalance {
  type: string;
  used: number;
  total: number;
  color: string;
}

export interface WalletTransaction {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'failed';
}

export interface JobCandidate {
  id: string;
  name: string;
  role: string;
  status: 'applied' | 'screening' | 'interview' | 'offer' | 'hired';
  rating: number;
}

export interface PerformanceGoal {
  id: string;
  title: string;
  description: string;
  progress: number;
  status: 'on_track' | 'at_risk' | 'completed' | 'overdue';
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  category: 'individual' | 'team' | 'department' | 'company';
  alignedTo?: string;
  keyResults?: { text: string; completed: boolean }[];
}

export interface Feedback {
  id: string;
  fromId: string;
  toId: string;
  message: string;
  type: 'praise' | 'constructive' | 'request';
  timestamp: string;
  tags: string[];
  reactions?: number;
}

export interface PayrollEntry {
  employeeId: string;
  employeeName: string;
  department: string;
  grossPay: number;
  earnings: {
    basic: number;
    housing: number;
    transport: number;
    overtime: number;
    bonus: number;
  };
  deductions: {
    tax: number;
    pension: number;
    insurance: number;
    loans: number;
  };
  netPay: number;
  status: 'processed' | 'pending';
  attendance?: {
    present: number;
    absent: number;
    late: number;
    overtimeHours: number;
  };
}

export interface Benefit {
  id: string;
  type: 'health' | 'life' | 'retirement' | 'equity' | 'perk' | 'wellness' | 'fsa';
  title: string;
  provider?: string;
  planName?: string;
  value: string;
  status: 'active' | 'enrolling' | 'pending' | 'inactive';
  icon: string;
  color: string;
}

export interface LoanRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  amount: number;
  interest: number;
  duration: number; // months
  monthlyInstallment: number;
  remainingBalance: number;
  status: 'active' | 'completed' | 'paused';
  startDate: string;
}

export interface ComplianceTask {
  id: string;
  title: string;
  dueDate: string;
  status: 'pending' | 'completed';
  type: 'tax' | 'pension' | 'insurance' | 'audit';
}

export interface TaxBracket {
  range: string;
  rate: number;
}

export interface TransitionTask {
  id: string;
  transitionId: string;
  title: string;
  category: 'HR' | 'IT' | 'Finance' | 'Admin';
  assignedTo?: string | null;
  dueDate?: string | null;
  status: 'pending' | 'completed';
  completedAt?: string | null;
}

export interface Transition {
  id: string;
  type: 'Onboarding' | 'Offboarding';
  employeeId: string;
  employeeName: string;
  employee?: {
    id: string;
    name: string;
    lastName: string;
    avatar?: string | null;
    role?: string | null;
    department?: string | null;
    status?: string | null;
  } | null;
  stage: string;
  status: 'Active' | 'Completed' | 'Cancelled';
  progress: number;
  startDate: string;
  targetDate?: string | null;
  reason?: string | null;
  handoverToId?: string | null;
  handoverToName?: string | null;
  exitInterviewScheduled?: boolean | null;
  initiatedByName?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  tasks: TransitionTask[];
}
