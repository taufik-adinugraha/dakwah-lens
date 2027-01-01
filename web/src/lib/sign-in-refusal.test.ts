import { CredentialsSignin } from "next-auth";
import { describe, expect, it, vi } from "vitest";

import messages from "../../messages/id.json";
import { refusalMessage, SignInRefused, type Refusal } from "./sign-in-refusal";

// next-auth hands this very class on, but only opens inside Next itself.
vi.mock("next-auth", () => import("@auth/core/errors"));

describe("a refused sign-in", () => {
  it.each<[Refusal, RegExp]>([
    ["email_not_registered", /belum terdaftar/],
    ["oauth_only_account", /Google/],
    ["email_unverified", /belum diverifikasi/],
    ["account_blocked", /diblokir/],
  ])("%s says why", (reason, words) => {
    const key = refusalMessage(new SignInRefused(reason));
    expect(Object.values(messages).flatMap((part) => (typeof part === "object" && key in part ? [String((part as Record<string, unknown>)[key])] : [])).join()).toMatch(words);
  });

  it("is a wrong password when nothing else is known", () => {
    expect(refusalMessage(new CredentialsSignin())).toBe("error_invalid_credentials");
    expect(refusalMessage(new CredentialsSignin("email_unverified"))).toBe("error_invalid_credentials");
    expect(refusalMessage(null)).toBe("error_invalid_credentials");
  });
});
