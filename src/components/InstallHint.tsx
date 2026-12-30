import { useEffect, useState } from "react";
import { isStandalone } from "../lib/notify";
import { Icon } from "../lib/icons";

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "hr-install-dismissed";

// Only Safari has the Share sheet flow on iOS.
function isIOSSafari() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
}

// The browser fires this once, usually during the intro, before Home exists.
let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
    listeners.forEach((f) => f());
  });
}

export default function InstallHint() {
  const ios = isIOSSafari();
  const [, refresh] = useState(0);
  const [dismissed, setDismissed] = useState(
    () => isStandalone() || localStorage.getItem(DISMISS_KEY) === "1"
  );

  useEffect(() => {
    const f = () => refresh((n) => n + 1);
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, []);

  if (dismissed || (!ios && !deferred)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };
  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === "accepted") dismiss();
    else refresh((n) => n + 1);
  };

  return (
    <div className="notice" style={{ marginTop: 20 }}>
      <Icon name="apk_install" size={24} style={{ color: "var(--blue)" }} />
      <div>
        <p style={{ fontWeight: 650 }}>Keep Headroom on your home screen</p>
        <p style={{ color: "var(--ink-soft)" }}>
          {ios ? "Tap Share, then Add to Home Screen." : "Opens full screen and works offline."}
        </p>
        {!ios && (
          <button type="button" onClick={install} className="link" style={{ marginBottom: -10 }}>
            Install
          </button>
        )}
      </div>
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="close">
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
