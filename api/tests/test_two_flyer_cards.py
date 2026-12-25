"""Two flyer cards per briefing since 31 Dec 2026: 1 (Pesan Pekan Ini) and 6
(Doa Pekan Ini). They keep their old numbers, so everything downstream must go
by the number in the heading and never by position. Briefings up to 24 Dec 2026
carry six cards and must stay editable."""

import re

import pytest

from api.services import briefing, validate_briefing
from api.services.validate_briefing import (
    FLYER_CARDS,
    apply_daleel_autofixes,
    check_flyer_daleel_alignment,
    flyer_numbers,
    scan_flyer_section_structure,
    scan_flyer_specificity,
)

DALEEL = [
    {"citation": "Sahih Muslim 55", "arabic": "الدين النصيحة", "translation": "a"},
    {"citation": "Sahih al-Bukhari 13", "arabic": "لا يؤمن", "translation": "b"},
]
ADHKAR = [
    {"citation": "Quran 2:201", "arabic": "ربنا آتنا", "translation": "c"},
    {"citation": "Quran 3:8", "arabic": "ربنا لا تزغ", "translation": "d"},
]


def _flyers(*cards: int) -> str:
    out = ["## Dalil & Sumber", "- x", "", "## Pesan Flyer", ""]
    for n in cards:
        pool = ADHKAR if n >= 5 else DALEEL
        out += [
            f"### Pesan Flyer {n} — Judul Kartu",
            "**Headline:** Jujur Sebelum Ditanya",
            f"**Dalil:** {pool[0]['citation']}",
            "",
            f"Isi kartu nomor {n}. Simpan satu nota malam ini.",
            "",
        ]
    return "\n".join(out)


def _kinds(markdown: str, **kwargs) -> list[str]:
    return [w["kind"] for w in scan_flyer_section_structure(markdown, **kwargs)]


def test_a_new_briefing_carries_cards_one_and_six():
    assert FLYER_CARDS == (1, 6)
    assert _kinds(_flyers(1, 6)) == []
    assert _kinds(_flyers()) == []  # the documented empty-pool note


@pytest.mark.parametrize("cards", [(1, 2), (1,), (6, 1), (1, 2, 3, 4, 5, 6)])
def test_other_sets_of_cards_are_refused(cards):
    assert _kinds(_flyers(*cards)) == ["flyer_section_malformed"]


def test_an_old_six_card_briefing_can_still_be_edited():
    old = _flyers(1, 2, 3, 4, 5, 6)
    assert _kinds(old, flyer_cards=flyer_numbers(old)) == []
    # ... but the edit may not lose a card
    assert _kinds(_flyers(1, 6), flyer_cards=flyer_numbers(old)) == [
        "flyer_section_malformed"
    ]


def test_the_second_card_is_reported_and_repaired_as_number_six(monkeypatch):
    pools = []

    def suggest(_paragraph, pool):
        pools.append(pool)
        return pool[1]["citation"]

    monkeypatch.setattr(validate_briefing, "_score_advice_sanity", lambda _p: ("ok", ""))
    monkeypatch.setattr(
        validate_briefing, "_score_paragraph_daleel_fit", lambda _p, _e: "mismatch"
    )
    monkeypatch.setattr(validate_briefing, "_suggest_replacement_daleel", suggest)
    markdown = _flyers(1, 6)
    warnings = check_flyer_daleel_alignment(markdown, DALEEL, ADHKAR)
    assert [(w["where"], w["flyer_index"]) for w in warnings] == [
        ("Pesan Flyer 1", 0),
        ("Pesan Flyer 6", 5),
    ]
    assert pools == [DALEEL, ADHKAR]
    fixed, applied = apply_daleel_autofixes(markdown, warnings)
    assert [a["where"] for a in applied] == ["Pesan Flyer 1", "Pesan Flyer 6"]
    assert "**Dalil:** Sahih al-Bukhari 13" in fixed
    assert "**Dalil:** Quran 3:8" in fixed


def test_a_generic_card_is_named_by_its_number():
    markdown = _flyers(1, 6).replace(
        "Isi kartu nomor 6.", "Ada beberapa kabar tentang korupsi."
    )
    where = [w["where"] for w in scan_flyer_specificity(markdown)]
    assert where and all(w.startswith("Pesan Flyer 6") for w in where)


@pytest.mark.parametrize(
    "name",
    [n for n in dir(briefing) if re.search(r"SYSTEM_PROMPT(_ID|_EN)?$", n)],
)
def test_the_prompts_ask_for_cards_one_and_six_only(name):
    prompt = getattr(briefing, name)
    assert {int(n) for n in re.findall(r"Pesan Flyer (\d)", prompt)} <= {1, 6}
    assert not re.search(r"Pesan Flyer 1\s*[-–]\s*\d|(enam|six) (flyer|kartu|card)", prompt)
