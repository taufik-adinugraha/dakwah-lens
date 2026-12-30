import { describe, expect, it } from "vitest";

import { closeTanwin } from "@/sky/arabic";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { AboutView } from "./View";

const page = (donationsOpen: boolean) => renderSky(<AboutView donationsOpen={donationsOpen} />);

describe("Tentang Kami", () => {
  it("says everything it has to say without a script", () => {
    const text = closeTanwin(textOf(page(false)));
    // `page_title` and `hero_title`: the tab, and the picture under a shared link.
    const elsewhere = ["page_title", "hero_title", "cta_donate"];
    const missing = Object.entries(messages.About)
      .filter(([key]) => !elsewhere.includes(key))
      .filter(([, words]) => !text.includes(words.replace(/<\/?b>/g, "").replace(/\s+/g, " ").trim()))
      .map(([key]) => key);
    expect(missing).toEqual([]);
  });

  it("introduces both teachers, and says what isn't checked by them", () => {
    const html = page(false);
    expect(html).toContain('href="https://eng.ui.ac.id/personnel/nasruddin/"');
    expect(html).toContain('href="https://manhajuna.com/"');
    expect(textOf(html)).toContain(messages.About.supervisor_haidir_note);
  });

  it("ends with a way to reach us, or to give once that is possible", () => {
    expect(page(false)).toContain('href="/id/contact" class="tombol"');
    expect(page(true)).toContain('href="/id#donate" class="tombol"');
  });
});
