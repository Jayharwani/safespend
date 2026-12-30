/**
 * Local notifications — no backend.
 *
 * What this supports: asking permission, showing a notification while the app
 * is open or on-open (via the service-worker registration so taps are handled
 * by notification-sw.js), and a first one when alerts are switched on.
 *
 * What it deliberately does NOT do: deliver a push when the app is fully closed
 * (e.g. "you'll dip on Tuesday" arriving on its own). That needs a server to
 * compute and send on a schedule plus storage for push subscriptions — out of
 * scope for a private, on-device app.
 */

export type NotifyState = "granted" | "default" | "denied" | "unsupported";

export function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    // iPadOS 13+ identifies as Mac but is touch-capable
    (/Macintosh/.test(ua) && typeof document !== "undefined" && "ontouchend" in document)
  );
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

/**
 * iOS only exposes the Notification/Push APIs inside an installed (home-screen)
 * PWA — never in a Safari tab. When true, the user must Add to Home Screen
 * before alerts can be turned on.
 */
export function needsInstallForNotify(): boolean {
  return isIOS() && !isStandalone() && !("Notification" in window);
}

export function notifySupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function notifyState(): NotifyState {
  if (!notifySupported()) return "unsupported";
  return Notification.permission as NotifyState;
}

export async function requestNotify(): Promise<NotifyState> {
  if (!notifySupported()) return "unsupported";
  try {
    return (await Notification.requestPermission()) as NotifyState;
  } catch {
    return "denied";
  }
}

async function show(title: string, options: NotificationOptions): Promise<boolean> {
  if (notifyState() !== "granted") return false;
  const opts: NotificationOptions = {
    icon: "/pwa-192.png",
    badge: "/badge-96.png",
    ...options,
  };
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, opts);
        return true;
      }
    }
    new Notification(title, opts);
    return true;
  } catch {
    return false;
  }
}

/** Sent once when alerts are switched on, so you can see that they arrive. */
export function sendWelcome(): Promise<boolean> {
  return show("Headroom", { body: "Alerts are on. You'll hear from us before you'd dip low.", tag: "headroom-on" });
}

export function sendHeadsUp(body: string, tag: string): Promise<boolean> {
  return show("Headroom", { body, tag });
}
