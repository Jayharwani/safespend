import type { CSSProperties } from "react";
import { MATERIAL_ICONS, type IconName } from "./materialIcons";

export type { IconName };

interface IconProps {
  name: IconName;
  size?: number;
  filled?: boolean;
  style?: CSSProperties;
}

/** Google Material Symbols, Rounded. Always decorative: label the control. */
export function Icon({ name, size = 24, filled = false, style }: IconProps) {
  return (
    <svg
      viewBox="0 -960 960 960"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      <path d={MATERIAL_ICONS[name][filled ? 1 : 0]} />
    </svg>
  );
}
