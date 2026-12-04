"""Daily trending-topic discovery for the ad-hoc ingest overlay.

Three free, official signals merged into one candidate pool, then scored
by Claude Sonnet 5.5 (Haiku 5.5 until 2026-12-04, Gemini Flash-Lite until
2026-11-26) for da'wah-relevance; the best-scored topics are kept:

  1. **Google Trends Indonesia** — what people are searching for right now.
     Official Google RSS endpoint, no auth, decade-stable.
  2. **YouTube Data API mostPopular** — top trending videos in Indonesia.
     Uses the existing YOUTUBE_API_KEY; ~5 quota units per call, plenty of
     headroom against the 10K/day free quota.
  3. **Google News Indonesia RSS** — what editorial newsrooms are covering.
     Independent third signal — captures news-driven trends that may not
     have hit social yet.

Complements the curated rotation in `ingest_queries`. The curated list
guarantees structural coverage across the 9 PRD da'wah categories on a
~51-day cycle. This module fills the recency gap: a viral pinjol scam
breaking on Wednesday gets ingested Wednesday, not 38 days later.

Output: a deduplicated list of short keyword strings (e.g.
['halal oktober', 'gibran wisata', 'gizi anak']) ready to feed into
the existing scrape pipeline as ad-hoc Apify queries.

Cost: ~$1.30/mo for the filter call (~5.7K tokens in + ~3.2K out per day on
Sonnet 5.5, $0.043 measured on 2026-12-04).
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from typing import Any, Literal

import anthropic
import feedparser
import httpx
import structlog

from api.config import settings

log = structlog.get_logger()

# Sources
GOOGLE_TRENDS_RSS_PRIMARY = "https://trends.google.com/trending/rss?geo=ID&hl=id"
GOOGLE_TRENDS_RSS_FALLBACK = (
    "https://trends.google.com/trends/trendingsearches/daily/rss?geo=ID"
)
GOOGLE_NEWS_RSS = "https://news.google.com/rss?gl=ID&hl=id&ceid=ID:id"
YOUTUBE_API = "https://www.googleapis.com/youtube/v3/videos"

# Claude Sonnet 5.5 since 2026-12-04 (owner: spend the unused Claude credit on better trending
# posts), on the web's key (`anthropic_api_key`), never the nightly labelling key. Haiku 5.5 from
# 2026-11-26, Gemini Flash-Lite before; Gemini's prepaid credit ran out around 2026-07-27 (the
# last Gemini `trending_filter` usage row) and every run fell back to `_heuristic_keywords` until
# 2026-11-26. Sonnet thinks at its default here; it has no "thinking off" setting.
FILTER_MODEL = "claude-sonnet-5-5"
FILTER_MAX_TOKENS = 16_000

# Per-source pull cap. Too many candidates wastes model tokens; too few
# starves the merger. 40 each = ~120 candidates → ~6K-token prompt.
# Bumped 20 → 40 on 2026-06-14 to widen the filter's selection pool —
# audit showed 8/8 cap utilization with ~50 candidates → 16% pass rate,
# so a 20-keyword target needs ~120 candidates to fill.
PER_SOURCE_LIMIT = 40

# Hard cap on how many surviving keywords we'll dispatch for scraping.
# Per-keyword caps live in ingest.py::trending_ingest (X_LIMIT, YT_LIMIT).
# Bumped 8 → 20 on 2026-06-14, then dialed back 20 → 10 on 2026-06-15
# after one day at the new cap showed ~5× X spend ($0.05 → $0.25) for
# marginal extra signal — halving keeps the cost-vs-coverage ratio
# closer to the prior baseline while still 25% wider than the original 8.
# Back to 20 on 2026-12-04: X is paused (YouTube only, free quota), and the labels run on the
# Claude credit. 20 × 4 search calls × 100 units ≈ 8,200 units/day of YouTube's free 10,000.
TOTAL_KEEP_LIMIT = 20

# The model scores every candidate 0-10; a keyword below this is not worth a search. Before
# 2026-12-04 the first 10 "keep" answers in list order won (Google Trends, then YouTube, then
# Google News), so on most days the news headlines at the end were never reached.
MIN_SCORE = 4


@dataclass(frozen=True)
class Candidate:
    text: str
    source: Literal["google_trends", "youtube", "google_news"]


# ── Fetchers ─────────────────────────────────────────────────────


def fetch_google_trends() -> list[Candidate]:
    """Pull today's Indonesia trending searches from Google Trends RSS.

    The endpoint moved in 2024 from /trends/trendingsearches/daily/rss
    to /trending/rss. We try the new one first; fall back if it 404s.
    On total failure we return [] so the rest of the pipeline still runs.
    """
    for url in (GOOGLE_TRENDS_RSS_PRIMARY, GOOGLE_TRENDS_RSS_FALLBACK):
        try:
            feed = feedparser.parse(url)
            if not feed.entries:
                continue
            return [
                Candidate(text=entry.title, source="google_trends")
                for entry in feed.entries[:PER_SOURCE_LIMIT]
                if entry.get("title")
            ]
        except Exception as e:  # noqa: BLE001 — resilience over precision
            log.warning("trending.google_trends.failed", url=url, error=str(e))
    return []


def fetch_youtube_popular() -> list[Candidate]:
    """Pull top-N most-popular videos in Indonesia via YouTube Data API."""
    if not settings.youtube_api_key:
        log.warning("trending.youtube.no_api_key")
        return []
    try:
        with httpx.Client(timeout=15) as client:
            resp = client.get(
                YOUTUBE_API,
                params={
                    "part": "snippet",
                    "chart": "mostPopular",
                    "regionCode": "ID",
                    "maxResults": PER_SOURCE_LIMIT,
                    "key": settings.youtube_api_key,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            return [
                Candidate(text=item["snippet"]["title"], source="youtube")
                for item in data.get("items", [])
                if item.get("snippet", {}).get("title")
            ]
    except Exception as e:  # noqa: BLE001
        log.warning("trending.youtube.failed", error=str(e))
        return []


def fetch_google_news() -> list[Candidate]:
    """Pull top news headlines for Indonesia via Google News RSS."""
    try:
        feed = feedparser.parse(GOOGLE_NEWS_RSS)
        return [
            Candidate(text=entry.title, source="google_news")
            for entry in feed.entries[:PER_SOURCE_LIMIT]
            if entry.get("title")
        ]
    except Exception as e:  # noqa: BLE001
        log.warning("trending.google_news.failed", error=str(e))
        return []


# ── Filter ───────────────────────────────────────────────────────


SYSTEM_PROMPT = """You filter trending topics for a da'wah media intelligence platform.

