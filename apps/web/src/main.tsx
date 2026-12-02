import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/globals.css";
import { App } from "./App";
import { createWebPorts } from "./bootstrap";

const ports = createWebPorts();
const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App ports={ports} />
    </StrictMode>
  );
}
