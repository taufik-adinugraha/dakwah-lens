"""The pick of the week on /briefings quotes the briefing word for word (2026-12-26)."""

from __future__ import annotations

import pytest

import api.scripts.manual_briefing as mb

MD = """## Ringkasan Eksekutif

Kultum yang disebut di sini bukan bagiannya.

### Khutbah Jumat — "Rumah yang Berat, Dipikul Bersama"

#### Khutbah Pertama

Hadirin, takwa **tidak dibicarakan** jauh
dari urusan rumah.

### Kultum — "Duduk Sebentar Setelah Salam"

Ada satu kebiasaan kecil.

### Kisah Pendek

Tanpa judul.
"""


def test_the_quote_may_cross_bold_marks_and_line_breaks() -> None:
    quote = "takwa tidak dibicarakan jauh dari urusan rumah."
    assert mb._hub_pick_title(MD, "khutbah", quote) == "Rumah yang Berat, Dipikul Bersama"


def test_without_a_quote_the_title_is_enough() -> None:
    assert mb._hub_pick_title(MD, "kultum", None) == "Duduk Sebentar Setelah Salam"


@pytest.mark.parametrize(
    "quote",
    ["takwa selalu dibicarakan jauh dari urusan rumah.", "Ada satu kebiasaan kecil."],
)
def test_a_quote_from_elsewhere_is_refused(quote: str) -> None:
    with pytest.raises(SystemExit, match="word for word"):
        mb._hub_pick_title(MD, "khutbah", quote)


def test_a_section_without_a_title_is_refused() -> None:
    with pytest.raises(SystemExit, match="no titled kisah"):
        mb._hub_pick_title(MD, "kisah", None)
