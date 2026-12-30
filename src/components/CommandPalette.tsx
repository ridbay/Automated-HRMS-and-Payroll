import { humanize } from '../utils/humanize';
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  Home,
  Users,
  Wallet,
  Clock,
  Calendar,
  Heart,
  Trophy,
  Briefcase,
  Settings,
  HelpCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileText,
  Building2,
  Box,
  BarChart3,
  LogOut,
} from "lucide-react";
import { useNavigation } from "../context/NavigationContext";
import { useAuth } from "../context/AuthContext";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAssistant?: () => void;
}

interface CommandItem {
  id: string;
  title: string;
  category: "Navigation" | "Quick Actions";
  icon: React.ReactNode;
  keywords: string;
  action: () => void;
}

const ORDER: CommandItem["category"][] = ["Navigation", "Quick Actions"];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onOpenAssistant,
}) => {
  const { setActiveTab } = useNavigation();
  const { user, logout } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const items: CommandItem[] = useMemo(() => {
    const role = user?.role || "EMPLOYEE";
    const list: CommandItem[] = [];

    // General navigation
    if (role === "SUPER_ADMIN" || role === "HR_ADMIN") {
      list.push(
        {
          id: "nav-dash",
          title: "HR Dashboard",
          category: "Navigation",
          icon: <Home size={16} className="text-slate-500" />,
          keywords: "dashboard home overview metrics",
          action: () => setActiveTab("dashboard"),
        },
        {
          id: "nav-workforce",
          title: "Workforce & Employees",
          category: "Navigation",
          icon: <Users size={16} className="text-slate-500" />,
          keywords: "employees staff directory workforce workers",
          action: () => setActiveTab("workforce"),
        },
        {
          id: "nav-payroll",
          title: "Payroll Management",
          category: "Navigation",
          icon: <Wallet size={16} className="text-slate-500" />,
          keywords: "payroll salary compensation payslips payments",
          action: () => setActiveTab("payroll"),
        },
        {
          id: "nav-recruitment",
          title: "Recruitment & ATS",
          category: "Navigation",
          icon: <Briefcase size={16} className="text-slate-500" />,
          keywords: "recruitment jobs hiring candidates pipeline",
          action: () => setActiveTab("recruitment"),
        },
        {
          id: "nav-attendance",
          title: "Time & Attendance",
          category: "Navigation",
          icon: <Clock size={16} className="text-slate-500" />,
          keywords: "attendance clock timesheets time tracking hours",
          action: () => setActiveTab("attendance"),
        },
        {
          id: "nav-leave",
          title: "Leave Approvals",
          category: "Navigation",
          icon: <Calendar size={16} className="text-slate-500" />,
          keywords: "leave requests vacation pto timeoff approvals",
          action: () => setActiveTab("leave-approvals"),
        },
        {
          id: "nav-compliance",
          title: "Compliance & Statutory",
          category: "Navigation",
          icon: <ShieldCheck size={16} className="text-slate-500" />,
          keywords: "compliance pension tax payee nhf statutory",
          action: () => setActiveTab("compliance"),
        },
        {
          id: "nav-reports",
          title: "Reports & Analytics",
          category: "Navigation",
          icon: <BarChart3 size={16} className="text-slate-500" />,
          keywords: "reports analytics metrics exports finance",
          action: () => setActiveTab("reports"),
        },
      );
    } else if (role === "MANAGER") {
      list.push(
        {
          id: "nav-manager-dash",
          title: "Manager Dashboard",
          category: "Navigation",
          icon: <Home size={16} className="text-slate-500" />,
          keywords: "manager dashboard team overview",
          action: () => setActiveTab("manager-dashboard"),
        },
        {
          id: "nav-approvals",
          title: "Team Approvals",
          category: "Navigation",
          icon: <Calendar size={16} className="text-slate-500" />,
          keywords: "approvals leave overtime requests review",
          action: () => setActiveTab("approvals"),
        },
        {
          id: "nav-team-dir",
          title: "Team Directory",
          category: "Navigation",
          icon: <Users size={16} className="text-slate-500" />,
          keywords: "team direct reports members directory",
          action: () => setActiveTab("directory"),
        },
        {
          id: "nav-team-perf",
          title: "Team Performance & OKRs",
          category: "Navigation",
          icon: <Trophy size={16} className="text-slate-500" />,
          keywords: "performance reviews goals okrs appraisal",
          action: () => setActiveTab("performance"),
        },
      );
    } else {
      // Employee portal
      list.push(
        {
          id: "nav-portal",
          title: "My Portal",
          category: "Navigation",
          icon: <Home size={16} className="text-slate-500" />,
          keywords: "portal home employee personal",
          action: () => setActiveTab("portal"),
        },
        {
          id: "nav-my-payroll",
          title: "My Payslips & Payroll",
          category: "Navigation",
          icon: <Wallet size={16} className="text-slate-500" />,
          keywords: "payroll payslips salary earnings tax",
          action: () => setActiveTab("my-payroll"),
        },
        {
          id: "nav-my-leave",
          title: "My Leave Requests",
          category: "Navigation",
          icon: <Calendar size={16} className="text-slate-500" />,
          keywords: "leave pto timeoff vacation holiday request",
          action: () => setActiveTab("leave"),
        },
        {
          id: "nav-my-attendance",
          title: "Clock In & Attendance",
          category: "Navigation",
          icon: <Clock size={16} className="text-slate-500" />,
          keywords: "attendance clock in clock out timesheet",
          action: () => setActiveTab("attendance"),
        },
        {
          id: "nav-benefits",
          title: "My Benefits & Health Insurance",
          category: "Navigation",
          icon: <Heart size={16} className="text-slate-500" />,
          keywords: "benefits hmo pension insurance health",
          action: () => setActiveTab("benefits"),
        },
      );
    }

    // Common navigation
    list.push(
      {
        id: "nav-profile",
        title: "My Account Profile",
        category: "Navigation",
        icon: <Users size={16} className="text-slate-500" />,
        keywords: "profile account user personal info emergency contacts",
        action: () => setActiveTab("profile"),
      },
      {
        id: "nav-settings",
        title: "System & Organization Settings",
        category: "Navigation",
        icon: <Settings size={16} className="text-slate-500" />,
        keywords: "settings configuration preferences security 2fa",
        action: () => setActiveTab("settings"),
      },
      {
        id: "nav-help",
        title: "Help & Support Tickets",
        category: "Navigation",
        icon: <HelpCircle size={16} className="text-slate-500" />,
        keywords: "help support ticket faq assistance issue",
        action: () => setActiveTab("help"),
      },
    );

    // Quick Actions
    list.push(
      {
        id: "action-ai",
        title: "Ask ZenHR AI Assistant",
        category: "Quick Actions",
        icon: <Sparkles size={16} className="text-slate-500" />,
        keywords: "ai assistant chatbot prompt query help ask",
        action: () => onOpenAssistant?.(),
      },
      {
        id: "action-clock",
        title: "Quick Clock In / Clock Out",
        category: "Quick Actions",
        icon: <Clock size={16} className="text-slate-500" />,
        keywords: "clock in clock out time track",
        action: () => setActiveTab("attendance"),
      },
      {
        id: "action-leave",
        title: "Apply for Leave / Time Off",
        category: "Quick Actions",
        icon: <Calendar size={16} className="text-slate-500" />,
        keywords: "apply leave request vacation sick time off",
        action: () => setActiveTab(role === "EMPLOYEE" ? "leave" : "leave-approvals"),
      },
      {
        id: "action-logout",
        title: "Log Out of ZenHR",
        category: "Quick Actions",
        icon: <LogOut size={16} className="text-slate-500" />,
        keywords: "logout sign out exit quit",
        action: () => logout(),
      },
    );

    return list;
  }, [user, setActiveTab, onOpenAssistant, logout]);

  // Filter items based on search input
  // Grouped by category; the arrow keys follow the order shown.
  const filtered = useMemo(() => {
    const grouped = [...items].sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
    if (!search.trim()) return grouped;
    const query = search.toLowerCase();
    return grouped.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.keywords.toLowerCase().includes(query),
    );
  }, [items, search]);

  // Keyboard navigation within the palette
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1 < filtered.length ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : filtered.length - 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filtered[selectedIndex]) {
          filtered[selectedIndex].action();
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filtered, selectedIndex, onClose]);

  // Keep the highlighted row in view while arrowing through a long list.
  useEffect(() => {
    if (isOpen) document.getElementById(`cmd-${selectedIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [isOpen, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div className="scrim fixed inset-0 z-modal flex items-start justify-center px-4 pt-12">
      <div className="fixed inset-0 -z-10" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
      >
        <div className="flex h-14 items-center gap-3 border-b border-slate-200 px-4">
          <Search size={20} className="text-slate-500" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-list"
            aria-activedescendant={filtered.length ? `cmd-${selectedIndex}` : undefined}
            aria-label="Search pages and actions"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search (e.g. 'payroll', 'clock', 'leave')..."
            className="h-full min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-500"
          />
          <kbd className="kbd hidden sm:inline-flex">esc</kbd>
        </div>

        <div id="cmd-list" role="listbox" aria-label="Results" className="max-h-96 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No matching commands or pages found.</p>
          ) : (
            filtered.map((item, index) => {
              const isSelected = index === selectedIndex;
              const startsGroup = index === 0 || filtered[index - 1].category !== item.category;
              return (
                <React.Fragment key={item.id}>
                  {startsGroup && (
                    <p className="px-3 pb-1 pt-3 text-xs font-medium text-slate-500">{humanize(item.category)}</p>
                  )}
                  <button
                    id={`cmd-${index}`}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={-1}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium ${
                      isSelected ? "bg-slate-100 text-slate-900" : "text-slate-700"
                    }`}
                  >
                    {item.icon}
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    {isSelected && <ArrowRight size={16} className="text-slate-500" />}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-500 max-sm:hidden">
          <span className="flex items-center gap-2"><kbd className="kbd">↑↓</kbd> to move</span>
          <span className="flex items-center gap-2"><kbd className="kbd">↵</kbd> to open</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
