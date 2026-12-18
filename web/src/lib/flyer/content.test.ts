/**
 * Regression tests for the flyer daleel renderer.
 *
 * Every fixture below is a VERBATIM `translation_id` pulled from
 * production `briefings.daleel_refs`. That matters: the two bugs these
 * tests pin were both invisible to hand-written samples, because the
 * shapes that break the renderer (a three-chain isnad, a markdown
 * heading on its own line) are shapes you do not think to invent.
 *
 * `pickDaleelTranslation` is the single chokepoint every flyer layout
 * calls — HeroHeadline, HeroAyat, SplitImage and QuoteCard all route
 * through it with NO budget argument, so the defaults (targetChars 560,
 * cutThreshold 600) are what production actually renders. The tests
 * call it the same way, with no options, for that reason.
 */

import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseInlineDua, pickDaleelTranslation } from "./content";

const pick = (translation_id: string) =>
  pickDaleelTranslation({ translation_id }, "id", {});

/** A chain-of-narrators formula. Must never reach a flyer card. */
const ISNAD =
  /telah\s+(?:menceritakan|mengabarkan|mengkhabarkan|memberitakan)\s+kepada|dengan\s+isnad\s+ini/i;

// ── Fixtures ──────────────────────────────────────────────────────

/** Three parallel chains joined by "(dalam riwayat lain)". The matn's
 *  opening quote sits at offset 454 — 174 chars past the 280-char
 *  window `stripNarratorIntro` inspects. This is the hadith from the
 *  operator's screenshot: the card rendered pure isnad. */
const MUSLIM_103A =
  "Telah menceritakan kepada kami Yahya bin Yahya, telah mengabarkan kepada kami Abu Mu'awiyah; " +
  "(dalam riwayat lain) dan telah menceritakan kepada kami Abu Bakr bin Abi Syaibah, telah " +
  "menceritakan kepada kami Abu Mu'awiyah dan Waki'; (dalam riwayat lain) dan telah menceritakan " +
  "kepada kami Ibnu Numair, telah menceritakan kepada kami ayahku—semuanya dari al-A'masy, dari " +
  "'Abdullah bin Murrah, dari Masruq, dari 'Abdullah, ia berkata: Rasulullah ﷺ bersabda, " +
  "“Bukan dari golongan kami, orang yang menampar pipi, merobek baju, atau menyeru dengan " +
  "seruan jahiliyyah.” Ini hadis Yahya. Adapun Ibnu Numair dan Abu Bakr, keduanya berkata, " +
  "“dan merobek, dan menyeru”—tanpa alif (yakni dengan wawu, bukan au).";

/** 386 chars — BELOW cutThreshold, so it fits the card and the length
 *  gate never fired. It still spent 246 of those chars on narrators. */
const MUSLIM_46 =
  "Telah menceritakan kepada kami Yahya bin Ayyub, Qutaibah bin Sa'id, dan 'Ali bin Hujr—semuanya " +
  "dari Isma'il bin Ja'far—Ibnu Ayyub berkata: telah menceritakan kepada kami Isma'il, ia berkata: " +
  "telah mengabarkan kepadaku al-'Ala', dari ayahnya, dari Abu Hurairah, bahwasanya Rasulullah ﷺ " +
  "bersabda, “Tidak akan masuk surga, orang yang tetangganya tidak aman dari kejahatannya " +
  "(bawa'iqihi).”";

/** A DIALOGUE hadith: question then answer, each its own quoted span.
 *  Quote-selection keeps only the first span, which drops the answer —
 *  the teaching. Guards the fix from being "simplified" back. */
const MUSLIM_42A =
  "Dan telah menceritakan kepadaku Sa'id bin Yahya bin Sa'id al-Umawi, ia berkata: telah " +
  "menceritakan kepadaku ayahku, telah menceritakan kepada kami Abu Burdah bin 'Abdillah bin Abi " +
  "Burdah bin Abi Musa, dari Abu Burdah, dari Abu Musa (al-Asy'ari), ia berkata: Aku berkata, " +
  "“Wahai Rasulullah, Islam manakah yang paling utama?” Beliau menjawab, “Yang " +
  "orang-orang Muslim selamat dari lidah dan tangannya.”";

