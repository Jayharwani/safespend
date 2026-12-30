import { useEffect } from "react";
import { motion } from "framer-motion";
import { springSoft } from "../lib/motion";

export default function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [message, onDone]);

  return (
    <motion.div
      role="status"
      className="toast"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={springSoft}
    >
      {message}
    </motion.div>
  );
}
