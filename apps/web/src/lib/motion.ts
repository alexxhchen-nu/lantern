import { flushSync } from "react-dom";

/**
 * Progressive-enhancement View Transition wrapper (oil-motion-effect).
 * Uses native document.startViewTransition when available and reduced-motion is off;
 * falls back synchronously in unsupported browsers and jsdom tests.
 */
export function runViewTransition(update: () => void): void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    update();
    return;
  }

  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced || typeof document.startViewTransition !== "function") {
    update();
    return;
  }

  try {
    document.startViewTransition(() => {
      flushSync(update);
    });
  } catch {
    update();
  }
}
