import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";

/**
 * Why a form's request got no answer, as the key of the sentence to show under it. Without this the
 * error escapes to the error page, and with it goes everything the reader typed.
 *
 * A redirect (a successful sign-in) also arrives as a thrown error: that one passes through.
 */
export function failureKey(err: unknown): "error_connection" | "error_old_page" | "error_generic" {
  unstable_rethrow(err);
  // The page was opened before a release: its form points at an action that is gone.
  if (unstable_isUnrecognizedActionError(err)) return "error_old_page";
  // What fetch throws when the connection drops ("Failed to fetch", "Load failed", "network error").
  return err instanceof TypeError ? "error_connection" : "error_generic";
}
