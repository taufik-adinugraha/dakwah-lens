import { CredentialsSignin } from "next-auth";

/** Why a sign-in with the right shape is refused, and what the sign-in page says to it (messages, "Login"). */
const SAYS = {
  email_not_registered: "error_email_not_registered",
  oauth_only_account: "error_oauth_only_account",
  email_unverified: "error_email_unverified",
  account_blocked: "error_account_blocked",
} as const;
export type Refusal = keyof typeof SAYS;

/**
 * Auth.js carries the reason in `code`; what one hands to `new CredentialsSignin(…)` is only its message, and `code`
 * then stays "credentials". Until 31 Dec 2026 everybody was therefore told that their password is wrong.
 */
export class SignInRefused extends CredentialsSignin {
  constructor(readonly reason: Refusal) {
    super(reason);
    this.code = reason;
  }
}

/** The message for a failed sign-in; without a reason it is the wrong password. */
export function refusalMessage(error: unknown): (typeof SAYS)[Refusal] | "error_invalid_credentials" {
  const code = String((error as { code?: unknown } | null)?.code);
  return Object.hasOwn(SAYS, code) ? SAYS[code as Refusal] : "error_invalid_credentials";
}
