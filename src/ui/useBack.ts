import { useEffect, useRef } from "react";

/**
 * The phone's back button. While there is something to go back from, one extra
 * step sits in the browser's history. Pressing back uses it up and calls
 * `goBack`. When there is nothing left to go back from, the step is removed.
 */
export function useBack(can: boolean, goBack: () => void) {
  const latest = useRef(goBack);
  latest.current = goBack;
  const armed = useRef(false);
  const removing = useRef(false);
  const wanted = useRef(can);

  const arm = () => {
    if (armed.current || removing.current) return;
    history.pushState({ headroom: true }, "");
    armed.current = true;
  };

  useEffect(() => {
    // After a refresh the extra step is still there.
    if (history.state?.headroom) armed.current = true;
    const pop = () => {
      if (removing.current) {
        removing.current = false;
        if (wanted.current) arm();
        return;
      }
      if (!armed.current) return;
      armed.current = false;
      latest.current();
      // Still something to go back from, for example question 2 after 3.
      setTimeout(() => wanted.current && arm());
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  useEffect(() => {
    wanted.current = can;
    if (can) return arm();
    if (!armed.current) return;
    armed.current = false;
    removing.current = true;
    history.back();
  }, [can]);
}
