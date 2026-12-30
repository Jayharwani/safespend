import type { CSSProperties } from "react";

interface SegmentedProps<T extends string> {
  label: string;
  options: { value: T; label: string; name?: string }[];
  value: T;
  onChange: (value: T) => void;
}

export default function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className="seg" role="group" aria-label={label} style={{ "--n": options.length, "--k": at } as CSSProperties}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          aria-label={o.name}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
