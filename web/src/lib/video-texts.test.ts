import { describe, expect, it } from "vitest";

import { isArabicParagraph } from "@/lib/inline-arabic";
import { CURATED } from "@/lib/media-videos";
import { arrange } from "@/sky/reading/arrange";

import { fromDescription, videoText, videoTexts } from "./video-texts";

const names = {} as Parameters<typeof arrange>[2];

// Owner 2026-12-31: "Put the full text and sources on all video pages in the new design".
describe("the text of a video", () => {
  it("is there, with sources, for every video of the list, and for no other", () => {
    expect(Object.keys(videoTexts).sort()).toEqual(CURATED.map((v) => v.youtubeId).sort());
    for (const v of CURATED) {
      const { text, sources } = videoText(v)!;
      expect(text.length, v.title).toBeGreaterThan(900);
      expect(
        sources.some(({ lines }) => lines.length > 0),
        v.title,
      ).toBe(true);
      expect(text, v.title).not.toMatch(/https?:|\*|\||^#/m);
    }
  });

  it("gives every verse and hadith its source: each Arabic passage is an evidence with a reference", () => {
    for (const { youtubeId, title } of CURATED) {
      const { text } = videoTexts[youtubeId];
      const { sermons } = arrange(text, "kisah", names);
      const pieces = sermons.flatMap((s) => s.parts).flatMap((p) => p.pieces);
      const evidences = pieces.filter((p) => p.is === "evidence");
      expect(evidences.length, title).toBe(text.split("\n\n").filter(isArabicParagraph).length);
      expect(evidences.length, title).toBeGreaterThan(0);
      for (const e of evidences) expect(e.lines.filter((l) => l.cite).length, title).toBe(1);
      expect(
        pieces.filter((p) => p.is === "arabic" || p.is === "asked"),
        title,
      ).toEqual([]);
      for (const e of evidences) expect(["quran", "hadith", "dua"], title).toContain(e.from);
    }
  });
});

describe("a video that is not in the file yet", () => {
  const description = `Bukan otak yang memulai detak jantungmu.

Kenapa begitu? Ada 2 alasan:
• listrik
• otot

🌐 Materi khutbah: https://dakwah-lens.id

Dalil:
• QS. Ar-Rahman: 13
Sumber (22 Des 2026):
• NHLBI/NIH
• Detik: https://news.detik.com/berita/1
Teks Arab dan terjemahan dari korpus Dakwah-Lens.
Disusun dengan bantuan AI, bukan fatwa.
#nikmat #jantung`;

  it("has what its page on YouTube says, without what belongs there only", () => {
    expect(videoText({ youtubeId: "NEWNEWNEW01", description })).toEqual({
      text: "Bukan otak yang memulai detak jantungmu.\n\nKenapa begitu? Ada 2 alasan:\n- listrik\n- otot",
      sources: [
        { name: "Dalil", lines: ["QS. Ar-Rahman: 13"] },
        {
          name: "Sumber (22 Des 2026)",
          lines: ["NHLBI/NIH", { text: "Detik", url: "https://news.detik.com/berita/1" }],
        },
      ],
    });
  });

  it("reads sources that stand on one line, and has nothing to show without a description", () => {
    expect(fromDescription("Kisah.\n\nSumber: BKN. Dalil: HR. Muslim no. 102.")).toEqual({
      text: "Kisah.",
      sources: [{ name: "Sumber", lines: ["BKN. Dalil: HR. Muslim no. 102."] }],
    });
    expect(videoText({ youtubeId: "NEWNEWNEW01" })).toBeNull();
    expect(fromDescription("#shorts")).toBeNull();
  });
});
