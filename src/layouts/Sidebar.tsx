import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
        // Logos are drawn for white paper, so they keep a white tile on the dark rail.
        <img src={logoUrl} alt="" className="h-8 w-8 shrink-0 rounded-lg bg-white object-contain p-px" />
      ) : (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white ring-1 ring-inset ring-white/20">
          <Zap size={16} fill="currentColor" />
        </span>
      )}
      {!compact && (
        <span className="truncate font-display text-sm font-semibold text-white" title={companyName}>
          {companyName}
        </span>
      )}
    </div>
  );
};

const NavList: React.FC<{ compact?: boolean; touch?: boolean; pendingApprovals: number }> = ({ compact, touch, pendingApprovals }) => {
  const { activeTab, setActiveTab } = useNavigation();
  const { user } = useAuth();

  return (
    <nav aria-label="Main" className="scrollbar-hide flex-1 space-y-4 overflow-y-auto px-3 py-4">
      {navForRole(user?.role || "EMPLOYEE").map((group, i) => (
        <div key={group.label || i}>
          {group.label &&
            (compact ? (
              <hr className="mx-2 mb-4 border-white/10" />
            ) : (
              <h2 className="px-3 pb-1 font-sans text-xs font-medium text-white/50">{group.label}</h2>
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
                    className={`group relative flex ${touch ? "h-10" : "h-8"} w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-100 ${
                      compact ? "justify-center" : ""
                    } ${
                      active
                        ? "bg-white/10 text-white"
                        : "text-white/70 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-indigo-400" />}
                    <item.icon size={16} className={active ? "text-indigo-300" : "text-white/50 transition-colors group-hover:text-white/80"} />
                    {!compact && <span className="truncate">{item.name}</span>}
                    {badge > 0 &&
                      (compact ? (
                        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-400" />
                      ) : (
                        <span className="ml-auto rounded-full bg-white/15 px-2 text-xs font-medium tabular-nums text-white">{badge}</span>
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
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="scrim fixed inset-0"
              onClick={() => setIsMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="ink on-ink fixed inset-y-0 left-0 z-50 flex w-72 flex-col shadow-xl"
            >
              <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4">
                <Brand />
                <button
                  onClick={() => setIsMobileOpen(false)}
                  aria-label="Close navigation"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
              <NavList touch pendingApprovals={pendingApprovals} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <aside
        className={`${isOpen ? "w-60" : "w-16"} z-30 hidden ink on-ink shrink-0 flex-col transition-all duration-200 md:flex`}
      >
        <div className={`flex h-16 shrink-0 items-center border-b border-white/10 ${isOpen ? "px-4" : "justify-center"}`}>
          <Brand compact={!isOpen} />
        </div>
        <NavList compact={!isOpen} pendingApprovals={pendingApprovals} />
        <div className="border-t border-white/10 p-3">
          <button
            onClick={toggle}
            aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
            className={`flex h-8 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/50 transition-colors hover:bg-white/5 hover:text-white ${isOpen ? "" : "justify-center"}`}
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
