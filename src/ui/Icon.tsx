import { iconPath, type IconName } from "./icons";

/** Always decoration: the words next to it say what it does. */
export function Icon({ name, fill, className = "" }: { name: IconName; fill?: boolean; className?: string }) {
  return (
    <svg className={`i ${className}`} viewBox="0 -960 960 960" aria-hidden="true">
      <path d={iconPath(name, fill)} />
    </svg>
  );
}
