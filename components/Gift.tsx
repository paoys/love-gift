"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Heart } from "lucide-react";
import { DEFAULT_APPEARANCE, GiftConfig, type Appearance } from "@/lib/config";
import LockScreen, { type UnlockOutcome } from "./LockScreen";
import Bloom from "./Bloom";
import Ambient from "./Ambient";
import { registry, type SectionComponent } from "./sections";

function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} className="scroll-progress" aria-hidden />;
}

export default function Gift({
  slug,
  lock,
  appearance = DEFAULT_APPEARANCE,
  embed = false,
}: {
  slug: string;
  lock: GiftConfig["lock"];
  appearance?: Appearance;
  embed?: boolean;
}) {
  const app = appearance ?? DEFAULT_APPEARANCE;
  const [gift, setGift] = useState<GiftConfig | null>(null);
  const [next, setNext] = useState<GiftConfig | null>(null);
  const [blooming, setBlooming] = useState(false);
  const [showRestart, setShowRestart] = useState(false);

  // Keep the hero cover clean; the restart pill fades in once the story begins.
  useEffect(() => {
    if (!gift) return;
    const onScroll = () => setShowRestart(scrollY > Math.min(innerHeight * 0.55, 420));
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [gift]);

  const cover = useCallback(() => {
    setGift(next);
    scrollTo(0, 0);
  }, [next]);
  const done = useCallback(() => setBlooming(false), []);

  const unlock = useCallback(
    async (code: string): Promise<UnlockOutcome> => {
      try {
        const response = await fetch("/api/unlock", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ slug, code }),
        });
        if (response.status === 429) return { ok: false, reason: "throttled" };
        if (response.status === 401 || response.status === 400) return { ok: false, reason: "wrong" };
        if (response.status === 404) return { ok: false, reason: "missing" };
        if (!response.ok) return { ok: false, reason: "network" };
        const parsed = GiftConfig.safeParse(await response.json());
        if (!parsed.success) return { ok: false, reason: "network" };
        setNext(parsed.data);
        setBlooming(true);
        return { ok: true };
      } catch {
        return { ok: false, reason: "network" };
      }
    },
    [slug],
  );

  const palette = next?.theme ?? app.theme;
  const bloom = blooming && (
    <Bloom key="bloom" accent={palette.accent} cream={palette.cream} deep={palette.deep} onCover={cover} onDone={done} />
  );

  if (!gift) {
    return (
      <>
        {bloom}
        <LockScreen length={lock.length} hint={lock.hint} appearance={app} onSubmit={unlock} />
      </>
    );
  }

  const vars = {
    "--deep": gift.theme.deep,
    "--cream": gift.theme.cream,
    "--accent": gift.theme.accent,
  } as CSSProperties;

  return (
    <>
      {bloom}
      <main className={`gift${embed ? " gift--embed" : ""}`} style={vars} data-fonts={gift.fonts}>
        <ScrollProgress />
        <Ambient effect={gift.effect} />
        <div className="gift-pages">
          {gift.sections.map((section) => {
            const Component = registry[section.type] as SectionComponent;
            return <Component key={section.id} s={section} />;
          })}
        </div>
        <button
          type="button"
          className={`restart-btn${showRestart ? " is-visible" : ""}`}
          aria-hidden={!showRestart}
          tabIndex={showRestart ? 0 : -1}
          onClick={() => {
            setGift(null);
            setNext(null);
            setBlooming(false);
            scrollTo(0, 0);
          }}
        >
          <Heart size={14} fill="currentColor" aria-hidden />
          {gift.restart || "Go to the start"}
        </button>
      </main>
    </>
  );
}
