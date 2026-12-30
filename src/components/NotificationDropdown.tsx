import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Calendar, Check, GraduationCap, Wallet } from "lucide-react";
import { useNavigation } from "../context/NavigationContext";
import { useMarkNotificationsRead, useNotifications, type NotificationItem } from "../api/notification.client";
import { EmptyNote, EmptyState } from "./ui";
import { timeAgo } from "../utils/formatDate";

interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

const ICONS = { leave: Calendar, payroll: Wallet, learning: GraduationCap };

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ isOpen, onClose }) => {
  const { setActiveTab } = useNavigation();
  const { data, isLoading, isError } = useNotifications();
  const markRead = useMarkNotificationsRead();

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  const open = (item: NotificationItem) => {
    if (!item.readAt) markRead.mutate(item.id);
    if (item.targetTab) setActiveTab(item.targetTab);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
      <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: -4, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -4, scale: 0.98 }}
        transition={{ duration: 0.14 }}
        className="menu top-12 z-50 origin-top-right overflow-hidden max-sm:fixed max-sm:inset-x-4 max-sm:top-16 sm:absolute sm:right-0 sm:w-96"
      >
        <div className="flex h-12 items-center justify-between border-b border-slate-200 px-4">
          <h3 className="text-base font-semibold text-slate-900">Notifications</h3>
          {unread > 0 && (
            <button onClick={() => markRead.mutate(undefined)} className="btn-link">
              <Check size={16} /> Mark all read
            </button>
          )}
        </div>

        <div className="max-h-panel divide-y divide-slate-200 overflow-y-auto">
          {items.length === 0 ? (
            isLoading || isError ? (
              <div className="p-4">
                <EmptyNote>{isLoading ? "Loading…" : "Notifications couldn't be loaded."}</EmptyNote>
              </div>
            ) : (
              <EmptyState icon={Bell} title="Nothing new.">Leave decisions, payslips and courses show up here.</EmptyState>
            )
          ) : (
            items.map((item) => {
              const Icon = ICONS[item.type] ?? Bell;
              return (
                <button
                  key={item.id}
                  onClick={() => open(item)}
                  className={`flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-slate-50 focus-visible:-outline-offset-2 ${item.readAt ? "" : "bg-indigo-50/40"}`}
                >
                  <Icon size={16} className="mt-1 text-slate-500" />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${item.readAt ? "text-slate-700" : "font-semibold text-slate-900"}`}>
                      {item.title}
                    </span>
                    <span className="block text-sm text-slate-500">{item.message}</span>
                    <span className="mt-1 block text-xs text-slate-500">{timeAgo(item.createdAt)}</span>
                  </span>
                  {!item.readAt && (
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-600" role="img" aria-label="Unread" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </motion.div>
      </>
      )}
    </AnimatePresence>
  );
};

export default NotificationDropdown;
