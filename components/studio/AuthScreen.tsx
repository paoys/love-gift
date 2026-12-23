"use client";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Heart, Loader2, Mail, Smartphone, Sparkles } from "lucide-react";
import { getDb } from "@/lib/supabase";
import { inAppBrowser } from "@/lib/ua";

export default function AuthScreen() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");
  const [browser, setBrowser] = useState<string | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);

  const valid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), [email]);

  useEffect(() => {
    setBrowser(inAppBrowser(navigator.userAgent));
  }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function send() {
    if (!valid || status === "sending") return;
    setStatus("sending");
    setMessage("");
    try {
      const { error } = await getDb().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${location.origin}/studio` },
      });
      if (error) {
        setStatus("error");
        setMessage(error.message || "Couldn’t send the link. Try again.");
        return;
      }
      setStatus("sent");
      setResent(false);
      setCooldown(30);
    } catch {
      setStatus("error");
      setMessage("Couldn’t reach the server. Check your connection and try again.");
    }
  }

  async function resend() {
    if (cooldown > 0) return;
    setCooldown(30);
    setResent(false);
    try {
      await getDb().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${location.origin}/studio` },
      });
      setResent(true);
    } catch {
      setResent(false);
    }
  }

  return (
    <main className="s-auth">
      <section className="s-auth-brand">
        <div className="s-brandmark s-brandmark--lg" aria-hidden>
          <Heart size={22} fill="currentColor" strokeWidth={1.4} />
        </div>
        <div className="s-auth-pitch">
          <p className="s-auth-eyebrow">Love Gift Studio</p>
          <h1>
            Make something{" "}
            <em>for someone you love.</em>
          </h1>
          <p className="s-auth-lead">
            A little corner of the internet with your photos, your words and your songs — wrapped like a gift.
          </p>
        </div>
        <ul className="s-auth-points">
          <li>
            <Sparkles size={16} aria-hidden /> Themes, fonts, layouts and ambient effects
          </li>
          <li>
            <Heart size={16} aria-hidden /> A private gift link with a passcode
          </li>
          <li>
            <Smartphone size={16} aria-hidden /> Share a QR code, link or embed
          </li>
        </ul>
        <p className="s-auth-foot">For anniversaries, birthdays, long distances and ordinary days.</p>
      </section>

      <section className="s-auth-panel">
        <div className="s-auth-card">
          {browser && !tipDismissed && (
            <div className="s-tip" role="note">
              <span className="s-tip-icon" aria-hidden>
                <Smartphone size={17} />
              </span>
              <div>
                <strong>You’re in the {browser} in-app browser.</strong>
                <p>Sign-in emails often open in a different browser on this device. If the link doesn’t sign you in here, open this page in Safari or Chrome first.</p>
                <button type="button" className="s-tip-close" onClick={() => setTipDismissed(true)}>
                  Got it
                </button>
              </div>
            </div>
          )}

          {status === "sent" ? (
            <div className="s-auth-sent" role="status">
              <div className="s-success-icon" aria-hidden>
                <CheckCircle2 size={28} />
              </div>
              <h2>Check your inbox</h2>
              <p>
                We sent a sign-in link to <strong>{email.trim()}</strong>. Open it on this device to enter the studio.
              </p>
              <p className="s-muted">It can take a minute to arrive. Check spam if you don’t see it.</p>
              <button type="button" className="s-btn s-btn-primary s-btn-wide s-btn-lg" onClick={resend} disabled={cooldown > 0}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
              </button>
              <p className="s-auth-msg" aria-live="polite">
                {resent ? "Sent again — check your inbox." : ""}
              </p>
              <button
                type="button"
                className="s-btn s-btn-ghost"
                onClick={() => {
                  setStatus("idle");
                  setMessage("");
                  setResent(false);
                }}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <>
              <p className="s-auth-kicker">Welcome</p>
              <h2>Sign in to your studio</h2>
              <p className="s-auth-sub">No password needed. We’ll email you a magic link.</p>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void send();
                }}
                noValidate
              >
                <div className="s-field">
                  <label className="s-label" htmlFor="auth-email">
                    Email address
                  </label>
                  <div className="s-input-icon">
                    <Mail size={16} aria-hidden />
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      className={`s-input${status === "error" ? " is-invalid" : ""}`}
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (status === "error") {
                          setStatus("idle");
                          setMessage("");
                        }
                      }}
                      aria-invalid={status === "error"}
                      aria-describedby="auth-msg"
                    />
                  </div>
                </div>
                <button type="submit" className="s-btn s-btn-primary s-btn-wide s-btn-lg" disabled={!valid || status === "sending"}>
                  {status === "sending" ? (
                    <>
                      <Loader2 size={16} className="s-spin" aria-hidden /> Sending link…
                    </>
                  ) : (
                    <>
                      <Mail size={16} aria-hidden /> Email me a sign-in link
                    </>
                  )}
                </button>
              </form>
              <p id="auth-msg" role="status" className={`s-auth-msg${status === "error" ? " is-error" : ""}`}>
                {status === "error" ? message : ""}
              </p>
              <p className="s-auth-legal">We only use your email to sign you in. Your gift stays private until you publish it.</p>
            </>
          )}
        </div>
        <p className="s-auth-copy">Already made a gift? Sign in above to keep editing it.</p>
      </section>
    </main>
  );
}
