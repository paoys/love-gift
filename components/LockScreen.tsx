"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Heart, Loader2 } from "lucide-react";
import type { Appearance } from "@/lib/config";
import Ambient from "./Ambient";

export type UnlockOutcome = { ok: true } | { ok: false; reason: "wrong" | "throttled" | "network" | "missing" };

const MESSAGES: Record<string, string> = {
  wrong: "That code didn’t open it. Try again.",
  throttled: "Too many tries. Take a breath and try again in a moment.",
  network: "Couldn’t connect. Check your connection and try again.",
  missing: "This gift is no longer available.",
};

export default function LockScreen({
  length,
  hint,
  appearance,
  onSubmit,
}: {
  length: number;
  hint?: string;
  appearance: Appearance;
  onSubmit: (code: string) => Promise<UnlockOutcome>;
}) {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(length === 0);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const started = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Lets tests (and anyone automating the page) wait until key handling is live.
  useEffect(() => setHydrated(true), []);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const submit = useCallback(
    async (value: string) => {
      setChecking(true);
      setError("");
      let outcome: UnlockOutcome;
      try {
        outcome = await onSubmit(value);
      } catch {
        outcome = { ok: false, reason: "network" };
      }
      if (outcome.ok) return;
      setChecking(false);
      setError(MESSAGES[outcome.reason] ?? MESSAGES.wrong);
      setShake(true);
      const timer = setTimeout(() => {
        setCode("");
        setShake(false);
      }, 480);
      timers.current.push(timer);
    },
    [onSubmit],
  );

  useEffect(() => {
    if (length === 0) {
      if (!started.current) {
        started.current = true;
        void submit("");
      }
      return;
    }
    if (code.length === length && !checking && !shake) void submit(code);
  }, [code, length, checking, shake, submit]);

  const press = useCallback(
    (key: string) => {
      if (checking || shake) return;
      setError("");
      setCode((current) => {
        if (key === "Clear") return "";
        if (key === "Backspace") return current.slice(0, -1);
        return current.length >= length ? current : current + key;
      });
    },
    [checking, shake, length],
  );

  useEffect(() => {
    if (length === 0) return;
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) {
        event.preventDefault();
        press(event.key);
      } else if (event.key === "Backspace") press("Backspace");
      else if (event.key === "Escape") press("Clear");
    };
    addEventListener("keydown", handler);
    return () => removeEventListener("keydown", handler);
  }, [press, length]);

  const vars = {
    "--deep": appearance.theme.deep,
    "--cream": appearance.theme.cream,
    "--accent": appearance.theme.accent,
  } as CSSProperties;

  return (
    <main
      className="lock"
      style={vars}
      data-fonts={appearance.fonts}
      data-testid="lock-screen"
      data-ready={hydrated ? "true" : "false"}
    >
      <Ambient effect={appearance.effect} />
      <div className="lock-inner">
        <p className="lock-kicker">A little something for you</p>
        <div className="lock-seal" aria-hidden>
          <Heart size={30} fill="currentColor" strokeWidth={1.4} />
        </div>
        <h1 className="lock-title">A gift for you</h1>

        {length > 0 && (
          <div
            className={`lock-dots${shake ? " lock-shake" : ""}`}
            data-checking={checking}
            role="status"
            aria-label={`${code.length} of ${length} digits entered`}
          >
            {Array.from({ length }, (_, i) => (
              <i key={i} className="lock-dot" data-filled={i < code.length} />
            ))}
          </div>
        )}

        {checking ? (
          <p className="lock-hint lock-hint--checking" role="status">
            <Loader2 size={16} className="lock-spinner" aria-hidden /> Opening your gift…
          </p>
        ) : length === 0 ? null : (
          <>
            <p className="lock-hint">{hint ? `“${hint}”` : "Enter the code to open your gift."}</p>
            <div className="lock-keypad" role="group" aria-label="Passcode keypad">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "Backspace"].map((key) => {
                if (key === "Clear")
                  return (
                    <button
                      key={key}
                      type="button"
                      className="lock-key lock-key--soft"
                      onClick={() => press("Clear")}
                      disabled={shake || !code}
                      aria-label="Clear code"
                    >
                      Clear
                    </button>
                  );
                if (key === "Backspace")
                  return (
                    <button
                      key={key}
                      type="button"
                      className="lock-key lock-key--soft"
                      onClick={() => press("Backspace")}
                      disabled={shake || !code}
                      aria-label="Backspace"
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M21 5H8l-6 7 6 7h13a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Z" />
                        <path d="m16 9-5 6M11 9l5 6" />
                      </svg>
                    </button>
                  );
                return (
                  <button key={key} type="button" className="lock-key" onClick={() => press(key)} disabled={shake}>
                    {key}
                  </button>
                );
              })}
            </div>
            <p className="lock-error" role="alert">
              {error}
            </p>
          </>
        )}
        <p className="lock-foot">Made with love</p>
      </div>
    </main>
  );
}
