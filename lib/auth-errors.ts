import type { AuthError } from "@supabase/supabase-js"

/**
 * Supabase's auth errors, said the way the rest of the app talks: sentence
 * case, a full stop, and what to do next. Anything unrecognised gets a plain
 * fallback rather than the raw message.
 */
const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don’t match.",
  email_not_confirmed: "Confirm your email first. The link is in your inbox.",
  user_already_exists: "There’s already an account with that email. Log in instead.",
  email_exists: "There’s already an account with that email. Log in instead.",
  weak_password: "Pick a stronger password: at least 8 characters, not a common one.",
  over_request_rate_limit: "Too many tries. Wait a minute and try again.",
  over_email_send_rate_limit: "Too many emails sent. Wait a few minutes and try again.",
  captcha_failed: "We couldn’t check you’re not a bot. Reload the page and try again.",
}

export function authErrorMessage(error: Pick<AuthError, "code">): string {
  return (error.code && MESSAGES[error.code]) || "Something went wrong. Try again."
}
