import { useEffect, useState } from "react";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

// The browser offers this once, often before the app has drawn anything.
let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (e: InstallEvent | null) => {
  offer = e;
  listeners.forEach((f) => f());
};
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  set(e as InstallEvent);
});
window.addEventListener("appinstalled", () => set(null));

/** Puts the app on the home screen, or null when the browser does not offer it. */
export function useInstall(): (() => void) | null {
  const [now, setNow] = useState(offer);
  useEffect(() => {
    const f = () => setNow(offer);
    listeners.add(f);
    f();
    return () => void listeners.delete(f);
  }, []);
  return now && (() => void now.prompt().then(() => set(null)));
}
