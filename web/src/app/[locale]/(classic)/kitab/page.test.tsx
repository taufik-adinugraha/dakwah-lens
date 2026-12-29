import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../messages/id.json";
import type { KitabHit, KitabSearch } from "@/lib/kitab-retrieval";

const kitab = vi.hoisted(() => ({ searchKitabBrowse: vi.fn(), lookupReference: vi.fn(), getKitabCounts: vi.fn() }));
vi.mock("@/lib/kitab-retrieval", () => kitab);
vi.mock("@/auth", () => ({ auth: async () => null }));
vi.mock("@/app/[locale]/(classic)/saved/actions", () => ({ getSavedFlags: async () => ({}), toggleBookmark: async () => ({ saved: true }) }));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async ({ namespace }: { namespace: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: namespace as never }),
  };
});
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/kitab",
  useRouter: () => ({}),
  Link: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const { default: Page } = await import("./page");

async function draw(query: Record<string, string>) {
  const page = await Page({ params: Promise.resolve({ locale: "id" }), searchParams: Promise.resolve(query) });
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {page}
    </NextIntlClientProvider>,
  );
}
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/\s+/g, " ").replace(/ ,/g, ",");

const hit = (corpus: KitabHit["corpus"], citation: string, arabic: string, translation = "Artinya"): KitabHit => ({
  corpus,
  citation,
  arabic,
  translation,
  retrievalSource: "qdrant",
});
const answer = (hits: KitabHit[], state: KitabSearch["state"] = "ok"): KitabSearch => ({ hits, state });

beforeEach(() => {
  for (const f of Object.values(kitab)) f.mockReset();
  kitab.getKitabCounts.mockResolvedValue({ quran: 6236, bukhari: 7277 });
});

describe("the kitab page", () => {
  it("puts the answers right under the search box", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([hit("quran", "QS. Al-Baqara: 153", "نص", "Mohonlah pertolongan")]));
    const html = await draw({ q: "sabar" });
    expect(html).toContain("Mohonlah pertolongan");
    expect(html).not.toContain(id.Kitab.title);
    expect(html).not.toContain(id.Kitab.doa_card_title);
    expect(html).toMatch(/<details class/); // the 19 kitab, folded
    expect(html).toContain('name="kitab"'); // and still part of the form
  });

  it("keeps the introduction and the open choice of kitab without a query", async () => {
    const html = await draw({});
    expect(html).toContain(id.Kitab.title);
    expect(html).toContain(id.Kitab.doa_card_title);
    expect(html).toMatch(/<details open=""/);
    expect(words(html)).toContain("18/19 dipilih");
    expect(kitab.searchKitabBrowse).not.toHaveBeenCalled();
  });

  it("says the search is disturbed, never that there is nothing", async () => {
    kitab.searchKitabBrowse.mockResolvedValue(answer([], "broken"));
    const text = words(await draw({ q: "sabar" }));
    expect(text).toContain("Pencarian sedang terganggu, coba lagi sebentar.");
    expect(text).not.toMatch(/0 hasil|Belum ada bagian|tidak menemukan/);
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

  it("opens a passage by its number, whatever kitab and tab were chosen", async () => {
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
    expect(text).toContain('2 hasil untuk "Bulugh 988". Nomor Bulugh al-Maram di sini');
    expect(text).toContain("diambil dari catatan dalam teks Arab kitab itu sendiri");
  });
});
