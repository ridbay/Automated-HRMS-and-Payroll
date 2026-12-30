import { humanize } from '../../utils/humanize';
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Send, Loader2, Bot, User as UserIcon } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAskAI } from "../../api/client";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
  initialQuestion?: string;
  onClearInitialQuestion?: () => void;
}

// Global chat panel — the model's actual data access is role-scoped
// server-side (api/src/services/ai.service.ts), so what any given user can
// ask about narrows automatically; this component doesn't need to know the
// rules, just show whatever answer (or permission-denied explanation) comes back.
const AIAssistant: React.FC<Props> = ({ open, onClose, initialQuestion, onClearInitialQuestion }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const ask = useAskAI();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, ask.isPending]);

  useEffect(() => {
    if (open && initialQuestion && initialQuestion.trim()) {
      const question = initialQuestion.trim();
      onClearInitialQuestion?.();
      setMessages((m) => [...m, { role: "user", content: question }]);
      ask.mutate(question, {
        onSuccess: (result) => setMessages((m) => [...m, { role: "assistant", content: result.answer }]),
        onError: (err: any) => setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${err.message}` }]),
      });
    }
  }, [open, initialQuestion, onClearInitialQuestion]);

  const handleSend = () => {
    const question = input.trim();
    if (!question || ask.isPending) return;
    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    ask.mutate(question, {
      onSuccess: (result) => setMessages((m) => [...m, { role: "assistant", content: result.answer }]),
      onError: (err: any) => setMessages((m) => [...m, { role: "assistant", content: `⚠️ ${err.message}` }]),
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-toast flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 scrim"
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="ZenHR Assistant"
            className="relative w-full max-w-md h-full bg-white shadow-xl flex flex-col"
          >
            <div className="border-b border-slate-200 px-4 h-16 flex items-center justify-between shrink-0 text-slate-900">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">ZenHR Assistant</h3>
                  <p className="text-xs text-slate-500">
                    Scoped to your access as {humanize(user?.role)}
                  </p>
                </div>
              </div>
              <button aria-label="Close" onClick={onClose} className="btn btn-ghost btn-icon btn-sm">
                <X size={20} />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
              {messages.length === 0 && (
                <div className="text-center text-slate-500 mt-8 space-y-2">
                  <Bot size={24} className="mx-auto text-slate-400" />
                  <p className="text-sm font-medium">Ask about your team, leave, payroll, or open roles.</p>
                  <p className="text-xs">
                    {user?.role === "SUPER_ADMIN" || user?.role === "HR_ADMIN"
                      ? "As " + user.role.replace("_", " ") + ", you can ask about anyone or company-wide data."
                      : user?.role === "MANAGER"
                        ? "As a manager, you can ask about your own team."
                        : "You can ask about your own profile, leave, and open roles — plus public directory info (title, department, manager) for any coworker."}
                  </p>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      m.role === "user" ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-600"
                    }`}
                  >
                    {m.role === "user" ? <UserIcon size={16} /> : <Bot size={16} />}
                  </div>
                  <div
                    className={`px-4 py-3 rounded-xl text-sm max-w-bubble whitespace-pre-wrap ${
                      m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-900"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {ask.isPending && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Bot size={16} />
                  </div>
                  <div className="px-4 py-3 rounded-lg bg-slate-50 flex items-center gap-2">
                    <Loader2 size={16} className="animate-spin text-indigo-600" />
                    <span className="text-xs text-slate-500">Thinking…</span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 shrink-0">
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 p-1 transition-colors focus-within:border-indigo-600">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Ask a question…"
                  className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-500"
                />
                <button aria-label="Send" title="Send"
                  onClick={handleSend}
                  disabled={!input.trim() || ask.isPending}
                  className="btn btn-primary btn-icon"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default AIAssistant;
