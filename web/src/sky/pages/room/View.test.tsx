import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { extractMahasiswaContent } from "@/lib/flyer/content";
import { closeTanwin } from "@/sky/arabic";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { lensName, lensQuestion } from "./lenses";
import { RoomView, type RoomProps } from "./View";

vi.mock("@/app/[locale]/(classic)/admin/system/actions", () => ({ deleteComment: async () => {} }));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));

const words = messages.Discussion;
const fixture = (name: string): RoomProps =>
  JSON.parse(readFileSync(path.resolve(__dirname, `../../../../scripts/sky-preview/fixtures/${name}.json`), "utf8"))
    .props;
const page = (name: string, more: Partial<RoomProps> = {}) => renderSky(<RoomView {...fixture(name)} {...more} />);

/** Letters and figures only: how a text is set is another matter. */
const bare = (text: string) => closeTanwin(text).replace(/[^\p{L}\p{N}\p{M}]+/gu, "");
/** Markdown without its signs. */
const said = (markdown: string) => bare(markdown.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*\d+\.\s/gm, ""));

describe("the room of one question", () => {
  it("has the whole article and every objection with its answer, word for word", () => {
    for (const name of ["room", "room.comments", "room.muted"]) {
      const { article, qa } = fixture(name);
      const html = bare(textOf(page(name)));
      let from = html.indexOf(said(article.replace(/^#+[^\n]*\n+/, "")).slice(0, 200));
      expect(from, name).toBeGreaterThan(0);
      for (const text of [article.replace(/^#+[^\n]*\n+/, ""), ...qa.flatMap((q) => [q.question, q.answer])]) {
        const at = html.indexOf(said(text), from);
        expect(at, `${name}: ${text.slice(0, 60)}`).toBeGreaterThanOrEqual(from);
        from = at + said(text).length;
      }
    }
  });

  it("gives each lens a button on the first screen and a place in the contents", () => {
    const html = page("room");
    const shelf = [...html.matchAll(/<button type="button" data-t="([^"]+)"/g)];
    expect(shelf).toHaveLength(4);
    for (let i = 1; i <= 4; i += 1) {
      expect(html).toContain(`href="#lensa${i}"`);
      expect(html).toMatch(new RegExp(`<p id="lensa${i}" class="par-l"><b class="rona">Lensa `));
    }
  });

  it("opens without lenses, without an article, and without a question", () => {
    const { article } = fixture("room");
    const without = page("room", { article: article.replace(/Lensa (pertama|kedua|ketiga|keempat)/g, "Sudut") });
    expect(without).not.toContain("rak-l");
    expect(without).toContain('id="ke-lensa" href="#h-art"');
    const empty = page("room.empty");
    expect(textOf(empty)).toContain(messages.Room.no_question);
    expect(empty).toContain('id="tulis"');
    expect(empty).not.toContain('id="poster"');
  });

  it("shows comments, replies, pins and edits without a script, and says when nobody has written", () => {
    const { discussion } = fixture("room.comments");
    const text = textOf(page("room.comments"));
    for (const c of discussion.items) for (const x of [c, ...(c.replies ?? [])]) expect(text).toContain(x.body);
    expect(text).toContain(words.pinned);
    expect(text).toContain(words.edit_label);
    expect(text).toContain(words.load_more);
    // The server counted three replies that didn't come along.
    expect(text).toContain(words.replies_show.replace("{count}", "3"));
    expect(text).not.toContain(words.empty);
    expect(textOf(page("room"))).toContain(words.empty);
  });

  it("offers deleting only to an admin, and no writing in a closed room", () => {
    const { discussion } = fixture("room.comments");
    expect(page("room.comments", { discussion: { ...discussion, moderator: true } })).toContain('data-k="hapus"');
    expect(page("room.comments")).not.toContain('data-k="hapus"');
    const closed = page("room.muted");
    expect(textOf(closed)).toContain(words.muted_note);
    expect(textOf(closed)).toContain(words.heading_closed);
    expect(textOf(closed)).not.toContain(words.heading);
    // The button at the top asks nobody to take part, and isn't there when there is nothing to read.
    expect(textOf(closed)).toContain(messages.Room.read_talk);
    expect(textOf(closed)).not.toContain(messages.Room.join);
    const silent = page("room.muted", { discussion: { ...fixture("room.muted").discussion, items: [] } });
    expect(textOf(silent)).not.toContain(messages.Room.read_talk);
    expect(textOf(silent)).not.toContain(messages.Room.join);
    expect(closed).not.toContain('id="tulis"');
    expect(closed).not.toContain('data-k="balas"');
  });

  it("prints the question and the article, nothing to press", () => {
    const paper = page("room", { paper: true });
    expect(paper).toContain("dakwah-lens.id");
    expect(paper).not.toMatch(/id="(?:tulis|poster|lain-r)"/);
  });
});

describe("what a lens is called and asks", () => {
  it("shortens its name and takes the question it ends with", () => {
    const text =
      "Lensa kedua — sosiologi pertemuan. Pertemuan bisa memperburuk keadaan. Lalu bagaimana memastikan pertemuan melahirkan kepercayaan?";
    expect(lensName(text)).toBe("Sosiologi pertemuan");
    expect(lensQuestion(text)).toBe("Bagaimana memastikan pertemuan melahirkan kepercayaan?");
  });
});

/** More of them, as for the reader: READING_TEXTS=~/some/folder npx vitest run src/sky/pages/room */
const folder = process.env.READING_TEXTS;
describe.runIf(folder && existsSync(folder))("every article below READING_TEXTS", () => {
  const files = folder
    ? readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".md"))
    : [];
  it.each(files)("%s", (file) => {
    const { question, article, qa } = extractMahasiswaContent(readFileSync(path.join(folder!, file), "utf8"));
    if (!question && !article) return;
    const html = page("room", { question, article, qa });
    const all = bare(textOf(html));
    for (const text of [question, article.replace(/^#+[^\n]*\n+/, ""), ...qa.flatMap((q) => [q.question, q.answer])])
      expect(all.includes(said(text)), text.slice(0, 80)).toBe(true);
    expect(html.match(/<h1/g)).toHaveLength(1);
  });
});
