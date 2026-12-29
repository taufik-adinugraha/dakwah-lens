/**
 * Unified semantic retrieval across the kitab corpus.
 *
 * Queries Qdrant collections in parallel — `quran`, `hadith`,
 * `tafsir_ibn_kathir` — embeds the query once via OpenAI, merges hits by
 * cosine score, returns the top-K.
 *
 * Architecture
 * ------------
 *  - One OpenAI embed of the topic per call (regardless of how many
 *    corpora we query), so multi-corpus search costs the same in embedding
 *    $ as single-corpus.
 *  - A collection that does not exist yet is skipped — the merged result is
 *    the union of whatever IS embedded.
 *  - A visitor's search never throws, but it says when it could not look
 *    (`KitabSearch.state`): without an OpenAI key or with Qdrant down the page
 *    must not claim that a passage does not exist.
 */

import { QdrantClient } from "@qdrant/js-client-rest";
import OpenAI from "openai";

import type { KitabReference } from "@/lib/kitab-reference";
import { recordUsage } from "@/lib/usage-log";
import {
  CLAUDE_SMALL_MODEL,
  callClaude,
  claudeConfigured,
} from "@/lib/claude";

export type KitabCorpus =
  | "quran"
  | "bukhari"
  | "muslim"
  | "riyad"
  | "bulugh"
  | "tafsir"
  | "bidayat"
  | "umm"
  | "bn"
  | "nashaih"
  | "fs"
  | "fmuin"
  | "fqarib"
  | "adab"
  | "aqidah"
  | "ts3"
  | "syamail"
  | "sirah"
  | "hs";

/**
 * Per-corpus cosine-similarity floors for the public `/kitab` browse
 * search. Derived from a 2026-06-13 probe of 10 diverse dakwah queries
 * (sabar, judi online, riba/pinjol, KDRT, depresi, akhlak rasulullah,
 * adab guru, sirah masa kecil, aqidah dasar, fiqh shalat) embedded with
 * `text-embedding-3-large` and run against the live prod Qdrant
 * collections (see `/tmp/kitab-threshold-probe-out.jsonl`). Floors are
 * deliberately permissive on weak (AR-only, smaller-corpus) kitabs to
 * avoid silently nuking legit-but-low matches when the user's query is
 * the only signal the corpus has.
 *
 * Tiers observed in the probe (median rank-1 / rank-5 cosine):
 *
 *   STRONG >= 0.40 floor
 *     quran            rank-1 ~0.58, rank-5 ~0.50 — bilingual AR+ID+EN
 *                      embeds cleanly, so we can afford a high floor
 *                      without losing legitimate hits.
 *
 *   MID >= 0.30 floor
 *     muslim           rank-1 ~0.45, rank-5 ~0.35 — bilingual AR+ID+EN
 *     tafsir           rank-1 ~0.42, rank-5 ~0.34 — EN commentary chunks
 *     bulugh           rank-1 ~0.40, rank-5 ~0.33 — AR+EN hadith
 *     bukhari          rank-1 ~0.39, rank-5 ~0.32 — AR+EN hadith
 *     riyad            rank-1 ~0.38, rank-5 ~0.32 — AR+EN hadith
 *
 *   LOWER >= 0.26 floor — AR-only kitabs whose entire score distribution
 *   sits ~0.10 below the bilingual corpora because the query is being
 *   matched against pure Arabic text.
 *     fs, umm, bn, fqarib, nashaih, adab, hs, bidayat, fmuin,
 *     aqidah, sirah, syamail, ts3
 *                      rank-1 ~0.28-0.32, rank-5 ~0.22-0.26
 *
 * Tightened 2026-06-13 (LOWER 0.22 → 0.26) after the same verification
 * probe showed AR-only corpora over-retrieving at the original 0.22
 * floor — many rank-3..5 hits scored in the 0.22-0.25 band but read as
 * tangentially related (surface-keyword matches, not thematic). Lifting
 * the floor by ~0.04 trims the long tail without touching the
 * legitimately strong matches in the 0.26-0.32 band where rank-1/2 hits
 * sit. The over-fetch (limit=10) still leaves headroom for the filter.
 *
 * The /kitab page surfaces a "limited matches" banner when the OVERALL
 * top score across all returned hits falls below ~0.35 — that catches
 * the case where every corpus is barely-clearing its own floor and the
 * user should reformulate the query.
 */
