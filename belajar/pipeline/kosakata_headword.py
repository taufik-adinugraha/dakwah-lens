"""The headword of a verb whose QAC lemma is a cut-off stem (owner's list of 2026-12-28, item 20).

QAC names some verbs by the stem that is left when the subject's ending is taken off: لَقُوا۟ is filed
under لَقُ, أَحْبَبْتَ under أَحْبَبْ. Those stems are not words, and the list, the path's cards and its
tests showed them. Here such a verb gets a form that stands in the Qur'an instead. Nothing is typed:
a form is a Tanzil token, or a token without the particle written onto its front (وَ, فَ, لَ), and
kosakata_headwords.json names the place it was taken from.

A lemma is cut off (`cut_off`) when no place in the Qur'an has it as a whole word (its own spelling with
no subject ending or nun of emphasis after it) and it does not read as an ordinary verb either: a past
that ends in a fatha or a long a (نَكَثَ), a present that ends in a dhammah or a long vowel (يَصِفُ).

Which form is shown (`choose`), the first that fits:

  1. the word's own recording (kosakata_voice.py), so that what is read is what is heard;
  2. the same without the particle on its front;
  3. another place, first those the first meaning cites, then the most frequent spelling, then the
     first in the mushaf; without a particle before with one.

A place fits when the verb stands there without an object pronoun or a nun of emphasis (رَجَمْنَٰكَ is
"we stoned you", not "stoning"), when its voice is the meaning's (فُتِنُوا۟ "they were tested" does not say
"menguji"), when it is the same verb form (II, III, ...) as the lemma, and when it carries the FIRST
meaning, the one the tests ask: the lemma has one meaning, or that meaning cites the ayah or an ayah with
the same spelling, or QuranEnc's translation of the ayah uses the meaning's own word.

A lemma for which no place fits is not guessed. It keeps QAC's spelling and stands under `doubtful` with
every place it has, for somebody who knows Arabic. Their answer goes under `decided` in the same file,
by hand: the place, and the piece of its token to show when it is not the whole token.

    python3 build_kosakata_headwords.py            # write kosakata_headwords.json (keeps `decided`)
    python3 build_kosakata_headwords.py --check    # exit 1 if it differs from the rule (needs cache)

Standard library only, no LLM.
"""
from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from common import BUCKWALTER, bw_to_ar

FILE = Path(__file__).resolve().parent / "kosakata_headwords.json"
ABOUT = (
    "Verbs whose Quranic Arabic Corpus lemma is a cut-off stem, and the form the list shows instead. "
    "`forms` and `doubtful` are written by build_kosakata_headwords.py from the rule in kosakata_headword.py; "
    "`decided` is written by hand, by somebody who knows Arabic, and wins over the rule: "
    "{lemma: {loc: 'surah:ayah:word', form: the piece of that token to show (left out: the whole token), why}}. "
    "Never type a form that does not stand in the Qur'an."
)
_SHADDAH = "ّ"
_AR_TO_BW = {v: k for k, v in BUCKWALTER.items()}
# The first meaning is itself passive ("dianggap lemah", "terhalang"), as the form is.
_PASSIVE_GLOSS = re.compile(r"(?:di|ter)[a-z]{3}")
_VERB_FORM = re.compile(r"\(([IVX]+)\)")
_UNTAGGED_III = re.compile(r"[^aiuo`A~]a[`A][^aiuo`A~][aiuo]*[^aiuo`A~]")

WHY_OBJECT = "di semua tempatnya ada kata ganti objek atau nun penegas yang menempel"
WHY_VOICE = "bentuk yang berdiri sendiri hanya yang pasif, sedangkan artinya aktif"
WHY_SENSE = "bentuk yang berdiri sendiri tidak terbukti membawa arti pertama, atau berbeda wazan"


def ar_to_bw(ar: str) -> str:
    return "".join(_AR_TO_BW[ch] for ch in ar)


def plain(bw: str) -> str:
    """A stem as QAC's lemma would spell it: no shaddah from the word before, no madd sign."""
    return re.sub(r"^(.)~", r"\1", bw).replace("^", "")


def tense(seg) -> str:
    return next((f for f in seg.flags if f in ("PERF", "IMPF", "IMPV")), "")


