import { useEffect } from "react";
import { motion } from "framer-motion";

export default function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [message, onDone]);

  return (
    <motion.div
      role="status"
      className="toast"
      initial={{ opacity: 0, y: 24, x: "-50%" }}
      animate={{ opacity: 1, y: 0, x: "-50%" }}
      exit={{ opacity: 0, y: 12, x: "-50%" }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
    >
      {message}
    </motion.div>
  );
}