For each candidate text, do TWO things:

1. Extract a SHORT search keyword (1-4 words, lowercase) that captures the
   underlying topic. Strip emojis, fandom slogans, hashtag punctuation,
   media-outlet prefixes, and boilerplate. Examples:
     '#WajibHalalOktober2026 viral lagi'  →  'halal oktober'
     'Tim Cook ke Indonesia bertemu Jokowi'  →  'tim cook indonesia'
     '#TREASURE_NEW_WAV_D14 LET\\'S GO'  →  'treasure new wav'  (will be filtered out anyway)
     'Gibran Majukan Wisata Daerah'  →  'gibran wisata'

2. Judge whether the topic is socially relevant for a da'i preparing a
   khutbah, kajian, or social-media post. The lens is intentionally
   BROAD — a da'i needs to understand what Indonesian society is talking
   about, feeling, and struggling with. Religious topics matter, but so
   do family, ethics, justice, economy, education, youth, and current
   events that shape how people live.

     KEEP when the topic touches society at large — even if the entry
     point looks like sports/celebrity/entertainment:
       - Society/policy/news: protests, layoffs, new regulations, public
         safety, government decisions, infrastructure
       - Family / youth / education: parenting trends, student issues,
         marriage discourse, mental health, pesantren, school policy
       - Economy / ethics: PHK, corruption cases, halal industry,
         gig-economy debates, price hikes, business scandals
       - Sports/celebrity ONLY when it crosses into society: a stadium
         tragedy, a public figure's hijrah, athlete on national pride,
         celebrity parenting controversy, fan-violence incident
       - Religion: explicitly Islamic / interfaith / spiritual content

     SKIP only when the topic is purely entertainment with no broader
     social angle:
       - K-pop / BL / anime fandom chatter, music chart positions,
         concert hype
       - Sports results / scores / transfers with no policy, safety,
         or societal angle
       - Celebrity gossip strictly about romance/breakups/feuds without
         broader ethical or family-discourse angle
       - Gaming / e-sports tournaments, product launches, tech-hype
       - Awards-show hashtags, fandom stan wars

