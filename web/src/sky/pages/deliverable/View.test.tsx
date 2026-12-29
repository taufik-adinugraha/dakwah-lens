import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import { DeliverableView, type DeliverableProps } from "./View";

const words = messages.Reading;
const fixture = (name: string): DeliverableProps =>
  JSON.parse(readFileSync(path.resolve(__dirname, `../../../../scripts/sky-preview/fixtures/${name}.json`), "utf8"))
    .props;
const page = (name: string, more: Partial<DeliverableProps> = {}) =>
  renderSky(<DeliverableView {...fixture(name)} {...more} />);

describe("one piece of a briefing", () => {
  it("has a pulpit only where one stands on it, and a running script only for a video", () => {
    expect(page("deliverable")).toContain("data-mimbar");
    expect(page("deliverable.kultum")).toContain("data-mimbar");
    expect(page("deliverable.kajian")).not.toContain("data-mimbar");
    expect(page("deliverable.content")).toContain('class="prompter"');
    expect(page("deliverable.kajian")).not.toContain('class="prompter"');
  });

  it("can be downloaded without a script", () => {
    const { pdf } = fixture("deliverable");
    expect(page("deliverable")).toContain(`href="${pdf.replace(/&/g, "&amp;")}" download=""`);
  });

  it("leads to every other piece of its briefing", () => {
    const { pieces, briefing, part } = fixture("deliverable");
    const html = page("deliverable");
    for (const p of pieces) {
      if (p.part === part) continue;
      expect(html).toContain(p.part === "genz" ? `href="/id/m/${briefing}"` : `href="/id/d/${briefing}/${p.part}"`);
    }
    expect(html).toContain(`href="/id/briefings/${briefing}"`);
    expect(page("deliverable", { pieces: [] })).toContain(`href="/id/briefings/${briefing}"`);
  });

  it("says that it is no fatwa, and that a text of a past week is one", () => {
    expect(textOf(page("deliverable.kajian"))).toContain(words.ai);
    expect(textOf(page("deliverable"))).toContain(words.ai_sermon);
    const older = words.older.split("{date}")[0];
    expect(textOf(page("deliverable.older"))).toContain(older);
    expect(textOf(page("deliverable"))).not.toContain(older);
  });
});
