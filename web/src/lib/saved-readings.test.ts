import { describe, expect, it } from "vitest";

import { savedList, savedReadings, withReading, type SavedReading } from "./saved-readings";
import { videoPath } from "./video";

const reading = (name: string, when: number): SavedReading => ({
  name,
  when,
  kind: "bacaan",
  payload: { section: "Khutbah Jumat", theme: "Sosial & Keluarga", text: "Setiap Jumat kita diajak." },
});

describe("saved readings", () => {
  it("keeps one entry for one page, the newest first", () => {
    let all = withReading({}, "d/2026-12-24-sosial-keluarga/khutbah", reading("Rumah", 1));
    all = withReading(all, "doa/tidur", reading("Tidur", 2));
    all = withReading(all, "d/2026-12-24-sosial-keluarga/khutbah", reading("Rumah", 3));
    expect(savedList(all).map((r) => [r.ref, r.when])).toEqual([
      ["d/2026-12-24-sosial-keluarga/khutbah", 3],
      ["doa/tidur", 2],
    ]);
    expect(savedList(withReading(all, "doa/tidur", null))).toHaveLength(1);
  });

  it("comes back the same from the browser's memory", () => {
    const all = withReading({}, "m/2026-12-24-sosial-keluarga", reading("Siapa Ikut Menanggung?", 5));
    expect(savedReadings(JSON.stringify(all))).toEqual(all);
  });

  it("keeps a whole briefing too", () => {
    const all = withReading({}, "briefings/2026-12-24-sosial-keluarga", reading("Keluarga", 6));
    expect(savedReadings(JSON.stringify(all))).toEqual(all);
  });

  it("keeps a video too, under the address its page saves it with", () => {
    const all = withReading({}, videoPath("YD8Al1i8h0M").slice(1), reading("Detak jantung", 7));
    expect(savedReadings(JSON.stringify(all))).toEqual(all);
  });

  it("leaves out what makes no sense", () => {
    const raw = {
      "javascript:alert(1)": reading("x", 1),
      "d/../admin/khutbah": reading("x", 1),
      "media/video/pendek": reading("x", 1),
      "doa/makan": { name: "", when: 1 },
      "doa/pagi": { name: "Pagi", when: "kemarin" },
      "doa/petang": { name: "Petang", when: 4 },
    };
    expect(savedList(savedReadings(JSON.stringify(raw)))).toEqual([
      { ref: "doa/petang", name: "Petang", when: 4, kind: "bacaan", payload: { section: "", theme: "", text: "" } },
    ]);
    expect(savedReadings("not json")).toEqual({});
    expect(savedReadings(null)).toEqual({});
  });
});
