import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { anchorsOf, DUAS, duaAnchor, duasForTopic, PUBLISHED, sourceLine, sourceName, TOPICS } from "@/lib/doa";
import { doaVoice } from "@/lib/doa-voice";
import { parseReference } from "@/lib/kitab-reference";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { DoaTopicView } from "../doa-topic/View";
import { excerpt, find, plain, wordsOf } from "./search";
import { halvesOfTopic, lanterns } from "./topics";
import { DoaView } from "./View";

const words = messages.Doa;
const topics = lanterns();
const topicPage = (slug: string) =>
  renderSky(
    <DoaTopicView
      topic={topics.find((t) => t.slug === slug)!}
      topics={topics}
      url={`https://dakwah-lens.id/id/doa/${slug}`}
      duas={duasForTopic(slug).map((d) => ({
        anchors: anchorsOf(d),
        arabic: d.arabic,
        latin: d.transliteration,
        meaning: d.translation_id,
        voice: doaVoice(anchorsOf(d)[0], d.arabic),
        sources: d.entries.map((e) => ({ name: sourceName(e), citation: e.citation })),
      }))}
    />,
  );

describe("the du'a library", () => {
  it("has a lantern for every topic, with a picture, and a link that works without a script", () => {
    const html = renderSky(<DoaView topics={topics} total={PUBLISHED.length} />);
    expect(topics.map((t) => t.slug)).toEqual(TOPICS.map((t) => t.slug));
    for (const t of topics) {
      expect(html).toContain(`href="/id/doa/${t.slug}"`);
      expect(existsSync(`public/langit/lentera-${t.slug}.webp`), t.slug).toBe(true);
      expect(textOf(html)).toContain(`${t.name}, ${t.count} doa: ${t.lead}`);
    }
    // What is counted is what can be opened.
    expect(PUBLISHED.length).toBeLessThan(DUAS.length);
    expect(textOf(html)).toContain(words.total.replace("{n}", String(PUBLISHED.length)));
  });

  it("colours the need in a title, not the word before it", () => {
    expect(halvesOfTopic("Doa Minta Rezeki")).toEqual(["Doa Minta ", "Rezeki"]);
    expect(halvesOfTopic("Doa untuk Orang Meninggal")).toEqual(["Doa untuk ", "Orang Meninggal"]);
    expect(halvesOfTopic("Doa Terhindar dari Fitnah")).toEqual(["Doa Terhindar ", "dari Fitnah"]);
    expect(halvesOfTopic("Dzikir Pagi dan Petang")).toEqual(["Dzikir ", "Pagi dan Petang"]);
    for (const { name, parts } of topics) expect(parts.join("")).toBe(name);
  });

  it("names a source once, in a way the kitab page finds", () => {
    for (const d of DUAS) {
      expect(sourceName(d)).not.toMatch(/—|Riyad as|Bulugh al/);
      expect(parseReference(d.citation), d.citation).toBeTruthy();
      expect(parseReference(sourceName(d))).toEqual(parseReference(d.citation));
    }
  });
});

