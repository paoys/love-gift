import { z } from "zod";

const id = z.string().min(1).max(48);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #6e0f1f");

export const FontId = z.enum(["romantic", "editorial", "modern", "minimal"]);
export const EffectId = z.enum(["none", "petals", "hearts", "stars"]);
export const HeroLayout = z.enum(["polaroid", "poster", "split"]);
export const LetterLayout = z.enum(["paper", "open"]);
export const SongsLayout = z.enum(["grid", "list"]);
export const FinaleLayout = z.enum(["hearts", "glow"]);

export type FontId = z.infer<typeof FontId>;
export type EffectId = z.infer<typeof EffectId>;

const photo = z.object({
  src: z.string().optional(),
  path: z.string().optional(),
  caption: z.string().max(40),
});

const hero = z.object({
  id,
  type: z.literal("hero"),
  headline: z.string().min(1).max(80),
  hint: z.string().max(60),
  photos: z.array(photo).max(12),
  layout: HeroLayout.default("polaroid"),
});

const letter = z.object({
  id,
  type: z.literal("letter"),
  greeting: z.string().max(80),
  paragraphs: z.array(z.string().max(2000)).max(20),
  signoff: z.string().max(80),
  layout: LetterLayout.default("paper"),
});

const songs = z.object({
  id,
  type: z.literal("songs"),
  title: z.string().max(80),
  subtitle: z.string().max(120),
  tracks: z
    .array(
      z.object({
        trackId: z.string().regex(/^[A-Za-z0-9]{22}$/).optional(),
        title: z.string().max(80),
      }),
    )
    .max(5),
  layout: SongsLayout.default("grid"),
});

const countdown = z.object({
  id,
  type: z.literal("countdown"),
  title: z.string().min(1).max(80),
  subtitle: z.string().max(120),
  target: z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date and time"),
  doneText: z.string().max(120),
});

const finale = z.object({
  id,
  type: z.literal("finale"),
  line: z.string().min(1).max(120),
  layout: FinaleLayout.default("hearts"),
});

export const Section = z.discriminatedUnion("type", [hero, letter, songs, countdown, finale]);

export const GiftConfig = z.object({
  version: z.literal(1),
  theme: z.object({ deep: hex, cream: hex, accent: hex }),
  fonts: FontId.default("romantic"),
  effect: EffectId.default("none"),
  lock: z.object({ length: z.number().int().min(0).max(6), hint: z.string().max(80).optional() }),
  restart: z.string().max(40),
  sections: z.array(Section).min(1),
});

export type GiftConfig = z.infer<typeof GiftConfig>;
export type SectionData = z.infer<typeof Section>;
export type SectionType = SectionData["type"];
export type SectionOf<T extends SectionType> = Extract<SectionData, { type: T }>;
export type HeroSection = SectionOf<"hero">;
export type LetterSection = SectionOf<"letter">;
export type SongsSection = SectionOf<"songs">;
export type CountdownSection = SectionOf<"countdown">;
export type FinaleSection = SectionOf<"finale">;
export type Theme = GiftConfig["theme"];
export type Photo = HeroSection["photos"][number];
export type Appearance = Pick<GiftConfig, "theme" | "fonts" | "effect">;

export const DEFAULT_THEME: Theme = { deep: "#6e0f1f", cream: "#fbf3e4", accent: "#c8324a" };
export const DEFAULT_APPEARANCE: Appearance = { theme: DEFAULT_THEME, fonts: "romantic", effect: "none" };

/** Runtime-safe appearance pick for public pages (before unlock). */
export function publicAppearance(config: GiftConfig): Appearance {
  return { theme: config.theme, fonts: config.fonts, effect: config.effect };
}

/** Strip short-lived signed URLs before persisting or comparing configs. */
export function serializeConfig(config: GiftConfig): string {
  const copy = structuredClone(config);
  for (const section of copy.sections) {
    if (section.type === "hero") for (const p of section.photos) delete p.src;
  }
  return JSON.stringify(copy);
}

export function stripSignedUrls(config: GiftConfig): GiftConfig {
  const copy = structuredClone(config);
  for (const section of copy.sections) {
    if (section.type === "hero") for (const p of section.photos) delete p.src;
  }
  return copy;
}