const KITAB_THRESHOLDS: Record<KitabCorpus, number> = {
  // STRONG floor — bilingual, well-curated
  quran: 0.4,
  // MID floor — bilingual or EN with strong semantic match
  muslim: 0.3,
  tafsir: 0.3,
  bulugh: 0.3,
  bukhari: 0.3,
  riyad: 0.3,
  // LOWER floor — AR-only corpora
  fs: 0.26,
  umm: 0.26,
  bn: 0.26,
  fqarib: 0.26,
  nashaih: 0.26,
  adab: 0.26,
  hs: 0.26,
  bidayat: 0.26,
  fmuin: 0.26,
  aqidah: 0.26,
  sirah: 0.26,
  syamail: 0.26,
  ts3: 0.26,
};

/**
 * Per-corpus top-K cap for `searchKitabBrowse`. After applying the
 * per-corpus threshold floor, each corpus contributes at most this many
 * hits to the merged result list. Combined with the threshold filter,
 * this is the cap on result size.
 *
 * Tiers mirror KITAB_THRESHOLDS — caps are smaller where the score
 * distribution is weaker, so a noisy AR-only kitab can't dominate the
 * merged result list with rank-3..5 entries that barely clear its floor.
 *
 *   STRONG  quran                                            → 5
 *   MID     muslim, tafsir, bulugh, bukhari, riyad           → 5
 *   LOWER   fs, umm, bn, fqarib, nashaih, adab, hs, bidayat,
 *           fmuin, aqidah, sirah, syamail, ts3               → 3
 *
 * Combined with the higher 0.26 LOWER floor, this caps the long tail
 * from AR-only corpora at 3 hits each while still letting the
 * bilingual-strong kitabs return their full top-5.
 */
const KITAB_TOP_K: Record<KitabCorpus, number> = {
  // STRONG cap — bilingual, well-curated
  quran: 5,
  // MID cap — bilingual or EN with strong semantic match
  muslim: 5,
  tafsir: 5,
  bulugh: 5,
  bukhari: 5,
  riyad: 5,
  // LOWER cap — AR-only corpora, tighter to suppress weak long-tail hits
  fs: 3,
  umm: 3,
  bn: 3,
  fqarib: 3,
  nashaih: 3,
  adab: 3,
  hs: 3,
  bidayat: 3,
  fmuin: 3,
  aqidah: 3,
  sirah: 3,
  syamail: 3,
  ts3: 3,
};

const COLLECTION_NAMES: Record<KitabCorpus, string> = {
  quran: "quran",
  bukhari: "bukhari",
  muslim: "muslim",
  riyad: "riyad_as_salihin",
  bulugh: "bulugh_al_maram",
  tafsir: "tafsir_ibn_kathir",
  bidayat: "bidayat_al_hidayah",
  umm: "al_umm",
  bn: "al_bidayah_wan_nihayah",
  nashaih: "nashaihul_ibad",
  fs: "fiqh_as_sunnah",
  fmuin: "fath_al_muin",
  fqarib: "fath_al_qarib",
  adab: "adab_alim_mutaallim",
  aqidah: "aqidah_awam",
  ts3: "thalathat_al_usul",
  syamail: "syamail_muhammadiyyah",
  sirah: "sirah_ibn_hisham",
  hs: "hayat_as_sahabah",
};

/** How many kitab one can search on /kitab. */
export const KITAB_COUNT = Object.keys(COLLECTION_NAMES).length;

// MUST match the model used in `api/src/api/scripts/embed_quran.py`,
// `embed_hadith.py`, `embed_tafsir.py`. One env var drives every embed
// + retrieval path so the vector dimensions always match.
const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL ?? "text-embedding-3-large";

/**
 * One unified hit shape regardless of corpus. Corpus-specific fields like
 * `surah`/`ayah` are kept for richer rendering.
 */
