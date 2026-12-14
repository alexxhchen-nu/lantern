import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_APPEARANCE_PREFERENCES } from "@lantern/app-state";
import {
  APPEARANCE_STORAGE_KEY,
  THEME_PRESETS,
  applyAppearanceToDocument,
  readAppearancePreferences,
  resolveColorScheme,
  saveAppearancePreferences,
  subscribeSystemColorScheme
} from "./appearance";

function installMemoryStorage(): Storage {
  const store = new Map<string, string>();
  const stub: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: stub
  });
  return stub;
}

function linearizeChannel(channel: number): number {
  const s = channel / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

describe("Layer 1 appearance palettes, persistence, and DOM sync", () => {
  beforeEach(() => {
    installMemoryStorage();
    document.documentElement.removeAttribute("data-lantern-preset");
    document.documentElement.removeAttribute("data-lantern-theme");
    document.documentElement.removeAttribute("data-lantern-font");
    document.documentElement.style.cssText = "";
  });

  it("satisfies WCAG AA >= 4.5:1 across all 10 preset-and-scheme palettes with zero #000000 and Cal Sans @font-face", () => {
    const tokensPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../styles/tokens.css"
    );
    const tokensCss = fs.readFileSync(tokensPath, "utf8");

    expect(tokensCss).toContain("prefers-reduced-transparency: reduce");
    expect(tokensCss).toContain("prefers-contrast: more");
    expect(tokensCss).toContain(".lantern-glass-surface");
    expect(tokensCss).toContain("@font-face");
    expect(tokensCss).toContain("/fonts/CalSans-SemiBold.ttf");
    expect(tokensCss).toContain("font-display: swap");
    expect(THEME_PRESETS).toHaveLength(5);
    expect(THEME_PRESETS[0]?.id).toBe("museum");

    for (const preset of THEME_PRESETS) {
      for (const scheme of ["light", "dark"] as const) {
        const p = preset[scheme];
        if (scheme === "dark") {
          expect(p.canvas.toLowerCase()).not.toBe("#000000");
          expect(p.surfaceSoft.toLowerCase()).not.toBe("#000000");
        }
        expect(tokensCss.toLowerCase()).toContain(p.canvas.toLowerCase());
        expect(tokensCss.toLowerCase()).toContain(p.surfaceSoft.toLowerCase());
        expect(tokensCss.toLowerCase()).toContain(p.accent.toLowerCase());
        expect(tokensCss.toLowerCase()).toContain(p.seal.toLowerCase());

        expect(contrastRatio(p.inkTitle, p.canvas)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.inkBody, p.canvas)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.inkMuted, p.canvas)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.inkMuted, p.surfaceSoft)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.accent, p.canvas)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.primaryForeground, p.accent)).toBeGreaterThanOrEqual(4.5);

        if (preset.id === "museum") {
          // Cinnabar red seal (#C83226 / #F05445) meets full WCAG AA >= 4.5:1 while staying distinct from primary ink
          expect([p.inkTitle, p.inkBody, p.inkMuted, p.accent]).not.toContain(p.seal);
          expect(contrastRatio(p.seal, p.canvas)).toBeGreaterThanOrEqual(4.5);
        } else {
          expect(contrastRatio(p.seal, p.canvas)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it("round-trips appearance preferences cleanly in localStorage and falls back safely", () => {
    expect(readAppearancePreferences()).toEqual(DEFAULT_APPEARANCE_PREFERENCES);

    const saved = saveAppearancePreferences({
      ...DEFAULT_APPEARANCE_PREFERENCES,
      preset: "celadon",
      colorScheme: "dark",
      glassBlur: 99,
      glassOpacity: 0.2,
      readingMeasure: 44
    });

    expect(saved.preset).toBe("celadon");
    expect(saved.glassBlur).toBe(32);
    expect(saved.glassOpacity).toBe(0.55);
    expect(saved.readingMeasure).toBe(44);
    expect(readAppearancePreferences()).toEqual(saved);

    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, "{broken-json");
    expect(readAppearancePreferences()).toEqual(DEFAULT_APPEARANCE_PREFERENCES);

    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem() {
          throw new Error("denied");
        },
        setItem() {
          throw new Error("denied");
        }
      }
    });
    expect(() => readAppearancePreferences()).not.toThrow();
    expect(readAppearancePreferences()).toEqual(DEFAULT_APPEARANCE_PREFERENCES);
    expect(() => saveAppearancePreferences(DEFAULT_APPEARANCE_PREFERENCES)).not.toThrow();
  });

  it("resolves system color scheme changes and writes root tokens synchronously", () => {
    expect(resolveColorScheme("light", true)).toBe("light");
    expect(resolveColorScheme("dark", false)).toBe("dark");
    expect(resolveColorScheme("system", true)).toBe("dark");
    expect(resolveColorScheme("system", false)).toBe("light");

    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    const removeEventListener = vi.fn((_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listeners.delete(cb);
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          listeners.add(cb);
        },
        removeEventListener
      })
    });

    const observed: boolean[] = [];
    const unsubscribe = subscribeSystemColorScheme((dark) => observed.push(dark));
    for (const cb of listeners) {
      cb({ matches: false } as MediaQueryListEvent);
      cb({ matches: true } as MediaQueryListEvent);
    }
    unsubscribe();

    expect(observed).toEqual([false, true]);
    expect(removeEventListener).toHaveBeenCalledTimes(1);

    applyAppearanceToDocument(
      {
        ...DEFAULT_APPEARANCE_PREFERENCES,
        preset: "bamboo",
        bodyFont: "wenkai",
        fontScale: 1.15,
        readingMeasure: 42,
        glassBlur: 12,
        glassOpacity: 0.9
      },
      "dark"
    );

    const root = document.documentElement;
    expect(root.getAttribute("data-lantern-preset")).toBe("bamboo");
    expect(root.getAttribute("data-lantern-theme")).toBe("dark");
    expect(root.getAttribute("data-lantern-font")).toBe("wenkai");
    expect(root.style.getPropertyValue("--p-scale")).toBe("1.15");
    expect(root.style.getPropertyValue("--lantern-measure")).toBe("42rem");
    expect(root.style.getPropertyValue("--lantern-glass-blur")).toBe("12px");
    expect(root.style.getPropertyValue("--lantern-glass-opacity")).toBe("0.9");
  });
});
