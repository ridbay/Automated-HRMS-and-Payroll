import React, { useState, useEffect } from "react";
import {
  Bell,
  Search,
  User,
  LogOut,
  ChevronDown,
  Settings,
  Sparkles,
  Menu,
  ArrowRight,
} from "lucide-react";
import { useNavigation } from "../context/NavigationContext";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import AIAssistant from "../features/core/AIAssistant";
import CommandPalette from "../components/CommandPalette";
import { Avatar } from "../components/ui";
import { humanize } from "../utils/humanize";
import NotificationDropdown from "../components/NotificationDropdown";
import { useNotifications } from "../api/notification.client";

const Header: React.FC = () => {
  const { setActiveTab, toggleMobileSidebar } = useNavigation();
  const { user, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [assistantInitialQuery, setAssistantInitialQuery] = useState<string | undefined>(undefined);
  const [topbarAiInput, setTopbarAiInput] = useState("");
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const unread = useNotifications().data?.unread ?? 0;

  const handleAiSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = topbarAiInput.trim();
    if (query) {
      setAssistantInitialQuery(query);
      setTopbarAiInput("");
    }
    setShowAssistant(true);
  };

  // Global ⌘+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!user) return null;

  return (
    <header className="relative z-40 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 md:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          onClick={toggleMobileSidebar}
          title="Toggle navigation"
          aria-label="Open navigation"
          className="btn btn-ghost btn-icon md:hidden"
        >
          <Menu size={20} />
        </button>
        <button
          type="button"
          onClick={() => setShowCommandPalette(true)}
          className="hidden h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-left text-sm text-slate-500 transition-colors hover:border-slate-400 md:flex"
        >
          <Search size={16} />
          <span className="flex-1 truncate">Search</span>
          <kbd className="font-sans text-xs text-slate-500">⌘K</kbd>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => setShowCommandPalette(true)}
          title="Search"
          aria-label="Search"
          className="btn btn-ghost btn-icon md:hidden"
        >
          <Search size={20} />
        </button>
        <button
          type="button"
          onClick={() => setShowAssistant(true)}
          title="Ask ZenHR AI Assistant"
          aria-label="Open the AI assistant"
          className="btn btn-ghost btn-icon lg:hidden"
        >
          <Sparkles size={20} />
        </button>

        <form
          onSubmit={handleAiSubmit}
          className="mr-2 hidden h-10 w-80 items-center rounded-lg border border-slate-300 bg-white transition-colors focus-within:border-indigo-600 focus-within:ring-1 focus-within:ring-indigo-600 hover:border-slate-400 lg:flex"
        >
          <button
            type="button"
            onClick={() => setShowAssistant(true)}
            title="ZenHR AI Assistant"
            className="flex h-full w-10 items-center justify-center rounded-lg text-indigo-600"
          >
            <Sparkles size={16} />
          </button>
          <input
            type="text"
            value={topbarAiInput}
            onChange={(e) => setTopbarAiInput(e.target.value)}
            placeholder="Ask AI about leave, pay or people"
            aria-label="Ask ZenHR AI anything"
            className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm text-slate-900 outline-none placeholder:text-slate-500"
          />
          {topbarAiInput.trim() && (
            <button type="submit" title="Ask AI (Enter)" className="flex h-full w-10 items-center justify-center text-indigo-600">
              <ArrowRight size={16} />
            </button>
          )}
        </form>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
            aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
            aria-expanded={showNotifications}
            className="btn btn-ghost btn-icon relative"
          >
            <Bell size={20} />
            {unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-600" />}
          </button>
          <NotificationDropdown isOpen={showNotifications} onClose={() => setShowNotifications(false)} />
        </div>

        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-haspopup="menu"
            aria-expanded={showProfileMenu}
            className="flex h-10 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-slate-100"
          >
            <Avatar name={user.name} src={user.avatar} size="sm" />
            <span className="hidden text-sm font-medium text-slate-900 sm:block">{user.name}</span>
            <ChevronDown size={16} className="text-slate-500" />
          </button>

          <AnimatePresence>
            {showProfileMenu && (
              <>
                <div className="fixed inset-0 z-drawer" onClick={() => setShowProfileMenu(false)} />
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 z-drawer mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
                >
                  <div className="mb-2 border-b border-slate-200 px-3 pb-3 pt-1">
                    <p className="truncate text-sm text-slate-900">{user.email}</p>
                    <p className="text-xs text-slate-500">{humanize(user.role)}</p>
                  </div>
                  <button
                    onClick={() => { setActiveTab("profile"); setShowProfileMenu(false); }}
                    className="btn btn-ghost w-full justify-start px-3"
                  >
                    <User size={16} /> Profile
                  </button>
                  <button
                    onClick={() => { setActiveTab("settings"); setShowProfileMenu(false); }}
                    className="btn btn-ghost w-full justify-start px-3"
                  >
                    <Settings size={16} /> Settings
                  </button>
                  <button onClick={logout} className="btn btn-ghost w-full justify-start px-3 text-rose-600">
                    <LogOut size={16} /> Log out
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AIAssistant
        open={showAssistant}
        onClose={() => setShowAssistant(false)}
        initialQuestion={assistantInitialQuery}
        onClearInitialQuestion={() => setAssistantInitialQuery(undefined)}
      />
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        onOpenAssistant={() => {
          setShowCommandPalette(false);
          setShowAssistant(true);
        }}
      />
    </header>
  );
};

export default Header;