/** Closes with a SUPPLEMENTARY riwayah. Anchoring on the last chain
 *  formula lands there, leaves 46 unusable chars, and the whole strip
 *  gives up — so the card printed the opening chain instead. */
const MUSLIM_1554C =
  "Telah menceritakan kepada kami Bisyr bin al-Hakam, Ibrahim bin Dinar, dan 'Abdul Jabbar bin " +
  "al-'Ala' — dan lafazh ini milik Bisyr — mereka berkata: telah menceritakan kepada kami " +
  "Sufyan bin 'Uyainah, dari Humaid al-A'raj, dari Sulaiman bin 'Atiq, dari Jabir, bahwa Nabi ﷺ " +
  "memerintahkan untuk meletakkan (membebaskan dari pembayaran) bencana-bencana (jawa'ih). Abu " +
  "Ishaq — sahabat Muslim — berkata: telah menceritakan kepada kami 'Abdurrahman bin Bisyr " +
  "dari Sufyan dengan ini.";

/** Transmission by 'ard ("aku membacakan kepada Malik") rather than the
 *  `telah menceritakan` formula — a second lead-in form after the first. */
const MUSLIM_1584A =
  "Telah menceritakan kepada kami Yahya bin Yahya, ia berkata: aku membacakan kepada Malik, dari " +
  "Nafi', dari Abu Sa'id al-Khudri, bahwa Rasulullah ﷺ bersabda: \"Janganlah kalian menjual " +
  "emas dengan emas kecuali sama beratnya — janganlah kalian melebihkan sebagian atas sebagian. " +
  "Janganlah kalian menjual perak dengan perak kecuali sama beratnya — janganlah kalian " +
  "melebihkan sebagian atas sebagian. Dan janganlah kalian menjual yang tidak ada (di tangan) " +
  "dengannya secara tunai.\"";

/** An ACT, not a saying — no quoted matn anywhere, so quote-selection
 *  cannot help and only the chain strip can. */
const MUSLIM_894B =
  "Dan telah menceritakan kepada kami Yahya bin Yahya, telah mengabarkan kepada kami Sufyan bin " +
  "'Uyainah, dari 'Abdullah bin Abi Bakr, dari 'Abbad bin Tamim, dari pamannya, ia berkata: Nabi " +
  "ﷺ keluar ke tempat shalat lalu beristisqa', menghadap kiblat, membalikkan selendangnya, dan " +
  "shalat dua rakaat.";

/** A classic-kitab section opening with a markdown heading on its OWN
 *  line, whose text is Arabic. `stripMd` drops the `###` marker but
 *  keeps the words; the sentence splitter breaks on the em-dash, so the
 *  heading became sentences[0], the next sentence blew the budget in one
 *  go, and the card rendered heading + ellipsis.
 *
 *  Read from disk rather than inlined, and NOT abridged. The bug needs
 *  the full 4,625 characters to reproduce: an excerpt falls under
 *  cutThreshold, takes a different branch, and passes against the very
 *  code it is meant to catch. (Learned the hard way — a 500-char
 *  excerpt of this exact text passed on the unfixed renderer.) */
const KITAB_ARABIC_HEADING = readFileSync(
  new URL("./__fixtures__/adab-alim-nau-8.txt", import.meta.url),
  "utf8",
);

/** The "Mengatakan La Adri" section of Adab al-'Alim. It TEACHES that
 *  admitting ignorance is part of knowledge, and illustrates it with an
 *  anecdote: Muhammad bin 'Abdul Hakam asked asy-Syafi'i a fiqh
 *  question about mut'ah, and asy-Syafi'i answered "Demi Allah, kami
 *  tidak tahu."
 *
 *  Classic kitab, no isnad. Quote-selection anchored on the anecdote's
 *  saying-verb, took the QUESTION as the "matn", and shipped a flyer
 *  whose daleel was a fiqh query about nikah mut'ah under a body about
 *  intellectual humility. 60 daleel rows across two weeks sat on this
 *  passage. Operator-reported 2026-09-08. */
