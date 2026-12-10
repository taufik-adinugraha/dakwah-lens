"""page_views: where an arrival came from, and which rows are bots

Operator 2026-12-11: "i need this data: Where visitors come from". The
`referer` column could not say: the tracker is a server action, so its
Referer header is always the page itself. And about 97% of the rows were
not people (HeadlessChrome, Googlebot, Bingbot, GoogleOther, ...).

New columns, all filled by `trackPageView` (web/src/lib/analytics.ts):

  ref_host      the first page of a visit only: the referrer's HOST, lower
                case, www./m./l./lm. stripped. Never the full address or its
                query (UU PDP). NULL on every later page and with no referrer.
  utm_source    the arrival's utm tags, trimmed, lower case, at most 64
  utm_medium    characters. NULL when absent.
  utm_campaign
  source        the arrival's bucket (web/src/lib/visit-source.ts): direct,
                search:google, social:instagram, belajar, other:<host>, ...
                NULL = not an arrival (a later page of the visit) or a row
                from before this migration.
  is_bot        set from the user agent (web/src/lib/bot-agent.ts). Bot rows
                are still written; the admin visitor numbers leave them out.

The backfill below marks the existing rows (about 41k, one UPDATE). Its
pattern is BOT_UA_TOKENS joined by "|", the same tokens as
web/src/lib/bot-agent.ts; web/src/lib/bot-agent.test.ts fails when they
differ. Old rows get no source: their referer was the page itself.

Idempotent: ADD COLUMN IF NOT EXISTS, and the UPDATE only sets what the
pattern says.

Revision ID: b7d2e4f6a8c0
Revises: a3f9c2e8b5d1
Create Date: 2026-12-11 10:00:00.000000+00:00
"""
from collections.abc import Sequence

from alembic import op

revision: str = "b7d2e4f6a8c0"
down_revision: str | None = "a3f9c2e8b5d1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Plain lower-case substrings, matched case-insensitively (`~*`). Keep in
# step with BOT_UA_TOKENS in web/src/lib/bot-agent.ts.
BOT_UA_TOKENS = (
    "bot",
    "crawl",
    "spider",
    "slurp",
    "headless",
    "compatible;",
    "googleother",
    "google-inspectiontool",
    "google-read-aloud",
    "google-extended",
    "mediapartners-google",
    "preview",
    "python",
    "curl",
    "wget",
    "lighthouse",
    "pagespeed",
    "gtmetrix",
    "facebookexternalhit",
    "facebookcatalog",
    "meta-externalagent",
    "meta-externalfetcher",
    "whatsapp/",
    "gptbot",
    "chatgpt-user",
    "oai-searchbot",
    "claudebot",
    "claude-user",
    "claude-searchbot",
    "anthropic",
    "perplexity",
    "bytespider",
    "ahrefs",
    "semrush",
    "mj12",
    "dataforseo",
    "serpstat",
    "ccbot",
    "diffbot",
    "amazonbot",
    "applebot",
    "petalbot",
    "yandex",
    "ia_archiver",
    "scrapy",
    "phantomjs",
    "puppeteer",
    "playwright",
    "selenium",
    "go-http-client",
    "okhttp",
    "node-fetch",
    "undici",
    "axios",
    "httpx",
    "libwww",
    "java/",
    "postman",
    "insomnia",
    "zgrab",
    "masscan",
    "nuclei",
    "censys",
    "feedfetcher",
    "uptime",
    "pingdom",
)
BOT_UA_PATTERN = "|".join(BOT_UA_TOKENS)


def upgrade() -> None:
    op.execute(
        "ALTER TABLE page_views "
        "ADD COLUMN IF NOT EXISTS ref_host VARCHAR(255), "
        "ADD COLUMN IF NOT EXISTS utm_source VARCHAR(64), "
        "ADD COLUMN IF NOT EXISTS utm_medium VARCHAR(64), "
        "ADD COLUMN IF NOT EXISTS utm_campaign VARCHAR(64), "
        "ADD COLUMN IF NOT EXISTS source VARCHAR(80), "
        "ADD COLUMN IF NOT EXISTS is_bot BOOLEAN NOT NULL DEFAULT false"
    )
    # The tokens hold no quote, so inlining them is safe (and shows in --sql).
    op.execute(
        "UPDATE page_views SET is_bot = true "
        "WHERE is_bot = false AND ("
        "user_agent IS NULL OR btrim(user_agent) = '' "
        f"OR user_agent ~* '{BOT_UA_PATTERN}')"
    )


def downgrade() -> None:
    op.execute(
        "ALTER TABLE page_views "
        "DROP COLUMN IF EXISTS is_bot, "
        "DROP COLUMN IF EXISTS source, "
        "DROP COLUMN IF EXISTS utm_campaign, "
        "DROP COLUMN IF EXISTS utm_medium, "
        "DROP COLUMN IF EXISTS utm_source, "
        "DROP COLUMN IF EXISTS ref_host"
    )