def verb_form(seg) -> str:
    """QAC's tag; no tag is form I. Except لَٰمَسْتُمُ, which QAC leaves untagged under lamasa (form I): a long
    a after the first of three letters is form III."""
    m = _VERB_FORM.search(seg.features)
    if m:
        return m.group(1)
    stem = re.sub(r"at[aiuo]?$", "", seg.form) if "3FS" in seg.flags else seg.form  # دَامَتْ is form I
    return "III" if tense(seg) == "PERF" and _UNTAGGED_III.match(stem) else "I"


def is_ending(verb, after) -> bool:
    """Whether the segment after a verb belongs to it: its subject (QAC tags -ū, -tum, -nā, ... PRON, as it
    does an object) or the nun of emphasis. Told apart by their letters, because QAC gives both one tag."""
    if "SUFFIX" not in after.flags:
        return False
    if "EMPH" in after.features:
        return True
    f = after.form
    if f[0] in "w,'" or f in ("A", "A^", "A@", "Ani", "`ni", "na", "n~a", "Y", "Y^", "y"):
        return True
    if tense(verb) != "PERF":
        return False
    # -nā is the subject only of a verb QAC tags 1P: شَغَلَتْنَآ is "they kept us busy"
    return f[0] == "t" or (after.feat.get("PRON") == "1P" and "1P" in verb.flags)


def places(segs: list, tokens: dict) -> dict[str, list[dict]]:
    """{verb lemma: its places in mushaf order}, in the ayat whose words Tanzil and QAC count alike."""
    by_word: dict[tuple[int, int, int], list] = defaultdict(list)
    for g in segs:
        by_word[(g.s, g.a, g.w)].append(g)
    out: dict[str, list[dict]] = defaultdict(list)
    for (s, a, w), gs in sorted(by_word.items()):
        for i, g in enumerate(gs):
            if g.tag != "V" or not g.feat.get("LEM"):
                continue
            own = 1 if i + 1 < len(gs) and is_ending(g, gs[i + 1]) else 0
            token = tokens[(s, a)][w - 1] if (s, a) in tokens else None
            front = "".join(bw_to_ar(x.form) for x in gs[:i])
            if token and not token.startswith(front):
                token = None  # Tanzil writes the particle's hamza another way: not a place to cut
            out[g.feat["LEM"]].append(
                {
                    "loc": f"{s}:{a}:{w}",
                    "ayah": f"{s}:{a}",
                    "key": (s, a, w),
                    "stem": g.form,
                    "whole": not own,
                    "tense": tense(g),
                    "verb_form": verb_form(g),
                    "passive": "PASS" in g.flags,
                    "attached": len(gs) > i + 1 + own or (own and "EMPH" in gs[i + 1].features),
                    "token": token,
                    "form": without_front(token, len(front)) if token else None,
                    "front": front != "",
                }
            )
    return out


def without_front(token: str, front: int) -> str:
    """The token without the particles on its front, and without the shaddah the word before gives its first
    letter (رَّبَطْنَا after a tanwin): no Arabic word starts with one."""
    form = token[front:]
    return form if form.startswith("ٱ") else form[0] + form[1:3].replace(_SHADDAH, "") + form[3:]


def cut_off(lemma: str, own: list[dict]) -> bool:
    """Whether the lemma is a stem and not a word: the module docstring has the rule."""
    same = [p for p in own if plain(p["stem"]) == lemma]
    if any(p["whole"] for p in same):
        return False
    kinds = Counter(p["tense"] for p in same or own)
    kind = kinds.most_common(1)[0][0]
    if re.search(r"(?:a|aY`?|aA|a`)$", lemma) and (kind == "PERF" or not same):
        return False
    return not (kind == "IMPF" and re.search(r"(?:u|uw|iY|iy|aY`?|uwA@)$", lemma))


def says(gloss: str, translation: str) -> bool:
    """Whether the translation uses the meaning's own word: one of its comma-separated parts."""
    text = translation.lower()
    parts = [p.strip().lower() for p in re.sub(r"\(.*?\)", "", gloss).split(",")]
    return any(p and re.search(rf"\b{re.escape(p)}\b", text) for p in parts)


