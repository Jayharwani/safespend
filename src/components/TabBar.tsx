import { CalendarBlankIcon, HouseIcon, ListIcon, PlusIcon, type Icon } from "@phosphor-icons/react";
import type { TabId } from "../types";

const TABS: { id: TabId; label: string; icon: Icon }[] = [
  { id: "today", label: "Home", icon: HouseIcon },
  { id: "plan", label: "Plan", icon: CalendarBlankIcon },
  { id: "menu", label: "Menu", icon: ListIcon },
];

interface TabBarProps {
  active: TabId;
  onChange: (tab: TabId) => void;
  onAdd: () => void;
}

export default function TabBar({ active, onChange, onAdd }: TabBarProps) {
  return (
    <nav className="nav" aria-label="Main">
      {TABS.map(({ id, label, icon: Glyph }) => {
        const on = active === id;
        return (
          <button
            key={id}
            type="button"
            className="tab"
            aria-current={on ? "page" : undefined}
            onClick={() => onChange(id)}
          >
            {/* A filled list icon is a solid block, so Menu goes bold instead. */}
            <Glyph weight={!on ? "regular" : id === "menu" ? "bold" : "fill"} />
            <span>{label}</span>
          </button>
        );
      })}
      <button type="button" className="btn add" onClick={onAdd} aria-label="Add a spend, bill or income">
        <PlusIcon weight="bold" />
        Add
      </button>
    </nav>
  );
}
