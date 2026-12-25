"""Which five themes get a briefing this week: the "3 + 2" rule.

All 14 theme groups stay monitored (labels, numbers, trends). Since the
31 Dec 2026 batch only five of them get a written briefing, chosen by the
numbers so the choice does not depend on anyone's mood:

    share(week, theme)  = posts of the theme / all labelled posts that week
    growth(theme)       = (share now + e) / (median share of the 4 weeks before + e)
                          with e = 10 posts / all labelled posts now
    useful              = posts with dawah_opportunity >= 0.4, scaled up when some
                          of the theme's posts have no score yet
    points              = useful x growth
    floor               = 30 posts in the week
    rest                = briefed in both of the last two batches -> skip this week,
                          unless growth >= 1.3 (a real new wave)
    seats               = 3 from PUBLIC_AFFAIRS + 2 from FAITH_AND_LIFE

Why two lists: one list by points gives the same public-affairs themes every
week and nothing for prayer, family or health. Why the rest: without it two
themes appear in all eight weeks of the replay (6 Nov - 24 Dec 2026).

The rule lives here ONCE. The Wednesday ranking (`python -m
api.scripts.select_themes`) and the automatic path
(`briefing.generate_all_briefings`) both call `select_themes`. The owner may
swap a theme after seeing the ranking; what was really published is read back
from the `briefings` table, so the rest follows the real history and not the
rule's own suggestion.
"""

from __future__ import annotations

from collections.abc import Collection, Mapping, Sequence
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from statistics import median
from zoneinfo import ZoneInfo

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from api.services.theme_groups import THEME_GROUPS

WIB = ZoneInfo("Asia/Jakarta")

PUBLIC_AFFAIRS: tuple[str, ...] = (
    "Hukum & Keadilan",
    "Pemerintahan & Kebijakan",
    "Lingkungan & Bencana",
    "Ekonomi & Bisnis",
    "Konflik & Geopolitik",
    "Pekerja & Pertanian Rakyat",
    "Teknologi & AI",
)
FAITH_AND_LIFE: tuple[str, ...] = (
    "Aqidah & Ibadah",
    "Sosial & Keluarga",
    "Pendidikan & SDM",
    "Kesehatan & Kehidupan",
    "Inspirasi & Kisah Pribadi",
    "Patologi Sosial Digital",
    "Toleransi & Lintas-Iman",
)
SEATS: tuple[tuple[tuple[str, ...], int], ...] = (
    (PUBLIC_AFFAIRS, 3),
    (FAITH_AND_LIFE, 2),
)

MIN_POSTS = 30
"""Same floor as `briefing.MIN_POSTS_PER_GROUP_FOR_BRIEFING`, which imports it."""
USEFUL_SCORE = 0.4
WEEKS_BEFORE = 4
SMOOTHING_POSTS = 10
REST_AFTER = 2
REST_EXEMPT_GROWTH = 1.3
LONG_WAIT = timedelta(weeks=8)
FULL_BATCH = 10
"""A batch with this many themes was not a choice: until 24 Dec 2026 every
theme was written each week. Nobody rests because of such a batch."""
BATCH_SPAN = timedelta(hours=96)
"""Briefings saved within four days of a batch's first one belong to that
batch. Batches are a week apart; a repaired theme is re-saved a day or two
later and must not count as a batch of its own. For the same reason a batch
that began less than four days ago is the one being written now, not history."""


@dataclass(frozen=True)
class ThemeWeek:
    """One theme's numbers in one 7-day window."""

    posts: int = 0
    scored: int = 0
    useful: int = 0


Week = Mapping[str, ThemeWeek]
"""theme group -> numbers. Includes `Lainnya`: it is part of "all posts"."""


@dataclass(frozen=True)
class Candidate:
    theme: str
    posts: int
    useful: float
    growth: float
    points: float
    thin: bool
    resting: bool


@dataclass(frozen=True)
class Selection:
    chosen: tuple[str, ...]
    """The five, in seat order (3 + 2), best first inside each list."""
    ranking: tuple[Candidate, ...]
    """All 14, best first."""
    scored_share: float
    """Share of this week's labelled posts that carry a score, 0-1. Under
    about 0.8 the label job is behind and the ranking is provisional."""
    waiting: tuple[tuple[str, datetime | None], ...] = field(default=())
    """Themes without a briefing for eight weeks, with their last date."""

    @property
    def next_three(self) -> tuple[Candidate, ...]:
        return tuple(
            c
            for c in self.ranking
            if c.theme not in self.chosen and not c.thin and not c.resting
        )[:3]


def _total(week: Week) -> int:
    return sum(t.posts for t in week.values())


def _share(week: Week, theme: str) -> float:
    total = _total(week)
    return week.get(theme, ThemeWeek()).posts / total if total else 0.0


