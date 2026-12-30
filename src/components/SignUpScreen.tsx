import { useMemo } from "react";
import { goldColumns } from "../stage/layout";
import { useStageScene, useStageView } from "../stage/hooks";
import { Field } from "./Fields";

// Brand glyphs from Phosphor Icons (MIT); Material Symbols has no company logos.
const APPLE =
  "M128.23,30A40,40,0,0,1,167,0h1a8,8,0,0,1,0,16h-1a24,24,0,0,0-23.24,18,8,8,0,1,1-15.5-4ZM223.3,169.59a8.07,8.07,0,0,0-2.8-3.4C203.53,154.53,200,134.64,200,120c0-17.67,13.47-33.06,21.5-40.67a8,8,0,0,0,0-11.62C208.82,55.74,187.82,48,168,48a72.23,72.23,0,0,0-40,12.13,71.56,71.56,0,0,0-90.71,9.09A74.63,74.63,0,0,0,16,123.4a127,127,0,0,0,40.14,89.73A39.8,39.8,0,0,0,83.59,224h87.68a39.84,39.84,0,0,0,29.12-12.57,125,125,0,0,0,17.82-24.6C225.23,174,224.33,172,223.3,169.59Z";
const GOOGLE =
  "M228,128a100,100,0,1,1-22.86-63.64,12,12,0,0,1-18.51,15.28A76,76,0,1,0,203.05,140H128a12,12,0,0,1,0-24h88A12,12,0,0,1,228,128Z";

const Brand = ({ d }: { d: string }) => (
  <svg viewBox="0 0 256 256" width={22} height={22} fill="currentColor" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function SignUpScreen({ onGuest }: { onGuest: () => void }) {
  const mark = useStageView("welcome");
  const columns = useMemo(() => goldColumns(17), []);
  useStageScene(columns, "clear");

  return (
    <div className="screen" role="main">
      <section className="sky-part on-sky" style={{ flex: 1, minHeight: 330 }}>
        <h1 className="title">Welcome to Headroom</h1>
        <p className="lede">Setup takes less than a minute, and you never connect a bank.</p>
        <div ref={mark} className="ground-mark" />
      </section>

      <div
        className="ground-part"
        style={{ flex: "none", display: "grid", gap: 10, paddingTop: 12, paddingBottom: "calc(var(--safe-b) + 12px)" }}
      >
        <button type="button" onClick={onGuest} className="btn btn--soft">
          <Brand d={APPLE} />
          Continue with Apple
        </button>
        <button type="button" onClick={onGuest} className="btn btn--soft">
          <Brand d={GOOGLE} />
          Continue with Google
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onGuest();
          }}
          style={{ display: "grid", gap: 10, marginTop: 10 }}
        >
          <Field label="Email">
            {(id) => (
              <input id={id} className="input" type="email" autoComplete="email" placeholder="you@example.com" />
            )}
          </Field>
          <button type="submit" className="btn">
            Continue
          </button>
        </form>
        <button type="button" onClick={onGuest} className="btn btn--quiet">
          Continue as guest
        </button>
      </div>
    </div>
  );
}
