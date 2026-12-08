import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import { App } from "./App";
import { createWebPorts } from "./bootstrap";
import {
  applyAppearanceToDocument,
  readAppearancePreferences,
  resolveColorScheme
} from "./lib/appearance";

const initialAppearance = readAppearancePreferences();
applyAppearanceToDocument(
  initialAppearance,
  resolveColorScheme(initialAppearance.colorScheme)
);

const ports = createWebPorts();
const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App ports={ports} />
    </StrictMode>
  );
}