export type KitabHit = {
  corpus: KitabCorpus;
  /** Its number in the database: with it one passage can be opened again (`getPassage`). */
  id?: number;
  arabic: string;
  /** Locale-appropriate translation (id or en, picked by `locale`). */
  translation: string;
  /** Locale-appropriate citation, e.g. "QS. Al-Baqarah: 195" or "Sahih al-Bukhari 1". */
  citation: string;
  /** Cosine similarity (0–1) from Qdrant. */
  score?: number;
  retrievalSource: "qdrant";
  // Corpus-specific decoration.
  surah?: number;
  ayah?: number;
  hadithNumber?: number;
  /** Tafsir-only: which chunk of the per-ayah commentary this hit is. */
  chunkIndex?: number;
  /** Tafsir-only: how many chunks the per-ayah commentary was split into. */
  totalChunks?: number;
  /** Tafsir-only: the FULL English commentary for the ayah (every chunk
   *  concatenated as it appeared in the source). Used by the UI to render
   *  a "show full commentary" expansion so a chunk hit doesn't read as
   *  cut-off mid-sentence. */
  fullCommentaryEn?: string;
  /** Tafsir-only: the FULL Arabic commentary for the ayah. Same purpose
   *  as fullCommentaryEn — gives the reader the whole exegesis when they
   *  expand the result. */
  fullCommentaryAr?: string;
};

/** "broken": nothing could be searched. "partial": some kitab could not. */
export type KitabSearch = { hits: KitabHit[]; state: "ok" | "partial" | "broken" };

/** Both services answer well under a second; a visitor is told after this long
 *  that the search is down (the clients' own limits are 5 and 10 minutes). */
const SERVICE_TIMEOUT_MS = 15_000;

/** The collection has not been created yet: an empty kitab, not a fault. */
function isMissing(err: unknown): boolean {
  return (err as { status?: number } | null)?.status === 404;
}

let _openai: OpenAI | null = null;
function getOpenai(): OpenAI | null {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: SERVICE_TIMEOUT_MS, maxRetries: 1 });
  return _openai;
}

let _qdrant: QdrantClient | null = null;
function getQdrant(): QdrantClient {
  if (!_qdrant) {
    _qdrant = new QdrantClient({
      url: process.env.QDRANT_URL ?? "http://localhost:6333",
      apiKey: process.env.QDRANT_API_KEY || undefined,
      timeout: SERVICE_TIMEOUT_MS,
    });
  }
  return _qdrant;
}

/**
 * How many points each corpus collection holds. Used by the public
 * /kitab page to show the corpus size next to each kitab card. Reads
 * Qdrant collection info (fast, no embed) and returns 0 for any
 * corpus whose collection doesn't exist yet, null where it could not
 * be read (the page then shows no number instead of "not yet there").
 */
export type KitabCounts = Record<KitabCorpus, number | null>;

export async function getKitabCounts(): Promise<KitabCounts> {
  const qdrant = getQdrant();
  const corpora = Object.keys(COLLECTION_NAMES) as KitabCorpus[];
  const counts: Partial<KitabCounts> = {};
  await Promise.all(
    corpora.map(async (c) => {
      try {
        const info = await qdrant.getCollection(COLLECTION_NAMES[c]);
        counts[c] = info.points_count ?? 0;
      } catch (err) {
        counts[c] = isMissing(err) ? 0 : null;
      }
    }),
  );
  return counts as KitabCounts;
}

/**
 * The passage a reference names (lib/kitab-reference.ts), from our own
 * database: no embedding, no model, nothing to pay.
 *
 * Hadith are matched by the citation as printed, never by the payload's
 * `hadithnumber`: since Muslim and Riyad took over the sunnah.com numbers
 * (June 2026) that field still holds the old running number, so it points at
 * another hadith.
 */
export async function lookupReference(
  ref: KitabReference,
  locale: "id" | "en",
): Promise<KitabSearch> {
  const must =
    ref.corpus === "quran"
      ? [
          { key: "surah", match: { value: ref.surah } },
          { key: "ayah", range: { gte: ref.from, lte: ref.to } },
        ]
      : [{ key: "citation_en", match: { any: printedCitations(ref.corpus, ref.number) } }];
  try {
    const { points } = await getQdrant().scroll(COLLECTION_NAMES[ref.corpus], {
      filter: { must },
      limit: 30,
      with_payload: true,
      with_vector: false,
    });
    const hits = points.map((p) => ({
      hit: normalizeHit(ref.corpus, p, locale),
      printed: String(p.payload?.citation_en ?? ""),
    }));
    if (ref.corpus === "quran") {
      return { hits: hits.map((h) => h.hit).sort((a, b) => (a.ayah ?? 0) - (b.ayah ?? 0)), state: "ok" };
    }
    hits.sort((a, b) => a.printed.localeCompare(b.printed));
    const exact = ref.letter ? hits.filter((h) => h.printed.endsWith(`${ref.number}${ref.letter}`)) : [];
    return { hits: (exact.length > 0 ? exact : hits).map((h) => h.hit), state: "ok" };
  } catch (err) {
    console.error("[kitab-search] lookup failed:", err instanceof Error ? err.message : err);
    return { hits: [], state: isMissing(err) ? "ok" : "broken" };
  }
}

