"use client";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";

type ToastProps = {
  message: string;
  type?: "success" | "error" | "info";
  open: boolean;
  onClose: () => void;
};

export function Notification({ message, type = "info", open, onClose }: ToastProps) {
  const bg = type === "success" ? "bg-green-600" : type === "error" ? "bg-red-600" : "bg-slate-800";

  React.useEffect(() => {
    if (!open) return;
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [open, onClose]);

  return (
    <div className="fixed inset-0 pointer-events-none">
      <div className="absolute right-4 top-4 flex flex-col gap-2">
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`pointer-events-auto ${bg} text-white rounded-md px-4 py-2 shadow-lg`}
            >
              {message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
