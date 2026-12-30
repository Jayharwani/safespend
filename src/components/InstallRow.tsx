import { useEffect, useState } from "react";
import { DeviceMobileIcon } from "@phosphor-icons/react";
import { isStandalone } from "../lib/notify";
import Row from "./Row";

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// The browser offers this once, usually before Menu has ever been opened.
let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    listeners.forEach((f) => f());
  });
}

/** Only there when the browser can install the app and it isn't installed yet. */
export default function InstallRow() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const f = () => refresh((n) => n + 1);
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, []);

  if (!deferred || isStandalone()) return null;
  const install = async () => {
    const offer = deferred;
    if (!offer) return;
    await offer.prompt();
    await offer.userChoice;
    deferred = null; // an offer can only be used once
    refresh((n) => n + 1);
  };
  return (
    <li>
      <Row lead={<DeviceMobileIcon />} title="Add to your home screen" sub="Opens full screen and works offline" onClick={install} />
    </li>
  );
}
