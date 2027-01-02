import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../messages/id.json";
import type { KitabHit, KitabSearch } from "@/lib/kitab-retrieval";

const kitab = vi.hoisted(() => ({ searchKitabBrowse: vi.fn(), lookupReference: vi.fn(), getPassage: vi.fn(), getKitabCounts: vi.fn() }));
const session = vi.hoisted(() => ({ user: null as { id: string } | null, saved: {} as Record<string, boolean> }));
vi.mock("@/lib/kitab-retrieval", () => kitab);
const limit = vi.hoisted(() => ({ maySearchKitab: vi.fn() }));
vi.mock("@/lib/kitab-search-limit", () => limit);
vi.mock("@/auth", () => ({ auth: async () => (session.user ? { user: session.user } : null) }));
vi.mock("@/app/[locale]/(sky)/saved/actions", () => ({ getSavedFlags: async () => session.saved, savePassage: async () => ({ saved: true }) }));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async ({ namespace }: { namespace: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: namespace as never }),
  };
});

const { default: Page, generateMetadata } = await import("./page");

const given = (query: Record<string, string>) => ({ params: Promise.resolve({ locale: "id" }), searchParams: Promise.resolve(query) });
async function draw(query: Record<string, string>) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {await Page(given(query))}
    </NextIntlClientProvider>,
  );
}
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").replace(/ ,/g, ",");

let n = 0;
const hit = (corpus: KitabHit["corpus"], citation: string, arabic: string, translation = "Artinya"): KitabHit => ({
  corpus,
  id: ++n,
  citation,
  arabic,
  translation,
  retrievalSource: "qdrant",
});
const answer = (hits: KitabHit[], state: KitabSearch["state"] = "ok"): KitabSearch => ({ hits, state });

beforeEach(() => {
  for (const f of Object.values(kitab)) f.mockReset();
  kitab.getKitabCounts.mockResolvedValue({ quran: 6236, bukhari: 7277, umm: 0 });
  limit.maySearchKitab.mockReset().mockResolvedValue(true);
  session.user = null;
  session.saved = {};
});

