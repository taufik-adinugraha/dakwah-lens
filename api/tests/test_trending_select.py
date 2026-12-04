"""The trending filter keeps the best-scored topics, wherever they sit in the list."""

from __future__ import annotations

from api.services import trending_topics as t


def item(kw: str, score: int, keep: bool = True) -> dict:
    return {"keyword": kw, "keep": keep, "score": score, "reason": "r"}


def test_best_scores_first_and_list_order_does_not_matter():
    kept, _ = t.select_keywords([item("a", 5), item("b", 9), item("c", 7)])
    assert kept == ["b", "c", "a"]


def test_the_late_news_headline_beats_the_early_weak_one():
    weak = [item(f"trend {i}", t.MIN_SCORE) for i in range(t.TOTAL_KEEP_LIMIT)]
    kept, _ = t.select_keywords([*weak, item("kerusuhan", 9)])
    assert kept[0] == "kerusuhan" and len(kept) == t.TOTAL_KEEP_LIMIT


def test_low_scores_rejects_duplicates_and_empty_keywords():
    kept, skipped = t.select_keywords(
        [
            item("korupsi", 8),
            item("Korupsi", 6),  # same keyword, lower score
            item("lirik lagu", t.MIN_SCORE - 1),
            item("gosip", 9, keep=False),
            item("  ", 9),
            {"keyword": "tanpa skor", "keep": True, "reason": "r"},
        ]
    )
    assert kept == ["korupsi"]
    assert [s["kw"] for s in skipped] == ["lirik lagu", "gosip", "tanpa skor"]
