import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { IconContext } from "@phosphor-icons/react";
import { MotionConfig } from "framer-motion";
import "@fontsource-variable/google-sans-flex/wght.css";
import App from "./App";
import "./index.css";

// Icons are always decorative here: the label goes on the control.
const ICONS = { size: 24, "aria-hidden": true } as const;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <IconContext.Provider value={ICONS}>
        <App />
      </IconContext.Provider>
    </MotionConfig>
  </StrictMode>
);