/** What an address says about one passage: "bn-120", the kitab and the number in the database. */
export function parsePassageKey(key: string): { corpus: KitabCorpus; id: number } | null {
  const [, corpus, id] = /^([a-z0-9]+)-(\d{1,15})$/.exec(key) ?? [];
  if (!corpus || !Object.hasOwn(COLLECTION_NAMES, corpus)) return null;
  return { corpus: corpus as KitabCorpus, id: Number(id) };
}

/** One passage, whole, from our own database: no embedding, no model, nothing to pay. No hits: not there. */
export async function getPassage(key: string, locale: "id" | "en"): Promise<KitabSearch> {
  const found = parsePassageKey(key);
  if (!found) return { hits: [], state: "ok" };
  try {
    const points = await getQdrant().retrieve(COLLECTION_NAMES[found.corpus], {
      ids: [found.id],
      with_payload: true,
      with_vector: false,
    });
    return { hits: points.map((p) => normalizeHit(found.corpus, p, locale)), state: "ok" };
  } catch (err) {
    console.error("[kitab-search] passage failed:", err instanceof Error ? err.message : err);
    return { hits: [], state: isMissing(err) ? "ok" : "broken" };
  }
}

/** How our payloads print a hadith's number. Muslim splits many hadith into
 *  narrations (2564a, 2564b …), and "Muslim 2564" means all of them. */
function printedCitations(corpus: Exclude<KitabReference["corpus"], "quran">, number: number): string[] {
  const book = {
    bukhari: "Sahih al-Bukhari",
    muslim: "Sahih Muslim",
    riyad: "Riyad as-Salihin",
    bulugh: "Bulugh al-Maram",
  }[corpus];
  const plain = `${book} ${number}`;
  if (corpus !== "muslim") return [plain];
  return [plain, ...[..."abcdefghijklmnopqrstuvwxyz"].map((letter) => plain + letter)];
}


/* ─────────────────────────────────────────────────────────────
 * Query expansion — bridge ID/EN/AR asymmetry across the corpora
 *
 * The Qdrant vectors were embedded asymmetrically across corpora:
 *   - Quran: EN + ID concatenated (multilingual matches well)
 *   - Hadith + Tafsir: EN only
 *
 * A query in pure Indonesian ("judi") therefore underperforms against
 * hadith/tafsir vs the English equivalent ("gambling"). Expanding the
 * query before embedding — adding its translation + 1-2 thematic
 * synonyms — flattens this asymmetry without re-embedding the corpus.
 *
 * Detection is implicit: we ask a small model (Claude Haiku 5.5) to produce a "bilingual,
 * synonym-enriched" version of whatever the user typed; the model
 * figures out source language and supplies the missing translation.
 *
 * Cost: ~$0.0001 per search call (Claude Haiku 5.5 since 2026-11-26; was gemini-2.5-flash-lite). Latency adds
 * ~200-400ms but kitab search is already a "submit a form, wait for
 * results" interaction — that envelope is comfortable.
 *
 * Falls back to the original query string on any model failure so
 * search never breaks because of the expansion step.
 * ───────────────────────────────────────────────────────────── */