When in doubt, KEEP — the per-post relevance classifier downstream
will down-rank truly irrelevant content. The cost of a wrong-skip is
missing a real social signal; the cost of a wrong-keep is one cheap
extra scrape.

3. Give a `score` from 0 to 10: how much a da'i in Indonesia would want material on this
   topic this week. 8-10: a live public issue (justice, faith, family, youth, economy,
   disaster, public policy, harm). 4-7: a social angle, but narrow or weak. 0-3: thin, one-off
   or only entertainment; set keep to false.

If several candidates are about the same story, keep only the clearest one and set keep to
false on the rest. Judge every candidate, from every source, by the same scale. A song title
(lyrics, "lirik", a drama name), a product or an exam/calendar lookup with no social issue
behind it is not a topic: keep false.

Return ONLY valid JSON: a list of {keyword, keep, score, reason} objects in input
order. `reason` should be 3-8 words explaining the judgment ("layoff
debate", "K-pop fandom", "stadium tragedy", "athlete transfer", etc.).
"""


# ── LLM-free heuristic fallback ──────────────────────────────────
# When the model is unavailable (no key / rate-limit / prepay outage), the
# pipeline must NOT go dark: fetching is separable from the relevance
# judgment, exactly like RSS ingests unclassified and the daily theme-audit
# backfills theme_group later. This rule-based selector approximates the
# Model filter — clean each candidate to a short search keyword, drop the
# obvious pure-entertainment, prefer da'wah/society-relevant + editorial
# (news) signals, and cap at the same TOTAL_KEEP_LIMIT budget so cost stays
# bounded. Intentionally PERMISSIVE ("when in doubt keep", per SYSTEM_PROMPT)
# — the per-post classifier + audits sort true relevance downstream; the
# cost of a wrong-keep is one cheap scrape.

# Society/da'wah relevance signals (substring, lowercase) — a da'i's broad
# lens across the theme groups. Not exhaustive; just enough to prioritise.
_RELEVANCE_TERMS = (
    "islam", "muslim", "ustad", "ulama", "kiai", "kyai", "masjid", "quran",
    "alquran", "hadits", "dakwah", "syariah", "halal", "haram", "zakat",
    "sholat", "salat", "puasa", "haji", "umrah", "santri", "pesantren",
    "hijrah", "khutbah", "maulid", "kajian", "korupsi", "suap", "kpk",
    "hukum", "sidang", "vonis", "pengadilan", "narkoba", "judi", "judol",
    "pinjol", "riba", "pelecehan", "cabul", "kekerasan", "bunuh", "pembunuhan",
    "begal", "tawuran", "demo", "unjuk rasa", "phk", "buruh", "petani", "upah",
    "gempa", "banjir", "kebakaran", "bencana", "kecelakaan", "longsor",
    "erupsi", "pendidikan", "sekolah", "guru", "siswa", "mahasiswa", "keluarga",
    "anak", "nikah", "cerai", "perempuan", "kesehatan", "stunting", "wabah",
    "gaza", "palestina", "israel", "rohingya", "perang", "pejabat", "menteri",
    "presiden", "gubernur", "bupati", "walikota", "dprd", "pemerintah",
    "kebijakan", "subsidi", "pajak", "ekonomi", "umkm", "toleransi", "gereja",
)

# Obvious pure-entertainment / fandom / sports-score markers to drop when a
# candidate carries NO relevance signal. Fandom is a moving target, so this
# only catches the clearest cases; the rest fall through (keep).
_EXCLUDE_TERMS = (
    "comeback", "teaser", "trailer", " mv", "m/v", "album", "konser",
    "concert", "fandom", " stan", "anime", "manga", "episode", "spoiler",
    "esports", "e-sports", "mobile legend", "free fire", "genshin", "valorant",
    "mlbb", "gacha", "highlight", "full match", " vs ", "line up", "giveaway",
    "unboxing", "bts", "blackpink", "nct", "seventeen", "twice", "aespa",
    "stray kids", "enhypen", "le sserafim", "itzy", "treasure",
)

_HASHTAG_RE = re.compile(r"#(\w+)", re.UNICODE)
_NONWORD_RE = re.compile(r"[^\w\s]", re.UNICODE)


def _clean_keyword(text: str) -> str:
    """Best-effort keyword extraction without an LLM: drop a trailing
    ' - Outlet' news suffix, unwrap hashtags, strip punctuation/emoji, keep
    the first few significant words as a search query."""
    t = text.split(" - ")[0]        # 'Headline - Outlet' → 'Headline'
    t = _HASHTAG_RE.sub(r"\1", t)   # '#WajibHalal' → 'WajibHalal'
    t = _NONWORD_RE.sub(" ", t)     # strip punctuation + emoji
    words = [w for w in t.lower().split() if len(w) > 1]
    return " ".join(words[:4]).strip()


def _heuristic_keywords(candidates: list[Candidate]) -> list[str]:
    """LLM-free keep-list used when the model is unavailable. Prefer
    relevance-matched, then editorial (news), then trends, then youtube;
    drop obvious pure-entertainment; dedupe; cap at TOTAL_KEEP_LIMIT."""
    src_rank = {"google_news": 1, "google_trends": 2, "youtube": 3}
    scored: list[tuple[int, str]] = []
    seen: set[str] = set()
    for c in candidates:
        kw = _clean_keyword(c.text)
        if not kw or kw in seen:
            continue
        low = c.text.lower()
        relevant = any(t in low for t in _RELEVANCE_TERMS)
        if not relevant and any(t in low for t in _EXCLUDE_TERMS):
            continue
        seen.add(kw)
        scored.append((0 if relevant else src_rank[c.source], kw))
    scored.sort(key=lambda x: x[0])  # stable → first-seen order within tier
    kept = [kw for _, kw in scored[:TOTAL_KEEP_LIMIT]]
    log.warning(
        "trending.fallback.heuristic",
        candidates=len(candidates),
        kept=len(kept),
        keep_keywords=kept,
    )
    return kept


def select_keywords(items: list[dict[str, Any]]) -> tuple[list[str], list[dict[str, str]]]:
    """From the model's answers: the best-scored keywords (best first, at most
    TOTAL_KEEP_LIMIT, MIN_SCORE and up, deduplicated), and the ones it skipped.
    Ties keep the model's input order (the sort is stable)."""
    scored: list[tuple[int, str]] = []
    skipped: list[dict[str, str]] = []
    for item in items:
        kw = (item.get("keyword") or "").strip()
        if not kw:
            continue
        score = int(item.get("score") or 0)
        if not item.get("keep") or score < MIN_SCORE:
            skipped.append({"kw": kw, "reason": item.get("reason", "")})
            continue
        scored.append((score, kw))
    scored.sort(key=lambda x: -x[0])
    seen: set[str] = set()
    kept: list[str] = []
    for _, kw in scored:
        if kw.lower() in seen:
            continue
        seen.add(kw.lower())
        kept.append(kw)
        if len(kept) >= TOTAL_KEEP_LIMIT:
            break
    return kept, skipped


