import { motion } from "framer-motion";
import type { TabId } from "../types";
import { Icon, type IconName } from "../lib/icons";

const TABS: { id: TabId; label: string; icon: IconName }[] = [
  { id: "today", label: "Home", icon: "home" },
  { id: "plan", label: "Plan", icon: "calendar_month" },
  { id: "menu", label: "Menu", icon: "menu" },
];

interface TabBarProps {
  active: TabId;
  onChange: (tab: TabId) => void;
  onAdd: () => void;
}

export default function TabBar({ active, onChange, onAdd }: TabBarProps) {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map(({ id, label, icon }) => (
        <button
          key={id}
          type="button"
          className="tab"
          aria-current={active === id ? "page" : undefined}
          onClick={() => onChange(id)}
        >
          <span className="pill">
            {active === id && (
              <motion.span
                layoutId="tab-pill"
                className="pill-bg"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
            <Icon name={icon} filled={active === id} />
          </span>
          {label}
        </button>
      ))}
      <button type="button" className="tab-add" onClick={onAdd} aria-label="Add a spend, bill or income">
        <Icon name="add" size={26} />
        Add
      </button>
    </nav>
  );
}
