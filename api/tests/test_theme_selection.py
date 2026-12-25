"""The 3 + 2 rule that picks the five weekly briefings.

`fixtures/theme_weeks_2026.json` holds the real weekly counts of eight batch
days (read from production on 26 Dec 2026): `[posts, scored, useful]` per theme
for the batch week, and the posts of the four weeks before.
"""

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

from api.scripts.select_themes import render
from api.services import briefing
from api.services.briefing import MIN_POSTS_PER_GROUP_FOR_BRIEFING
from api.services.theme_groups import THEME_GROUPS
from api.services.theme_selection import (
    FAITH_AND_LIFE,
    MIN_POSTS,
    PUBLIC_AFFAIRS,
    WIB,
    ThemeWeek,
    last_midnight,
    rank_themes,
    split_batches,
)

WEEKS = json.loads(
    (Path(__file__).parent / "fixtures" / "theme_weeks_2026.json").read_text()
)
PICKS = {
    "2026-11-06": ("Hukum", "Lingkungan", "Pemerintahan", "Kesehatan", "Inspirasi"),
    "2026-11-12": ("Hukum", "Pemerintahan", "Lingkungan", "Aqidah", "Inspirasi"),
    "2026-11-19": ("Pemerintahan", "Pekerja", "Konflik", "Aqidah", "Kesehatan"),
    "2026-11-26": ("Hukum", "Pekerja", "Lingkungan", "Pendidikan", "Sosial"),
    "2026-12-03": ("Hukum", "Pemerintahan", "Lingkungan", "Sosial", "Patologi"),
    "2026-12-10": ("Ekonomi", "Pemerintahan", "Pekerja", "Patologi", "Sosial"),
    "2026-12-18": ("Hukum", "Lingkungan", "Konflik", "Aqidah", "Inspirasi"),
    # Ekonomi in the plan of 25 Dec; 88 Konflik posts got their label after it.
    "2026-12-24": ("Hukum", "Lingkungan", "Konflik", "Sosial", "Inspirasi"),
}


def _select(day: str, batches=()):
    week = {t: ThemeWeek(*n) for t, n in WEEKS[day]["week"].items()}
    before = [
        {t: ThemeWeek(n, n, 0) for t, n in w.items()}
        for w in WEEKS[day]["posts_before"]
    ]
    return rank_themes(week, before, batches)


def _short(themes):
    return tuple(t.split()[0] for t in themes)


def test_the_two_lists_are_the_fourteen_themes():
    both = PUBLIC_AFFAIRS + FAITH_AND_LIFE
    assert len(both) == len(set(both)) == 14
    assert set(both) == {g.group for g in THEME_GROUPS}


def test_floor_is_the_pipelines_floor():
    assert MIN_POSTS == MIN_POSTS_PER_GROUP_FOR_BRIEFING


def test_replay_of_eight_real_batches():
    history: list[tuple[str, ...]] = []
    for day, expected in PICKS.items():
        chosen = _select(day, history[::-1]).chosen
        assert _short(chosen) == expected, day
        history.append(chosen)
    # Nothing in more than two weeks in a row without a real new wave, and
    # twelve of the fourteen themes get a turn in eight weeks.
    assert len({t for week in history for t in week}) == 12


def test_nobody_rests_after_batches_that_wrote_every_theme():
    every = {g.group for g in THEME_GROUPS}
    first = _select("2026-12-24", [every, every])
    assert not any(c.resting for c in first.ranking)
    assert _short(first.chosen[:2]) == ("Hukum", "Lingkungan")


def test_theme_of_the_last_two_batches_rests():
    last = {"Hukum & Keadilan", "Konflik & Geopolitik"}
    result = _select("2026-12-24", [last, last])
    assert not last & set(result.chosen)
    assert last == {c.theme for c in result.ranking if c.resting}
    # Only once in the last two batches: no rest.
    assert "Hukum & Keadilan" in _select("2026-12-24", [last, set()]).chosen


def test_a_new_wave_is_exempt_from_the_rest():
    # 24 Dec: Lingkungan was at 1.46 times its usual share.
    last = {"Lingkungan & Bencana"}
    assert "Lingkungan & Bencana" in _select("2026-12-24", [last, last]).chosen


def test_theme_under_the_floor_never_gets_a_seat():
    week = {t: ThemeWeek(40, 40, 5) for t in PUBLIC_AFFAIRS + FAITH_AND_LIFE}
    week["Toleransi & Lintas-Iman"] = ThemeWeek(29, 29, 29)
    result = rank_themes(week, [week] * 4)
    assert "Toleransi & Lintas-Iman" not in result.chosen
    assert len(result.chosen) == 5


def test_a_resting_theme_beats_an_empty_seat():
    week = {t: ThemeWeek(100, 100, 50) for t in ("Aqidah & Ibadah", "Pendidikan & SDM")}
    rest = {"Aqidah & Ibadah"}
    result = rank_themes(week, [week] * 4, [rest, rest])
    assert result.chosen == ("Pendidikan & SDM", "Aqidah & Ibadah")


def test_unscored_posts_scale_the_useful_count():
    half = {"Hukum & Keadilan": ThemeWeek(posts=200, scored=100, useful=60)}
    result = rank_themes(half, [])
    assert result.ranking[0].useful == 120
    assert result.scored_share == 0.5
    assert rank_themes({}, []).chosen == ()


def test_split_batches_keeps_a_later_resave_in_its_batch():
    thu = datetime(2026, 12, 24, 1, tzinfo=UTC)
    rows = [
        ("Hukum & Keadilan", thu),
        ("Ekonomi & Bisnis", thu + timedelta(days=2)),
        ("Hukum & Keadilan", thu - timedelta(days=6)),
    ]
    assert split_batches(rows) == [
        (thu, {"Hukum & Keadilan", "Ekonomi & Bisnis"}),
        (thu - timedelta(days=6), {"Hukum & Keadilan"}),
    ]


def test_window_ends_at_midnight_in_jakarta():
    late_evening_utc = datetime(2026, 12, 30, 18, 30, tzinfo=UTC)  # 01:30 WIB, 31 Dec
    assert last_midnight(late_evening_utc) == datetime(2026, 12, 31, tzinfo=WIB)


def test_ranking_text_names_the_five_and_warns_when_labels_lag():
    result = _select("2026-12-24")
    text = render(result, datetime(2026, 12, 24, tzinfo=WIB))
    assert "Thu 17 Dec to Wed 23 Dec 2026" in text
    assert text.count("<- chosen") == 5
    assert "provisional" not in text
    late = rank_themes({"Hukum & Keadilan": ThemeWeek(100, 50, 20)}, [])
    assert "provisional" in render(late, datetime(2026, 12, 24, tzinfo=WIB))


async def test_the_automatic_path_writes_only_the_five(monkeypatch):
    result = _select("2026-12-24")
    written = []

    class Session:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return None

    async def fake_select(_session, _as_of):
        return result

    async def fake_generate(group):
        written.append(group)
        if group == result.chosen[1]:
            raise RuntimeError("one theme fails, the rest go on")
        return {"theme_group": group}

    monkeypatch.setattr(briefing, "SessionLocal", Session)
    monkeypatch.setattr(briefing, "select_themes", fake_select)
    monkeypatch.setattr(briefing, "generate_briefing", fake_generate)
    status = await briefing.generate_all_briefings()
    assert tuple(written) == result.chosen
    assert len(status) == 14
    assert [status[t] for t in result.chosen] == [True, False, True, True, True]
    assert {status[t] for t in status if t not in result.chosen} <= {
        "skipped:thin",
        "skipped:not_selected",
    }
