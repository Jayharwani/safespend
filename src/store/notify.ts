/**
 * Reminders, without a server. A day's reminder is sent when the app is opened.
 * When the app is installed on Android, the phone also wakes notification-sw.js
 * about once a day, so it can arrive while the app is closed.
 */

export type NotifyState = "granted" | "default" | "denied" | "unsupported";

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  // iPadOS says it is a Mac, but it has touch
  (/Macintosh/.test(navigator.userAgent) && "ontouchend" in document);

const installed = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

export const notifyState = (): NotifyState => ("Notification" in window ? Notification.permission : "unsupported");

export async function askToNotify(): Promise<NotifyState> {
  if (!("Notification" in window)) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

/** How to allow it, when it is not allowed. */
export function howToAllow(state: NotifyState): string {
  if (state === "granted") return "";
  // iPhones only offer notifications to apps on the home screen.
  if (state === "unsupported") {
    return isIOS() && !installed() ? "Put Headroom on your home screen first, then turn this on." : "This browser cannot show notifications.";
  }
  return "Notifications are off for Headroom. Allow them in your phone's settings, then turn this on.";
}

export async function notify(title: string, body: string, tag: string): Promise<boolean> {
  if (notifyState() !== "granted") return false;
  const options = { body, tag, icon: "/pwa-192.png", badge: "/badge-96.png" };
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, options);
    else new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

interface PeriodicSync {
  register(tag: string, options: { minInterval: number }): Promise<void>;
  unregister(tag: string): Promise<void>;
}

/** Asks the phone to wake the reminder about once a day. Only some phones offer this. */
export async function remindInBackground(on: boolean) {
  try {
    const worker = (await navigator.serviceWorker?.getRegistration()) as (ServiceWorkerRegistration & { periodicSync?: PeriodicSync }) | undefined;
    if (on) await worker?.periodicSync?.register("headroom-day", { minInterval: 12 * 36e5 });
    else await worker?.periodicSync?.unregister("headroom-day");
  } catch {
    // Not offered. The reminder is then sent when the app is opened.
  }
}
