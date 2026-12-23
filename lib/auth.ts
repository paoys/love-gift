export type AuthMode = "signin" | "signup";
export type AuthContext = AuthMode | "google";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

/** Simple, forgiving email check used before asking Supabase to sign in. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** Returns a user-facing password problem, or null when the password is usable. */
export function passwordError(password: string, mode: AuthMode): string | null {
  if (mode === "signin") return password.length ? null : "Enter your password.";
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
  return null;
}

export function canSubmit(email: string, password: string, mode: AuthMode): boolean {
  return isValidEmail(email) && passwordError(password, mode) === null;
}

type AuthErrorLike = { code?: string; message?: string } | null | undefined;

/** Turn Supabase auth errors into calm, specific messages without leaking whether an account exists. */
export function authErrorMessage(error: AuthErrorLike, context: AuthContext): string {
  const code = error?.code ?? "";
  const message = (error?.message ?? "").toLowerCase();

  if (context === "google") {
    if (message.includes("provider is not enabled") || code === "validation_failed")
      return "Google sign-in isn’t available right now. Enable the Google provider in Supabase, or use your email and password.";
    return "Couldn’t start Google sign-in. Try again, or use your email and password.";
  }

  if (code === "invalid_credentials" || message.includes("invalid login credentials"))
    return "That email and password don’t match. Check them and try again.";
  if (code === "email_not_confirmed" || message.includes("email not confirmed"))
    return "Confirm your email first using the link we sent you, then sign in.";
  if (code === "user_already_exists" || message.includes("already registered"))
    return "An account with this email already exists. Sign in instead.";
  if (code === "weak_password" || message.includes("password should be"))
    return `Use a stronger password (at least ${PASSWORD_MIN} characters).`;
  if (code === "signup_disabled" || message.includes("signups not allowed"))
    return "New sign-ups are disabled for this studio.";
  if (code === "email_address_invalid" || message.includes("unable to validate email"))
    return "That email address doesn’t look right. Check it and try again.";
  if (
    code === "over_request_rate_limit" ||
    code === "over_email_send_rate_limit" ||
    message.includes("rate limit") ||
    message.includes("rate_limit")
  )
    return "Too many attempts. Wait a minute and try again.";
  return context === "signup" ? "Couldn’t create your account. Try again." : "Couldn’t sign you in. Try again.";
}
