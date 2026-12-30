import { useEffect, useState } from "react";
import { startOfDay } from "../logic/dates";

/** Today, as local midnight. Moves on when the app comes back to the front on a new day, or at midnight. */
export function useToday(): Date {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  useEffect(() => {
    const check = () =>
      setToday((old) => {
        const now = startOfDay(new Date());
        return now.getTime() === old.getTime() ? old : now;
      });
    const seen = () => document.visibilityState === "visible" && check();
    const clock = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      clearInterval(clock);
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, []);
  return today;
}
