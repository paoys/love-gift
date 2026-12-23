import { DEFAULT_THEME, type Appearance, type GiftConfig, type Theme } from "./config";
import { defaultSections } from "./sections";

export function blankConfig(): GiftConfig {
  return {
    version: 1,
    theme: { ...DEFAULT_THEME },
    fonts: "romantic",
    effect: "none",
    lock: { length: 4, hint: "" },
    restart: "Go to the start",
    sections: defaultSections(),
  };
}

export function isBlankGift(config: GiftConfig): boolean {
  return JSON.stringify(config.sections) === JSON.stringify(blankConfig().sections) && config.theme.deep === DEFAULT_THEME.deep;
}

export type GiftTemplate = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  emoji: string;
  config: GiftConfig;
};

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function make(
  id: string,
  name: string,
  tagline: string,
  description: string,
  emoji: string,
  theme: Theme,
  appearance: Omit<Appearance, "theme">,
  sections: GiftConfig["sections"],
): GiftTemplate {
  return {
    id,
    name,
    tagline,
    description,
    emoji,
    config: {
      version: 1,
      theme,
      fonts: appearance.fonts,
      effect: appearance.effect,
      lock: { length: 4, hint: "" },
      restart: "Go to the start",
      sections,
    },
  };
}

export function getTemplates(): GiftTemplate[] {
  return [
    make(
      "anniversary",
      "Anniversary",
      "For the years you have shared",
      "A wine-and-cream keepsake with polaroids, a handwritten letter, a countdown to your next adventure and songs.",
      "🥂",
      { deep: "#6e0f1f", cream: "#fbf3e4", accent: "#c8324a" },
      { fonts: "romantic", effect: "petals" },
      [
        {
          id: "ann-hero",
          type: "hero",
          headline: "Happy anniversary, my love",
          hint: "Scroll to open",
          photos: [],
          layout: "polaroid",
        },
        {
          id: "ann-letter",
          type: "letter",
          greeting: "My dearest,",
          paragraphs: [
            "Another year, and you are still my favourite part of every day.",
            "Thank you for the small things: the saved last bite, the late calls, the way you say my name. I would choose you again, and again, and again.",
          ],
          signoff: "Always yours",
          layout: "paper",
        },
        {
          id: "ann-countdown",
          type: "countdown",
          title: "Until our next adventure",
          subtitle: "Here is to another year of us",
          target: daysFromNow(90),
          doneText: "Happy anniversary, my love.",
        },
        {
          id: "ann-songs",
          type: "songs",
          title: "The soundtrack of us",
          subtitle: "Press play and remember",
          tracks: [],
          layout: "grid",
        },
        {
          id: "ann-finale",
          type: "finale",
          line: "Here's to all our tomorrows.",
          layout: "hearts",
        },
      ],
    ),
    make(
      "birthday",
      "Birthday",
      "Make their whole day",
      "A warm sunset palette with a bold poster cover, floating hearts and a glowing finish.",
      "🎂",
      { deep: "#4b1f2e", cream: "#fff2e6", accent: "#b84a24" },
      { fonts: "modern", effect: "hearts" },
      [
        {
          id: "bday-hero",
          type: "hero",
          headline: "Happy birthday, beautiful",
          hint: "A little something for you",
          photos: [],
          layout: "poster",
        },
        {
          id: "bday-letter",
          type: "letter",
          greeting: "To my favourite person,",
          paragraphs: [
            "Today the world celebrates you, and I get to be the luckiest one here.",
            "I hope this year brings you every quiet wish you have been carrying around. I will be right beside you for all of it.",
          ],
          signoff: "With all my love",
          layout: "open",
        },
        {
          id: "bday-songs",
          type: "songs",
          title: "Songs for your year",
          subtitle: "Turn it up",
          tracks: [],
          layout: "list",
        },
        {
          id: "bday-finale",
          type: "finale",
          line: "Today is all about you.",
          layout: "glow",
        },
      ],
    ),
    make(
      "long-distance",
      "Long distance",
      "Across every mile",
      "An ocean palette with starlit motion, a countdown to the next reunion and a split cover.",
      "✈️",
      { deep: "#123a4a", cream: "#f2f7f5", accent: "#1c6f80" },
      { fonts: "minimal", effect: "stars" },
      [
        {
          id: "ld-hero",
          type: "hero",
          headline: "Every mile leads back to you",
          hint: "Keep scrolling",
          photos: [],
          layout: "split",
        },
        {
          id: "ld-letter",
          type: "letter",
          greeting: "My far-away love,",
          paragraphs: [
            "The distance is only a number. It does not touch the way I save up every good thing in my day to tell you first.",
            "Until the next hug at the arrivals gate: keep a little space on the sofa for me.",
          ],
          signoff: "Counting the days",
          layout: "open",
        },
        {
          id: "ld-countdown",
          type: "countdown",
          title: "Until I see you again",
          subtitle: "Days, hours, minutes, seconds",
          target: daysFromNow(45),
          doneText: "Together at last.",
        },
        {
          id: "ld-songs",
          type: "songs",
          title: "On repeat while I miss you",
          subtitle: "Our songs, one tap away",
          tracks: [],
          layout: "grid",
        },
        {
          id: "ld-finale",
          type: "finale",
          line: "Distance means so little when someone means so much.",
          layout: "glow",
        },
      ],
    ),
    make(
      "just-because",
      "Just because",
      "No occasion needed",
      "A soft blush editorial gift with drifting petals, a classic letter and a simple heartfelt finish.",
      "💌",
      { deep: "#5b2333", cream: "#fff4ef", accent: "#c4546a" },
      { fonts: "editorial", effect: "petals" },
      [
        {
          id: "jb-hero",
          type: "hero",
          headline: "I just wanted you to know",
          hint: "Scroll, my love",
          photos: [],
          layout: "polaroid",
        },
        {
          id: "jb-letter",
          type: "letter",
          greeting: "Hey you,",
          paragraphs: [
            "There is no occasion today. I just thought about you and wanted you to have something you could keep.",
            "A little proof that you are loved on ordinary days too.",
          ],
          signoff: "Yours, always",
          layout: "paper",
        },
        {
          id: "jb-songs",
          type: "songs",
          title: "Songs that sound like you",
          subtitle: "Press play",
          tracks: [],
          layout: "grid",
        },
        {
          id: "jb-finale",
          type: "finale",
          line: "No reason needed. I just love you.",
          layout: "hearts",
        },
      ],
    ),
    make(
      "thank-you",
      "Thank you",
      "For someone who showed up",
      "A forest-green editorial thank you with a poster cover, open letter and warm glow ending.",
      "🌿",
      { deep: "#1f3d2f", cream: "#f7f1e3", accent: "#a33b2b" },
      { fonts: "editorial", effect: "none" },
      [
        {
          id: "ty-hero",
          type: "hero",
          headline: "Thank you for everything",
          hint: "Scroll to read",
          photos: [],
          layout: "poster",
        },
        {
          id: "ty-letter",
          type: "letter",
          greeting: "Dear you,",
          paragraphs: [
            "Some people make the world lighter just by being in it. You are one of them.",
            "Thank you for your time, your patience and a thousand kindnesses I probably never thanked you for properly.",
          ],
          signoff: "With so much gratitude",
          layout: "open",
        },
        {
          id: "ty-finale",
          type: "finale",
          line: "I am so lucky to have you.",
          layout: "glow",
        },
      ],
    ),
  ];
}

/** Apply a template while keeping the gift's lock settings (passcode length must stay in sync). */
export function applyTemplate(current: GiftConfig, template: GiftConfig): GiftConfig {
  return { ...structuredClone(template), lock: structuredClone(current.lock) };
}
