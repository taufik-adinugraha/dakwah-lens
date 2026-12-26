import { describe, expect, it } from "vitest";

import { briefingRecord, openedBriefing, openedBriefings } from "./briefing-record";

const slug = "2026-12-24-hukum-keadilan";
const name = "Hukum & Keadilan";

describe("briefingRecord", () => {
  it("keeps what openedBriefing wrote", () => {
    const rec = openedBriefing({}, { slug, name, part: "khutbah" }, 5);
    expect(briefingRecord(JSON.stringify(rec))).toEqual({ [slug]: { name, parts: ["khutbah"], when: 5 } });
  });

  it("leaves out what makes no sense", () => {
    const raw = JSON.stringify({
      "hukum-keadilan": { name, parts: [], when: 1 },
      "2026-12-24-x/../y": { name, parts: [], when: 1 },
      "2026-12-24-tanpa-nama": { parts: [], when: 1 },
      "2026-12-24-tanpa-waktu": { name, parts: [] },
      [slug]: { name, parts: ["khutbah", "khutbah", 3, "<b>"], when: 1 },
    });
    expect(briefingRecord(raw)).toEqual({ [slug]: { name, parts: ["khutbah"], when: 1 } });
    for (const bad of [null, "", "[]", "{", "3"]) expect(briefingRecord(bad)).toEqual({});
  });
});

describe("openedBriefing", () => {
  it("counts a part once and remembers the last time", () => {
    let rec = openedBriefing({}, { slug, name }, 1);
    expect(rec[slug]).toEqual({ name, parts: [], when: 1 });
    rec = openedBriefing(rec, { slug, name, part: "khutbah" }, 2);
    rec = openedBriefing(rec, { slug, name, part: "kajian" }, 3);
    rec = openedBriefing(rec, { slug, name, part: "khutbah" }, 4);
    expect(rec[slug]).toEqual({ name, parts: ["khutbah", "kajian"], when: 4 });
  });

  it("lets the oldest go when the record is long", () => {
    let rec = {};
    for (let i = 0; i < 310; i++) rec = openedBriefing(rec, { slug: `2026-01-01-tema-${i}`, name: `Tema ${i}` }, i + 1);
    const all = openedBriefings(rec);
    expect(all).toHaveLength(300);
    expect(all[0].name).toBe("Tema 309");
    expect(all.at(-1)?.name).toBe("Tema 10");
  });
});