def rank_themes(
    this_week: Week,
    weeks_before: Sequence[Week],
    recent_batches: Sequence[Collection[str]] = (),
) -> Selection:
    """Apply the rule to numbers already in hand. Pure: no database.

    `recent_batches` is newest first: the themes really briefed in each of the
    last batches.
    """
    total = _total(this_week)
    smooth = SMOOTHING_POSTS / total if total else 0.0
    last = [set(b) for b in recent_batches[:REST_AFTER]]
    rested = (
        set.intersection(*last)
        if len(last) == REST_AFTER and all(len(b) < FULL_BATCH for b in last)
        else set()
    )

    ranking: list[Candidate] = []
    for theme in (g.group for g in THEME_GROUPS):
        now = this_week.get(theme, ThemeWeek())
        earlier = [_share(w, theme) for w in weeks_before if _total(w)]
        if smooth and earlier:
            growth = (_share(this_week, theme) + smooth) / (median(earlier) + smooth)
        else:
            growth = 1.0
        useful = now.useful * now.posts / now.scored if now.scored else 0.0
        ranking.append(
            Candidate(
                theme=theme,
                posts=now.posts,
                useful=useful,
                growth=growth,
                points=useful * growth,
                thin=now.posts < MIN_POSTS,
                resting=theme in rested and growth < REST_EXEMPT_GROWTH,
            )
        )
    ranking.sort(key=lambda c: (c.points, c.posts), reverse=True)

    chosen: list[str] = []
    for themes, seats in SEATS:
        eligible = [c for c in ranking if c.theme in themes and not c.thin]
        # A resting theme only fills a seat nobody else can take: a repeated
        # theme is better than an empty place.
        eligible.sort(key=lambda c: c.resting)  # stable: keeps points order
        chosen += [c.theme for c in eligible[:seats]]

    scored = sum(t.scored for t in this_week.values())
    return Selection(
        chosen=tuple(chosen),
        ranking=tuple(ranking),
        scored_share=scored / total if total else 0.0,
    )


def split_batches(
    saved: Sequence[tuple[str, datetime]],
) -> list[tuple[datetime, set[str]]]:
    """Group `(theme, generated_at)` rows into weekly batches, newest first."""
    batches: list[tuple[datetime, set[str]]] = []
    for theme, at in sorted(saved, key=lambda r: r[1]):
        if batches and at - batches[-1][0] <= BATCH_SPAN:
            batches[-1][1].add(theme)
        else:
            batches.append((at, {theme}))
    return batches[::-1]


# One week per query: 35 days in one go took 20 s on the production server
# (26 Dec 2026), one week about four. Posts without a theme yet (this day's
# arrivals, labelled at midnight) are left out of both sides of the share.
_COUNTS_SQL = text(
    """
    SELECT theme_group,
           count(*) AS posts,
           count(dawah_opportunity) AS scored,
           count(*) FILTER (WHERE dawah_opportunity >= :useful) AS useful
    FROM social_posts
    WHERE posted_at >= :begin AND posted_at < :end
      AND theme_group IS NOT NULL
    GROUP BY 1
    """
)

_SAVED_SQL = text(
    """
    SELECT theme_group, generated_at
    FROM briefings
    WHERE theme_group = ANY(:themes)
      AND occasion_slug IS NULL
      AND generated_at <= :as_of
    """
)


def last_midnight(at: datetime) -> datetime:
    """The start of `at`'s day in WIB: the right `as_of` for `select_themes`.

    Posts are labelled at midnight, so seven whole days give the same answer
    all day long; a window ending "now" would miss a part of today and could
    flip a close race."""
    return at.astimezone(WIB).replace(hour=0, minute=0, second=0, microsecond=0)


async def select_themes(session: AsyncSession, as_of: datetime) -> Selection:
    """Read the numbers up to `as_of` and apply the rule. Read-only."""
    weeks: list[Week] = []
    for back in range(WEEKS_BEFORE + 1):
        end = as_of - timedelta(weeks=back)
        rows = await session.execute(
            _COUNTS_SQL,
            {"begin": end - timedelta(weeks=1), "end": end, "useful": USEFUL_SCORE},
        )
        weeks.append({theme: ThemeWeek(*numbers) for theme, *numbers in rows})

    themes = [g.group for g in THEME_GROUPS]
    saved = [
        (theme, at)
        for theme, at in await session.execute(
            _SAVED_SQL, {"themes": themes, "as_of": as_of}
        )
    ]
    result = rank_themes(
        weeks[0],
        weeks[1:],
        [
            names
            for began, names in split_batches(saved)
            if as_of - began > BATCH_SPAN
        ],
    )
    last_seen: dict[str, datetime] = {}
    for theme, at in saved:
        last_seen[theme] = max(at, last_seen.get(theme, at))
    waiting = [
        (t, last_seen.get(t))
        for t in themes
        if t not in last_seen or as_of - last_seen[t] >= LONG_WAIT
    ]
    return Selection(
        chosen=result.chosen,
        ranking=result.ranking,
        scored_share=result.scored_share,
        waiting=tuple(waiting),
    )