const KITAB_LA_ADRI = readFileSync(
  new URL("./__fixtures__/adab-alim-la-adri.txt", import.meta.url),
  "utf8",
);

/** A long dialogue hadith: 'Umar asks who heard the Prophet on fitnah,
 *  and Hudzaifah's answer is the entire teaching. Quote-selection kept
 *  only "Siapa di antara kalian yang mendengar...?" */
const MUSLIM_144A = readFileSync(
  new URL("./__fixtures__/muslim-144a.txt", import.meta.url),
  "utf8",
);

const QURAN_2_188 =
  "Dan janganlah sebahagian kamu memakan harta sebahagian yang lain di antara kamu dengan jalan " +
  "yang bathil dan (janganlah) kamu membawa (urusan) harta itu kepada hakim, supaya kamu dapat " +
  "memakan sebahagian daripada harta benda orang lain itu dengan (jalan berbuat) dosa, padahal " +
  "kamu mengetahui.";

// ── The invariant ─────────────────────────────────────────────────

describe("no daleel ever renders its chain of narrators", () => {
  const all = {
    "Muslim 103a (three parallel chains)": MUSLIM_103A,
    "Muslim 46 (short, below cutThreshold)": MUSLIM_46,
    "Muslim 42a (dialogue)": MUSLIM_42A,
    "Muslim 1554c (trailing riwayah)": MUSLIM_1554C,
    "Muslim 1584a ('ard transmission)": MUSLIM_1584A,
    "Muslim 894b (an act, no quoted matn)": MUSLIM_894B,
  };

  for (const [name, text] of Object.entries(all)) {
    it(name, () => {
      expect(pick(text)).not.toMatch(ISNAD);
    });
  }
});

// ── Isnad → matn ──────────────────────────────────────────────────

describe("hadith render the teaching, not the chain", () => {
  it("Muslim 103a renders the matn the operator's flyer was missing", () => {
    expect(pick(MUSLIM_103A)).toContain(
      "Bukan dari golongan kami, orang yang menampar pipi",
    );
  });

  it("Muslim 103a does not name a narrator", () => {
    const out = pick(MUSLIM_103A);
    for (const narrator of ["Yahya bin Yahya", "Abu Mu'awiyah", "al-A'masy", "Masruq"]) {
      expect(out).not.toContain(narrator);
    }
  });

  it("a hadith BELOW cutThreshold still loses its chain", () => {
    // The length gate alone left 16 of these leaking in production.
    expect(MUSLIM_46.length).toBeLessThan(600);
    const out = pick(MUSLIM_46);
    expect(out).toContain("Tidak akan masuk surga");
    expect(out).not.toContain("Qutaibah");
  });

  it("keeps BOTH halves of a dialogue — question and answer", () => {
    const out = pick(MUSLIM_42A);
    expect(out).toContain("Islam manakah yang paling utama?");
    // The regression this pins: quote-selection kept only the question.
    expect(out).toContain("selamat dari lidah dan tangannya");
  });

  it("drops a supplementary riwayah tacked on at the end", () => {
    const out = pick(MUSLIM_1554C);
    expect(out).toContain("bencana-bencana (jawa'ih)");
    expect(out).not.toContain("'Abdurrahman bin Bisyr");
    // The sentence it was severed from keeps its full stop.
    expect(out.trimEnd().endsWith(".")).toBe(true);
  });

  it("handles 'ard transmission ('aku membacakan kepada Malik')", () => {
    const out = pick(MUSLIM_1584A);
    expect(out).toContain("Janganlah kalian menjual emas dengan emas");
    expect(out).not.toContain("membacakan kepada Malik");
    expect(out).not.toContain("Nafi'");
  });

  it("strips the chain from a reported ACT with no quoted matn", () => {
    const out = pick(MUSLIM_894B);
    expect(out).toContain("keluar ke tempat shalat lalu beristisqa'");
    expect(out).not.toContain("'Abbad bin Tamim");
  });

  it("does not open on a dangling subordinating conjunction", () => {
    // "bahwa"/"bahwasanya" subordinate to a chain clause that is gone.
    for (const text of [MUSLIM_46, MUSLIM_1554C, MUSLIM_894B]) {
      expect(pick(text)).not.toMatch(/^(?:bahwa|bahwasanya)\b/i);
    }
  });
});

