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

/** Longer than any page of this site: it isn't put into a mail. */
const LONG = 400;

/** The page the reader came from, for an address that has to carry it on; nothing when it is where one goes anyway. */
function onward(callbackUrl: string | null): Record<string, string> {
  const to = goOnTo(callbackUrl);
  return to === "/dashboard" || to.length > LONG ? {} : { callbackUrl: to };
}

/** The link in the verification mail. The page somebody made the account for goes along. */
export function verifyAddress(email: string, token: string, callbackUrl: string | null): string {
  return `/auth/verify?${new URLSearchParams({ email, token, ...onward(callbackUrl) })}`;
}

/** Where that link leads when it worked: to signing in, and from there to that page. */
export function verifiedAddress(email: string, callbackUrl: string | null): string {
  return `/login?${new URLSearchParams({ verified: "1", email, ...onward(callbackUrl) })}`;
}