def choose(own: list[dict], same: list[dict], senses: list[dict], heard: str, translation) -> tuple[dict | None, str]:
    """(the place whose form is shown, "") or (None, why none fits). `same`: the places with the lemma's own
    stem, which say what verb form it is; `heard`: the place of the word's recording; `translation`: ayah → QuranEnc's text."""
    first = senses[0]
    cited = set(first["ayat"])
    alone = [p for p in own if p["token"] and not p["attached"]]
    if not alone:
        return None, WHY_OBJECT
    passive_only = all(p["passive"] for p in own if p["ayah"] in cited)
    voiced = [p for p in alone if not p["passive"] or passive_only or _PASSIVE_GLOSS.match(first["id"])]
    if not voiced:
        return None, WHY_VOICE
    usual = Counter(p["verb_form"] for p in same or own).most_common(1)[0][0]
    spelt = {p["token"] for p in own if p["ayah"] in cited}
    fits = [
        p
        for p in voiced
        if p["verb_form"] == usual
        and (len(senses) == 1 or p["ayah"] in cited or p["token"] in spelt or says(first["id"], translation(p["ayah"])))
    ]
    if not fits:
        return None, WHY_SENSE
    freq = Counter(p["form"] for p in alone)
    return min(fits, key=lambda p: (p["loc"] != heard, p["front"], p["ayah"] not in cited, -freq[p["form"]], p["key"])), ""


def load(path: Path = FILE) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def dump(content: dict) -> str:
    return json.dumps(content, ensure_ascii=False, indent=1) + "\n"


def decided_place(lemma: str, ruling: dict, own: list[dict]) -> dict:
    """The place a person chose. ValueError unless this verb stands there and the form is a piece of its token."""
    place = next((p for p in own if p["loc"] == ruling.get("loc")), None)
    if place is None or not place["token"]:
        raise ValueError(f"{lemma}: decided {ruling.get('loc')!r}, where QAC does not have this verb")
    form = ruling.get("form", place["token"])
    if not form or form not in place["token"]:
        raise ValueError(f"{lemma}: decided {form!r}, which is no piece of {place['token']!r} at {place['loc']}")
    return {**place, "form": form}


def table(entries: list[dict], own: dict[str, list[dict]], lemmas: dict, pins: dict, decided: dict, translation, bare_lemma, headword, translit) -> dict:
    """kosakata_headwords.json. `entries` are the verbs of kosakata.lemma_table, most frequent first."""
    forms, doubtful = {}, {}
    for e in entries:
        lem = e["lemma"]
        ruling = decided.get(lem)
        stem = plain(bare_lemma(lem))
        if not cut_off(stem, own[lem]):
            if ruling:
                raise ValueError(f"{lem}: decided, but its lemma is a whole word")
            continue
        senses, heard = lemmas[lem]["senses"], pins[lem]["loc"]
        same = [p for p in own[lem] if plain(p["stem"]) == stem]
        place, why = (decided_place(lem, ruling, own[lem]), "") if ruling else choose(own[lem], same, senses, heard, translation)
        entry = {"rank": e["rank"], "meaning": senses[0]["id"], "old": headword(lem), "old_translit": e["translit"]}
        if place:
            forms[lem] = {**entry, "new": place["form"], "translit": translit(ar_to_bw(place["form"])), "loc": place["loc"], "token": place["token"], "heard": place["loc"] == heard}
        else:
            seen = {}
            for p in own[lem]:
                if p["token"]:
                    seen.setdefault(p["token"], p["loc"])
            doubtful[lem] = {**entry, "why": why, "heard": heard, "seen": [{"loc": loc, "token": token} for token, loc in seen.items()]}
    unknown = sorted(set(decided) - set(forms))
    if unknown:
        raise ValueError(f"decided for no cut-off verb: {unknown[:5]}")
    return {"_about": ABOUT, "decided": decided, "forms": forms, "doubtful": doubtful}


def problems(content: dict) -> list[str]:
    """What the file alone can show (CI has no corpus)."""
    out = []
    forms, doubtful, decided = (content.get(k) or {} for k in ("forms", "doubtful", "decided"))
    for lem in sorted(set(forms) & set(doubtful)):
        out.append(f"{lem}: both given a form and doubtful")
    for lem in sorted(set(decided) - set(forms)):
        out.append(f"{lem}: decided, but the form is not in the file; run build_kosakata_headwords.py")
    for lem, f in forms.items():
        letters = lambda s: s.replace(_SHADDAH, "")
        if not f.get("new") or letters(f["new"]) not in letters(f.get("token", "")):
            out.append(f"{lem}: {f.get('new')!r} is no piece of {f.get('token')!r}, the word at {f.get('loc')}")
        if f.get("new") == f.get("old"):
            out.append(f"{lem}: still shows the cut-off stem {f.get('old')!r}")
        if not re.fullmatch(r"[1-9]\d{0,2}:[1-9]\d{0,2}:[1-9]\d{0,2}", str(f.get("loc"))):
            out.append(f"{lem}: {f.get('loc')!r} is not a word's place")
    return out
