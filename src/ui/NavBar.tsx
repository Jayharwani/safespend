import { Icon } from "./Icon";
import type { IconName } from "./icons";

export type Tab = "today" | "spending" | "settings";
const TABS: [Tab, IconName, string][] = [["today", "home", "Today"], ["spending", "bar_chart", "Spending"], ["settings", "settings", "Settings"]];

export function NavBar({ on, tab, inert, onTab }: { on: boolean; tab: string | null; inert: boolean; onTab: (t: Tab) => void }) {
  return (
    <nav className={`nav ${on ? "on" : ""}`} inert={inert || !on}>
      {TABS.map(([id, icon, name]) => (
        <button key={id} type="button" className={`tab ${tab === id ? "on" : ""}`} aria-current={tab === id ? "page" : undefined} onClick={() => tab !== id && onTab(id)}>
          <span className="pill">
            <Icon name={icon} fill={tab === id} />
          </span>
          {name}
        </button>
      ))}
    </nav>
  );
}
