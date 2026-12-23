import "server-only";
import { scryptSync } from "node:crypto";
import { GiftConfig } from "./config";

// The demo gift lives in code so `/` always works without a database.
// Demo passcode: 1402
export const passHash = scryptSync("1402", "demo-salt", 32);

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

export const sample = GiftConfig.parse({
  version: 1,
  theme: { deep: "#6e0f1f", cream: "#fbf3e4", accent: "#c8324a" },
  fonts: "romantic",
  effect: "petals",
  lock: { length: 4, hint: "The day we met (day, then month)" },
  restart: "Go to the start",
  sections: [
    {
      id: "h",
      type: "hero",
      headline: "Happy anniversary, my love",
      hint: "Scroll",
      photos: ["our first coffee", "that rainy walk", "you, laughing", "the long drive", "Sunday morning", "us"].map((caption) => ({ caption })),
      layout: "polaroid",
    },
    {
      id: "l",
      type: "letter",
      greeting: "My dearest,",
      paragraphs: [
        "Another year, and you are still my favorite part of every day.",
        "Thank you for the small things: the saved last bite, the late calls, the way you say my name.",
      ],
      signoff: "Always yours",
      layout: "paper",
    },
    {
      id: "c",
      type: "countdown",
      title: "Until our next adventure",
      subtitle: "A little trip we have been dreaming about",
      target: inDays(60),
      doneText: "Today is the day. Let's go.",
    },
    {
      id: "s",
      type: "songs",
      title: "Our Top Songs",
      subtitle: "Press play and remember",
      tracks: [{ title: "Our song 1", trackId: "4uLU6hMCjMI75M1A2tKUQC" }, { title: "Our song 2" }, { title: "Our song 3" }],
      layout: "grid",
    },
    {
      id: "f",
      type: "finale",
      line: "Here's to all our tomorrows.",
      layout: "hearts",
    },
  ],
});
