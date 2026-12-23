"use client";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { CountdownSection, FinaleSection, GiftConfig, HeroSection, LetterSection, SectionData, SongsSection } from "@/lib/config";
import { FINALE_LAYOUTS, HERO_LAYOUTS, LETTER_LAYOUTS, SONGS_LAYOUTS } from "@/lib/appearance";
import { fromLocalInput, toLocalInput } from "@/lib/datetime";
import { trackId } from "@/lib/spotify";
import { Field } from "./ui";
import PhotoManager from "./PhotoManager";

type Update = (mutate: (draft: GiftConfig) => void) => void;
type Toast = (text: string, tone?: "ok" | "error") => void;

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; name: string; note: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="s-field">
      <span className="s-label">{label}</span>
      <div className="s-options" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`s-option${value === option.id ? " is-active" : ""}`}
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
          >
            <span className="s-option-title">{option.name}</span>
            <span className="s-option-note">{option.note}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function HeroEditor({ section, update, userId, toast }: { section: HeroSection; update: Update; userId: string; toast: Toast }) {
  const setHero = (mutate: (hero: HeroSection) => void) =>
    update((draft) => {
      const target = draft.sections.find((item) => item.id === section.id);
      if (target?.type === "hero") mutate(target);
    });
  return (
    <>
      <Field label="Headline" htmlFor={`hero-headline-${section.id}`} count={`${section.headline.length}/80`}>
        <input
          id={`hero-headline-${section.id}`}
          className="s-input"
          value={section.headline}
          maxLength={80}
          onChange={(event) =>
            setHero((hero) => {
              hero.headline = event.target.value;
            })
          }
        />
      </Field>
      <Field label="Scroll hint" htmlFor={`hero-hint-${section.id}`} hint="The small nudge at the bottom of the cover." count={`${section.hint.length}/60`}>
        <input
          id={`hero-hint-${section.id}`}
          className="s-input"
          value={section.hint}
          maxLength={60}
          onChange={(event) =>
            setHero((hero) => {
              hero.hint = event.target.value;
            })
          }
        />
      </Field>
      <Choice
        label="Cover layout"
        options={HERO_LAYOUTS}
        value={section.layout}
        onChange={(layout) =>
          setHero((hero) => {
            hero.layout = layout;
          })
        }
      />
      <div className="s-subhead">
        <h3>Photos &amp; captions</h3>
        <p>Add up to {6} memories. In the Polaroids layout they frame your headline; captions work even without a photo.</p>
      </div>
      <PhotoManager sectionId={section.id} photos={section.photos} userId={userId} update={update} toast={toast} />
    </>
  );
}

function LetterEditor({ section, update }: { section: LetterSection; update: Update }) {
  const setLetter = (mutate: (letter: LetterSection) => void) =>
    update((draft) => {
      const target = draft.sections.find((item) => item.id === section.id);
      if (target?.type === "letter") mutate(target);
    });
  return (
    <>
      <Field label="Greeting" htmlFor={`letter-greeting-${section.id}`} count={`${section.greeting.length}/80`}>
        <input
          id={`letter-greeting-${section.id}`}
          className="s-input"
          value={section.greeting}
          maxLength={80}
          onChange={(event) =>
            setLetter((letter) => {
              letter.greeting = event.target.value;
            })
          }
        />
      </Field>
      <Field label="Letter" htmlFor={`letter-body-${section.id}`} hint="Leave a blank line between paragraphs. It reveals one paragraph at a time.">
        <textarea
          id={`letter-body-${section.id}`}
          className="s-textarea"
          rows={8}
          value={section.paragraphs.join("\n\n")}
          onChange={(event) =>
            setLetter((letter) => {
              letter.paragraphs = event.target.value.split(/\n\s*\n/).slice(0, 20);
            })
          }
        />
      </Field>
      <Field label="Sign-off" htmlFor={`letter-signoff-${section.id}`} count={`${section.signoff.length}/80`}>
        <input
          id={`letter-signoff-${section.id}`}
          className="s-input"
          value={section.signoff}
          maxLength={80}
          onChange={(event) =>
            setLetter((letter) => {
              letter.signoff = event.target.value;
            })
          }
        />
      </Field>
      <Choice
        label="Letter layout"
        options={LETTER_LAYOUTS}
        value={section.layout}
        onChange={(layout) =>
          setLetter((letter) => {
            letter.layout = layout;
          })
        }
      />
    </>
  );
}