// ── Leading markdown headings ─────────────────────────────────────

describe("classic-kitab sections that open with a heading", () => {
  it("renders the teaching, not the heading plus an ellipsis", () => {
    const out = pick(KITAB_ARABIC_HEADING);
    expect(out).toContain("Bergaul dengan manusia dengan akhlak yang mulia");
  });

  it("drops the heading text entirely", () => {
    // The citation line under the card already names bab and fasal.
    const out = pick(KITAB_ARABIC_HEADING);
    expect(out).not.toContain("Nau' Kedelapan");
    // Both halves — the Arabic is what actually rendered on the card.
    expect(out).not.toContain("\u0627\u0644\u0646\u064e\u0651\u0648\u0652\u0639\u064f");
  });

  it("is not a stub — a heading fragment then an ellipsis", () => {
    const out = pick(KITAB_ARABIC_HEADING);
    const words = out.replace(/…/g, "").trim().split(/\s+/).filter(Boolean);
    expect(words.length).toBeGreaterThan(8);
  });

  it("keeps a MID-TEXT heading — only the LEADING one is dropped", () => {
    // Deliberately asymmetric. A leading heading duplicates the
    // citation line under the card, so it goes. An interior one sits
    // between two real paragraphs and its text is the only thing
    // separating them, so it stays and flows inline. Narrowing
    // _LEADING_HEADINGS_RE's `^` anchor away would silently delete it.
    const mid =
      "Ketahuilah bahwa lisan adalah anggota tubuh yang paling kuat memengaruhi dirimu, dan " +
      "tidaklah manusia ditelungkupkan ke dalam neraka melainkan karena buah lisannya.\n\n" +
      "## Bagian Kedua\n\nDan adapun dusta, maka ia termasuk dosa yang paling buruk.";
    const out = pick(mid);
    expect(out).toContain("Ketahuilah bahwa lisan");
    expect(out).toContain("Bagian Kedua");
    expect(out).toContain("Dan adapun dusta");
    // The `##` marker itself never survives into the card.
    expect(out).not.toContain("#");
  });

  it("a text that is ONLY headings does not render empty", () => {
    expect(pick("## Fasal\n\n### Bab Kedua\n")).not.toBe("");
  });
});

// ── Corpora with no isnad must be untouched ───────────────────────

describe("non-hadith corpora are left alone", () => {
  it("a Qur'an ayat renders verbatim", () => {
    expect(pick(QURAN_2_188)).toBe(QURAN_2_188);
  });

  it("an ayat legitimately opening with 'Dan' keeps it", () => {
    // "Dan" renders و. It is the ayat, not a dangling conjunction.
    expect(pick(QURAN_2_188).startsWith("Dan janganlah")).toBe(true);
  });

  it("prose mentioning a narrator mid-text is not truncated there", () => {
    const report =
      "Salim bin 'Abdullah meriwayatkan dari ayahnya, ia berkata: Aku melihat orang-orang pada " +
      "masa Rasulullah ﷺ membeli bahan makanan secara borongan, lalu mereka dihukum karena " +
      "menjualnya kembali di tempat itu sebelum memindahkannya ke kediaman mereka.";
    expect(pick(report)).toContain("Aku melihat orang-orang");
  });
});

// ── Budget + degenerate input ─────────────────────────────────────

describe("budget and degenerate input", () => {
  it("returns '' for null, undefined and empty daleel", () => {
    expect(pickDaleelTranslation(null, "id", {})).toBe("");
    expect(pickDaleelTranslation(undefined, "id", {})).toBe("");
    expect(pickDaleelTranslation({ translation_id: "" }, "id", {})).toBe("");
  });

  it("never exceeds the flyer budget by more than the cut threshold", () => {
    for (const text of [MUSLIM_103A, MUSLIM_46, MUSLIM_1554C, KITAB_ARABIC_HEADING]) {
      expect(pick(text).length).toBeLessThanOrEqual(600);
    }
  });

  it("marks a real truncation with an ellipsis", () => {
    const long = `${"Perkara ini menuntut kesungguhan dari setiap muslim. ".repeat(30)}`;
    const out = pick(long);
    expect(out.length).toBeLessThanOrEqual(600);
    expect(out).toContain("…");
  });

  it("falls back to English when there is no Indonesian translation", () => {
    const out = pickDaleelTranslation(
      { translation_id: null, translation_en: "Whoever cheats is not one of us." },
      "id",
      {},
    );
    expect(out).toContain("Whoever cheats");
  });
});

