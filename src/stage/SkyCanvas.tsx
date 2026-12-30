import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../lib/motion";
import { currencySymbol } from "../lib/finance";
import { stage } from "./stage";
import type { MoneyStage } from "./MoneyStage";

/**
 * Fixed behind every screen for the life of the app, so the intro, Home, Plan
 * and Insights are all the same coins seen from different places.
 */
export default function SkyCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let impl: MoneyStage | null = null;
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    const listen = <T extends Event>(target: EventTarget, type: string, fn: (e: T) => void) => {
      target.addEventListener(type, fn as EventListener, { passive: true });
      cleanups.push(() => target.removeEventListener(type, fn as EventListener));
    };

    // The coin faces are struck in our own typeface, so wait for it (briefly).
    const font = Promise.race([
      document.fonts?.load('800 100px "Headroom Display"', "$") ?? Promise.resolve(),
      new Promise((r) => setTimeout(r, 1200)),
    ]).catch(() => undefined);

    Promise.all([import("./MoneyStage"), font])
      .then(([{ MoneyStage }]) => {
        if (cancelled || !canvas.current) return;
        impl = new MoneyStage(canvas.current, prefersReducedMotion(), currencySymbol());
        stage.attach(impl);
        setReady(true);

        let width = window.innerWidth;
        let height = window.innerHeight;
        listen(window, "resize", () => {
          // Ignore the mobile address bar sliding in and out.
          if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 140) return;
          width = window.innerWidth;
          height = window.innerHeight;
          impl?.resize();
        });
        listen(document, "visibilitychange", () => (document.hidden ? impl?.stop() : impl?.start()));
        listen<PointerEvent>(window, "pointermove", (e) => {
          if (e.pointerType !== "mouse") return;
          stage.setLook((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        });
        // Tilt the phone and the stacks turn with it. Android needs no prompt;
        // iOS would, so there we leave it off rather than ask.
        let rest: number | null = null;
        listen<DeviceOrientationEvent>(window, "deviceorientation", (e) => {
          if (e.gamma == null || e.beta == null) return;
          rest = rest == null ? e.beta : rest + (e.beta - rest) * 0.01;
          stage.setLook(e.gamma / 32, (e.beta - rest) / 32);
        });
        listen(canvas.current, "webglcontextlost", () => {
          stage.unavailable();
          setReady(false);
        });
      })
      .catch(() => {
        // No WebGL (old phone, blocked GPU): the CSS sky carries the design.
        if (!cancelled) stage.unavailable();
      });

    return () => {
      cancelled = true;
      cleanups.forEach((f) => f());
      stage.detach();
      impl?.dispose();
    };
  }, []);

  return (
    <div className="sky" aria-hidden="true">
      <canvas ref={canvas} data-ready={ready} />
    </div>
  );
}
