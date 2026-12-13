import {
  DEFAULT_APPEARANCE_PREFERENCES,
  sanitizeAppearancePreferences,
  type AppearancePreferences,
  type ColorSchemePreference,
  type ResolvedColorScheme,
  type ThemePreset
} from "@lantern/app-state";

export const APPEARANCE_STORAGE_KEY = "lantern.appearance.v1";

export interface PaletteSwatchTokens {
  canvas: string;
  surfaceSoft: string;
  inkTitle: string;
  inkBody: string;
  inkMuted: string;
  accent: string;
  seal: string;
  primaryForeground: string;
}

export interface ThemePresetDefinition {
  id: ThemePreset;
  label: string;
  subtitle: string;
  light: PaletteSwatchTokens;
  dark: PaletteSwatchTokens;
}

export const THEME_PRESETS: readonly ThemePresetDefinition[] = [
  {
    id: "museum",
    label: "现代博物",
    subtitle: "默认藏蓝纸面与陶土印",
    light: {
      canvas: "#ffffff",
      surfaceSoft: "#edeff3",
      inkTitle: "#22356f",
      inkBody: "#22356f",
      inkMuted: "#596893",
      accent: "#22356f",
      seal: "#c97b63",
      primaryForeground: "#ffffff"
    },
    dark: {
      canvas: "#0e1428",
      surfaceSoft: "#151d36",
      inkTitle: "#f9f5eb",
      inkBody: "#f9f5eb",
      inkMuted: "#989fb3",
      accent: "#f9f5eb",
      seal: "#d3937e",
      primaryForeground: "#0e1428"
    }
  },
  {
    id: "cotton",
    label: "素宣纯白",
    subtitle: "纯净棉纸墨色",
    light: {
      canvas: "#ffffff",
      surfaceSoft: "#fafafa",
      inkTitle: "#141413",
      inkBody: "#2e2e2d",
      inkMuted: "#5c5c59",
      accent: "#141413",
      seal: "#c41e3a",
      primaryForeground: "#ffffff"
    },
    dark: {
      canvas: "#141517",
      surfaceSoft: "#1c1e21",
      inkTitle: "#f2f1ec",
      inkBody: "#d4d3ce",
      inkMuted: "#9a9994",
      accent: "#e6e4de",
      seal: "#f06a7a",
      primaryForeground: "#141517"
    }
  },
  {
    id: "ivory",
    label: "宣纸象牙白",
    subtitle: "温润松烟蓝翠竹",
    light: {
      canvas: "#fffef8",
      surfaceSoft: "#f8f4ed",
      inkTitle: "#171615",
      inkBody: "#343336",
      inkMuted: "#635e56",
      accent: "#2f6b69",
      seal: "#c41e3a",
      primaryForeground: "#fffef8"
    },
    dark: {
      canvas: "#181614",
      surfaceSoft: "#221f1b",
      inkTitle: "#f6f1e7",
      inkBody: "#d9d2c5",
      inkMuted: "#a69d90",
      accent: "#6fb5b2",
      seal: "#f07080",
      primaryForeground: "#141615"
    }
  },
  {
    id: "celadon",
    label: "天青月白",
    subtitle: "雨过天青靛青朱",
    light: {
      canvas: "#eef7f2",
      surfaceSoft: "#e1ece8",
      inkTitle: "#142334",
      inkBody: "#2b333e",
      inkMuted: "#4a5866",
      accent: "#1661ab",
      seal: "#b83b1d",
      primaryForeground: "#f4faf7"
    },
    dark: {
      canvas: "#101820",
      surfaceSoft: "#17232e",
      inkTitle: "#e9f1f5",
      inkBody: "#c8d6df",
      inkMuted: "#90a6b5",
      accent: "#7ab4e8",
      seal: "#f27d60",
      primaryForeground: "#0e161d"
    }
  },
  {
    id: "bamboo",
    label: "竹月藕荷",
    subtitle: "青矾淡绿映藕荷",
    light: {
      canvas: "#eef7f2",
      surfaceSoft: "#e2efe9",
      inkTitle: "#1a3b2e",
      inkBody: "#2f463b",
      inkMuted: "#485f53",
      accent: "#1d735a",
      seal: "#a63b47",
      primaryForeground: "#f4faf7"
    },
    dark: {
      canvas: "#111b16",
      surfaceSoft: "#18261f",
      inkTitle: "#eaf4ee",
      inkBody: "#c8d9cf",
      inkMuted: "#8fa99b",
      accent: "#6bc2a5",
      seal: "#eb7d88",
      primaryForeground: "#0e1712"
    }
  }
];

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

export function resolveColorScheme(
  preference: ColorSchemePreference,
  prefersDark: boolean = getSystemPrefersDark()
): ResolvedColorScheme {
  if (preference === "dark") return "dark";
  if (preference === "light") return "light";
  return prefersDark ? "dark" : "light";
}

export function readAppearancePreferences(): AppearancePreferences {
  if (typeof window === "undefined") {
    return { ...DEFAULT_APPEARANCE_PREFERENCES };
  }
  try {
    const raw = window.localStorage?.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_APPEARANCE_PREFERENCES };
    }
    const parsed = JSON.parse(raw) as Partial<AppearancePreferences>;
    return sanitizeAppearancePreferences(parsed);
  } catch {
    return { ...DEFAULT_APPEARANCE_PREFERENCES };
  }
}

export function saveAppearancePreferences(
  prefs: AppearancePreferences
): AppearancePreferences {
  const sanitized = sanitizeAppearancePreferences(prefs);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore quota or unavailable localStorage cleanly
    }
  }
  return sanitized;
}

export function applyAppearanceToDocument(
  prefs: AppearancePreferences,
  resolvedTheme: ResolvedColorScheme,
  root?: HTMLElement | null
): void {
  const target = root ?? (typeof document !== "undefined" ? document.documentElement : null);
  if (!target) return;

  target.setAttribute("data-lantern-preset", prefs.preset);
  target.setAttribute("data-lantern-theme", resolvedTheme);
  target.setAttribute("data-lantern-font", prefs.bodyFont);
  target.style.setProperty("--p-scale", String(prefs.fontScale));
  target.style.setProperty("--lantern-measure", `${prefs.readingMeasure}rem`);
  target.style.setProperty("--lantern-glass-blur", `${prefs.glassBlur}px`);
  target.style.setProperty("--lantern-glass-opacity", String(prefs.glassOpacity));
}

export function subscribeSystemColorScheme(
  onChange: (prefersDark: boolean) => void
): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  try {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => {
      onChange(event.matches);
    };
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    }
    if (typeof media.addListener === "function") {
      media.addListener(listener);
      return () => media.removeListener(listener);
    }
    return () => {};
  } catch {
    return () => {};
  }
}