type LinkStatus = "pending" | "ok" | "bad";

function SongsEditor({ section, update }: { section: SongsSection; update: Update }) {
  const setSongs = (mutate: (songs: SongsSection) => void) =>
    update((draft) => {
      const target = draft.sections.find((item) => item.id === section.id);
      if (target?.type === "songs") mutate(target);
    });

  const initial = section.tracks
    .map((track) => (track.trackId ? `https://open.spotify.com/track/${track.trackId}` : ""))
    .filter(Boolean)
    .join("\n");
  const [links, setLinks] = useState(initial);
  const [statuses, setStatuses] = useState<LinkStatus[]>([]);
  const [checking, setChecking] = useState(false);
  const touched = useRef(false);

  useEffect(() => {
    if (!touched.current) return;
    let cancelled = false;
    const lines = links
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 5);
    if (!lines.length) {
      setStatuses([]);
      setChecking(false);
      setSongs((songs) => {
        songs.tracks = [];
      });
      return;
    }
    setChecking(true);
    setStatuses(lines.map(() => "pending"));
    const timer = setTimeout(async () => {
      const ids: (string | null)[] = [];
      for (const line of lines) {
        let id = trackId(line);
        if (!id) {
          try {
            const response = await fetch("/api/spotify", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ url: line }),
            });
            const data = (await response.json().catch(() => ({}))) as { id?: string | null };
            id = data.id ?? null;
          } catch {
            id = null;
          }
        }
        ids.push(id);
      }
      if (cancelled) return;
      setChecking(false);
      setStatuses(ids.map((id) => (id ? "ok" : "bad")));
      setSongs((songs) => {
        const previous = songs.tracks;
        songs.tracks = ids.map((id, index) => ({
          trackId: id ?? undefined,
          title: previous[index]?.title || `Song ${index + 1}`,
        }));
      });
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [links]);

  const pendingOrBad = statuses.some((status) => status !== "ok");
  return (
    <>
      <Field
        label="Spotify links"
        htmlFor={`songs-links-${section.id}`}
        hint="One track link per line, up to 5. Paste a share link or a full open.spotify.com/track/… URL — we match it automatically."
      >
        <textarea
          id={`songs-links-${section.id}`}
          className="s-textarea s-textarea--mono"
          rows={4}
          spellCheck={false}
          placeholder={"https://open.spotify.com/track/…\nhttps://open.spotify.com/track/…"}
          value={links}
          onChange={(event) => {
            touched.current = true;
            setLinks(event.target.value);
          }}
        />
      </Field>
      {checking && (
        <p className="s-inline-status" role="status">
          <Loader2 size={14} className="s-spin" aria-hidden /> Matching your links…
        </p>
      )}
      {!checking && statuses.length > 0 && pendingOrBad && (
        <ul className="s-link-status" aria-live="polite">
          {statuses.map((status, index) => (
            <li key={index} className={status === "ok" ? "is-ok" : "is-bad"}>
              {status === "ok" ? <CheckCircle2 size={14} aria-hidden /> : <AlertCircle size={14} aria-hidden />}
              Link {index + 1}: {status === "ok" ? "track found" : "couldn’t find a track in that link"}
            </li>
          ))}
        </ul>
      )}
      {section.tracks.length > 0 && (
        <div className="s-song-fields">
          {section.tracks.map((track, index) => (
            <Field key={index} label={`Title of song ${index + 1}`} htmlFor={`song-title-${section.id}-${index}`}>
              <input
                id={`song-title-${section.id}-${index}`}
                className="s-input"
                value={track.title}
                maxLength={80}
                onChange={(event) =>
                  setSongs((songs) => {
                    if (songs.tracks[index]) songs.tracks[index].title = event.target.value;
                  })
                }
              />
            </Field>
          ))}
        </div>
      )}
      <Choice
        label="Songs layout"
        options={SONGS_LAYOUTS}
        value={section.layout}
        onChange={(layout) =>
          setSongs((songs) => {
            songs.layout = layout;
          })
        }
      />
    </>
  );
}

