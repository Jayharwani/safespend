import { motion, useScroll, useTransform } from "framer-motion";

/** Slides in once the big heading has scrolled away, keeping it in sight. */
export default function TopBar({ label, value, from = 120 }: { label: string; value?: string; from?: number }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [from, from + 70], ["-101%", "0%"]);
  return (
    <motion.div className="topbar" style={{ y }} aria-hidden="true">
      <div>
        <span>{label}</span>
        {value && <strong>{value}</strong>}
      </div>
    </motion.div>
  );
}