async function expandQuery(query: string): Promise<string> {
  const trimmed = query.trim();
  if (!trimmed) return trimmed;
  // Long queries are usually already context-rich and don't need
  // expansion; skip to save the LLM call.
  if (trimmed.length > 80) return trimmed;

  if (!claudeConfigured()) return trimmed;

  const prompt = `User search query for an Islamic kitab library: "${trimmed}"

Output the same query enriched for semantic search across an Arabic-Indonesian-English corpus. Detect the input language and add:
- The equivalent term(s) in the other Latin-script languages (id ↔ en)
- 1-2 close thematic synonyms in id/en
- The Arabic-SCRIPT equivalent term(s). CRITICAL: sirah, syamail al-muhammadiyyah, hayat as-sahabah, and al-bidayah wan-nihayah are embedded in Arabic only — without an Arabic-script term in the query, these kitabs will never rank well for non-Arabic queries.

Output ONLY the expanded query as a single space-separated string. No JSON, no labels, no quotes, no explanation.

Examples:
- "judi" → judi gambling betting maysir الميسر القمار
- "gambling" → gambling judi maysir الميسر القمار
- "sabar" → sabar patience perseverance الصبر
- "patience" → patience sabar tabah الصبر
- "anak yatim" → anak yatim orphan yatama اليتيم
- "pinjol" → pinjol online lending riba interest الربا
- "masa kecil nabi" → masa kecil nabi childhood of prophet طفولة النبي صلى الله عليه وسلم
- "akhlak rasulullah" → akhlak rasulullah character of prophet أخلاق الرسول الشمائل

Expanded query:`;

  try {
    // Claude Haiku 5.5 since 2026-11-26 (lib/claude.ts). 160 tokens: the Arabic-script terms
    // need room (60 once clipped them, 2026-06-10). No reasoning needed — this is template-fill.
    const { text } = await callClaude({
      operation: "kitab_query_expand",
      model: CLAUDE_SMALL_MODEL,
      prompt,
      maxTokens: 160,
      effort: "low",
      noThinking: true,
      timeoutMs: 10_000,
    });
    const expanded = text.trim().replace(/^["']|["']$/g, "");
    // Sanity check — if expansion returned empty or weirdly long
    // (~runaway generation), fall back to the original. Cap raised
    // 300 → 500 to accommodate the Arabic-script terms (Arabic +
    // harakat is ~2-3× the char count of the Latin equivalent).
    if (!expanded || expanded.length > 500) return trimmed;
    return expanded;
  } catch (err) {
    console.warn(
      "[kitab-search] query expansion failed, using original:",
      err instanceof Error ? err.message : err,
    );
    return trimmed;
  }
}

/**
 * Public-facing browse search:
 *  - Per-corpus threshold floors (KITAB_THRESHOLDS) instead of a single
 *    global one. Each kitab has its own score distribution
 *    (bilingual corpora score higher than AR-only) so a hybrid floor
 *    keeps strong matches sharp while still surfacing legit hits from
 *    the AR-only kitabs that would be nuked by a global high floor.
 *  - No dedup (each kitab's hit is its own row, useful for citation
 *    research)
 *  - No throws: `state` tells "nothing matched" from "could not look"
 *  - Over-fetch (limit=10) per corpus, then threshold-filter, then take
 *    the top KITAB_TOP_K[corpus] survivors.
 *
 * Used by the public `/kitab` page so any visitor can semantic-search
 * the corpus without needing a login.
 */
export async function searchKitabBrowse(
  query: string,
  opts: { corpora: KitabCorpus[]; locale: "id" | "en" },
): Promise<KitabSearch> {
  if (!query.trim() || opts.corpora.length === 0) return { hits: [], state: "ok" };

  const openai = getOpenai();
  if (!openai) return { hits: [], state: "broken" };

  // Expand the query so an "judi" search hits English hadith/tafsir
  // vectors as well as Indonesian ones (and vice versa). See expandQuery
  // for the asymmetry rationale.
  const enrichedQuery = await expandQuery(query);

  let vector: number[] | null = null;
  try {
    const emb = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: enrichedQuery,
    });
    vector = emb.data[0]?.embedding ?? null;
    void recordUsage({
      provider: "openai",
      operation: "embedding",
      model: EMBEDDING_MODEL,
      tokensIn: emb.usage?.total_tokens ?? null,
    });
  } catch (err) {
    console.error("[kitab-search] embed failed:", err);
    return { hits: [], state: "broken" };
  }
  if (!vector) return { hits: [], state: "broken" };

  // Over-fetch per corpus (limit=10) so the per-corpus threshold filter
  // has headroom — if we asked for top-5 and 3 fell below threshold,
  // we'd lose the next-best candidates that DO clear the floor. Pulling
  // 10 then filtering then slicing to KITAB_TOP_K[corpus] keeps the
  // returned set both relevance-floored AND fully populated when the
  // corpus has good hits to offer. 10 still leaves headroom even with
  // the higher 0.26 LOWER floor (rank-1..5 in AR-only corpora reliably
  // sits at 0.26-0.32).
  const OVER_FETCH_PER_CORPUS = 10;
  const perCorpusHits = await Promise.all(
    opts.corpora.map((c) =>
      queryCorpus(c, vector!, OVER_FETCH_PER_CORPUS, opts.locale),
    ),
  );

  // For each corpus: apply its threshold floor, then take its tier's
  // top-K cap of the survivors. Results are already score-desc from
  // Qdrant.
  const filtered: KitabHit[] = [];
  for (let i = 0; i < opts.corpora.length; i++) {
    const corpus = opts.corpora[i];
    const floor = KITAB_THRESHOLDS[corpus];
    const cap = KITAB_TOP_K[corpus];
    const survivors = (perCorpusHits[i] ?? [])
      .filter((h) => (h.score ?? 0) >= floor)
      .slice(0, cap);
    filtered.push(...survivors);
  }

  // With some kitab unreachable "nothing found" cannot be claimed either.
  const failed = perCorpusHits.filter((h) => h === null).length;
  return {
    hits: filtered.sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity)),
    state: failed === 0 ? "ok" : filtered.length === 0 ? "broken" : "partial",
  };
}