describe("the kitab page", () => {
  it("is a book to write in without a question: nineteen boxes that belong to the form, and no search", async () => {
    const html = await draw({});
    expect(words(html)).toContain("Cari di 19 kitab");
    expect(html.match(/<input type="checkbox"[^>]*name="kitab"[^>]*>/g)).toHaveLength(19);
    expect(html.match(/<input type="checkbox"[^>]* checked=""/g)).toHaveLength(19);
    expect(html).toContain("Al-Qur&#x27;an Al-Karim, 6.236 ayat, bahasa Indonesia");
    expect(words(html)).toContain("Buka Pustaka Doa");
    expect(kitab.searchKitabBrowse).not.toHaveBeenCalled();
  });

  it("says nothing about the size of a kitab it could not ask", async () => {
    kitab.getKitabCounts.mockResolvedValue({ quran: null, bukhari: 1 });
    const html = await draw({});
    expect(html).toContain('aria-label="Al-Qur&#x27;an Al-Karim, bahasa Indonesia"');
    expect(html).not.toContain("null");
  });

  it("asks nobody when there are too many searches, and says so; a passage by its number stays open", async () => {
    limit.maySearchKitab.mockResolvedValue(false);
    expect(words(await draw({ q: "sabar" }))).toContain("Pencarian sedang terganggu, coba lagi sebentar.");
    expect(kitab.searchKitabBrowse).not.toHaveBeenCalled();
    kitab.lookupReference.mockResolvedValue(answer([hit("quran", "QS. Al-Baqara: 153", "نص", "Mohonlah pertolongan")]));
    expect(words(await draw({ q: "QS 2:153" }))).toContain("Mohonlah pertolongan");
  });

  it("shows the answers with kitab, Arabic and meaning", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([hit("quran", "QS. Al-Baqara: 153", "نص", "Mohonlah pertolongan")]));
    const html = await draw({ q: "sabar", kitab: "quran,bukhari" });
    expect(kitab.searchKitabBrowse).toHaveBeenCalledWith("sabar", { corpora: ["quran", "bukhari"], locale: "id" });
    expect(words(html)).toContain("1 hasil untuk “sabar”");
    expect(words(html)).toContain("Mohonlah pertolongan");
    expect(html).toContain('<input type="hidden" name="kitab" value="quran,bukhari"/>');
    expect(html).toContain('href="#hasil-1"');
  });

  it("says the search is disturbed, never that there is nothing", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([], "broken"));
    const html = await draw({ q: "sabar" });
    expect(words(html)).toContain("Pencarian sedang terganggu, coba lagi sebentar.");
    expect(words(html)).not.toMatch(/0 hasil|Belum ada bagian|tidak menemukan/);
    expect(html).toContain('href="/id/kitab?q=sabar"');
  });

  it("says so when only a part of the kitab could be searched", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([hit("quran", "QS. Al-Baqara: 153", "نص")], "partial"));
    expect(words(await draw({ q: "sabar" }))).toContain("hasil ini mungkin belum lengkap");
  });

  it("still says it plainly when a search that worked found nothing", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([]));
    const text = words(await draw({ q: "xyz" }));
    expect(text).toContain("Belum ada bagian kitab yang cocok.");
    expect(text).not.toContain("terganggu");
  });

  it("opens a passage by its number, whatever kitab were chosen", async () => {
    kitab.lookupReference.mockResolvedValue(answer([hit("bukhari", "Sahih al-Bukhari 1469", "نص", "Tangan di atas")]));
    const text = words(await draw({ q: "Bukhari 1469", kitab: "quran", tab: "quran" }));
    expect(kitab.lookupReference).toHaveBeenCalledWith({ corpus: "bukhari", number: 1469 }, "id");
    expect(kitab.searchKitabBrowse).not.toHaveBeenCalled();
    expect(text).toContain("Tangan di atas");
  });

  it("says that a number is not in the library, instead of showing something near it", async () => {
    kitab.lookupReference.mockResolvedValue(answer([]));
    expect(words(await draw({ q: "Bukhari 99999" }))).toContain("Kami tidak menemukan Bukhari 99999 di pustaka kami.");
  });

  it("says beside the number that a hadith of Bulugh is graded weak, and where that comes from", async () => {
    kitab.lookupReference.mockResolvedValue(
      answer([
        hit("bulugh", "Bulugh al-Maram 988", "{ كُلُّ قَرْضٍ } وَإِسْنَادُهُ سَاقِطٌ 1 .1 - ضعيف جدا، وقد أفصح الحافظ"),
        hit("bulugh", "Bulugh al-Maram 57", "{ لَا وُضُوءَ } بِإِسْنَادٍ ضَعِيفٍ 1 .1 - حسن بشواهده . رواه أحمد"),
      ]),
    );
    const text = words(await draw({ q: "Bulugh 988" }));
    expect(text).toContain("Bulugh al-Maram 988, dinilai sangat lemah");
    expect(text).not.toMatch(/Maram 57\s*, dinilai/);
    expect(text).toContain("Nomor Bulugh al-Maram di sini");
    expect(text.match(/diambil dari catatan dalam teks Arab kitab itu sendiri/g)).toHaveLength(1);
  });

  it("opens one passage whole, without a search, and leads back to the answers it came from", async () => {
    kitab.getPassage.mockResolvedValue(answer([hit("umm", "Al-Umm — باب", "نص ".repeat(2000), "")]));
    const html = await draw({ buka: "umm-9", q: "jual beli" });
    expect(kitab.getPassage).toHaveBeenCalledWith("umm-9", "id");
    expect(kitab.searchKitabBrowse).not.toHaveBeenCalled();
    expect(html.match(/نص/g)!.length).toBe(2000);
    expect(html).toContain('href="/id/kitab?q=jual+beli"');
  });

  it("brings somebody who has to sign in first back to the same search", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([hit("quran", "QS. Al-Baqara: 153", "نص")]));
    const html = await draw({ q: "sabar & syukur", kitab: "quran" });
    const href = /href="([^"]*callbackUrl=[^"]*)"/.exec(html)![1].replaceAll("&amp;", "&");
    expect(new URL(href, "https://x.id").searchParams.get("callbackUrl")).toBe("/id/kitab?q=sabar+%26+syukur&kitab=quran");
  });

  it("lets a signed-in reader save, and marks what is saved already", async () => {
    session.user = { id: "1" };
    session.saved = { "quran:QS. Al-Baqara: 153": true };
    kitab.searchKitabBrowse.mockResolvedValue(answer([hit("quran", "QS. Al-Baqara: 153", "نص"), hit("quran", "QS. Al-Baqara: 154", "نص")]));
    const html = await draw({ q: "sabar" });
    expect([...html.matchAll(/aria-pressed="(\w+)"/g)].map((m) => m[1])).toEqual(["true", "false"]);
    expect(html).not.toContain("callbackUrl");
  });

  it("names the search in the tab, the page in everything else", async () => {
    expect((await generateMetadata(given({ q: "sabar" }))).title).toBe("“sabar” · Pustaka Kitab");
    const plain = await generateMetadata(given({}));
    expect(plain.title).toBe(id.Kitab.meta_title);
    expect((await generateMetadata(given({ q: "sabar" }))).alternates).toEqual(plain.alternates);
  });
});
