import { describe, expect, it } from "vitest";

import { closeTanwin } from "@/sky/arabic";
import messages from "../../../../messages/id.json";

import { anchorsOf, duasForTopic } from "@/lib/doa";
import { dzikirOf, TIMES } from "@/lib/dzikir";
import { oldPlaces } from "@/sky/pages/dzikir-pintu/old";
import { DzikirPintuView } from "@/sky/pages/dzikir-pintu/View";
import { renderSky, textOf } from "@/sky/test/render";

import { DzikirView } from "./View";

const words = messages.Dzikir;
const pages = TIMES.map((time) => ({
  time,
  list: dzikirOf(time),
  html: renderSky(
    <DzikirView time={time} list={dzikirOf(time)} url={`https://dakwah-lens.id/id/doa/dzikir-${time}`} />,
  ),
}));
const flat = (t: string) => closeTanwin(t).replace(/[\s\u00A0]+/g, "");
const item = (html: string, id: string) => html.split('<li class="doa-d" ').find((li) => li.startsWith(`id="${id}"`))!;

describe.each(pages)("the page of the dzikir $time", ({ time, list, html }) => {
  it("shows every dzikir in its order, with its count, its Arabic letter by letter, and a sound", () => {
    expect(
      [...html.matchAll(/<li class="doa-d" id="([^"]+)" data-kali="(\d+)"/g)].map(([, id, n]) => `${id} ${n}`),
    ).toEqual(list.map((d) => `${d.id} ${d.times}`));
    for (const d of list) {
      const li = item(html, d.id);
      const arabic = [...li.matchAll(/<p[^>]* lang="ar"[^>]*>([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1])).join("");
      const wanted = d.arabic ?? [d.verses!.opening ?? "", ...d.verses!.lines.map((v) => v.arabic)].join("");
      expect(flat(arabic).replace(/\u06DD[٠-٩]+/g, ""), d.id).toBe(flat(wanted));
      expect(textOf(li), d.id).toContain(d.meaning);
      expect(textOf(li), d.id).toContain(`${d.times}×`);
      expect(li, d.id).toContain(`data-suara="${d.voice.files.join(" ")}"`);
    }
  });

  it("says whose voices are heard, where the texts are from, and leads to the other time", () => {
    const text = textOf(html);
    expect(text).toContain(words.voice_note);
    expect(text).toContain(words.note);
    expect(html).toContain(`href="/id/doa/dzikir-${time === "pagi" ? "petang" : "pagi"}"`);
    expect(html).toContain('id="dengar-semua"');
  });

  it("has the counter only for who has a script, and no count of its own in the page", () => {
    expect(html).toMatch(/<button[^>]*class="tasbih"[^>]*hidden/);
    expect(html).toMatch(/<div class="khatam"[^>]*hidden/);
  });
});

describe("the door to both", () => {
  const html = renderSky(
    <DzikirPintuView lists={{ pagi: dzikirOf("pagi"), petang: dzikirOf("petang") }} old={oldPlaces()} />,
  );

  it("names every dzikir of both, and leads to its place", () => {
    for (const { time, list } of pages)
      for (const d of list) expect(html, d.id).toContain(`href="/id/doa/dzikir-${time}#${d.id}"`);
  });

  it("knows where each du'a is that stood there before", () => {
    const old = oldPlaces();
    for (const anchor of duasForTopic("pagi-petang").flatMap(anchorsOf))
      expect(old[anchor], anchor).toMatch(/^\/doa\/[\w-]+#/);
    expect(old["muslim-2711-2"]).toBe("/doa/syukur#muslim-2711-2");
    expect(old["bulughul-maram-1755"]).toBe("/doa/dzikir-pagi#sayyidul-istighfar");
  });
});
