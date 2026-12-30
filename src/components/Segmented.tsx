import { useId } from "react";
import { motion } from "framer-motion";

interface SegmentedProps<T extends string> {
  label: string;
  options: { value: T; label: string; name?: string }[];
  value: T;
  onChange: (value: T) => void;
}

export default function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const id = useId();
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          aria-label={o.name}
          onClick={() => onChange(o.value)}
        >
          {value === o.value && (
            <motion.span
              layoutId={`${id}-thumb`}
              className="thumb"
              transition={{ type: "spring", stiffness: 460, damping: 38 }}
            />
          )}
          <span className="label">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
