import { useEffect, useState } from "react";

/** A reassurance, not an alarm: everything works offline. */
export default function OfflineNotice() {
  const [offline, setOffline] = useState(() => navigator.onLine === false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <p role="status" className="notice" style={{ paddingRight: 16 }}>
      You're offline. Headroom still works, and your data is here.
    </p>
  );
}