function CountdownEditor({ section, update }: { section: CountdownSection; update: Update }) {
  const [targetText, setTargetText] = useState(() => toLocalInput(section.target));
  const [touched, setTouched] = useState(false);
  const iso = fromLocalInput(targetText);
  const valid = Boolean(iso);
  const setCountdown = (mutate: (countdown: CountdownSection) => void) =>
    update((draft) => {
      const target = draft.sections.find((item) => item.id === section.id);
      if (target?.type === "countdown") mutate(target);
    });
  return (
    <>
      <Field label="Title" htmlFor={`countdown-title-${section.id}`} count={`${section.title.length}/80`}>
        <input
          id={`countdown-title-${section.id}`}
          className="s-input"
          value={section.title}
          maxLength={80}
          onChange={(event) =>
            setCountdown((countdown) => {
              countdown.title = event.target.value;
            })
          }
        />
      </Field>
      <Field label="Subtitle" htmlFor={`countdown-subtitle-${section.id}`} count={`${section.subtitle.length}/120`}>
        <input
          id={`countdown-subtitle-${section.id}`}
          className="s-input"
          value={section.subtitle}
          maxLength={120}
          onChange={(event) =>
            setCountdown((countdown) => {
              countdown.subtitle = event.target.value;
            })
          }
        />
      </Field>
      <Field
        label="Target date & time"
        htmlFor={`countdown-target-${section.id}`}
        hint="Shown in the visitor’s local time zone. Once the moment passes, your message below appears."
      >
        <input
          id={`countdown-target-${section.id}`}
          type="datetime-local"
          className={`s-input${touched && !valid ? " is-invalid" : ""}`}
          value={targetText}
          aria-invalid={touched && !valid}
          onChange={(event) => {
            setTouched(true);
            setTargetText(event.target.value);
            const next = fromLocalInput(event.target.value);
            if (next) {
              setCountdown((countdown) => {
                countdown.target = next;
              });
            }
          }}
        />
      </Field>
      {touched && !valid && (
        <p className="s-inline-error" role="alert">
          Choose a date and time to keep the countdown valid.
        </p>
      )}
      <Field label="Message when the countdown ends" htmlFor={`countdown-done-${section.id}`} count={`${section.doneText.length}/120`}>
        <input
          id={`countdown-done-${section.id}`}
          className="s-input"
          value={section.doneText}
          maxLength={120}
          onChange={(event) =>
            setCountdown((countdown) => {
              countdown.doneText = event.target.value;
            })
          }
        />
      </Field>
    </>
  );
}

function FinaleEditor({ section, update }: { section: FinaleSection; update: Update }) {
  const setFinale = (mutate: (finale: FinaleSection) => void) =>
    update((draft) => {
      const target = draft.sections.find((item) => item.id === section.id);
      if (target?.type === "finale") mutate(target);
    });
  return (
    <>
      <Field label="Closing line" htmlFor={`finale-line-${section.id}`} hint="Typed out at the end of the gift. Short and heartfelt works best." count={`${section.line.length}/120`}>
        <textarea
          id={`finale-line-${section.id}`}
          className="s-textarea"
          rows={2}
          value={section.line}
          maxLength={120}
          onChange={(event) =>
            setFinale((finale) => {
              finale.line = event.target.value;
            })
          }
        />
      </Field>
      <Choice
        label="Finale layout"
        options={FINALE_LAYOUTS}
        value={section.layout}
        onChange={(layout) =>
          setFinale((finale) => {
            finale.layout = layout;
          })
        }
      />
    </>
  );
}

export default function SectionEditor({
  section,
  update,
  userId,
  toast,
}: {
  section: SectionData;
  update: Update;
  userId: string;
  toast: Toast;
}) {
  switch (section.type) {
    case "hero":
      return <HeroEditor section={section} update={update} userId={userId} toast={toast} />;
    case "letter":
      return <LetterEditor section={section} update={update} />;
    case "songs":
      return <SongsEditor key={section.id} section={section} update={update} />;
    case "countdown":
      return <CountdownEditor key={section.id} section={section} update={update} />;
    case "finale":
      return <FinaleEditor section={section} update={update} />;
    default:
      return null;
  }
}