describe("a topic page", () => {
  it.each(TOPICS.map((t) => t.slug))("%s has all its du'a, letter by letter", (slug) => {
    const html = topicPage(slug);
    // `textOf` puts a space where a link ends, also before the comma after it.
    const flat = (s: string) => s.replace(/\s+/g, " ").replace(/ ,/g, ",").trim();
    const text = flat(textOf(html));
    const duas = duasForTopic(slug);
    expect(html.match(/class="doa-d"/g)).toHaveLength(duas.length);
    for (const d of duas) {
      for (const said of [d.arabic, d.transliteration ?? "", `“${d.translation_id}”`, sourceLine(d)])
        expect(text).toContain(flat(said));
      expect(html).toContain(`class="doa-d" id="${duaAnchor(d.entries[0])}"`);
      for (const e of d.entries) {
        expect(html.split(`id="${duaAnchor(e)}"`), duaAnchor(e)).toHaveLength(2);
        expect(html).toContain(`href="/id/kitab?q=${encodeURIComponent(e.citation)}"`);
      }
    }
  });

  it("has a prayer from two books once, with a link to each, and the place an old link leads to inside it", () => {
    const d = duasForTopic("rezeki").find((one) => sourceLine(one) === "Sahih Muslim 2696 dan Riyadhus Shalihin 1414")!;
    const [place, old] = anchorsOf(d);
    const all = topicPage("rezeki").split('<li class="doa-d" ').slice(1);
    const [one, ...more] = all.filter(
      (li) => li.includes("Riyad%20as-Salihin%201414") && li.includes("Sahih%20Muslim%202696"),
    );
    expect(more).toEqual([]);
    expect(one.startsWith(`id="${place}"><span id="${old}"></span>`)).toBe(true);
    const source = one.match(/<p class="sumber">([\s\S]*?)<\/p>/)![1];
    expect(textOf(source).trim()).toBe(sourceLine(d));
    expect(source.match(/<a [^>]*href="\/id\/kitab\?q=/g)).toHaveLength(2);
  });

  it("begins with the short ones, and puts above each the first words of its own meaning", () => {
    for (const { slug } of TOPICS) {
      const duas = duasForTopic(slug);
      const long = duas.map((d) => d.translation_id.length);
      if (slug !== "rezeki") expect(long, slug).toEqual([...long].sort((a, b) => a - b));
      const lines = [...topicPage(slug).matchAll(/<h2 class="untuk-d"[^>]*>(.*?)<\/h2>/g)].map((m) => textOf(m[1]));
      const heads = lines.map((line) => line.replace(/^\d+\. | …$/g, ""));
      duas.forEach((d, i) => expect(d.translation_id.replace(/\s+/g, " ").startsWith(heads[i]), lines[i]).toBe(true));
      // Only du'a whose whole meaning is the same, though not their Arabic, have one heading.
      const same = (list: string[]) => list.length - new Set(list).size;
      if (slug === "rezeki") expect(same(heads)).toBeLessThanOrEqual(same(duas.map((d) => d.translation_id)) + 1);
    }
  });

  it("opens Rezeki with a du'a that asks for it for oneself, and has those for others after them", () => {
    const meanings = duasForTopic("rezeki").map((d) => d.translation_id);
    const own = meanings.filter((m) => /berilah aku rezeki|cukupkanlah aku/i.test(m));
    expect(own.length).toBeGreaterThan(4);
    expect(meanings.slice(0, own.length)).toEqual(own);
    expect(meanings.at(-1)).not.toMatch(/berilah aku rezeki/);
  });

  it("has a button for every recording and one for all of them, and says that the voice is an AI's", () => {
    const html = topicPage("pagi-petang");
    const voices = [...html.matchAll(/data-suara="([^"]+)"/g)].map(([, v]) => v);
    expect(voices).toHaveLength(duasForTopic("pagi-petang").length - 1); // the three surahs have none
    expect(new Set(voices).size).toBe(voices.length);
    expect(html).toContain('id="dengar-semua"');
    expect(textOf(html)).toContain(words.voice_note);
    // a topic that shares a few du'a with another has their buttons, but no button for "all"
    for (const { slug } of TOPICS) {
      const page = topicPage(slug);
      const heard = page.match(/data-suara=/g)?.length ?? 0;
      expect(page.includes('id="dengar-semua"'), slug).toBe(heard > duasForTopic(slug).length / 2);
      expect(textOf(page).includes(words.voice_note), slug).toBe(heard > 0);
    }
  });

  it("leads to every other topic", () => {
    const html = topicPage("hutang");
    for (const t of TOPICS) if (t.slug !== "hutang") expect(html).toContain(`href="/id/doa/${t.slug}"`);
    expect(html).toContain('href="/id/doa/ampunan" class="utama-l"');
  });
});

describe("the search", () => {
  it("finds something for every example it types, and for those it proposes", () => {
    for (const example of [...words.examples.split("|"), "hutang", "anak", "perjalanan"])
      expect(find(wordsOf(example)).length, example).toBeGreaterThan(0);
  });

  it("doesn't mind capitals, apostrophes and Arabic vowel signs", () => {
    expect(find(wordsOf("HUTANG"))).toEqual(find(wordsOf("hutang")));
    const d = PUBLISHED[0];
    expect(find(wordsOf(plain(d.arabic))).map((f) => f.anchor)).toContain(duaAnchor(d.entries[0]));
    expect(find([])).toEqual([]);
    expect(wordsOf("a")).toEqual([]);
  });

  it("answers with the topic that was asked for, whichever way its word is written", () => {
    for (const [asked, topic] of [
      ["hutang", "hutang"],
      ["utang", "hutang"],
      ["tobat", "tobat"],
      ["taubat", "tobat"],
      ["rejeki", "rezeki"],
      ["sakit", "sakit-syifa"],
    ]) {
      const all = find(wordsOf(asked));
      expect(all[0].topic, asked).toBe(topic);
      expect(all.filter((f) => f.topic === topic).length, asked).toBeGreaterThanOrEqual(duasForTopic(topic).length);
    }
    const marked = PUBLISHED.find((d) => /\butang/i.test(d.translation_id))!;
    expect(
      excerpt(marked.translation_id, wordsOf("hutang")).some(([x, hit]) => hit && x.toLowerCase() === "utang"),
    ).toBe(true);
  });

  it("finds a prayer from two books once, by the words of either, with both sources", () => {
    const d = PUBLISHED.find(({ entries: [a, b] }) => b && a.translation_id !== b.translation_id)!;
    for (const e of d.entries) {
      const found = find(wordsOf(e.translation_id)).filter(({ text }) => text === d.translation_id);
      expect(found.map(({ source, anchor }) => [source, anchor])).toEqual([[sourceLine(d), duaAnchor(d.entries[0])]]);
    }
  });

  it("shows the words where they stand, and leaves the text as it is", () => {
    const [d] = find(wordsOf("hutang"));
    const pieces = excerpt(d.text, ["hutang"]);
    const shown = pieces
      .map(([x]) => x)
      .join("")
      .replace(/^… | …$/g, "");
    expect(d.text).toContain(shown);
    if (/hutang/i.test(d.text)) expect(pieces.some(([x, hit]) => hit && /hutang/i.test(x))).toBe(true);
  });
});
