import {
  Award,
  BarChart3,
  BookOpen,
  Box,
  Briefcase,
  CalendarDays,
  CheckSquare,
  Clock,
  FileText,
  GraduationCap,
  Heart,
  Home,
  KanbanSquare,
  LifeBuoy,
  LucideIcon,
  MessageSquare,
  Network,
  Search,
  Settings,
  ShieldCheck,
  Target,
  Trophy,
  User,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

export interface NavItem {
  name: string;
  icon: LucideIcon;
  path: string;
}

export interface NavGroup {
  /** Omitted for the first group, which needs no introduction. */
  label?: string;
  items: NavItem[];
}

const HELP: NavItem = { name: "Support", icon: LifeBuoy, path: "help" };

const EMPLOYEE: NavGroup[] = [
  { items: [{ name: "Home", icon: Home, path: "portal" }] },
  {
    label: "Work",
    items: [
      { name: "Attendance", icon: Clock, path: "attendance" },
      { name: "Leave", icon: CalendarDays, path: "leave" },
      { name: "Pay", icon: Wallet, path: "my-payroll" },
      { name: "Benefits", icon: Heart, path: "benefits" },
    ],
  },
  {
    label: "Growth",
    items: [
      { name: "Performance", icon: Trophy, path: "performance" },
      { name: "Learning", icon: GraduationCap, path: "lms" },
      { name: "Surveys", icon: MessageSquare, path: "surveys" },
    ],
  },
  {
    label: "Me and my team",
    items: [
      { name: "Profile", icon: User, path: "profile" },
      { name: "Documents", icon: FileText, path: "documents" },
      { name: "Directory", icon: Users, path: "directory" },
      { name: "Settings", icon: Settings, path: "settings" },
      HELP,
    ],
  },
];

const MANAGER: NavGroup[] = [
  {
    items: [
      { name: "Home", icon: Home, path: "manager-dashboard" },
      { name: "Approvals", icon: CheckSquare, path: "approvals" },
    ],
  },
  {
    label: "Team",
    items: [
      { name: "Directory", icon: Users, path: "directory" },
      { name: "Attendance", icon: Clock, path: "attendance" },
      { name: "Performance", icon: Trophy, path: "performance" },
      { name: "Goals", icon: Target, path: "goals" },
      { name: "Reports", icon: BarChart3, path: "reports" },
      { name: "Assets", icon: Box, path: "assets" },
    ],
  },
  {
    label: "Me",
    items: [
      { name: "Benefits", icon: Heart, path: "benefits" },
      { name: "Learning", icon: GraduationCap, path: "lms" },
      { name: "Surveys", icon: MessageSquare, path: "surveys" },
      { name: "Settings", icon: Settings, path: "settings" },
    ],
  },
];

const RECRUITER: NavGroup[] = [
  { items: [{ name: "Home", icon: Home, path: "recruiter-dashboard" }] },
  {
    label: "Hiring",
    items: [
      { name: "Recruitment", icon: Briefcase, path: "recruitment" },
      { name: "Open positions", icon: UserPlus, path: "requisitions" },
      { name: "Pipeline", icon: KanbanSquare, path: "pipeline" },
      { name: "Interviews", icon: CalendarDays, path: "interviews" },
      { name: "Offers", icon: Award, path: "offers" },
    ],
  },
  { label: "More", items: [{ name: "Analytics", icon: BarChart3, path: "analytics" }, HELP] },
];

const HR_ADMIN: NavGroup[] = [
  { items: [{ name: "Home", icon: Home, path: "dashboard" }] },
  {
    label: "People",
    items: [
      { name: "Employees", icon: Users, path: "workforce" },
      { name: "Org chart", icon: Network, path: "directory" },
      { name: "Recruitment", icon: Briefcase, path: "recruitment" },
      { name: "Onboarding", icon: UserCheck, path: "onboarding" },
    ],
  },
  {
    label: "Time and pay",
    items: [
      { name: "Attendance", icon: Clock, path: "attendance" },
      { name: "Leave", icon: CalendarDays, path: "leave-approvals" },
      { name: "Payroll", icon: Wallet, path: "payroll" },
      { name: "Compliance", icon: ShieldCheck, path: "compliance" },
      { name: "Benefits", icon: Heart, path: "benefits" },
    ],
  },
  {
    label: "Growth",
    items: [
      { name: "Performance", icon: Trophy, path: "performance" },
      { name: "Learning", icon: GraduationCap, path: "lms" },
      { name: "Surveys", icon: MessageSquare, path: "surveys" },
    ],
  },
  {
    label: "Company",
    items: [
      { name: "Reports", icon: BarChart3, path: "reports" },
      { name: "Knowledge base", icon: BookOpen, path: "knowledge-base" },
      { name: "Assets", icon: Box, path: "assets" },
      { name: "Settings", icon: Settings, path: "settings" },
      HELP,
    ],
  },
];

const PAYROLL_OFFICER: NavGroup[] = [
  {
    items: [
      { name: "Home", icon: Home, path: "dashboard" },
      { name: "Payroll", icon: Wallet, path: "payroll" },
      { name: "Benefits", icon: Heart, path: "benefits" },
      { name: "Reports", icon: BarChart3, path: "reports" },
      { name: "Settings", icon: Settings, path: "settings" },
    ],
  },
];

export const navForRole = (role: string): NavGroup[] => {
  switch (role) {
    case "SUPER_ADMIN":
    case "HR_ADMIN":
      return HR_ADMIN;
    case "MANAGER":
      return MANAGER;
    case "RECRUITER":
      return RECRUITER;
    case "PAYROLL_OFFICER":
      return PAYROLL_OFFICER;
    default:
      return EMPLOYEE;
  }
};
