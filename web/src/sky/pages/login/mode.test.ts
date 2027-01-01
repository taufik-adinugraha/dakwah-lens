import { describe, expect, it } from "vitest";

import { goOnTo, loginAddress, verifiedAddress, verifyAddress } from "./mode";

const query = (address: string) => new URL(address, "https://example.com").searchParams;

describe("the way back to the page one came from", () => {
  const page = "/id/kitab?q=Bukhari+1302";

  it("goes from signing in to signing up, through the mail, to signing in again", () => {
    const signup = query(loginAddress("signup", new URLSearchParams({ callbackUrl: page })));
    const mail = query(verifyAddress("warga@example.com", "abc", signup.get("callbackUrl")));
    expect([mail.get("email"), mail.get("token")]).toEqual(["warga@example.com", "abc"]);
    const back = query(verifiedAddress("warga@example.com", mail.get("callbackUrl")));
    expect([back.get("verified"), back.get("email")]).toEqual(["1", "warga@example.com"]);
    expect(goOnTo(back.get("callbackUrl"))).toBe(page);
  });

  it("isn't in the mail when there is none, or when it leads to another site", () => {
    for (const from of [null, "/dashboard", "https://example.org", "//example.org", "/\\example.org", `/id/${"a".repeat(500)}`])
      expect(query(verifyAddress("warga@example.com", "abc", from)).has("callbackUrl")).toBe(false);
  });
});
