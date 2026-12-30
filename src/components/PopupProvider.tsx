import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";

type PopupType = "alert" | "confirm" | "prompt";

interface PopupOptions {
  message: string;
  title?: string;
  defaultValue?: string;
  type: PopupType;
  resolve: (value: any) => void;
}

interface PopupContextType {
  alert: (message: string, title?: string) => Promise<void>;
  confirm: (message: string, title?: string) => Promise<boolean>;
  prompt: (message: string, defaultValue?: string, title?: string) => Promise<string | null>;
}

// Red is saved for confirmations that take something away.
const DESTRUCTIVE = /\b(delete|remove|reject|cancel|terminate|deactivate|disconnect|archive|withdraw|revoke|discard)/i;

const PopupContext = createContext<PopupContextType | undefined>(undefined);

export const usePopup = () => {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error("usePopup must be used within a PopupProvider");
  }
  return context;
};

export const PopupProvider = ({ children }: { children: ReactNode }) => {
  const [popup, setPopup] = useState<PopupOptions | null>(null);
  const [inputValue, setInputValue] = useState("");

  const alert = (message: string, title: string = "Alert"): Promise<void> => {
    return new Promise((resolve) => {
      setPopup({ type: "alert", message, title, resolve });
    });
  };

  const confirm = (message: string, title: string = "Confirm"): Promise<boolean> => {
    return new Promise((resolve) => {
      setPopup({ type: "confirm", message, title, resolve });
    });
  };

  const prompt = (message: string, defaultValue: string = "", title: string = "Input Required"): Promise<string | null> => {
    return new Promise((resolve) => {
      setInputValue(defaultValue);
      setPopup({ type: "prompt", message, title, defaultValue, resolve });
    });
  };

  const close = (value: any = null) => {
    if (popup) {
      popup.resolve(value);
      setPopup(null);
    }
  };

  const handleConfirm = () => {
    if (popup?.type === "prompt") close(inputValue);
    else if (popup?.type === "confirm") close(true);
    else close();
  };

  const handleCancel = () => {
    if (popup?.type === "prompt") close(null);
    else if (popup?.type === "confirm") close(false);
    else close();
  };

  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      handleCancel();
    };
    // Capture phase: this sits above any dialog that opened it, so it closes first.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  return (
    <PopupContext.Provider value={{ alert, confirm, prompt }}>
      {children}
      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="fixed inset-0 z-toast flex items-center justify-center p-4"
          >
            <div className="scrim absolute inset-0" onClick={handleCancel} />
            <motion.div
              initial={{ y: 8, scale: 0.98 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              role={popup.type === "alert" ? "alertdialog" : "dialog"}
              aria-modal="true"
              aria-labelledby="popup-title"
              className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            >
              <h3 id="popup-title" className="text-xl font-semibold text-slate-900">
                {popup.title}
              </h3>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{popup.message}</p>

              {popup.type === "prompt" && (
                <input
                  type="text"
                  aria-label={popup.title}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="field mt-4"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirm();
                  }}
                />
              )}

              <div className="mt-6 flex justify-end gap-2">
                {popup.type !== "alert" && (
                  <button onClick={handleCancel} className="btn btn-secondary">
                    Cancel
                  </button>
                )}
                <button onClick={handleConfirm} autoFocus={popup.type !== "prompt"} className={`btn ${popup.type === "confirm" && DESTRUCTIVE.test(popup.message) ? "btn-danger" : "btn-primary"}`}>
                  {popup.type === "alert" ? "OK" : "Confirm"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PopupContext.Provider>
  );
};
