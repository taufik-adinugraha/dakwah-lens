/** What the login page is open for. Each has an address of its own: a link from a mail, or one without
 *  JavaScript, leads straight to it. */
export type Mode = "signin" | "signup" | "forgot" | "resend";

type Ask = { get(name: string): string | null };

/** `/login?mode=signup`, `/login?mode=forgot`, `/login?resend=1&email=…` (from a link that expired). */
export function modeOf(ask: Ask): Mode {
  const mode = ask.get("mode");
  if (ask.get("resend") === "1") return "resend";
  return mode === "signup" || mode === "forgot" ? mode : "signin";
}

/** The same page for something else; where the reader came from stays with it. */
export function loginAddress(mode: Mode, from: URLSearchParams, email?: string): string {
  const to = new URLSearchParams();
  for (const key of ["reason", "callbackUrl"]) if (from.get(key)) to.set(key, from.get(key)!);
  if (mode === "resend") to.set("resend", "1");
  else if (mode !== "signin") to.set("mode", mode);
  if (email) to.set("email", email);
  return `/login${to.size ? `?${to}` : ""}`;
}

/** Where to after signing in: only an address of this site. */
export function goOnTo(callbackUrl: string | null): string {
  return callbackUrl && /^\/(?![/\\])/.test(callbackUrl) ? callbackUrl : "/dashboard";
}
