import type { Theme } from "./config";

export type ThemePreset = Theme & { id: string; name: string; note: string };

export const THEME_PRESETS: ThemePreset[] = [
  { id: "wine", name: "Wine", note: "Warm & classic", deep: "#6e0f1f", cream: "#fbf3e4", accent: "#c8324a" },
  { id: "midnight", name: "Midnight", note: "Starry & golden", deep: "#171b35", cream: "#f6e9cf", accent: "#96701f" },
  { id: "forest", name: "Forest", note: "Earthy & calm", deep: "#1f3d2f", cream: "#f7f1e3", accent: "#a33b2b" },
  { id: "blush", name: "Blush", note: "Soft & sweet", deep: "#5b2333", cream: "#fff4ef", accent: "#c4546a" },
  { id: "sunset", name: "Sunset", note: "Golden hour", deep: "#4b1f2e", cream: "#fff2e6", accent: "#b84a24" },
  { id: "ocean", name: "Ocean", note: "Cool & steady", deep: "#123a4a", cream: "#f2f7f5", accent: "#1c6f80" },
  { id: "lavender", name: "Lavender", note: "Dreamy & quiet", deep: "#34234f", cream: "#f8f4ff", accent: "#6f52a0" },
  { id: "noir", name: "Noir", note: "Minimal & sharp", deep: "#1b1b1b", cream: "#f6f2ea", accent: "#8a5a20" },
];

export const FONT_PAIRINGS = [
  {
    id: "romantic",
    name: "Romantic",
    note: "Flowing script & soft handwriting",
    sample: "Always & forever",
  },
  {
    id: "editorial",
    name: "Editorial",
    note: "High-contrast serif & clean sans",
    sample: "Always & forever",
  },
  {
    id: "modern",
    name: "Modern",
    note: "Bold display serif & crisp body",
    sample: "Always & forever",
  },
  {
    id: "minimal",
    name: "Minimal",
    note: "Light literary serif & relaxed sans",
    sample: "Always & forever",
  },
] as const;

export const EFFECTS = [
  { id: "none", name: "None", note: "Keep it calm and still" },
  { id: "petals", name: "Petals", note: "Soft drifting blossoms" },
  { id: "hearts", name: "Hearts", note: "Floating little hearts" },
  { id: "stars", name: "Stars", note: "Slow twinkling dust" },
] as const;

export const HERO_LAYOUTS = [
  { id: "polaroid", name: "Polaroids", note: "Photo wall around your headline" },
  { id: "poster", name: "Poster", note: "Big centred statement with a photo strip" },
  { id: "split", name: "Split", note: "Headline beside a photo collage" },
] as const;

export const LETTER_LAYOUTS = [
  { id: "paper", name: "Paper", note: "Handwritten note on a keepsake card" },
  { id: "open", name: "Open", note: "Serif letter on open space" },
] as const;

export const SONGS_LAYOUTS = [
  { id: "grid", name: "Grid", note: "Two columns of players" },
  { id: "list", name: "List", note: "One calm column" },
] as const;

export const FINALE_LAYOUTS = [
  { id: "hearts", name: "Hearts", note: "Patterned hearts backdrop" },
  { id: "glow", name: "Glow", note: "Warm spotlight finish" },
] as const;

export function isPresetActive(theme: Theme, preset: ThemePreset): boolean {
  return (
    theme.deep.toLowerCase() === preset.deep.toLowerCase() &&
    theme.cream.toLowerCase() === preset.cream.toLowerCase() &&
    theme.accent.toLowerCase() === preset.accent.toLowerCase()
  );
}
