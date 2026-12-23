import type { Theme } from "./config";

export type ContrastLevel = "AAA" | "AA" | "AA Large" | "Fail";

export type ContrastCheck = {
  id: "text" | "accent" | "inverse";
  label: string;
  foreground: keyof Theme;
  background: keyof Theme;
  ratio: number;
  level: ContrastLevel;
  required: number;
  pass: boolean;
};

export function normalizeHex(hex: string): string {
  const value = hex.trim().replace(/^#/, "");
  if (value.length === 3) return `#${value.split("").map((c) => c + c).join("").toLowerCase()}`;
  return `#${value.toLowerCase()}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const value = normalizeHex(hex).slice(1);
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

export function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function levelFor(ratio: number, required: number): ContrastLevel {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= required) return "AA Large";
  return "Fail";
}

/**
 * Text & accent readability checks for a gift theme.
 * Main text and accent labels aim for 4.5:1 on paper (AA normal text);
 * paper text on the dark surface and accent on dark are large/UI (3:1).
 */
export function auditTheme(theme: Theme): ContrastCheck[] {
  const specs: Omit<ContrastCheck, "ratio" | "level" | "pass">[] = [
    { id: "text", label: "Main text on paper", foreground: "deep", background: "cream", required: 4.5 },
    { id: "accent", label: "Accent on paper", foreground: "accent", background: "cream", required: 4.5 },
    { id: "inverse", label: "Paper text on dark", foreground: "cream", background: "deep", required: 3 },
  ];
  return specs.map((spec) => {
    const ratio = contrastRatio(theme[spec.foreground], theme[spec.background]);
    return { ...spec, ratio, level: levelFor(ratio, spec.required), pass: ratio >= spec.required };
  });
}

function mix(a: string, b: string, amount: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex([ca[0] + (cb[0] - ca[0]) * amount, ca[1] + (cb[1] - ca[1]) * amount, ca[2] + (cb[2] - ca[2]) * amount]);
}

/** Nudge a foreground colour toward black or white until it reaches the target ratio on `bg`. */
export function ensureContrast(foreground: string, bg: string, target: number): string {
  if (contrastRatio(foreground, bg) >= target) return normalizeHex(foreground);
  const bgLum = relativeLuminance(bg);
  const toward = bgLum > 0.4 ? "#000000" : "#ffffff";
  let best = normalizeHex(foreground);
  for (let step = 1; step <= 20; step++) {
    const candidate = mix(foreground, toward, step / 20);
    best = candidate;
    if (contrastRatio(candidate, bg) >= target) return candidate;
  }
  return toward;
}

/** Suggest a readable theme keeping the paper colour and general hue as close as possible. */
export function suggestFix(theme: Theme): Theme {
  const deep = ensureContrast(theme.deep, theme.cream, 7);
  const accent = ensureContrast(theme.accent, theme.cream, 4.6);
  return { deep, cream: normalizeHex(theme.cream), accent };
}

export function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}
