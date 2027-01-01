import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";
import { routeFile } from "@/test/route-file";

vi.mock("@/app/[locale]/(sky)/contact/actions", () => ({
  sendContactForm: async () => null,
  sendContactMessage: async () => ({ ok: true }),
}));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));

const { ContactView } = await import("./View");

describe("Kontak", () => {
  const html = renderSky(<ContactView />);

  it("says what a letter needs, how long an answer takes, and what happens to the address", () => {
    const text = textOf(html);
    const M = messages.Contact;
    for (const words of [M.field_name, M.field_email, M.field_subject, M.field_optional, M.field_message, M.submit])
      expect(text).toContain(words);
    expect(html).toContain(`aria-label="${M.stamp}"`);
    expect(text).toContain("tidak mencatat alamat IP Anda");
    expect(html).toContain('href="/id/privacy"');
  });

  it("has the fields that the server reads, each with its own label", () => {
    const action = readFileSync(routeFile("contact/actions.ts"), "utf8");
    for (const [, name] of action.matchAll(/formData\.get\("(\w+)"\)/g)) {
      expect(html, name).toMatch(new RegExp(` name="${name}"`));
      if (name !== "_hp") expect(html, name).toMatch(new RegExp(`<label for="${name}"`));
    }
  });
});
