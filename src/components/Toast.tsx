import { useEffect } from "react";
import { motion } from "framer-motion";
import { slide } from "../lib/motion";

export interface ToastMessage {
  text: string;
  undo?: () => void;
}

export default function Toast({ text, undo, onDone }: ToastMessage & { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 4000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <motion.div
      role="status"
      className="toast"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={{ ...slide, duration: 0.36 }}
    >
      <span>{text}</span>
      {undo && (
        <button
          type="button"
          onClick={() => {
            undo();
            onDone();
          }}
        >
          Undo
        </button>
      )}
    </motion.div>
  );
}
