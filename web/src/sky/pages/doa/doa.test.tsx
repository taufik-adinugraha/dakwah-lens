import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { DUAS, duaAnchor, duasForTopic, PUBLISHED, sourceName, TOPICS } from "@/lib/doa";
import { parseReference } from "@/lib/kitab-reference";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { DoaTopicView } from "../doa-topic/View";
import { excerpt, find, plain, wordsOf } from "./search";
import { halvesOfTopic, lanterns, needsOf } from "./topics";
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
        anchor: duaAnchor(d),
        needs: needsOf(d),
        arabic: d.arabic,
        latin: d.transliteration,
        meaning: d.translation_id,
        source: sourceName(d),
        citation: d.citation,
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
    const text = textOf(html);
    const duas = duasForTopic(slug);
    expect(html.match(/class="doa-d"/g)).toHaveLength(duas.length);
    for (const d of duas) {
      const flat = (s: string) => s.replace(/\s+/g, " ").trim();
      for (const said of [d.arabic, d.transliteration ?? "", `“${d.translation_id}”`, sourceName(d)])
        expect(text).toContain(flat(said));
      expect(html).toContain(`id="${duaAnchor(d)}"`);
      expect(html).toContain(`href="/id/kitab?q=${encodeURIComponent(d.citation)}"`);
    }
  });

  it("begins with the short ones, and says above each what it is for, from its own tags", () => {
    for (const { slug } of TOPICS) {
      const duas = duasForTopic(slug);
      const long = duas.map((d) => d.translation_id.length);
      if (slug !== "rezeki") expect(long, slug).toEqual([...long].sort((a, b) => a - b));
      const lines = [...topicPage(slug).matchAll(/<h2 class="untuk-d"[^>]*>(.*?)<\/h2>/g)].map((m) => textOf(m[1]));
      expect(lines).toEqual(duas.map((d, i) => `${i + 1}. ${needsOf(d)}`));
      for (const d of duas) expect(needsOf(d)).not.toBe("");
    }
    const seen = topicPage("rezeki").replace(/<span class="sr">.*?<\/span>/g, "");
    const heads = [...seen.matchAll(/<h2 class="untuk-d"[^>]*>(.*?)<\/h2>/g)].map((m) => textOf(m[1]).replace(/^\d+\. ?/, ""));
    heads.forEach((head, i) => expect(head === "" || head !== heads[i - 1], `${i + 1}. ${head}`).toBe(true));
    expect(needsOf({ tags: ["ampunan", "keteguhan-iman", "rezeki"] })).toBe("Ampunan, rezeki");
  });

  it("opens Rezeki with a du'a that asks for it for oneself, and has those for others after them", () => {
    const meanings = duasForTopic("rezeki").map((d) => d.translation_id);
    const own = meanings.filter((m) => /berilah aku rezeki|cukupkanlah aku/i.test(m));
    expect(own.length).toBeGreaterThan(5);
    expect(meanings.slice(0, own.length)).toEqual(own);
    expect(meanings.at(-1)).not.toMatch(/berilah aku rezeki/);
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
    expect(find(wordsOf(plain(d.arabic))).map((f) => f.anchor)).toContain(duaAnchor(d));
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
