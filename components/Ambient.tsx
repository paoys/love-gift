"use client";
import type { CSSProperties } from "react";
import type { EffectId } from "@/lib/config";

const COUNTS: Record<Exclude<EffectId, "none">, number> = { petals: 16, hearts: 14, stars: 18 };

// Deterministic pseudo-random numbers so server and client markup match.
function rand(seed: number, salt: number): number {
  const value = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export default function Ambient({ effect, contained = false }: { effect: EffectId; contained?: boolean }) {
  if (effect === "none") return null;
  const count = COUNTS[effect];
  const items = Array.from({ length: count }, (_, i) => {
    const size =
      effect === "petals" ? 10 + rand(i, 1) * 14 : effect === "hearts" ? 12 + rand(i, 1) * 14 : 6 + rand(i, 1) * 8;
    const duration = effect === "stars" ? 16 + rand(i, 2) * 16 : 13 + rand(i, 2) * 15;
    const delay = -rand(i, 3) * duration;
    const drift = (rand(i, 4) - 0.5) * (effect === "stars" ? 8 : 24);
    const rotate = (rand(i, 5) > 0.5 ? 1 : -1) * (180 + rand(i, 6) * 360);
    const opacity = (effect === "stars" ? 0.3 : 0.2) + rand(i, 7) * (effect === "stars" ? 0.45 : 0.35);
    const style = {
      "--x": (2 + rand(i, 8) * 96).toFixed(2),
      "--size": `${size.toFixed(1)}px`,
      "--dur": `${duration.toFixed(1)}s`,
      "--delay": `${delay.toFixed(1)}s`,
      "--drift": `${drift.toFixed(1)}vw`,
      "--rot": `${rotate.toFixed(0)}deg`,
      "--opacity": opacity.toFixed(2),
    } as CSSProperties;
    return (
      <span key={i} style={style}>
        {effect === "hearts" ? "♥" : null}
      </span>
    );
  });
  return (
    <div className={`ambient ambient--${effect}${contained ? " ambient--contained" : ""}`} aria-hidden>
      {items}
    </div>
  );
}
