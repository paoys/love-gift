import type { GiftConfig, SectionData, SectionType } from "./config";

export const SECTION_TYPES: SectionType[] = ["hero", "letter", "songs", "countdown", "finale"];

export const SECTION_META: Record<SectionType, { label: string; description: string; icon: string }> = {
  hero: { label: "Hero", description: "The opening cover with your headline and photos", icon: "Sparkles" },
  letter: { label: "Letter", description: "A personal note that types itself out", icon: "Mail" },
  songs: { label: "Songs", description: "Spotify tracks that remind you of them", icon: "Music" },
  countdown: { label: "Countdown", description: "A live clock to a date that matters", icon: "CalendarHeart" },
  finale: { label: "Finale", description: "The closing line they will remember", icon: "Heart" },
};

export function newId(type: SectionType): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${type}-${random}`;
}

function inDays(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export function createSection(type: SectionType, id = newId(type)): SectionData {
  switch (type) {
    case "hero":
      return {
        id,
        type: "hero",
        headline: "Our story starts here",
        hint: "Scroll to open",
        photos: [],
        layout: "polaroid",
      };
    case "letter":
      return {
        id,
        type: "letter",
        greeting: "My favourite person,",
        paragraphs: ["Write the things you never say out loud here.", "They will read it one line at a time."],
        signoff: "Always yours",
        layout: "paper",
      };
    case "songs":
      return {
        id,
        type: "songs",
        title: "Our songs",
        subtitle: "Press play and remember",
        tracks: [],
        layout: "grid",
      };
    case "countdown":
      return {
        id,
        type: "countdown",
        title: "Counting down",
        subtitle: "Until we are together again",
        target: inDays(30),
        doneText: "Today is the day.",
      };
    case "finale":
      return {
        id,
        type: "finale",
        line: "Here's to all our tomorrows.",
        layout: "hearts",
      };
  }
}

export function defaultSections(): SectionData[] {
  return [createSection("hero", "hero"), createSection("letter", "letter"), createSection("songs", "songs"), createSection("finale", "finale")];
}

export function sectionTitle(section: SectionData): string {
  switch (section.type) {
    case "hero":
      return section.headline.trim() || "Untitled hero";
    case "letter":
      return section.greeting.trim() || "A letter";
    case "songs":
      return section.title.trim() || "Our songs";
    case "countdown":
      return section.title.trim() || "Countdown";
    case "finale":
      return section.line.trim() || "Closing line";
  }
}

export function sectionTypeLabel(type: SectionType, index?: number): string {
  return index === undefined ? SECTION_META[type].label : `${SECTION_META[type].label} ${index}`;
}

/** Fill in fields that older saved gifts may not have yet. */
export function normalizeConfig(config: GiftConfig): GiftConfig {
  const copy = structuredClone(config);
  copy.sections = copy.sections.map((section, i) => ({ ...section, id: section.id || `${section.type}-${i}` }));
  return copy;
}
