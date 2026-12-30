import React, { useState, useEffect } from "react";
import { PanelLeftClose, PanelLeftOpen, X, Zap } from "lucide-react";
import { leaveClient } from "../api/leave.client";
import { navForRole } from "./navConfig";
import { useNavigation } from "../context/NavigationContext";
import { useAuth } from "../context/AuthContext";
import { useBranding } from "../context/BrandingContext";

const Brand: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { logoUrl, companyName } = useBranding();
  return (
    <div className="flex min-w-0 items-center gap-3">
      {logoUrl ? (
        <img src={logoUrl} alt="" className="h-8 w-8 shrink-0 rounded-lg object-contain" />
      ) : (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <Zap size={16} fill="currentColor" />
        </span>
      )}
      {!compact && (
        <span className="truncate text-sm font-semibold text-slate-900" title={companyName}>
          {companyName}
        </span>
      )}
    </div>
  );
};

const NavList: React.FC<{ compact?: boolean; pendingApprovals: number }> = ({ compact, pendingApprovals }) => {
  const { activeTab, setActiveTab } = useNavigation();
  const { user } = useAuth();

  return (
    <nav aria-label="Main" className="scrollbar-hide flex-1 space-y-4 overflow-y-auto px-3 py-4">
      {navForRole(user?.role || "EMPLOYEE").map((group, i) => (
        <div key={group.label || i}>
          {group.label &&
            (compact ? (
              <hr className="mx-2 mb-4 border-slate-200" />
            ) : (
              <h2 className="px-3 pb-1 text-xs font-medium text-slate-500">{group.label}</h2>
            ))}
          <ul className="space-y-px">
            {group.items.map((item) => {
              const active = activeTab === item.path;
              const badge = item.path === "approvals" ? pendingApprovals : 0;
              return (
                <li key={item.path}>
                  <button
                    onClick={() => setActiveTab(item.path)}
                    aria-current={active ? "page" : undefined}
                    aria-label={compact ? item.name : undefined}
                    title={compact ? item.name : undefined}
                    className={`relative flex h-8 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                      compact ? "justify-center" : ""
                    } ${
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <item.icon size={16} />
                    {!compact && <span className="truncate">{item.name}</span>}
                    {badge > 0 &&
                      (compact ? (
                        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-600" />
                      ) : (
                        <span className="ml-auto text-xs font-semibold tabular-nums text-rose-600">{badge}</span>
                      ))}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
};

const Sidebar: React.FC = () => {
  const { isSidebarOpen: isOpen, toggleSidebar: toggle, isMobileOpen, setIsMobileOpen } = useNavigation();
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";
  const [pendingApprovals, setPendingApprovals] = useState(0);

  useEffect(() => {
    if (!isManager) return;
    leaveClient
      .getMyTeamPendingLeaves()
      .then((requests) => {
        if (Array.isArray(requests)) setPendingApprovals(requests.length);
      })
      .catch(() => {});
  }, [isManager]);

  return (
    <>
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setIsMobileOpen(false)} />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-4">
              <Brand />
              <button
                onClick={() => setIsMobileOpen(false)}
                aria-label="Close navigation"
                className="btn btn-ghost btn-icon"
              >
                <X size={20} />
              </button>
            </div>
            <NavList pendingApprovals={pendingApprovals} />
          </aside>
        </div>
      )}

      <aside
        className={`${isOpen ? "w-60" : "w-16"} z-30 hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-[width] duration-200 md:flex`}
      >
        <div className={`flex h-16 shrink-0 items-center border-b border-slate-200 ${isOpen ? "px-6" : "justify-center"}`}>
          <Brand compact={!isOpen} />
        </div>
        <NavList compact={!isOpen} pendingApprovals={pendingApprovals} />
        <div className="border-t border-slate-200 p-3">
          <button
            onClick={toggle}
            aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
            className={`flex h-8 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 ${isOpen ? "" : "justify-center"}`}
          >
            {isOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            {isOpen && "Collapse"}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