/** null = this kitab could not be searched. */
async function queryCorpus(
  corpus: KitabCorpus,
  vector: number[],
  limit: number,
  locale: "id" | "en",
): Promise<KitabHit[] | null> {
  const qdrant = getQdrant();
  try {
    const results = await qdrant.search(COLLECTION_NAMES[corpus], {
      vector,
      limit,
      // The whole commentary on an ayah is up to 50,000 characters, five times over: read when it is opened.
      with_payload: corpus === "tafsir" ? { exclude: ["ayah_text_en"] } : true,
    });
    return results.map((r) => normalizeHit(corpus, r, locale));
  } catch (err) {
    // Collection doesn't exist yet (hadith / tafsir before their embed
    // scripts have been run) — empty; or Qdrant is unreachable — null. The
    // merge still produces a result from the corpora that DO answer.
    console.warn(
      `[kitab-retrieval] ${corpus} query failed, skipping this corpus:`,
      err instanceof Error ? err.message : err,
    );
    return isMissing(err) ? [] : null;
  }
}

type QdrantHit = {
  id?: string | number;
  score?: number;
  payload?: Record<string, unknown> | null;
};

function normalizeHit(corpus: KitabCorpus, hit: QdrantHit, locale: "id" | "en"): KitabHit {
  return { ...(typeof hit.id === "number" ? { id: hit.id } : {}), ...passageOf(corpus, hit, locale) };
}

