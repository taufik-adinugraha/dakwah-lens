"""Print this week's theme ranking and the five themes the 3 + 2 rule picks.

Run on Wednesday, before the Thursday briefing batch. Read-only: it never
writes, and the session itself refuses writes.

    docker exec dakwah-lens-api-1 /app/.venv/bin/python -m api.scripts.select_themes
    ... --as-of 2026-12-24      # replay an earlier batch day
    ... --slugs                 # only the five slugs, one per line, for scripts

The rule itself is in `services/theme_selection.py`.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from datetime import datetime, timedelta

from sqlalchemy import text

from api.db import SessionLocal
from api.services.theme_groups import slugify_group
from api.services.theme_selection import WIB, Selection, last_midnight, select_themes


def render(result: Selection, as_of: datetime) -> str:
    start = as_of - timedelta(days=7)
    end = as_of - timedelta(days=1)
    lines = [
        f"Theme ranking, posts of {start:%a %d %b} to {end:%a %d %b %Y}",
        "",
        "THE FIVE",
    ]
    by_name = {c.theme: c for c in result.ranking}
    for i, theme in enumerate(result.chosen, 1):
        c = by_name[theme]
        note = "  (rested theme, no other candidate)" if c.resting else ""
        lines.append(
            f"  {i}. {theme}: {c.posts} posts, {c.useful:.0f} useful, "
            f"{(c.growth - 1) * 100:+.0f}% against its usual share{note}"
        )
    lines += ["", "NEXT THREE (to swap in)"]
    lines += [
        f"  - {c.theme}: {c.posts} posts, {c.useful:.0f} useful, "
        f"{(c.growth - 1) * 100:+.0f}%"
        for c in result.next_three
    ] or ["  - none"]

    resting = [c.theme for c in result.ranking if c.resting]
    thin = [f"{c.theme} ({c.posts})" for c in result.ranking if c.thin]
    waiting = [
        f"{theme} ({f'last {at.astimezone(WIB):%d %b}' if at else 'never'})"
        for theme, at in result.waiting
    ]
    lines += [
        "",
        f"Resting (in both of the last two batches): {', '.join(resting) or 'none'}",
        f"Under 30 posts: {', '.join(thin) or 'none'}",
        f"No briefing for eight weeks: {', '.join(waiting) or 'none'}",
        "",
        f"{'theme':28} {'posts':>6} {'useful':>7} {'growth':>7} {'points':>7}",
    ]
    lines += [
        f"{c.theme:28} {c.posts:6d} {c.useful:7.0f} {c.growth:7.2f} {c.points:7.0f}"
        f"{'  <- chosen' if c.theme in result.chosen else ''}"
        for c in result.ranking
    ]
    if result.scored_share < 0.8:
        lines += [
            "",
            f"! Only {result.scored_share:.0%} of this week's posts have a score: the "
            "label job is behind. Treat this ranking as provisional.",
        ]
    return "\n".join(lines)


async def _run(as_of: datetime) -> Selection:
    async with SessionLocal() as session:
        await session.execute(text("SET TRANSACTION READ ONLY"))
        await session.execute(text("SET LOCAL statement_timeout = '30s'"))
        return await select_themes(session, as_of)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--as-of", metavar="YYYY-MM-DD", help="batch day to replay")
    parser.add_argument("--slugs", action="store_true", help="only the chosen slugs")
    args = parser.parse_args()
    as_of = last_midnight(
        datetime.strptime(args.as_of, "%Y-%m-%d").replace(tzinfo=WIB)
        if args.as_of
        else datetime.now(WIB)
    )
    result = asyncio.run(_run(as_of))
    if args.slugs:
        sys.stdout.write("".join(f"{slugify_group(t)}\n" for t in result.chosen))
    else:
        sys.stdout.write(render(result, as_of) + "\n")


if __name__ == "__main__":
    main()