def filter_with_llm(candidates: list[Candidate]) -> list[str]:
    """Send merged candidates to Claude Sonnet 5.5 for keyword extraction and
    da'wah-relevance scoring. Returns the best-scored keywords (MIN_SCORE and
    up, at most TOTAL_KEEP_LIMIT, best first), deduplicated — or, if the
    model is unavailable (no key / rate-limit / outage), falls back to
    `_heuristic_keywords` so the fetch keeps flowing instead of going dark."""
    if not candidates:
        return []
    if not settings.anthropic_api_key:
        log.warning("trending.llm.no_api_key")
        return _heuristic_keywords(candidates)

    client = anthropic.Anthropic(api_key=settings.anthropic_api_key, max_retries=2)
    numbered = "\n".join(
        f"[{i + 1}] ({c.source}) {c.text[:200]}"
        for i, c in enumerate(candidates)
    )
    user_prompt = f"Filter these {len(candidates)} candidate topics:\n\n{numbered}"

    # Structured outputs need an object at the root, and `additionalProperties: false` on
    # every object; the list sits under "items".
    response_schema = {
        "type": "object",
        "properties": {
            "items": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "keyword": {"type": "string"},
                        "keep": {"type": "boolean"},
                        "score": {"type": "integer"},
                        "reason": {"type": "string"},
                    },
                    "required": ["keyword", "keep", "score", "reason"],
                    "additionalProperties": False,
                },
            }
        },
        "required": ["items"],
        "additionalProperties": False,
    }

    try:
        # Low effort: a filter, not an essay. One JSON object per candidate (~120) fits well
        # inside FILTER_MAX_TOKENS.
        resp = client.messages.create(
            model=FILTER_MODEL,
            max_tokens=FILTER_MAX_TOKENS,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_prompt}],
            output_config={
                "effort": "low",
                "format": {"type": "json_schema", "schema": response_schema},
            },
        )

        # Log usage so the superadmin api-costs page sees this spend.
        from api.services.usage import record_usage

        usage = getattr(resp, "usage", None)
        record_usage(
            provider="anthropic",
            operation="trending_filter",
            model=FILTER_MODEL,
            tokens_in=getattr(usage, "input_tokens", None),
            tokens_out=getattr(usage, "output_tokens", None),
            meta={"candidates": len(candidates)},
        )
        if resp.stop_reason in ("refusal", "max_tokens"):
            raise RuntimeError(f"trending filter stopped: {resp.stop_reason}")
        text = "".join(b.text for b in resp.content if getattr(b, "type", "") == "text")
        parsed = json.loads(text or "{}").get("items", [])

        kept, skipped = select_keywords(parsed)

        log.info(
            "trending.filter.done",
            candidates=len(candidates),
            kept=len(kept),
            skipped=len(skipped),
            keep_keywords=kept,
        )
        return kept
    except Exception as e:  # noqa: BLE001
        log.error("trending.llm.failed", error=str(e))
        return _heuristic_keywords(candidates)


# ── High-level API ──────────────────────────────────────────────


def get_trending_keywords() -> list[str]:
    """End-to-end: fetch all three sources, merge, filter, return the
    surviving da'wah-relevant keyword list. Caller dispatches scrapes.

    Returns [] only if all three gather sources fail (nothing to fetch). If
    the model filter is unavailable (no key / rate-limit / outage), it
    falls back to a rule-based keep-list (`_heuristic_keywords`) so the
    trending fetch keeps flowing unclassified — the daily theme-audit
    backfills classification later, exactly like the RSS pipeline.
    """
    candidates: list[Candidate] = []
    candidates.extend(fetch_google_trends())
    candidates.extend(fetch_youtube_popular())
    candidates.extend(fetch_google_news())

    by_source = {
        s: sum(1 for c in candidates if c.source == s)
        for s in ("google_trends", "youtube", "google_news")
    }
    log.info("trending.gather", **by_source, total=len(candidates))

    return filter_with_llm(candidates)
