"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { ArrowDown, CalendarHeart, ChevronDown, ChevronsDown, Heart, Music2 } from "lucide-react";
import type { Photo, SectionData } from "@/lib/config";

type P<T extends SectionData["type"]> = { s: Extract<SectionData, { type: T }>; preview?: boolean };

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

type TypedProps = {
  text: string;
  speed?: number;
  startDelay?: number;
  preview?: boolean;
  onDone?: () => void;
  className?: string;
  caret?: boolean;
};

/**
 * Types text once it scrolls into view. The full text always reserves its
 * height (hidden characters), so nothing reflows while typing.
 */
function Typed({ text, speed = 45, startDelay = 0, preview = false, onDone, className, caret = true }: TypedProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const instant = preview || reduced;
  const [n, setN] = useState(instant ? text.length : 0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (instant) {
      setN(text.length);
      return;
    }
    setN(0);
    let interval: ReturnType<typeof setInterval> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let io: IntersectionObserver | undefined;
    let started = false;
    const start = () => {
      if (started || !text.length) return;
      started = true;
      timeout = setTimeout(() => {
        interval = setInterval(() => {
          setN((value) => {
            if (value >= text.length) {
              if (interval) clearInterval(interval);
              return value;
            }
            return value + 1;
          });
        }, speed);
      }, startDelay);
    };
    if (typeof IntersectionObserver === "undefined" || !ref.current) start();
    else {
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            io?.disconnect();
            start();
          }
        },
        { threshold: 0.2 },
      );
      io.observe(ref.current);
    }
    return () => {
      io?.disconnect();
      if (timeout) clearTimeout(timeout);
      if (interval) clearInterval(interval);
    };
  }, [text, speed, startDelay, instant]);

  useEffect(() => {
    if (instant || !text.length || n < text.length) return;
    doneRef.current?.();
  }, [n, text.length, instant]);

  const done = n >= text.length;
  return (
    <span ref={ref} className={className} aria-label={text}>
      <span aria-hidden>
        {instant || done ? (
          text
        ) : (
          <>
            {text.slice(0, n)}
            <span className="invisible">{text.slice(n)}</span>
          </>
        )}
        {!done && caret && <span className="typed-caret" />}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */
function Polaroid({ photo, side }: { photo: Photo; side?: "left" | "right" }) {
  return (
    <figure className={`polaroid${side ? ` polaroid--${side}` : ""}`}>
      {photo.src ? (
        <img className="polaroid-img" src={photo.src} alt={photo.caption || "A favourite memory"} loading="lazy" decoding="async" />
      ) : (
        <div className="polaroid-fallback" aria-hidden>
          <Heart size={24} strokeWidth={1.4} />
        </div>
      )}
      {photo.caption && <figcaption className="polaroid-caption">{photo.caption}</figcaption>}
    </figure>
  );
}

function SplitPhoto({ photo }: { photo: Photo }) {
  return (
    <figure className="split-photo">
      {photo.src ? (
        <img src={photo.src} alt={photo.caption || "A favourite memory"} loading="lazy" decoding="async" />
      ) : (
        <div className="polaroid-fallback" aria-hidden>
          <Heart size={30} strokeWidth={1.4} />
        </div>
      )}
      {photo.caption && <figcaption>{photo.caption}</figcaption>}
    </figure>
  );
}

function Hero({ s, preview = false }: P<"hero">) {
  const layout = s.layout ?? "polaroid";
  const headline = (
    <h1 className="hero-headline">
      <Typed text={s.headline} speed={88} startDelay={layout === "polaroid" ? 650 : 350} preview={preview} />
    </h1>
  );

  if (layout === "poster") {
    return (
      <section className="screen screen--dark hero hero--poster">
        <p className="hero-overline">A little story, just for you</p>
        {headline}
        {s.photos.length > 0 && (
          <div className="hero-poster-strip">
            {s.photos.map((photo, i) => (
              <Polaroid key={i} photo={photo} />
            ))}
          </div>
        )}
        <p className="hero-hint">
          {s.hint} <ChevronDown size={14} aria-hidden />
        </p>
      </section>
    );
  }

  if (layout === "split") {
    return (
      <section className="screen screen--light hero hero--split">
        <div className="hero-split-grid">
          <div className="hero-split-copy">
            <p className="hero-overline">A little story, just for you</p>
            {headline}
            <p className="hero-hint">
              {s.hint} <ArrowDown size={14} aria-hidden />
            </p>
          </div>
          {s.photos.length > 0 ? (
            <div className="hero-split-collage">
              {s.photos.map((photo, i) => (
                <SplitPhoto key={i} photo={photo} />
              ))}
            </div>
          ) : (
            <div className="split-empty" aria-hidden>
              <Heart size={44} fill="currentColor" strokeWidth={1.2} />
              <span>all yours</span>
            </div>
          )}
        </div>
      </section>
    );
  }

  const left = s.photos.filter((_, i) => i % 2 === 0);
  const right = s.photos.filter((_, i) => i % 2 === 1);
  return (
    <section className="screen screen--dark hero hero--polaroid">
      <div className="hero-wall hero-wall--left">
        {left.map((photo, i) => (
          <Polaroid key={i} photo={photo} side="left" />
        ))}
      </div>
      <div className="hero-center">
        <p className="hero-overline">A little story, just for you</p>
        {headline}
      </div>
      <div className="hero-wall hero-wall--right">
        {right.map((photo, i) => (
          <Polaroid key={i} photo={photo} side="right" />
        ))}
      </div>
      <p className="hero-hint">
        {s.hint} <ChevronDown size={14} aria-hidden />
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Letter                                                              */
/* ------------------------------------------------------------------ */
function Letter({ s, preview = false }: P<"letter">) {
  const reduced = useReducedMotion();
  const instant = preview || reduced;
  const layout = s.layout ?? "paper";
  const parts = useMemo(
    () => [s.greeting, ...s.paragraphs.filter((paragraph) => paragraph.trim().length > 0), s.signoff],
    [s.greeting, s.paragraphs, s.signoff],
  );
  const [visible, setVisible] = useState(instant ? parts.length : 1);
  const [skipped, setSkipped] = useState(false);

  useEffect(() => {
    if (instant) {
      setVisible(parts.length);
      setSkipped(false);
    }
  }, [instant, parts.length]);

  const done = instant || skipped || visible >= parts.length;
  const skip = useCallback(() => setSkipped(true), []);

  const content = (
    <div className="letter-body">
      {(done ? parts : parts.slice(0, visible)).map((part, i) => {
        const className = i === 0 ? "letter-greeting" : i === parts.length - 1 ? "letter-signoff" : "";
        const isLast = i === parts.length - 1;
        if (done) {
          return (
            <p key={i} className={className}>
              {part}
              {isLast && <Heart size={18} fill="currentColor" strokeWidth={1.5} aria-hidden />}
            </p>
          );
        }
        const typing = i === visible - 1;
        return (
          <p key={i} className={className}>
            {typing ? (
              <Typed
                text={part}
                speed={32}
                startDelay={i === 0 ? 450 : 160}
                onDone={() => setVisible((value) => Math.max(value, i + 1))}
              />
            ) : (
              part
            )}
          </p>
        );
      })}
    </div>
  );

  return (
    <section
      className={`screen screen--light letter letter--${layout}${done ? "" : " is-typing"}`}
      onClick={done ? undefined : skip}
    >
      {layout === "paper" ? <div className="letter-paper">{content}</div> : <div className="letter-open">{content}</div>}
      {!done && !preview && (
        <button
          type="button"
          className="skip-btn"
          onClick={(event) => {
            event.stopPropagation();
            skip();
          }}
        >
          Show all <ChevronsDown size={15} aria-hidden />
        </button>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Songs                                                               */
/* ------------------------------------------------------------------ */
type SpotifyController = {
  addListener: (event: string, cb: (e: { data: { isPaused: boolean } }) => void) => void;
  pause: () => void;
  destroy: () => void;
};
type SpotifyApi = {
  createController: (el: HTMLElement, options: { uri: string; height: number }, cb: (controller: SpotifyController) => void) => void;
};

const players = new Set<SpotifyController>();
let apiPromise: Promise<SpotifyApi> | null = null;

function loadSpotifyApi(): Promise<SpotifyApi> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<SpotifyApi>((resolve, reject) => {
    const w = window as unknown as { onSpotifyIframeApiReady?: (api: SpotifyApi) => void };
    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    w.onSpotifyIframeApiReady = (api: SpotifyApi) => resolve(api);
    script.onerror = () => {
      apiPromise = null;
      reject(new Error("Spotify unavailable"));
    };
    document.body.append(script);
  });
  return apiPromise;
}

function Wave() {
  return (
    <span className="song-wave" aria-hidden>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

function Player({ id, title, index }: { id?: string; title: string; index: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error" | "empty">(id ? "loading" : "empty");

  useEffect(() => {
    if (!id) {
      setState("empty");
      return;
    }
    setState("loading");
    let gone = false;
    let controller: SpotifyController | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const el = document.createElement("div");
    el.className = "song-embed";
    box.current?.replaceChildren(el);
    timeout = setTimeout(() => {
      if (!gone) setState((current) => (current === "loading" ? "error" : current));
    }, 8000);
    loadSpotifyApi()
      .then((api) => {
        if (gone) return;
        api.createController(el, { uri: `spotify:track:${id}`, height: 80 }, (created) => {
          if (gone) {
            try {
              created.destroy();
            } catch {
              /* noop */
            }
            return;
          }
          controller = created;
          players.add(created);
          clearTimeout(timeout);
          setState("ready");
          created.addListener("playback_update", (event) => {
            if (event.data.isPaused) return;
            players.forEach((other) => {
              if (other !== created) {
                try {
                  other.pause();
                } catch {
                  /* noop */
                }
              }
            });
          });
        });
      })
      .catch(() => {
        if (!gone) {
          clearTimeout(timeout);
          setState("error");
        }
      });
    return () => {
      gone = true;
      if (timeout) clearTimeout(timeout);
      if (controller) {
        players.delete(controller);
        try {
          controller.destroy();
        } catch {
          /* noop */
        }
      }
      box.current?.replaceChildren();
    };
  }, [id]);

  return (
    <div className="song-card">
      <div className="song-head">
        <span className="song-num" aria-hidden>
          {String(index).padStart(2, "0")}
        </span>
        <span className="song-title">{title || `Song ${index}`}</span>
      </div>
      <div className="song-player">
        <div ref={box} className="song-embed" hidden={state !== "ready"} />
        {state === "loading" && (
          <div className="song-skeleton">
            <Wave /> Tuning in…
          </div>
        )}
        {state === "empty" && (
          <div className="song-unavailable">
            <Wave />
            <span>A little melody for you</span>
          </div>
        )}
        {state === "error" && (
          <div className="song-unavailable">
            <Wave />
            <span>Player couldn’t load here</span>
          </div>
        )}
      </div>
      {id && (
        <a className="song-open" href={`https://open.spotify.com/track/${id}`} target="_blank" rel="noreferrer">
          Open in Spotify
        </a>
      )}
    </div>
  );
}

function Songs({ s, preview = false }: P<"songs">) {
  const layout = s.layout ?? "grid";
  const hasTracks = s.tracks.length > 0;
  if (!hasTracks && !preview) return null;
  return (
    <section className="screen screen--dark songs">
      <div className="songs-head">
        <span className="hero-overline">The soundtrack</span>
        <h2 className="songs-title">{s.title}</h2>
        {s.subtitle && <p className="songs-subtitle">{s.subtitle}</p>}
      </div>
      {hasTracks ? (
        <div className={`songs-grid songs-grid--${layout}`}>
          {s.tracks.map((track, i) => (
            <Player key={`${i}-${track.trackId ?? "none"}`} id={track.trackId} title={track.title} index={i + 1} />
          ))}
        </div>
      ) : (
        <div className="song-card" style={{ maxWidth: 420, width: "100%" }}>
          <div className="song-unavailable">
            <Wave />
            <span>Add Spotify links in the studio to bring this section to life.</span>
          </div>
        </div>
      )}
      {s.tracks.some((track) => track.trackId) && (
        <p className="songs-note">You may hear a short preview unless you’re signed in to Spotify Premium.</p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Countdown                                                           */
/* ------------------------------------------------------------------ */
function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function countdownParts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function Countdown({ s }: P<"countdown">) {
  const target = useMemo(() => new Date(s.target).getTime(), [s.target]);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const remaining = now === null || Number.isNaN(target) ? null : target - now;
  const ended = remaining !== null && remaining <= 0;
  const parts = remaining !== null && remaining > 0 ? countdownParts(remaining) : null;
  const units: [string, string | number][] = parts
    ? [
        ["Days", parts.days],
        ["Hours", pad(parts.hours)],
        ["Minutes", pad(parts.minutes)],
        ["Seconds", pad(parts.seconds)],
      ]
    : [
        ["Days", "--"],
        ["Hours", "--"],
        ["Minutes", "--"],
        ["Seconds", "--"],
      ];

  return (
    <section className="screen screen--light countdown" aria-label={s.title}>
      <div className="countdown-card">
        <div className="countdown-inner">
          <p className="countdown-kicker">
            <CalendarHeart size={13} aria-hidden /> Save the date
          </p>
          <h2 className="countdown-title">{s.title}</h2>
          {s.subtitle && <p className="countdown-subtitle">{s.subtitle}</p>}
          {ended ? (
            <div className="countdown-done" role="status">
              <Heart size={22} className="countdown-done-icon" fill="currentColor" aria-hidden />
              <p className="countdown-done-line">{s.doneText || "Today is the day."}</p>
            </div>
          ) : (
            <div
              className="countdown-grid"
              role="timer"
              aria-live="off"
              aria-label={
                parts
                  ? `${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds remaining`
                  : "Loading countdown"
              }
            >
              {units.map(([label, value]) => (
                <div key={label} className="countdown-unit">
                  <span className="countdown-value">{value}</span>
                  <span className="countdown-label">{label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Finale                                                              */
/* ------------------------------------------------------------------ */
function Finale({ s, preview = false }: P<"finale">) {
  const layout = s.layout ?? "hearts";
  return (
    <section className={`screen screen--light finale finale--${layout}`}>
      {layout === "hearts" && (
        <div className="finale-bg" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i}>{"♥".repeat(64)}</span>
          ))}
        </div>
      )}
      <div className="finale-content">
        <span className="finale-heart" aria-hidden>
          <Heart size={18} fill="currentColor" strokeWidth={1.4} />
        </span>
        <h2 className="finale-line">
          <Typed text={s.line} speed={74} startDelay={250} preview={preview} />
        </h2>
        <p className="finale-foot">Made with love</p>
      </div>
    </section>
  );
}

// Add a section type here, in lib/config.ts and in lib/sections.ts.
export type SectionComponent = ComponentType<{ s: SectionData; preview?: boolean }>;

export const registry: Record<SectionData["type"], SectionComponent> = {
  hero: Hero as SectionComponent,
  letter: Letter as SectionComponent,
  songs: Songs as SectionComponent,
  countdown: Countdown as SectionComponent,
  finale: Finale as SectionComponent,
};

export function renderSection(section: SectionData, preview = false) {
  const Component = registry[section.type] as SectionComponent;
  return <Component key={section.id} s={section} preview={preview} />;
}

export type { CSSProperties };