// ── Matn extraction is a HADITH operation ─────────────────────────

describe("only hadith get reduced to a quoted span", () => {
  it("a classic-kitab anecdote is not mistaken for a matn", () => {
    // The regression shipped 2026-09-08: this rendered a fiqh question
    // about nikah mut'ah as the flyer's daleel.
    const out = pick(KITAB_LA_ADRI);
    expect(out).not.toContain("mut'ah");
    expect(out).not.toContain("asy-Syafi'i");
    expect(out).not.toMatch(/\?["\u201d\u2019]?\s*$/);
  });

  it("a kitab passage still renders its own prose", () => {
    const out = pick(KITAB_LA_ADRI);
    expect(out.length).toBeGreaterThan(100);
    expect(out).toContain("inshaf");
  });

  it("a long dialogue hadith is not reduced to the question", () => {
    const out = pick(MUSLIM_144A);
    expect(out).not.toMatch(/\?["\u201d\u2019]?\s*$/);
    expect(out).not.toMatch(ISNAD);
  });

  it("a saying-verb plus quote in NON-hadith prose is left alone", () => {
    // No isnad anywhere -> no reduction, whatever the punctuation.
    const prose =
      "Imam al-Ghazali berkata: \"Ketahuilah bahwa hati manusia adalah " +
      "medan pertempuran antara malaikat dan syaitan.\" Maka barangsiapa " +
      "membiarkan hatinya kosong, ia menyerahkan medan itu kepada " +
      "musuhnya. Dan barangsiapa menyibukkannya dengan dzikir, ia " +
      "menutup pintu bagi bisikan yang merusak niatnya.";
    const out = pick(prose);
    // The legacy narrator-intro strip may drop "Imam al-Ghazali berkata:"
    // — that is long-standing behaviour and not what this pins. What
    // matters is that the prose AFTER the closing quote survives: span
    // selection would have thrown it away.
    expect(out).toContain("Maka barangsiapa membiarkan hatinya kosong");
    expect(out).toContain("menutup pintu bagi bisikan");
  });
});

/**
 * parseInlineDua — slots 5 and 6 render the du'a the author wrote inline,
 * NOT the pool entry. `composeFlyer` calls this first and only falls back
 * to the ADHKAR pool when it returns null. That fallback is silent, so a
 * parse miss doesn't error — it just swaps a short recitable du'a for the
 * full isnad-bearing hadith and the flyer still looks plausible.
 *
 * 2026-09-10: the Patologi Sosial Digital briefing hit exactly that. Its
 * slot 6 Indonesian line lacked quotation marks, so the card rendered 466
 * chars of Sahih al-Bukhari 6368 instead of the intended 110.
 */
describe("parseInlineDua", () => {
  const ARABIC =
    "اللَّهُمَّ " +
    "إِنِّي أَعُوذُ " +
    "بِكَ مِنَ الْكَسَلِ";
  const ID =
    "Ya Allah, aku berlindung kepada-Mu dari kemalasan dan usia tua yang pikun.";

  const block = (bodyLines: string) => ({
    headline: "Berlindung dari Malas dan Utang",
    daleelCitation: "Sahih al-Bukhari 6368",
    body: "",
    rawBody: bodyLines,
  });

  it("parses the quoted house shape", () => {
    const out = parseInlineDua(
      block(`Pembuka.\n\n${ARABIC}\n\n"${ID}"\n\n(HR. Bukhari)\n\nPenutup.`),
    );
    expect(out?.translation_id).toBe(ID);
    expect(out?.arabic).toContain("اللَّهُمَّ");
  });

  it("parses the same shape when the Indonesian is NOT quoted", () => {
    // The regression. Before the fallback this returned null.
    const out = parseInlineDua(
      block(`Pembuka.\n\n${ARABIC}\n\n${ID}\n\n(HR. Bukhari)\n\nPenutup.`),
    );
    expect(out?.translation_id).toBe(ID);
  });

  it("does NOT treat ordinary body prose as a translation", () => {
    // Arabic followed by prose with no citation line: the sandwich is
    // absent, so falling back to the pool is the safer outcome.
    const out = parseInlineDua(
      block(
        `Pembuka.\n\n${ARABIC}\n\nKalimat ini hanyalah penutup paragraf ` +
          `biasa yang tidak pernah dimaksudkan sebagai terjemahan doa.`,
      ),
    );
    expect(out).toBeNull();
  });

  it("stops at the next marker instead of reaching past it", () => {
    const out = parseInlineDua(
      block(`${ARABIC}\n\n**Headline:** sesuatu\n\n(HR. Bukhari)`),
    );
    expect(out).toBeNull();
  });

  it("keeps a du'a whole when its phrases are joined by LATIN commas", () => {
    // Bulugh al-Maram's stored shape. Before the fix the run split at each
    // " , " and only the longest phrase reached the card.
    const bulugh =
      "سُبْحَانَ اَللَّهِ , وَالْحَمْدُ لِلَّهِ , وَلَا إِلَهَ إِلَّا اَللَّهُ";
    const out = parseInlineDua(
      block(`Pembuka.\n\n${bulugh}\n\n"${ID}"\n\n(Bulugh al-Maram 347)`),
    );
    expect(out?.arabic).toContain("سُبْحَانَ");
    expect(out?.arabic).toContain("وَالْحَمْدُ لِلَّهِ");
    expect(out?.arabic).toContain("إِلَّا اَللَّهُ");
  });

  it("still returns null when there is no Arabic at all", () => {
    expect(parseInlineDua(block(`"${ID}"\n\n(HR. Bukhari)`))).toBeNull();
  });
});

describe("stripNarratorIntro — word-initial transliterated ayn (2026-09-17)", () => {
  // The 2026-06-11 fix required whitespace before the quote so an apostrophe
  // INSIDE a word (Qur'an) could not be read as an opening quote. Necessary
  // but NOT sufficient: a transliterated ayn/hamza at the START of a word does
  // have whitespace before it. Sahih Muslim 2675a shipped that shape and the
  // card opened "'azza wa jalla berfirman): …" — sliced mid-transliteration on
  // a public 1080x1080 share image.
  //
  // These use the REAL pool translation. Short synthetic strings never reach
  // the strip path (it only runs once the text approaches targetChars=560), so
  // a short fixture passes vacuously whatever the regex does.
  const pick = (t: string) => pickDaleelTranslation({ translation_id: t }, "id", {});
  const M2675A = "Abu Hurairah berkata: Rasulullah ﷺ bersabda (Allah 'azza wa jalla berfirman): **\"Aku di sisi sangkaan hamba-Ku terhadap-Ku. Aku bersamanya ketika ia mengingat-Ku. Jika ia mengingat-Ku di dalam dirinya, Aku mengingatnya di dalam diri-Ku. Jika ia mengingat-Ku di kerumunan, Aku mengingatnya di kerumunan yang lebih baik darinya. Jika ia mendekat kepada-Ku sejengkal, Aku mendekat kepadanya sehasta. Jika ia mendekat kepada-Ku sehasta, Aku mendekat kepadanya sedepa. Jika ia mendatangi-Ku berjalan, Aku mendatanginya dengan berlari kecil.\"**";

  it("does not slice at the word-initial 'ayn", () => {
    const out = pick(M2675A);
    expect(out).not.toBe("");
    expect(out).not.toMatch(/^'?azza/);
    expect(out).not.toContain("berfirman)");
  });

  it("slices at the real opening double quote instead", () => {
    expect(pick(M2675A)).toMatch(/^Aku di sisi sangkaan hamba-Ku/);
  });

  it("keeps a Qur'anic 'Katakanlah:' — it is revelation, not a narrator (2026-10-08)", () => {
    // QS. Aal-i-Imraan 31, the real Kemenag pool translation. Stripping
    // "Katakanlah:" left "ikutilah aku" with no speaker plus a stray quote.
    const q331 =
      'Katakanlah: "Jika kamu (benar-benar) mencintai Allah, ikutilah aku, niscaya Allah mengasihi dan mengampuni dosa-dosamu". Allah Maha Pengampun lagi Maha Penyayang.';
    expect(pick(q331)).toBe(q331);
    const ikhlas =
      'Katakanlah: "Dialah Allah, Yang Maha Esa. Allah adalah Tuhan yang bergantung kepada-Nya segala sesuatu. Dia tiada beranak dan tidak pula diperanakkan, dan tidak ada seorangpun yang setara dengan Dia."';
    expect(pick(ikhlas)).toMatch(/^Katakanlah: "Dialah Allah/);
    const waQul = 'Dan katakanlah: "Ya Tuhanku, berilah ampun dan berilah rahmat, dan Engkau adalah Pemberi rahmat Yang Paling baik."';
    expect(pick(waQul)).toMatch(/^Dan katakanlah:/);
  });

  it("never strips a Qur'an verse, whose colons and quotes are the verse's own speech (2026-12-18)", () => {
    const pickQ = (t: string) => pickDaleelTranslation({ translation_id: t, corpus: "quran" }, "id", {});
    const q5811 =
      'Hai orang-orang beriman apabila dikatakan kepadamu: "Berlapang-lapanglah dalam majlis", maka lapangkanlah niscaya Allah akan memberi kelapangan untukmu. Dan apabila dikatakan: "Berdirilah kamu", maka berdirilah, niscaya Allah akan meninggikan orang-orang yang beriman di antaramu dan orang-orang yang diberi ilmu pengetahuan beberapa derajat. Dan Allah Maha Mengetahui apa yang kamu kerjakan.';
    expect(pickQ(q5811)).toBe(q5811);
    const q4215 =
      'Maka karena itu serulah (mereka kepada agama ini) dan tetaplah sebagaimana diperintahkan kepadamu dan janganlah mengikuti hawa nafsu mereka dan katakanlah: "Aku beriman kepada semua Kitab yang diturunkan Allah dan aku diperintahkan supaya berlaku adil di antara kamu. Allah-lah Tuhan kami dan Tuhan kamu. Bagi kami amal-amal kami dan bagi kamu amal-amal kamu. Tidak ada pertengkaran antara kami dan kamu, Allah mengumpulkan antara kita dan kepada-Nya-lah kembali (kita)".';
    expect(pickQ(q4215)).toMatch(/^Maka karena itu serulah/);
    // The same text without a corpus keeps the old hadith-oriented strip.
    expect(pick(q5811)).toMatch(/^Berlapang-lapanglah/);
  });

  it("still strips a hadith narrator intro that is NOT a qul command", () => {
    const h =
      'Abu Hurairah meriwayatkan: Rasulullah ﷺ bersabda: "Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia berkata baik atau diam. Barangsiapa beriman kepada Allah dan hari akhir, hendaklah ia memuliakan tetangganya."';
    expect(pick(h)).toMatch(/^Barangsiapa beriman/);
  });

  it("keeps the 2026-06-11 Qur'an behaviour on a full-length entry", () => {
    const s =
      "Beliau membaca Al-Qur'an berikut: \"Sesungguhnya Kami telah menurunkannya pada malam kemuliaan. " +
      "Dan tahukah kamu apakah malam kemuliaan itu? Malam kemuliaan itu lebih baik daripada seribu bulan. " +
      "Pada malam itu turun malaikat-malaikat dan Jibril dengan izin Tuhannya untuk mengatur segala urusan. " +
      "Malam itu penuh kesejahteraan sampai terbit fajar, dan seterusnya sampai cukup panjang untuk diuji.\"";
    const out = pick(s);
    expect(out).not.toMatch(/^an berikut/);
    expect(out).toMatch(/^Sesungguhnya Kami telah menurunkannya/);
  });
});