function passageOf(
  corpus: KitabCorpus,
  hit: QdrantHit,
  locale: "id" | "en",
): KitabHit {
  const p = (hit.payload ?? {}) as Record<string, unknown>;
  const score = hit.score;

  if (corpus === "quran") {
    return {
      corpus,
      arabic: String(p.arabic ?? ""),
      translation: String(locale === "id" ? (p.id ?? p.en) : (p.en ?? p.id)) || "",
      citation: String(
        locale === "id" ? (p.citation_id ?? p.citation_en) : (p.citation_en ?? p.citation_id),
      ),
      surah: typeof p.surah === "number" ? p.surah : undefined,
      ayah: typeof p.ayah === "number" ? p.ayah : undefined,
      score,
      retrievalSource: "qdrant",
    };
  }

  if (
    corpus === "bidayat" ||
    corpus === "nashaih" ||
    corpus === "fqarib" ||
    corpus === "adab" ||
    corpus === "aqidah" ||
    corpus === "ts3" ||
    corpus === "syamail"
  ) {
    // Seven classical kitabs manually translated by Opus and re-embedded
    // bilingual AR+ID on 2026-06-13 (see project memory:
    // kitab-7-classics-bilingual). Payload now carries both `id` (the
    // Indonesian translation) and `citation_id`, alongside the original
    // `ar` + `citation`. Picks the Indonesian side when locale=id and
    // falls back to the English citation otherwise; AR-only briefings
    // before the backfill still work because `?? p.ar`/`?? p.citation`
    // keep firing when `id` is missing on any future un-translated row.
    const defaultCitations: Record<typeof corpus, string> = {
      bidayat: "Bidayatul Hidayah",
      nashaih: "Nashaihul Ibad",
      fqarib: "Fath al-Qarib",
      adab: "Adab al-'Alim wa al-Muta'allim",
      aqidah: "'Aqidat al-'Awam",
      ts3: "Thalathat al-Usul",
      syamail: "Ash-Shama'il al-Muhammadiyyah",
    };
    return {
      corpus,
      arabic: String(p.ar ?? ""),
      translation:
        locale === "id"
          ? String(p.id ?? "")
          : "",
      citation: String(
        locale === "id"
          ? (p.citation_id ?? p.citation ?? defaultCitations[corpus])
          : (p.citation ?? defaultCitations[corpus]),
      ),
      score,
      retrievalSource: "qdrant",
    };
  }

  if (
    corpus === "umm" ||
    corpus === "bn" ||
    corpus === "fs" ||
    corpus === "fmuin" ||
    corpus === "sirah" ||
    corpus === "hs"
  ) {
    // AR-only kitab payload. Translation backfill not yet done for these
    // six — the chip falls back to rendering Arabic until then. Keep them
    // separate from the seven bilingual classics above so we don't read
    // a non-existent `p.id` and ship empty strings.
    const defaultCitations: Record<typeof corpus, string> = {
      umm: "Al-Umm",
      bn: "Al-Bidayah wan-Nihayah",
      fs: "Fiqh as-Sunnah",
      fmuin: "Fath al-Mu'in",
      sirah: "Sirah Ibn Hisham",
      hs: "Hayat as-Sahabah",
    };
    return {
      corpus,
      arabic: String(p.ar ?? ""),
      translation: "",
      citation: String(p.citation ?? defaultCitations[corpus]),
      score,
      retrievalSource: "qdrant",
    };
  }

  if (
    corpus === "bukhari" ||
    corpus === "muslim" ||
    corpus === "riyad" ||
    corpus === "bulugh"
  ) {
    // Hadith payload shape: AR + EN (+ optional ID for manually translated
    // corpora) + citation_en (+ optional citation_id) + hadithnumber.
    // Muslim was manually translated to Indonesian 2026-05; the embed
    // script now writes `id` and `citation_id` for any row that has them.
    // Bukhari / Riyad / Bulugh stay EN-only until they too are translated,
    // and the `?? p.en` fallback keeps the brief renderer working until
    // then (so we don't ship empty Indonesian translations for un-yet-
    // translated corpora).
    return {
      corpus,
      arabic: String(p.ar ?? p.arabic ?? ""),
      translation: String(
        locale === "id" ? (p.id ?? p.en ?? "") : (p.en ?? p.id ?? ""),
      ),
      citation: String(
        locale === "id"
          ? (p.citation_id ?? p.citation_en ?? p.citation ?? "")
          : (p.citation_en ?? p.citation_id ?? p.citation ?? ""),
      ),
      hadithNumber: typeof p.hadithnumber === "number" ? p.hadithnumber : undefined,
      score,
      retrievalSource: "qdrant",
    };
  }

  // tafsir. The matched `chunk_text_en` is what we surface as the primary
  // translation — that's the segment Qdrant scored high — but we ALSO
  // carry the full per-ayah commentary so the UI can offer "read full".
  // Without that, a chunk reads as cut-off mid-sentence (observed
  // 2026-05-21). The arabic field stays as the FULL ayah AR commentary
  // because we don't chunk Arabic alongside English at embed time —
  // there's no AR chunk to single out.
  const fullCommentaryEn = String(p.ayah_text_en ?? "");
  return {
    corpus,
    arabic: String(p.ayah_text_ar ?? p.arabic ?? ""),
    translation: String(p.chunk_text_en ?? fullCommentaryEn ?? ""),
    citation: String(p.citation_en ?? ""),
    surah: typeof p.surah === "number" ? p.surah : undefined,
    ayah: typeof p.ayah === "number" ? p.ayah : undefined,
    chunkIndex: typeof p.chunk_index === "number" ? p.chunk_index : undefined,
    totalChunks: typeof p.total_chunks === "number" ? p.total_chunks : undefined,
    fullCommentaryEn: fullCommentaryEn || undefined,
    fullCommentaryAr: String(p.ayah_text_ar ?? "") || undefined,
    score,
    retrievalSource: "qdrant",
  };
}

