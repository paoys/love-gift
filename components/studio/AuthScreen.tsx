"use client";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Smartphone,
  Sparkles,
  UserPlus,
} from "lucide-react";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  authErrorMessage,
  canSubmit,
  type AuthMode,
} from "@/lib/auth";
import { getDb } from "@/lib/supabase";
import { inAppBrowser } from "@/lib/ua";

function GoogleMark() {
  return (
    <svg width="17" height="17" viewBox="0 0 18 18" aria-hidden focusable="false">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72A5.4 5.4 0 0 1 3.69 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.46 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  );
}

type Busy = "signin" | "signup" | "google" | null;

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "error" | "confirm">("idle");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [browser, setBrowser] = useState<string | null>(null);
  const [tipDismissed, setTipDismissed] = useState(false);

  const trimmedEmail = email.trim();
  const ready = canSubmit(email, password, mode);

  useEffect(() => {
    setBrowser(inAppBrowser(navigator.userAgent));
  }, []);

  function clearError() {
    if (status === "error") {
      setStatus("idle");
      setMessage("");
    }
  }

  function switchMode(next: AuthMode) {
    setMode(next);
    setPassword("");
    setShowPassword(false);
    setStatus("idle");
    setMessage("");
  }

  function fail(text: string) {
    setBusy(null);
    setStatus("error");
    setMessage(text);
  }

  async function signIn() {
    if (busy || !canSubmit(email, password, "signin")) return;
    setBusy("signin");
    setStatus("idle");
    setMessage("");
    try {
      const { error } = await getDb().auth.signInWithPassword({ email: trimmedEmail, password });
      if (error) return fail(authErrorMessage(error, "signin"));
      // Studio swaps to the editor as soon as the auth listener sees the session.
    } catch {
      fail("Couldn’t reach the server. Check your connection and try again.");
    }
  }

  async function signUp() {
    if (busy || !canSubmit(email, password, "signup")) return;
    setBusy("signup");
    setStatus("idle");
    setMessage("");
    try {
      const { data, error } = await getDb().auth.signUp({
        email: trimmedEmail,
        password,
        options: { emailRedirectTo: `${location.origin}/studio` },
      });
      if (error) return fail(authErrorMessage(error, "signup"));
      if (!data.session) {
        // Only reached if "Confirm email" is turned on in Supabase.
        setBusy(null);
        setStatus("confirm");
        return;
      }
      // Auto-confirmed accounts are signed in right away; Studio takes over.
    } catch {
      fail("Couldn’t reach the server. Check your connection and try again.");
    }
  }

  async function continueWithGoogle() {
    if (busy) return;
    setBusy("google");
    setStatus("idle");
    setMessage("");
    try {
      const { error } = await getDb().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${location.origin}/studio` },
      });
      if (error) return fail(authErrorMessage(error, "google"));
      // The browser is navigating to Google; keep the button quiet meanwhile.
    } catch {
      fail("Couldn’t reach the server. Check your connection and try again.");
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
                <p>
                  Google sign-in is blocked inside social app browsers. Email and password work fine here — or open
                  this page in Safari or Chrome to use Google.
                </p>
                <button type="button" className="s-tip-close" onClick={() => setTipDismissed(true)}>
                  Got it
                </button>
              </div>
            </div>
          )}

          {status === "confirm" ? (
            <div className="s-auth-sent" role="status">
              <div className="s-success-icon" aria-hidden>
                <CheckCircle2 size={28} />
              </div>
              <h2>Almost there</h2>
              <p>
                If <strong>{trimmedEmail}</strong> is new here, we sent a confirmation link to it. Open the link, then
                sign in.
              </p>
              <button
                type="button"
                className="s-btn s-btn-primary s-btn-wide s-btn-lg"
                onClick={() => switchMode("signin")}
              >
                Back to sign in
              </button>
            </div>
          ) : (
            <>
              <p className="s-auth-kicker">{mode === "signin" ? "Welcome back" : "First time here"}</p>
              <h2>{mode === "signin" ? "Sign in to your studio" : "Create your studio"}</h2>
              <p className="s-auth-sub">
                {mode === "signin"
                  ? "Use your email and password, or continue with Google."
                  : "Choose an email and password, or create your account with Google."}
              </p>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (mode === "signin") void signIn();
                  else void signUp();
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
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        clearError();
                      }}
                      aria-invalid={status === "error"}
                      aria-describedby="auth-msg"
                    />
                  </div>
                </div>

                <div className="s-field">
                  <label className="s-label" htmlFor="auth-password">
                    Password
                  </label>
                  <div className="s-input-icon s-input-icon--action">
                    <Lock size={16} aria-hidden />
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      className={`s-input${status === "error" ? " is-invalid" : ""}`}
                      placeholder={mode === "signup" ? `At least ${PASSWORD_MIN} characters` : "Your password"}
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      maxLength={PASSWORD_MAX}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        clearError();
                      }}
                      aria-invalid={status === "error"}
                      aria-describedby={mode === "signup" ? "auth-password-help auth-msg" : "auth-msg"}
                    />
                    <button
                      type="button"
                      className="s-password-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
                    </button>
                  </div>
                  {mode === "signup" && (
                    <p id="auth-password-help" className="s-help">
                      Use at least {PASSWORD_MIN} characters.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="s-btn s-btn-primary s-btn-wide s-btn-lg"
                  disabled={!ready || busy !== null}
                >
                  {busy === "signin" || busy === "signup" ? (
                    <>
                      <Loader2 size={16} className="s-spin" aria-hidden />{" "}
                      {busy === "signin" ? "Signing in…" : "Creating your account…"}
                    </>
                  ) : mode === "signin" ? (
                    <>
                      <LogIn size={16} aria-hidden /> Sign in
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} aria-hidden /> Create account
                    </>
                  )}
                </button>
              </form>

              <p className="s-auth-or">or</p>

              <button
                type="button"
                className="s-btn s-btn-outline s-btn-wide s-btn-lg s-btn-google"
                onClick={() => void continueWithGoogle()}
                disabled={busy !== null}
              >
                {busy === "google" ? (
                  <>
                    <Loader2 size={16} className="s-spin" aria-hidden /> Connecting to Google…
                  </>
                ) : (
                  <>
                    <GoogleMark /> Continue with Google
                  </>
                )}
              </button>

              <p id="auth-msg" role="status" aria-live="polite" className={`s-auth-msg${status === "error" ? " is-error" : ""}`}>
                {status === "error" ? message : ""}
              </p>

              <p className="s-auth-switch">
                {mode === "signin" ? (
                  <>
                    New here?{" "}
                    <button type="button" className="s-link" onClick={() => switchMode("signup")}>
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <button type="button" className="s-link" onClick={() => switchMode("signin")}>
                      Sign in
                    </button>
                  </>
                )}
              </p>

              <p className="s-auth-legal">
                Your email is only used to sign you in. Your gift stays private until you publish it.
              </p>
            </>
          )}
        </div>
        <p className="s-auth-copy">Already made a gift? Sign in above to keep editing it.</p>
      </section>
    </main>
  );
}
