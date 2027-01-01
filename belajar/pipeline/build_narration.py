#!/usr/bin/env python3
"""Writes the guided-lesson narration manifests, belajar/content/narration/<slug>.json for every
lesson surah plus shared.json, from content/<slug>.json, content/library.json and the
pronunciation dictionary authored/pronunciation.json. Deterministic: templates + content fields,
no LLM, no network. Standard library only; run from belajar/pipeline:

    python3 build_narration.py           # write the manifests (audio of unchanged lines is kept)
    python3 build_narration.py --check   # exit 1 if a manifest on disk differs from a fresh build
    python3 build_narration.py --show al-fatihah:1:   # print the lines whose id starts with this
    python3 build_narration.py --write-pending   # rewrite authored/curriculum.pending.json from what
                                         # the lines (and the quiz) still say before its lesson

Manifest (version 2): {"version", "voice": null | {id, name, model}, "lines": {id: {"text",
"display", "highlight", "focus", "audio"?, "tokens"?}}}. Ids follow the step-id contract
(validate_narration.py docstring); a line whose spoken text would be longer than
validate_narration.MAX_LINE characters is split at sentence (then clause) ends into "<id>:a",
"<id>:b", …, which a player reads in order in place of "<id>".

Each line is written three ways, from one prose sentence:

1. the PROSE (Latin, quotes and brackets kept): the lesson's words of explanation with numbers
   spelled out, "QS" expanded, honorifics in full ("Allah subhanahu wa ta'ala", "Nabi Muhammad
   shallallahu 'alaihi wa sallam"), no Arabic script and no transliteration diacritics, every
   Qur'anic word replaced by its place ("kata kedua"), meanings introduced with "yang artinya",
   and "klik" (never "ketuk"). validate_narration.check_text guards it.
2. `text`, the SPOKEN text, exactly what is sent to the voice: each grammar term of the
   pronunciation dictionary (operator-approved by ear) said from its `speak` value — Arabic script
   (نَعْت, كَسْرَة, حَرْف جَرّ), or a fixed Latin respelling for a heavy letter (idhofah, mudhof
   ilaih, dhommah, dhomir) and the Name (Alloh) — then normalised for speech (tts_text: quotes
   dropped, brackets become commas).
3. `display`, the caption: the same sentence with each dictionary term in its display form
   ("na’t (نَعْت)", "idhafah (إِضَافَة)", "Allah") and a letter shown as in the ayah (بِ; the focus
   word's own first letter, لَ of lahu), never by its spelled-out name, and alone: "huruf بِ", not
   "huruf ba’ (بِ)" (operator 2026-10-17; the article stays "alif lam (ال)"). Saying the display
   (validate_narration Lexicon.speech_of_display) gives `text` exactly.

The narrator never voices a Qur'anic word, in Arabic or in transliteration (plan §6.1 A1). Prose
from the lessons names words in SKB transliteration; `Sanitiser` replaces every such mention with
the word's place, which the screen highlights: "kata ini" (the word the line is about), "kata
kedua", "kata pertama dan kedua", "kata kedua sampai keempat", or, for one word of another ayah,
the word itself with its meaning, a named word (2026-10-17: "kata {{!1:6:2}} yang artinya “jalan”
di ayat keenam", shown "ٱلصِّرَٰطَ (aṣ-ṣirāṭa)" and, its letters being heavy, not said: "kata yang
artinya jalan"; a simple word, "kata {{1:1:2}} yang artinya “Allah”", is said "kata Allohi yang
artinya Allah"; a phrase by its meaning alone — a phrase of an EARLIER ayah by its words too). A
word of an EARLIER ayah is cited by the ordinal of its ayah, "… di ayat pertama", because this ayah
depends on it (operator 2026-10-18, refining rule 29 of 2026-10-17: comparisons with earlier ayat
stay out, dependencies are said; validate_narration.continuation_problems holds every such
citation to the authored `continues` data); a word of the ayah
named by its place and its meaning gets the word too (`name_places`, rule 26). The prefixed particles are named by their letters (bi- → huruf ba', li- → huruf lam,
wa → wawu, the lā of wa lā → huruf nafi) where an authored line does not name the particle itself
({{1:1:1/bi}}, said "bi"), and pronoun suffixes (-nā, -ta, -him, -hū) become "akhiran". What stays is grammar vocabulary (mubtada', majrur, isim fa'il), scholars' names and
non-Qur'anic Arabic examples (abtadi'u, naffas), folded to plain letters; the ones the dictionary
has are then spoken from it.

`highlight` and `focus` say what the stage shows while the line plays (validate_narration.line_view):
the whole ayah ([0]) for intro/recite/structure/recap, word n (and its word card) for w${n}, the
words the step occurs on for concept:${id} (the words tagged with a whole record and the words of
its structure groups; the majrur words for the step majrur).

WHERE a "Konsep baru" line is said comes from the CURRICULUM (operator-approved 2026-10-13,
docs/belajar-research/kurikulum-dasar.md, plan L26; curriculum.py, content/curriculum.json, written
by build_curriculum.py before this runs): an ayah says one for each step its lesson teaches that
has a text, in the order the curriculum lists them — "concept:<record id>" from a whole Konsep
record's title and summary (the id the line had before, so a text that did not change keeps its
audio), "concept:<step id>" from a step's own text (a part of a record: majrur, marfu', manshub;
or no record: alif lam). A next-level record gets no line anywhere. Until then a record's line was
said in the ayah of its first example (5, 3, 1, 1, 8, 2, 6 lines on Al-Fatihah; now at most three).

The lesson map (operator 2026-10-13, plan L23 and L26; lessonmap.py, content/map/<slug>.json,
written by build_map.py before this runs): in a surah that has one, every ayah opens, right after
"recite", with one step per group of its card, one sentence per line — "map:new" (what is new);
"map:again" (which of the steps learnt so far come up again here, by name, standing on its own),
only once something was learnt — until 2026-10-17 after "map:learnt", every step learnt so far by
count and name, which the operator removed ("better to remove this line in every ayat
beginning"): the count of what was learnt is said only in "map:total"; "map:later" (what is here and taught later, by
name, and how many next-level topics) and "map:focus" (the reassurance: that need not be learnt
now, focus on the new steps), only when there is any — and gets "learned" (what was new) and
"map:total" (the running total, every step by name) right before "recap". Since 2026-10-15 every
counted group is named whole (operator: "always re-mention what they are"). Built from the map's
names (map_new / map_again / map_later / map_focus / map_closing / map_total below),
read back by validate_narration.map_problems. A surah without a map file gets none of them.

No term before its lesson (decision 7; curriculum.too_early): the dictionary terms a line's prose
uses (Lexicon.latin_matches, before the line is split; each mapped to its library.terms.json id
through its Arabic) are owned by a step of this ayah's lesson or an earlier one, or free. What the
lessons written before the curriculum still say too early is listed in
authored/curriculum.pending.json and held both ways (a new violation fails, a stale entry fails);
--write-pending rewrites that file from what is found.

Word composition and the harakat primer (operator 2026-10-10, narration rule 14; compose.py,
content/compose/<slug>.json): the ayah that opens with the primer gets "primer:${k}" lines after
"recite", one per `say` of the primer's frames; a word with a composition gets, after its w${n}
line, "w${n}:compose:${k}" lines, one per `say` of its frames, and its w${n} line becomes the gloss
plus the composition's `lead` ("Kata ini terdiri dari dua bagian.") instead of the word's `why`,
which the frames now say part by part. Each such line carries `frame` (the animation frame shown
while it plays). Its prose is authored to be spoken as written: the sanitiser runs in STRICT mode
(a Qur'anic word in it stops the build instead of being replaced by a place), and a letter term
is shown as the frame pins it or its tiles write it (validate_narration.line_letters). Letter names
are spoken from the dictionary too (huruf مِيم, the article "alif lam"; operator 2026-10-10: no
Latin letter names to the voice).
"""
from __future__ import annotations

import argparse
import json
import re
import sys

import curriculum as CUR
import lessonmap as LM
import quiz as Q
import validate_narration as V
from common import SURAHS, num_id, ordinal

# Surahs cited in prose as "QS n:m" (fail loudly on any other): spoken "Surah <name> ayat <m>".
CITED_SURAH = {6: "Al-An'am"}

# Indonesian numbers in words (num_id, ordinal): common.py, shared with quiz.py, whose warm-up
# explanations name a word by its place as the narrator does.

# Speech normalisation (quotes, brackets, ellipsis): validate_narration.tts_text, shared with the
# validator so both read a caption the same way.
tts_text = V.tts_text


# ------------------------------------------------------------------ prose → narration
AYN_LEAD = {"athaf", "athf", "illah", "abbas"}  # 'athaf etc.: an ayn apostrophe, not a quote
ARABIC_LETTER_NAME = {
    "ا": "alif", "ب": "ba'", "ت": "ta'", "ث": "tsa'", "ج": "jim", "ح": "ha'",
    "خ": "kha'", "د": "dal", "ذ": "dzal", "ر": "ra'", "ز": "zai", "س": "sin",
    "ش": "syin", "ص": "shad", "ض": "dhad", "ط": "tha'", "ظ": "zha'", "ع": "'ain",
    "غ": "ghain", "ف": "fa'", "ق": "qaf", "ك": "kaf", "ل": "lam", "م": "mim",
    "ن": "nun", "و": "wawu", "ه": "ha'", "ء": "hamzah", "ي": "ya'",
}
PARTICLE_NAME = {("wa",): "wawu", ("la",): "huruf nafi"}
CLASSIFIER = re.compile(r"(?:huruf jar|huruf|kata kerja|kata)\s$", re.I)
# A word class right before a mention: "kata perintah qul" reads "kata perintah, yaitu kata pertama".
NAMED_BY = re.compile(r"\b(?:kata (?:perintah|kerja|ganti|depan|sambung)|huruf (?:jar|nafi|'athaf))\s$", re.I)


# Phrasings of the lesson prose that cannot be spoken as they are, rewritten in the raw prose
# (SKB transliteration) before the mentions are mapped to places. Each says why.
PRE_REWRITES: list[tuple[str, str]] = [
    # ‘alā is the FRONT of ‘alaihim (1:7:4, 1:7:7), not the word: "kata ini adalah huruf jar"
    # would be wrong, and ‘alā itself is Qur'anic (validate_narration ALIASES). Name its meaning.
    # It is never spoken, in Arabic either (operator 2026-10-10: pronunciation.json has no عَلَى).
    (r"‘Alā adalah huruf jar\b", "Bagian depan kata ini adalah huruf jar yang artinya “atas”"),
    # The Huruf jar concept's third example is that same ‘alā. Renamed "huruf jar" it would define
    # the term by itself ("huruf jar … seperti …, dan huruf jar yang artinya atas"): the line keeps
    # the two examples this ayah shows, bi- and li- (fixer review, 2026-10-10).
    (r", li- “bagi”, dan ‘alā “atas”", " dan li- “bagi”"),
    # … and those two are shown and said as they are written, the letter with its harakat (operator
    # 2026-10-17: "it's better to say bi instead of ba, and only show the arabic one"):
    # validate_narration "named words".
    (r"\bbi- “dengan” dan li- “bagi”", "{{1:1:1/bi}} yang artinya “dengan”, dan {{1:2:2/li}} yang artinya “bagi”"),
    # An open gloss ("yang banyak …") would be spoken as a fragment: 113:4's word card gives the
    # whole meaning of the same form, "yang banyak meniup".
    (r"bentuk mubalaghah \(“yang banyak …”\)", "bentuk mubalaghah (“yang banyak meniup”)"),
    # The lesson CARD's wording; the stage shows the mushaf line, not that card.
    (r" di kartu ini\b", ""),
    # A place inside a place ("kata kedua dalam kata kedua sampai keempat") cannot be followed by ear.
    (r"seperti huwa dalam huwa Allāhu aḥad menurut banyak ulama",
     "seperti huwa menurut banyak ulama, yang isinya ialah Allāhu aḥad"),
    # A title that is only the particle ("Lam: …") would be read "Kata pertama: …": the particle is
    # named as the curriculum names its step (authored/curriculum.json nafi-lam), so the "Konsep baru"
    # line opens with the name the lesson map gives it (validate_narration.map_problems; 2026-10-19,
    # when Al-Ikhlas's map was switched on; until then "Huruf yang menafikan dan menjazmkan").
    (r"^Lam: menafikan dan menjazmkan", "Huruf nafi yang menjazmkan: menafikan dan menjazmkan"),
    # Concept titles that end in an open fragment ("kata pelaku: “yang ...”", "kata “yang di-”",
    # "kata kerja pasif: “di-…”") cannot be read aloud: spoken they end "yang....", "yang di.",
    # "berawalan di.". The title names the concept; its summary, the next sentence, explains it.
    (r"^Isim fa'il \(kata pelaku: “yang \.\.\.”\)$", "Isim fa'il, yaitu kata pelaku"),
    (r"^Isim maf'ul \(kata “yang di-”\)$", "Isim maf'ul, yaitu kata bagi yang dikenai perbuatan"),
    (r"^Fi'il majhul \(kata kerja pasif: “di-…”\)$", "Fi'il majhul, yaitu kata kerja pasif"),
    # The Kalimah title lists the three word classes with the gloss after the list; spoken, the
    # gloss goes with the name, and the classes read as a list ("…, dan huruf"). The list stays in
    # the title although the summary names each kind again with its meaning: the quiz counts a kind
    # as taught where a concept's title names it (quiz.py defined_terms), and "huruf" is an ordinary
    # word anywhere else (tried and reverted in the audit of lesson zero, 2026-10-14).
    (r"^Kalimah: isim, fi'il, huruf \(tiga jenis kata\)$", "Tiga jenis kalimah, atau kata: isim, fi'il, dan huruf"),
    # The quiz explanations speak the words' `why` (2026-10-11). A Latin term inside an Indonesian
    # verb ("di-'athaf-kan") cannot be said from the dictionary: the verb is said in Indonesian,
    # the term on its own.
    (r"\bdi-'athaf-kan\b", "disambungkan dengan 'athaf"),
    # The Arabic name of a position in brackets after its Indonesian one ("kedudukan rafa' (mahall
    # raf')") says the same thing again: the Indonesian is said.
    (r" \(mahall (?:raf'|nashb|jarr)\)", ""),
    # An aside in brackets is its own clause, not a gloss of the word before it ("berkedudukan jar
    # (sebagian ulama …)" would be said "jar, yaitu sebagian ulama …").
    (r" \((sebagian ulama [^()]+)\)", r"; \1"),
    # The ayah a structure continues, by its ordinal (operator 2026-10-18: "Ayat ini melanjutkan
    # ayat kedua."), as the citations of its words say it.
    (r"\b([Aa]yat ini (?:masih )?melanjutkan ayat) (\d+)\b", r"\1 ke-\2"),
]


# How the narration words meanings and terms (operator review of the Al-Fatihah 1 preview,
# 2026-10-10), applied to the sanitised prose. A meaning is introduced with "yang artinya", never
# bare quotes or "yang berarti"; the letter of a prefixed preposition is named after "huruf jar".
_PLACE = (rf"(?:[Kk]ata (?:ini|{V.ORDINAL}(?: (?:dan|sampai) {V.ORDINAL})?)|[Aa]khiran)")
_GLOSSED = r"(?:[Hh]uruf (?:jar )?(?:ba'|lam)|[Hh]uruf jar|[Ww]awu|abtadi'u|ibtida'i|hada|naffas)"
PHRASING: list[tuple[str, object]] = [
    # The noun inside the line's own word glossed by one word ("kata ism (nama)" → "kata ini (nama)")
    # would read as the meaning of the whole word on screen: the line already gave that.
    (r"\b(kata ini) \([A-Za-z]+\)(?= didahului)", r"\1"),
    # A word place or a pronoun suffix with its meaning in brackets: "kata pertama, yang artinya
    # “katakanlah”, adalah …", "akhiran, yang artinya “kami”, …".
    (rf"\b({_PLACE}) \(“([^”()]+)”\)", r"\1, yang artinya “\2”,"),
    (rf"\b({_PLACE}) \(([A-Z][a-z]*)\)", r"\1, yang artinya “\2”,"),
    # A letter, a particle or a non-Qur'anic Arabic example with its meaning: "huruf lam yang
    # artinya “bagi”", "abtadi'u yang artinya “aku memulai” (pendapat ulama Kufah)".
    (rf"\b({_GLOSSED}) \(“([^”()]+)”(?:; ([^()]+))?\)",
     lambda m: f"{m.group(1)} yang artinya “{m.group(2)}”" + (f" ({m.group(3)})" if m.group(3) else "")),
    (rf"\b({_GLOSSED}) \(([a-z]+)\)", r"\1 yang artinya “\2”"),
    (rf"\b({_GLOSSED}) “", r"\1 yang artinya “"),
    (r"\byang berarti “", "yang artinya “"),
    # A grammar term with its meaning in brackets or bare quotes (fixer review, 2026-10-10):
    # "bentuk mubalaghah (“yang banyak meniup”)" → "bentuk mubalaghah, yang artinya “yang banyak
    # meniup”,", "(keterangan waktu “apabila”)" → "(keterangan waktu yang artinya “apabila”)",
    # "(pasif: “diperanakkan”)" → "(pasif), yang artinya “diperanakkan”,", "huruf jar (kata
    # depan) “dari”" → "huruf jar (kata depan) yang artinya “dari”". Not an example: "(misalnya
    # “tetap”)" and "(sandaran kata: “nama Allah”)" give an instance, not a meaning, and stay.
    (r"\b(bentuk [a-z']+|sya'n) \(“([^”()]+)”\)", r"\1, yang artinya “\2”,"),
    (r"\((?!(?:misalnya|seperti|contoh(?:nya)?)\b)([a-z][a-z' ]*[a-z']) “([^”()]+)”\)", r"(\1 yang artinya “\2”)"),
    (r"\(pasif: “([^”()]+)”\)", r"(pasif), yang artinya “\1”,"),
    (r"\) “", ") yang artinya “"),
    # "huruf jar ba'" → "huruf jar, yaitu huruf ba'" (right after another "yaitu": "huruf jar ba',").
    (r"(?<!yaitu )\b([Hh]uruf) jar (ba'|lam)(?![\w'])( yang artinya)?",
     lambda m: f"{m.group(1)} jar, yaitu huruf {m.group(2)}" + (", yang artinya" if m.group(3) else "")),
    (r"(?<=yaitu )([Hh]uruf jar (?:ba'|lam)) yang artinya", r"\1, yang artinya"),
    # A meaning followed by more of the sentence is closed by a comma ("huruf jar yang artinya
    # “dari”, yang mabni …"); a place right after it ("… di ayat dua") stays attached.
    (rf"(\b{_GLOSSED},? yang artinya “[^”]+”)(?= (?!di\b|pada\b)[a-z])", r"\1,"),
    # The case sign is what the ear hears: "Akhirnya dibaca kasrah, karena …".
    (r"\bAkhirnya (kasrah|dhammah|fathah|kasratain|dhammatain|fathatain|sukun)((?: bertanwin)?) karena\b",
     r"Akhirnya dibaca \1\2, karena"),
    # A Latin suffix glued to a term the dictionary speaks would be read as part of it.
    (r"\bmudhaf ilaih-nya\b", "mudhaf ilaih baginya"),
    (r",\s*([,.;:!?)])", r"\1"),
]


def phrasing(t: str) -> str:
    for pat, repl in PHRASING:
        t = re.sub(pat, repl, t)
    return t


def _cap(s: str) -> str:
    return s[:1].upper() + s[1:]


def _at_sentence_start(out: str) -> bool:
    o = out.rstrip()
    return not o or o[-1] in ".!?" or o.endswith(("”.", "”"))  # noqa: E501


def quotes_to_typographic(t: str) -> str:
    """'kami' → “kami” (single-quoted Indonesian glosses); 'athaf, mubtada' stay."""
    def rep(m: re.Match) -> str:
        inner = m.group(1)
        if V.key(inner.split()[0]) in AYN_LEAD:
            return m.group(0)
        return f"“{inner}”"
    return re.sub(r"(?<![\w'‘’])'([A-Za-z][^'\n]*?[A-Za-z-])'(?![\w])", rep, t)


class Sanitiser:
    def __init__(self, lessons: dict[str, dict]):
        self.forms = V.Forms(lessons)
        self.order = {sp.surah: i for i, sp in enumerate(SURAHS)}
        # Each lesson word's gloss: a word of ANOTHER ayah is named by its meaning, because the
        # stage numbers only the words of the ayah on screen.
        self.gloss: dict[tuple[int, int, int], str] = {}
        self.word: dict[tuple[int, int, int], tuple[str, str]] = {}  # its bytes and transliteration
        for lesson in lessons.values():
            for a in lesson["ayat"]:
                for w in a["words"]:
                    s, ay, wi = (int(x) for x in w["loc"].split(":"))
                    self.gloss[(s, ay, wi)] = V.fold(w["gloss"])
                    self.word[(s, ay, wi)] = (w["ar"], w["translit"])

    # -- resolving a mention to word places
    def _rank(self, loc, kind, S, A, W, prev, N, seen):
        """Lower is better. Inside the current ayah: the line's own word, then the word this line
        mentioned most recently, then the one nearest the previous mention of the same clause,
        then the full form before a part. Elsewhere: the explicit "di ayat N", the nearest
        preceding ayah of the surah, the following ones, then other surahs in mushaf order."""
        s, a, w = loc
        part = 0.001 if kind == "part" else 0.0
        if N is not None and s == S and a == N:
            return (0, 0, w + part)
        if (s, a) == (S, A):
            if W is not None and w == W:
                return (1, 0, 0)
            recent = len(seen) - max(i for i, x in enumerate(seen) if x == loc) if loc in seen else 999
            dist = abs(w - prev[2]) if prev and prev[:2] == (S, A) else 0
            return (2, recent, dist + part + w / 1000)
        if s == S and a < A:
            return (3, 0, (A - a) + part + w / 1000)
        if s == S:
            return (4, 0, (a - A) + part + w / 1000)
        return (5, 0, self.order.get(s, 99) * 1000 + a + part + w / 1000)

    def _resolve(self, group, S, A, W, prev, N, seen):
        """[(s, a, [w…])]: one place for a run of mentions, or one per mention."""
        if len(group) > 1:
            starts = []
            for loc0, kind0 in group[0][3]:
                s, a, w = loc0
                if all(any(c[0] == (s, a, w + j) for c in m[3]) for j, m in enumerate(group)):
                    starts.append((self._rank(loc0, kind0, S, A, None, prev, N, seen), loc0))
            if starts:
                s, a, w = min(starts)[1]
                return [(s, a, list(range(w, w + len(group))))]
        out = []
        for m in group:
            best = min(m[3], key=lambda c: self._rank(c[0], c[1], S, A, W, prev, N, seen))
            s, a, w = best[0]
            out.append((s, a, [w]))
            prev = best[0]
        return out

    def _phrase(self, place, S, A, W, prep, meaning=None):
        """A word of this ayah by its place, which the stage numbers ("kata kedua", "kata ketiga
        dan keempat"); one word of another ayah as a named word with its meaning ("kata
        {{1:6:2}} yang artinya “jalan”", 2026-10-17, and " di ayat keenam" from an ayah before it:
        `_where`), a phrase by its meaning alone
        ("frasa yang artinya “dari kejahatan”"), which a listener can follow without seeing it.
        `meaning`: the gloss the prose already gives right after the mention."""
        s, a, ws = place
        if len(ws) == 1 and (s, a) == (S, A) and ws[0] == W:
            return "kata ini"
        if (s, a) == (S, A):
            if len(ws) == 1:
                return f"kata {ordinal(ws[0])}"
            if len(ws) == 2:
                return f"kata {ordinal(ws[0])} dan {ordinal(ws[1])}"
            return f"kata {ordinal(ws[0])} sampai {ordinal(ws[-1])}"
        g = meaning or " ".join(self.gloss[(s, a, w)] for w in ws)
        named = lambda w: V.named_markup(f"{s}:{a}:{w}", *self.word[(s, a, w)])  # noqa: E731
        # One word is named with the word itself, its bytes and transliteration (operator
        # 2026-10-17: "should also mention the arabic word not only artinya. apply this in similar
        # sentences"; validate_narration "named words"); a phrase by its meaning — and, when it is
        # a phrase of an EARLIER ayah that this one depends on (lam yalid, min syarri: operator
        # 2026-10-18, "mention which word"), by its words too.
        if len(ws) == 1:
            core = f"kata {self._hold(named(ws[0]))} yang artinya “{g}”"
        elif s == S and a < A:
            core = f"frasa {self._hold(' '.join(named(w) for w in ws))} yang artinya “{g}”"
        else:
            core = f"frasa yang artinya “{g}”"
        return core + self._where(place, S, prep, A)

    @staticmethod
    def _where(place, S, prep, A=None) -> str:
        """ " di ayat N" after a word of another ayah of the surah. An EARLIER ayah is named only
        because this one depends on it (operator 2026-10-18, refining rule 29 of 2026-10-17: "we need
        to remind some ayat is continuing previous ayat … mention which word"; a comparison is never
        worded here), by its ordinal: "bagi kata بِرَبِّ (birabbi) yang artinya “kepada Tuhan” di ayat
        pertama" — validate_narration holds each such citation to the authored continuation data."""
        s, a, _ = place
        if s != S:
            return ""
        if A is not None and a < A:
            return f" {prep or 'di'} ayat {ordinal(a)}"
        return f" {prep or 'di'} ayat {num_id(a)}"

    def replace_mentions(self, t: str, S: int, A: int, W: int | None) -> str:
        found, toks = self.forms.mentions(t)
        keep = []
        for m in found:
            start, end, k, cands, i, n = m
            orig = t[start:end]
            if orig == "Allah" and not (i > 0 and toks[i - 1][0] == "lafaz"):
                continue  # Indonesian use of the Name (gets its honorific later), not a mention
            if k in self.forms.surah_name_keys and orig[:1].isupper():
                continue  # a surah name ("Surah " is added later)
            if k == ("lam",) and V._letter_context(toks, i, t):
                continue  # the letter's name ("huruf lam", "alif lam"), as the guard reads it
            keep.append(m)
        groups: list[list] = []
        for m in keep:
            if groups and t[groups[-1][-1][1]:m[0]] == " ":
                groups[-1].append(m)
            else:
                groups.append([m])
        out = ""
        cur = 0
        prev = None  # (s, a, w) of the previous mention, and where it ended
        prev_end = 0
        seen: list[tuple[int, int, int]] = []
        for g in groups:
            start, end = g[0][0], g[-1][1]
            pre = t[cur:start]
            if prev and re.search(r"[.;]", t[prev_end:start]):
                prev = None  # proximity counts only inside one clause
            if len(g) == 1 and g[0][2] in PARTICLE_NAME:
                name = PARTICLE_NAME[g[0][2]]
                out += pre + (_cap(name) if _at_sentence_start(out + pre) else name)
                cur = end
                continue
            absorbed = None
            am = re.search(r"\b([Kk]ata|[Ll]afaz)\s$", pre)
            if am:
                absorbed = am.group(1)
                pre = pre[:am.start()]
            follow = t[end:]
            nm = re.match(r" (di|pada) ayat (\d+)", follow)
            N = int(nm.group(2)) if nm else None
            places = self._resolve(g, S, A, W, prev, N, seen)
            prep = None
            if nm and len(places) == 1 and places[0][0] == S and places[0][1] == N and N != A:
                prep = nm.group(1)
                end += len(nm.group(0))
            if t[end:end + 4] == "-nya":
                end += 4
            glossed = bool(re.match(r" ?\(?“", t[end:]))
            here = len(places) == 1 and places[0][:2] == (S, A)
            self_only = here and places[0][2] == [W]
            if glossed and CLASSIFIER.search(pre) and not absorbed and (self_only or not here):
                out += pre.rstrip()  # "huruf jar min (“dari”)" names the particle: "huruf jar (“dari”)"
                cur = end
                continue
            elsewhere = len(places) == 1 and not here
            meaning = None
            gm = re.match(r" \(“([^”]*)”\)| “([^”]*)”", t[end:]) if elsewhere else None
            if gm:
                # "a‘ūżu (“aku berlindung”)" in another ayah: that gloss IS the meaning to say.
                meaning = gm.group(1) or gm.group(2)
                end += len(gm.group(0))
            if elsewhere and absorbed and absorbed.lower() == "lafaz" and g[0][2] == ("allah",):
                # "lafaz Allah di ayat 2": the Name, said in Indonesian (quoted: not a recitation).
                phrase = "lafaz “Allah”" + self._where(places[0], S, prep, A)
            else:
                phrase = " ".join(self._phrase(p, S, A, W, prep, meaning) for p in places)
            if (len(places) == 1 and places[0][0] == S and places[0][1] < A and re.search(r" ayat [a-z]+$", phrase)
                    and t[end:].startswith(" yang ")):
                phrase += ","  # "… di ayat pertama, yang majrur": the citation closes before the clause goes on
            if t[end:].startswith(" mashdariyyah"):
                phrase = "huruf"  # "mā mashdariyyah" names a kind of particle
            if phrase.endswith("kata ini") and t[end:].startswith(" ini"):
                end += 4  # "frasa lahū ini" → "frasa kata ini", not "kata ini ini"
            if not absorbed and phrase.startswith("kata") and NAMED_BY.search(pre):
                pre = pre.rstrip() + ", yaitu "  # "kata perintah qul" → "kata perintah, yaitu kata pertama"
            if absorbed and absorbed[0].isupper() or _at_sentence_start(out + pre):
                phrase = _cap(phrase)
            out += pre + phrase
            cur = end
            for p in places:
                seen.extend((p[0], p[1], w) for w in p[2])
            last = places[-1]
            prev = (last[0], last[1], last[2][-1])
            prev_end = end
        out += t[cur:]
        # "waswasa–yuwaswisu" (past–present of one verb) → one place, not "kata kedua–kata kedua"
        return re.sub(r"\b((?:[Kk]ata) [a-z]+(?: (?:di|pada) ayat [a-z]+)?)–\1\b", r"\1", out)

    # -- the other steps
    @staticmethod
    def particles(t: str) -> str:
        def rep(m: re.Match) -> str:
            name = {"b": "ba'", "l": "lam"}[m.group(1)[0].lower()]
            before = t[:m.start()]
            if re.search(r"\bhuruf(?: jar)?\s$", before, re.I):
                return name
            word = f"huruf {name}"
            return _cap(word) if _at_sentence_start(before) else word
        return re.sub(r"(?<![\w'‘’-])([Bb]i|[Ll]i)-(?![\w'‘’])", rep, t)

    @staticmethod
    def suffixes(t: str) -> str:
        t = re.sub(r"(?<![\w'‘’-])al-(?![\w'‘’])", "alif lam", t)  # the bare article "al-"
        t = t.replace("-ūna/-īna", "akhiran una dan ina")
        t = re.sub(r"(?<![\w'‘’])-(ūna|īna)(?![\w'‘’])",
                   lambda m: f"akhiran {V.fold(m.group(1))}", t)
        return re.sub(r"(?<![\w'‘’])-(nā|ta|him|hū)(?![\w'‘’])", "akhiran", t)

    @staticmethod
    def arabic_letters(t: str) -> str:
        def rep(m: re.Match) -> str:
            letters = m.group(0).split()
            if any(len(x) != 1 or x not in ARABIC_LETTER_NAME for x in letters):
                raise SystemExit(f"Arabic text in prose that is not a letter list: {m.group(0)!r}")
            names = [ARABIC_LETTER_NAME[x] for x in letters]
            return names[0] if len(names) == 1 else ", ".join(names[:-1]) + ", dan " + names[-1]
        return re.sub("[؀-ۿ]+(?: [؀-ۿ]+)*", rep, t)

    @staticmethod
    def qs(t: str) -> str:
        def rep(m: re.Match) -> str:
            s, a = int(m.group(1)), int(m.group(2))
            if s not in CITED_SURAH:
                raise SystemExit(f"QS {s}:{a}: add surah {s} to CITED_SURAH")
            return f"Surah {CITED_SURAH[s]} ayat {num_id(a)}"
        return re.sub(r"\bQS\.? (\d+):(\d+)\b", rep, t)

    @staticmethod
    def numbers(t: str) -> str:
        t = re.sub(r"\bke-(\d+)\b", lambda m: ordinal(int(m.group(1))), t)
        if re.search(r"\d+[:.]\d+", t):
            raise SystemExit(f"unexpected number pattern in prose: {t!r}")
        return re.sub(r"\d+", lambda m: num_id(int(m.group(0))), t)

    @staticmethod
    def honorifics(t: str) -> str:
        quoted = [(m.start(), m.end()) for m in V.QUOTED.finditer(t)]
        out, cur = "", 0
        for m in re.finditer(r"\bNabi(?: Muhammad)?\b(?! shallallahu)|\bAllah\b(?![\w'‘’-])(?! subhanahu)", t):
            if any(s <= m.start() < e for s, e in quoted):
                continue
            hon = " shallallahu 'alaihi wa sallam" if m.group(0).startswith("Nabi") else " subhanahu wa ta'ala"
            out += t[cur:m.end()] + hon
            cur = m.end()
        return out + t[cur:]

    @staticmethod
    def surah_names(t: str) -> str:
        for sp in SURAHS:
            t = re.sub(rf"(?<!Surah )\b{re.escape(sp.name_id)}\b", f"Surah {sp.name_id}", t)
        return t

    @staticmethod
    def tidy(t: str) -> str:
        t = re.sub(r"\s+", " ", t)
        t = re.sub(r"\s+([,.;:!?)])", r"\1", t)
        t = re.sub(r"\(\s+", "(", t)
        return t.strip()

    def strict_check(self, what: str, t: str) -> None:
        """Authored narration (a composition's `say`, its `lead`) names no Qur'anic word: the
        build stops rather than rewrite it, since the author wrote it to be said as it stands."""
        found, toks = self.forms.mentions(t)
        bad = []
        for start, end, k, _c, i, _n in found:
            orig = t[start:end]
            if orig == "Allah" and not (i > 0 and toks[i - 1][0] == "lafaz"):
                continue  # the Name in Indonesian (it gets its honorific)
            if k in self.forms.surah_name_keys and i > 0 and toks[i - 1][0] == "surah":
                continue  # "Surah Al-Ikhlas"
            if k == ("lam",) and V._letter_context(toks, i, t):
                continue  # the letter's name: "huruf lam", "alif lam"
            bad.append(orig)
        if bad:
            raise SystemExit(f"{what}: names the Qur'anic word(s) {bad} — say its place (kata pertama) or name it "
                             "with the markup {{s:a:w}} (the caption shows its Arabic and transliteration)")

    _HOLD0 = 0xF0000  # a held markup's placeholder: one private-use character per markup of the line

    def _hold(self, markup: str) -> str:
        """A placeholder for a named word's markup ({{1:1:1/bi}}) while the steps of `prose` run (none
        of them may read its digits or letters); `prose` puts the markup back at its end."""
        self._held.append(markup)
        return chr(self._HOLD0 + len(self._held) - 1)

    def name_places(self, t: str, S: int, A: int, W: int | None) -> str:
        """A word of the ayah named by its place AND its meaning — "kata ketiga, yang artinya
        “Tuhan”", "kata ini, yang artinya “dari”", "Kata pertama artinya: …" — also shows and says
        the word itself (operator 2026-10-17, rule 26, "even when the stage highlights that word"):
        "kata ketiga, yaitu {{1:2:3}}, yang artinya “Tuhan”"; a run names each of its words. "kata
        ini" is the line's own word (W); without one, or past the ayah's last word, the text is left
        as it is and validate_narration's PLACE_MEANING refuses the line (author the markup)."""
        def one(m: re.Match) -> str:
            first, conj, second, yang, verb = m.group(2), m.group(3), m.group(4), m.group(6), m.group(7)
            i = W if first == "ini" else V.ORDINAL_NUM[first]
            if i is None:
                return m.group()
            ws = [i]
            if second:
                j = V.ORDINAL_NUM[second]
                ws = list(range(i, j + 1)) if conj == "sampai" else [i, j]
            if any((S, A, w) not in self.gloss for w in ws):
                return m.group()
            refs = " ".join(V.named_markup(f"{S}:{A}:{w}", *self.word[(S, A, w)]) for w in ws)
            # "kata perintah, yaitu kata pertama" (NAMED_BY) already has its "yaitu": the word
            # follows as an apposition, "…, yaitu kata pertama, قُلْ (qul), yang artinya …".
            lead = "" if t[:m.start()].endswith("yaitu ") else "yaitu "
            return f"{t[m.start():m.start(5)]}, {lead}{refs}, {yang or ''}{verb}"
        return V.PLACE_MEANING_SAN.sub(one, t)

    def prose(self, text: str, S: int, A: int, W: int | None = None, *, strict: str | None = None) -> str:
        self._held: list[str] = []
        t = re.sub(r"\s+", " ", text).strip()
        for pat, repl in PRE_REWRITES:
            t = re.sub(pat, repl, t)
        # A word the author names on purpose (validate_narration "named words": {{s:a:w}} or
        # {{s:a:w/form}}), never mapped to a place nor read as prose.
        t = V.NAMED_REF.sub(lambda m: self._hold(m.group()), t)
        t = quotes_to_typographic(t)
        t = self.qs(t)
        if strict:
            # Nothing to map to a place: what is left (the Name, a surah name, "huruf lam") stays.
            self.strict_check(strict, t)
        else:
            t = self.replace_mentions(t, S, A, W)
        t = self.particles(t)
        t = self.suffixes(t)
        t = self.arabic_letters(t)
        t = self.numbers(t)
        t = self.surah_names(t)
        t = self.honorifics(t)
        t = V.fold(t)
        t = phrasing(self.tidy(t))
        t = self.name_places(t, S, A, W)
        return re.sub(f"[{chr(self._HOLD0)}-{chr(self._HOLD0 + max(len(self._held), 1) - 1)}]",
                      lambda m: self._held[ord(m.group()) - self._HOLD0], t) if self._held else t

    def plain_check(self, what: str, text: str) -> None:
        """A translation or gloss may carry 'Allah' and nothing else Qur'anic."""
        found, _ = self.forms.mentions(text)
        bad = [text[s:e] for s, e, k, *_ in found if k != ("allah",)]
        if bad:
            raise SystemExit(f"{what}: Qur'anic transliteration {bad} — cannot be spoken")


# ------------------------------------------------------------------ the dictionary in a line
# A line is first MARKED: each dictionary term the prose writes in Latin (Lexicon.latin_matches)
# becomes one private-use character standing for that term (and whether it was capitalised). The
# spoken text and the caption are both rendered from the marked line, so they say the same thing.
_MARK0 = 0xE000


_NAMED0 = 0xF4000  # a named word in a marked line: one private-use character per distinct word


class Speech:
    def __init__(self, lex: V.Lexicon, named: V.Named | None = None):
        self.lex = lex
        # The words a line names with the word itself (validate_narration "named words"): markup
        # {{s:a:w}} / {{s:a:w/form}} → (bytes, transliteration), each given one mark.
        self.named = named
        self._words: list[tuple[str, str]] = []
        self._word_ix: dict[tuple[str, str], int] = {}
        self.index = {t.term: i for i, t in enumerate(lex.terms)}
        every = "".join(chr(_MARK0 + 2 * i + c) for i in range(len(lex.terms)) for c in (0, 1))
        boxed = "".join(chr(_MARK0 + 2 * i + c) for i, t in enumerate(lex.terms) if t.shown for c in (0, 1))
        self.any = f"[{every}]" if every else "(?!x)x"
        b = f"[{boxed}]" if boxed else "(?!x)x"
        # A term whose caption carries brackets ("na’t (نَعْت)") cannot sit inside brackets or right
        # before them: "sifat (na't)" → "sifat, atau na't,", "huruf jar (kata depan)" → "huruf jar,
        # yaitu kata depan,", "tandanya (dhammah, fathah, kasrah)" → "tandanya, yaitu …," — which
        # is also how the line is best said.
        self.brackets = [
            # "atau" (also called), unless an "atau" (or) follows: "kalimat kata kerja, yaitu
            # jumlah fi'liyyah, atau ibtida'i …".
            (re.compile(rf"(?<=\S) \(({b})\)(?=,? atau\b)"), r", yaitu \1,"),
            (re.compile(rf"(?<=\S) \(({b})\)"), r", atau \1,"),
            (re.compile(rf"({b}) \(((?:(?!{b})[^()])*)\)"), r"\1, yaitu \2,"),
            (re.compile(rf"(?<=\S) \(([^()]*{b}[^()]*)\)"), r", yaitu \1,"),
        ]

    def _named_mark(self, m: re.Match) -> str:
        if self.named is None:
            raise SystemExit(f"{m.group()}: a named word, and this Speech was given no words to name")
        word = self.named.resolve(m.group(1), m.group(2))
        # The markup says whether the word is said, and must say what named_is_said does
        # (operator 2026-10-17: a heavy-letter word is shown and explained, never said).
        said = V.named_is_said(*word)
        if said == m.group().startswith("{{!"):
            ref = m.group().replace("{{!", "{{")
            raise SystemExit(f"{m.group()}: " + (f"{word[1]} is a simple word, said as it is written: write {ref}" if said else
                             f"{word[1]} has a heavy letter (ص ض ط ظ ق خ غ): it is shown and explained, never said — "
                             f"write {ref.replace('{{', '{{!')}"))
        if word not in self._word_ix:
            self._word_ix[word] = len(self._words)
            self._words.append(word)
        return chr(_NAMED0 + self._word_ix[word])

    def _words_out(self, marked: str, render) -> str:
        if not self._words:
            return marked
        return re.sub(f"[{chr(_NAMED0)}-{chr(_NAMED0 + len(self._words) - 1)}]",
                      lambda m: render(*self._words[ord(m.group()) - _NAMED0]), marked)

    def mark(self, prose: str) -> str:
        prose = V.NAMED_REF.sub(self._named_mark, prose)
        out, cur = "", 0
        for a, b, t, cap in self.lex.latin_matches(prose):
            out += prose[cur:a] + chr(_MARK0 + 2 * self.index[t.term] + int(cap))
            cur = b
        out += prose[cur:]
        for rx, repl in self.brackets:
            out = rx.sub(repl, out)
        out = re.sub(r",(?:\s*,)+", ",", out)
        out = re.sub(r",\s*([.;:!?])", r"\1", out)
        # … and none at the very end (a step's name: "Tiga jenis kata (isim, fi'il, dan huruf)"
        # becomes "tiga jenis kata, yaitu isim (اِسْم), …, dan huruf (حَرْف)", a name, not a clause)
        return re.sub(r",\s*$", "", out)

    def _terms(self, marked: str, render) -> str:
        def rep(m: re.Match) -> str:
            i, cap = divmod(ord(m.group()) - _MARK0, 2)
            return render(self.lex.terms[i], bool(cap))
        return re.sub(self.any, rep, marked)

    def spoken(self, marked: str) -> str:
        """What the line says: a word shown only (named_is_said) is left out with its connector
        (validate_narration.unsay, after the same tts_text the validator reads the caption with)."""
        hole = chr(V._UNSAID0)
        said = tts_text(self._words_out(self._terms(marked, self.lex.speak_of),
                                        lambda ar, tr: V.named_speech(tr) if V.named_is_said(ar, tr) else hole))
        return V.unsay(said, re.escape(hole))[0] if hole in said else said

    def shown(self, marked: str, focus_ar: str | None) -> str:
        return self._words_out(self._terms(marked, lambda t, cap: self.lex.display_of(t, cap, focus_ar)), V.named_shown)


# ------------------------------------------------------------------ splitting long lines
_SENT = re.compile("([.!?…][”\"]?)\\s+(?=[A-Z“-])")


def _pieces(text: str, cut: str) -> list[str]:
    marked = re.sub(cut, lambda m: m.group(1) + "\0", text)
    return [p.strip() for p in marked.split("\0") if p.strip()]


def split_line(text: str, max_len: int = V.MAX_LINE, measure=len) -> list[str]:
    """Fewest parts with measure(part) ≤ max_len, cut at sentence ends (then '; ', then ', '), as
    even as possible. `measure`: the length that counts (the spoken text's)."""
    if measure(text) <= max_len:
        return [text]
    pieces: list[str] = []
    for s in _pieces(text, _SENT.pattern):
        if measure(s) <= max_len:
            pieces.append(s)
            continue
        for c in _pieces(s, r"(;)\s+"):
            if measure(c) <= max_len:
                pieces.append(c)
            else:
                pieces += _pieces(c, r"(,)\s+")
    if any(measure(p) > max_len for p in pieces):
        raise SystemExit(f"cannot split under {max_len} characters: {text[:80]!r}…")
    n = len(pieces)
    width = lambda i, j: measure(" ".join(pieces[i:j]))  # noqa: E731
    k = 1
    cur = ""
    for p in pieces:  # greedy count
        if cur and measure(cur + " " + p) > max_len:
            k += 1
            cur = p
        else:
            cur = f"{cur} {p}" if cur else p
    INF = float("inf")
    cost = [[INF] * (n + 1) for _ in range(k + 1)]
    back = [[-1] * (n + 1) for _ in range(k + 1)]
    cost[0][0] = 0
    for g in range(1, k + 1):
        for j in range(1, n + 1):
            for i in range(g - 1, j):
                if cost[g - 1][i] == INF:
                    continue
                w = width(i, j)
                if w > max_len:
                    continue
                c = cost[g - 1][i] + w * w
                if c < cost[g][j]:
                    cost[g][j], back[g][j] = c, i
    out, j = [], n
    for g in range(k, 0, -1):
        i = back[g][j]
        out.insert(0, " ".join(pieces[i:j]))
        j = i
    return out


# ------------------------------------------------------------------ the lines
SHARED_TEXT = {
    # No "fatwa" here: the page footer carries "Dibantu AI, bukan fatwa otoritatif" (operator,
    # 2026-10-10). Nothing promises a human review. Who voices what (operator 2026-10-15): whole
    # ayat the imam, each word Quran.com's recording, a practice form no ayah has (al-maghḍūbu …:
    # wordvoice.py) the AI narrator — kept one line under MAX_LINE (a split broke CI before).
    "start": ("Mari kita mulai. Anda cukup mendengarkan dan memperhatikan layar; pelajaran berjalan sendiri, "
              "dan hanya latihan yang meminta Anda mengklik. Ayat Al-Qur'an dibacakan imam; suara kata per kata "
              "dari rekaman Quran.com, kecuali bentuk latihan. "
              "Penjelasan ini dan bentuk latihan dibacakan dengan suara kecerdasan buatan, disusun dengan bantuan kecerdasan "
              "buatan dari kitab-kitab yang disebutkan sumbernya."),
    "resume": "Kita lanjutkan pelajaran dari langkah terakhir.",
    # A wrong pick is not voiced (operator 2026-10-10: "give narration/voice only for the correct
    # answer"); the exercise shows "Belum tepat" on screen. A correct answer says "Benar." and
    # "Tunjukkan jawaban" says "Ini jawabannya.", each followed by the question's explanation line.
    "correct": "Benar.",
    "revealed": "Ini jawabannya.",
    "reminder": "Silakan lanjutkan latihannya. Bagian yang perlu diklik sedang diberi tanda di layar.",
    "skip_offer": "Jika ingin melewati latihan ini, klik tombol Lewati latihan.",
    # True however the learner got here (straight to the last ayah, every exercise skipped):
    # no claim that every ayah was studied; "kapan saja" is said once, on the end card.
    "surah_done": "Pilihan berikutnya ada di layar.",
    # Between the words' meanings (and the warm-up) and the words in their parts (2026-12-30).
    "words_again": "Sekarang kita kembali ke kata pertama, dan melihat bagaimana setiap kata disusun.",
}
_REVEAL = "Jika masih ragu, klik Tunjukkan jawaban. Anda juga boleh mencoba lagi."
# Only in the "Tunggu saya" pace: otherwise the next question comes by itself.
_NEXT = "Klik tombol yang diberi tanda untuk melanjutkan."
SHARED_EX_TEXT = {
    # The warm-up (operator 2026-10-13): three buttons, one answer.
    (Q.WARMUP, "options"): "Pilih jenisnya: isim, fi'il, atau huruf.",
    # The lesson plays the word by itself (no click): the learner only answers. A word heard on its
    # own is the narrator's recording of it, never the imam's (operator 2026-10-14), so the prompt
    # names no reciter.
    ("tap-word", "play"): "Dengarkan satu kata dari ayat ini.",
    ("tap-word", "options"): "Sekarang klik kata yang tadi dibacakan.",
    ("why-harakat", "options"): "Pilih alasan yang membuat akhir kata ini dibaca seperti itu.",
    ("sort-case", "words"): "Klik satu kata yang ingin Anda kelompokkan.",
    ("sort-case", "bins"): "Sekarang klik kelompok akhiran yang cocok untuk kata itu.",
    ("label-role", "options"): "Pilih peran kata ini dalam kalimat ayatnya.",
    ("wazn-factory", "options"): "Pilih bentuk kata yang sesuai dengan nama yang ditanyakan.",
}


def _list_id(items: list[str], last: str = "dan") -> str:
    """"a", "a dan b", "a, b, dan c"."""
    if len(items) <= 2:
        return f" {last} ".join(items)
    return ", ".join(items[:-1]) + f", {last} " + items[-1]


def ex_intro(ex: dict, terms: Q.Terms) -> str:
    """An exercise's introduction from its plan (content/quiz): how many questions, and what it
    asks with — the case bins of a sort, the form names of a wazan quiz (quiz audit 2026-10-11:
    "Exercise intros rewritten to match the new counts"; no "akar", which the lesson never defines)."""
    key = ex["key"]
    c = num_id(len(ex["questions"]))
    if key == Q.WARMUP:
        # The warm-up that opens the lesson (operator 2026-10-13: "in every ayat we identify first
        # each words fall into which category: ismu, fi'il or harf. it's kind of exercise, kind of
        # warming up"; the learner guesses first). What a question shows: a word, or — in an ayah
        # with a word of two parts — a part of one.
        shows = "satu kata atau satu bagian kata" if any(q["of"] > 1 for q in ex["questions"]) else "satu kata"
        return (f"Latihan pemanasan, {c} soal. Setiap soal menampilkan {shows} dari ayat ini; tebak dulu jenisnya: "
                "isim, fi'il, atau huruf.")
    if key == "sort-case":
        bins = [terms.by_id[Q.STATE_TERM[b]]["latin"] for b in ex.get("bins") or []]
        return (f"Latihan kelompokkan menurut akhiran, {c} kata, dalam {num_id(len(bins))} kelompok: {_list_id(bins)}. "
                "Klik satu kata, lalu klik kelompok akhirannya.")
    if key == "wazn-factory":
        labels = list(dict.fromkeys(o for q in ex["questions"] for o in q["options"]))
        which = (f"Pilih bentuk {_list_id(labels, 'atau')} yang ditanyakan." if len(labels) <= 3
                 else "Pilih bentuk yang sesuai dengan namanya.")
        return (f"Latihan bentuk-bentuk kata, {c} soal. {which} Bentuk-bentuk ini kata Arab hasil tashrif, bukan "
                "kutipan ayat.")
    return {
        "tap-word": (f"Latihan dengar dan klik. Akan dibacakan {c} kata dari ayat ini satu per satu, "
                     "dalam urutan acak. Setiap kali, klik kata yang Anda dengar."),
        "why-harakat": (f"Latihan kenapa harakat ini, {c} soal. Setiap soal menampilkan satu kata; pilih alasan "
                        "yang membuat akhirnya dibaca seperti itu."),
        "label-role": f"Latihan tebak peran kata, {c} soal. Untuk setiap kata, pilih perannya dalam kalimat ayat ini.",
    }[key]


def said_why(w: dict, san: Sanitiser, S: int, A: int, i: int, where: str) -> str:
    """Why a word ends as it does, as the narrator SAYS it: the word's `why_basic` when it has one
    — the reason in the lesson's own vocabulary (2026-10-13, decision 7 of the basic curriculum:
    "No lesson line may use a term before the lesson that teaches it"), authored to be spoken as
    it stands, so held to the strict rule like a composition's `say` (a Qur'anic word in it stops
    the build; nothing is mapped to a place) — else its `why`, the reference text of its card,
    sanitised as before."""
    if w.get("why_basic"):
        return san.prose(w["why_basic"], S, A, i, strict=f"{where} (why_basic of {w['loc']})")
    return san.prose(w["why"], S, A, i)


def named_once(why: str, loc: str) -> str:
    """The why of a word's own line, which has just named the word ("Kata pertama, yaitu مِن (min),
    artinya: “dari”."): its "Kata ini, yaitu <the same word>, yang artinya “…”," — what name_places
    makes of the why's "Min (“dari”) adalah …", right for a quiz explanation that says the why alone
    — would name the word a second time in one line (operator 2026-10-17, "Sibling lines"), so the
    apposition and its meaning go: "Kata ini adalah huruf jar …". validate_narration "named twice"."""
    return re.sub(rf"^([Kk]ata ini), (?:yaitu )?\{{\{{!?{re.escape(loc)}\}}\}}, (?:yang )?artinya “[^”]*”, ", r"\1 ", why)


# The three kinds of word, before the first warm-up (V.says_kinds): the definitions are the Kalimah
# record's, as lesson zero says them.
KINDS_LINE = ("Dalam bahasa Arab ada tiga jenis kata: isim, yaitu nama benda, orang, atau sifat, "
              "fi'il, yaitu kata kerja, dan huruf, yaitu kata tugas.")


def word_meaning(w: dict, i: int) -> str:
    """A word by its place, itself (rule 26, operator 2026-10-17) and its meaning: "Itu kata
    pertama, yaitu بِسْمِ (bismi), yang artinya “dengan nama”."."""
    return f"Itu kata {ordinal(i)}, yaitu {V.named_markup(w['loc'], w['ar'], w['translit'])}, yang artinya “{V.fold(w['gloss'])}”."


def ex_why(ex: dict, q: dict, a: dict, library: dict, san: Sanitiser, terms: Q.Terms, S: int,
           lesson: dict | None = None, compose: dict | None = None) -> str:
    """The ONE short line that explains a question's correct answer, said after "Benar." and after
    "Ini jawabannya." (operator 2026-10-10: "give narration/voice only for the correct answer, to
    give auditory explanation"; decision 2 of 2026-10-11: new short lines from the word's existing
    sourced fields only, never a new claim):
      word-kind     the warm-up's sentence, built from data in quiz.py: the part's place, the
                    part itself and its meaning (a named word: `lesson` and its `compose`
                    content), its kind, WHICH class of the kind it is (never the kind's general
                    definition: operator 2026-10-17), a visible sign an earlier lesson taught;
      tap-word      the word's place and gloss;
      why / sort    the word's `why` — its `why_basic` when it has one (said_why) —, then its case
                    state when the why does not name it ("Jadi, kata ini marfu'.": the state the
                    sort bin and the badge show);
      label-role    the word's `role`, then its `why` (or `why_basic`);
      wazn-factory  the form's label with its Konsep card's title ("fi'il mudhari', yaitu kata
                    kerja sekarang dan akan datang"), without the Arabic form (not a dictionary term).
    """
    A = a["ayah"]
    key = ex["key"]
    if key == Q.WARMUP:
        # The sentence the screen shows after the answer (quiz.warmup_marked: built once from the
        # data), said as it stands: strict — it names a part by its place and by the named-word
        # markup ({{s:a:w}}, {{s:a:w/form}}), never by a Qur'anic word in its prose.
        if lesson is None:
            raise SystemExit(f"{a['loc']} ex:{key}:{q['n']}:why: the warm-up's sentence needs its lesson (it names the part)")
        return san.prose(Q.warmup_prose(q, terms, lesson, a, compose), S, A, q["word"],
                         strict=f"{a['loc']} ex:{key}:{q['n']}:why")
    if key == "wazn-factory":
        concept = next((c for tid in sorted(terms.ids(q["label"]))
                        for c in library["concepts"] if c["id"] == tid), None)
        if concept is None:
            return f"Itu bentuk {q['label']}."
        title = san.prose(concept["title"], S, A)
        return f"Itu bentuk {title[:1].lower()}{title[1:]}."
    i = q["word"]
    w = a["words"][i - 1]
    if key == "tap-word":
        return word_meaning(w, i)
    why = said_why(w, san, S, A, i, f"{a['loc']} ex:{key}:{q['n']}:why")
    if key == "label-role":
        # The role's head (before its brackets or its ";"): the why says the rest ("khabar
        # (jar-majrur)" spoken "khabar, atau jar-majrur" would mean "or").
        head = re.split(r" \(|;", w["role"], maxsplit=1)[0].strip()
        return f"Perannya: {san.prose(head, S, A, i)}. {why}"
    st = Q.STATE_TERM.get(w["case"]["state"])
    if st and st in terms.by_id and st not in terms.ids(why):
        why += f" Jadi, kata ini {terms.by_id[st]['latin']}."
    return why


# ------------------------------------------------------------------ the lesson map (plan L23, L26)
# Operator 2026-10-13: "at the beginning of the ayat, better to inform what concept we will learn in
# this ayat, also explain maybe we skip some concept and will visit later in next ayat … so at the
# beginning we inform what will be learnt, in the end recap what we've learnt"; "if some concept
# already done in previous ayat, we say we repeat what we've learnt before" — and, with the basic
# curriculum: "so the knowledge is accummulating and repeated"; "but separate new vs already knows
# concept, this is what new, this is what we've learnt so far". Per ayah of a surah with
# content/map/<slug>.json (lessonmap.py): after the imam's recitation one step per group of the
# card — "map:new"; "map:again" (the step "map:learnt"); "map:later" + "map:focus" — and "learned" +
# "map:total" before the recap. Plain sentences for adults and seniors, one sentence per line.
# Operator 2026-10-15: a sentence that COUNTS steps NAMES every one ("Sebelum ayat ini, kita
# sudah mempelajari dua hal, yaitu XXX dan YYY. Yang kita temui lagi di ayat ini adalah YYY.";
# "Dengan itu, sudah empat hal yang kita pelajari, yaitu A, B, C, D" — "always re-mention what
# they are"), in teaching order, the order the card lists them in; a next-level topic is still
# counted, never named (curriculum decision 6). And what the ayah puts aside is followed by a
# reassurance: "Sekarang Anda tidak perlu menghafal ketiganya, mari kita fokus pada pelajaran XXX
# dan YYY terlebih dahulu." validate_narration.map_problems reads the lines back.


def _names(names: list[str]) -> str:
    """A list of step names inside a sentence: "a", "a dan b", "a, b, dan c" — and "serta" for the
    last join, after a comma, when a name has a "dan" of its own ("dhamir, serta mu'rab dan
    mabni"), so the ear can tell the names apart."""
    if not any(" dan " in n for n in names):
        return _list_id(names)
    return ", ".join(names[:-1]) + (", serta " if len(names) > 1 else "") + names[-1]


def _said(steps: dict, ids: list[str]) -> str:
    """The step names of `ids` as a list inside a sentence (their prose names, lower case)."""
    return _names([V._low(steps[sid]["latin"]) for sid in ids])


def _said_here(content: dict, entry: dict, ids: list[str]) -> str:
    """The steps of `ids` that are MET IN THIS AYAH, as a list inside a sentence: the step of the
    three kinds of word bare ("tiga jenis kata") when the ayah has fewer than all three — its
    members are named by kinds_sentence (operator 2026-10-18: "in that ayat (example ayat-3) we
    only have isim, no harf or fi'il"); every other step, and that one with all three kinds, by
    its name."""
    return _names([V._low(LM.here_latin(content, entry, sid)) for sid in ids])


def kinds_sentence(content: dict, entry: dict) -> str | None:
    """The sentence after a list of the steps met here that names the kinds of word this ayah has,
    when it has fewer than all three (lessonmap.KINDS_SENTENCE): "Dari tiga jenis kata itu, di ayat
    ini hanya ada isim." None otherwise."""
    if not LM.kinds_partial(content, entry):
        return None
    return LM.KINDS_SENTENCE.format(step=V._low(content["kinds"]["latin"]),
                                    kinds=_names([V._low(n) for n in LM.kind_names(content, entry)]))


def _with_kinds(sentence: str, content: dict, entry: dict) -> str:
    k = kinds_sentence(content, entry)
    return f"{sentence} {k}" if k else sentence


def map_new(entry: dict, steps: dict) -> str:
    """What is new in this ayah: every step its lesson teaches, by name."""
    new = entry["new"]
    if not new:
        return V._MAP_NONE
    return f"Di ayat ini ada {num_id(len(new))} hal baru: {_said(steps, new)}."


def map_again(entry: dict, content: dict) -> str | None:
    """Which of the learnt steps come up again in this ayah, every one by name, in teaching order
    (the order of the card's "Kita temui lagi" rows) — or, plainly, none; None when nothing was
    learnt before. It stands on its own (operator 2026-10-17: the learnt-so-far line before it was
    removed, so it says what it picks from: "Dari yang sudah kita pelajari, …"). The three kinds of
    word are named as this ayah has them (kinds_sentence; operator 2026-10-18)."""
    if not entry["learnt"]:
        return None
    again = LM.here_ids(entry)
    if not again:
        return V._MAP_NOT_AGAIN
    return _with_kinds(f"{V._MAP_AGAIN_LEAD} {_said_here(content, entry, again)}.", content, entry)


def map_later(entry: dict, steps: dict, surah: int) -> str | None:
    """What is in this ayah and taught later, every one by name, with where it is taught — then,
    in ONE sentence, how many next-level topics the ayah has (never their names). None when the
    ayah has neither."""
    low = lambda sid: V._low(steps[sid]["latin"])  # noqa: E731
    later, lanjut = entry["later"], entry["lanjut"]
    out = []
    if later:
        lead = f"Ada {num_id(len(later))} hal lagi di ayat ini"
        # Where each will be taught: an ayah of this surah, which the line names; None: elsewhere.
        here = [LM.taught_ayah(steps[c], surah) for c in later]
        if None in here:
            out.append(f"{lead}, yaitu {_said(steps, later)}, tetapi baru akan diajarkan lebih lengkap nanti.")
        elif len(set(here)) == 1:
            out.append(f"{lead}, yaitu {_said(steps, later)}, tetapi baru akan diajarkan lebih lengkap di ayat {ordinal(here[0])}.")
        else:
            out.append(f"{lead}, tetapi baru akan diajarkan lebih lengkap nanti: "
                       f"{_names([f'{low(c)} di ayat {ordinal(a)}' for c, a in zip(later, here)])}.")
    if lanjut:
        out.append(f"{'Ada juga' if later else 'Di ayat ini ada'} {num_id(len(lanjut))} hal tingkat lanjut, yang tidak kita bahas "
                   "di tingkat dasar.")
    return " ".join(out) or None


def map_focus(entry: dict, content: dict) -> str | None:
    """The reassurance after map:later (operator 2026-10-15): what the ayah puts aside need not be
    learnt by heart now — the postponed steps by their count's pronoun ("ketiganya"), the
    next-level topics alone "memikirkan" (not to worry about), both: the two clauses — then what
    to focus on: the ayah's new steps by name, or with none the learnt ones it repeats. None when
    the ayah puts nothing aside."""
    steps = content["steps"]
    new, later, lanjut = entry["new"], entry["later"], entry["lanjut"]
    if not later and not lanjut:
        return None
    if later:
        keep = f"Sekarang Anda tidak perlu menghafal {V.focus_pronoun(len(later))}{V.MAP_ALSO if lanjut else ''}."
    else:
        keep = f"Sekarang Anda tidak perlu memikirkan {V.focus_pronoun(len(lanjut))}."
    again = LM.here_ids(entry)
    if new:
        focus = f"Mari kita fokus pada pelajaran {_said(steps, new)} terlebih dahulu."
    elif again:
        focus = _with_kinds(f"Mari kita fokus mengulang {_said_here(content, entry, again)} terlebih dahulu.", content, entry)
    else:
        focus = V.MAP_FOCUS_AYAH
    return f"{keep} {focus}"


def map_closing(entry: dict, content: dict) -> str:
    """What this ayah taught, by name — or, with nothing new, which learnt steps it repeated (the
    kinds of word as this ayah has them)."""
    steps = content["steps"]
    new = entry["new"]
    if not new:
        again = LM.here_ids(entry)
        return (_with_kinds(f"Di ayat ini tidak ada hal baru; kita mengulang {num_id(len(again))} hal yang sudah kita "
                            f"pelajari, yaitu {_said_here(content, entry, again)}.", content, entry) if again else V._MAP_NONE)
    return f"Di ayat ini kita mempelajari {num_id(len(new))} hal baru: {_said(steps, new)}."


def map_total(entry: dict, steps: dict) -> str:
    """The running total after this ayah, and every step learnt by then by name, in teaching order
    (operator 2026-10-15: "Dengan itu, sudah empat hal yang kita pelajari, yaitu A, B, C, D")."""
    total = [x["id"] for x in entry["learnt"]] + list(entry["new"])
    if not total:
        raise ValueError("a lesson map entry with nothing learnt and nothing new has no running total")
    lead = V.MAP_TOTAL_LEAD if entry["new"] else V.MAP_TOTAL_LEAD_NONE
    return f"{lead}, sudah {num_id(len(total))} hal yang kita pelajari, yaitu {_said(steps, total)}."


def map_total_count(entry: dict) -> str:
    """The running total's count, when its steps are named unit by unit in the lines after it
    (lessonmap.py "THE RUNNING TOTAL, UNIT BY UNIT"): "Dengan itu, sudah dua puluh delapan hal yang
    kita pelajari." — every one of them is named by map_total_group, in teaching order."""
    n = len(entry["learnt"]) + len(entry["new"])
    lead = V.MAP_TOTAL_LEAD if entry["new"] else V.MAP_TOTAL_LEAD_NONE
    return f"{lead}, sudah {num_id(n)} hal yang kita pelajari."


def map_total_group(group: dict, steps: dict, units: dict) -> str:
    """One group of the running total: its units, how many steps they taught, and every one by name,
    in teaching order: "Dari pelajaran pengantar dan Surah Al-Fatihah ada sembilan belas hal, yaitu
    harakat, …, serta ‘athaf." (operator 2026-10-15: a count is always followed by its names)."""
    return (f"Dari {_list_id([units[u] for u in group['from']])} ada {num_id(len(group['steps']))} hal, "
            f"yaitu {_said(steps, group['steps'])}.")


def map_total_lines(entry: dict, content: dict) -> list[tuple[str, str]]:
    """The running total's lines: map:total alone — every step named in one sentence — or, when the
    entry's `total` groups it (lessonmap.py), the count and then one line per group, map:total:<k>."""
    groups = entry.get("total") or []
    if not groups:
        return [("map:total", map_total(entry, content["steps"]))]
    return [("map:total", map_total_count(entry))] + [
        (f"map:total:{k}", map_total_group(g, content["steps"], content["units"])) for k, g in enumerate(groups, 1)]


Line = tuple[str, str, dict | None, str]  # id, prose, ayah (None for shared lines), part


# Lesson zero's own two sentences (2026-10-13; plain, for adults and seniors, no all-caps): what
# the lesson is for, before its first line of the primer ("Pertama, harakat, yaitu tanda bunyi
# …"), and the hand-over, in the words an ayah's "next" line uses ("Pelajaran ayat
# pertama selesai. Berikutnya ayat kedua; pelajaran berlanjut sendiri.").
ZERO_INTRO = ("Ini pelajaran pengantar, sebelum kita belajar Surah {surah}. Ada dua hal yang kita kenali di sini: "
              "harakat, lalu tiga jenis kata dalam bahasa Arab.")
ZERO_NEXT = "Pelajaran pengantar selesai. Berikutnya ayat pertama Surah {surah}; pelajaran berlanjut sendiri."


def surah_lines(lesson: dict, library: dict, san: Sanitiser, compose: dict | None = None,
                quiz: dict | None = None, terms: Q.Terms | None = None, lessonmap: dict | None = None,
                curriculum: dict | None = None) -> list[Line]:
    slug, S, name = lesson["slug"], lesson["surah"], lesson["name_id"]
    last = lesson["ayat"][-1]["ayah"]
    out: list[Line] = []
    # LESSON ZERO (validate_narration.lesson_zero), in the surah that hosts it: what it is for, the
    # harakat primer, the "Konsep baru" line of each step the curriculum teaches there that has
    # one (the three kinds of word), and the hand-over to the surah's first ayah — worded like an
    # ayah's own "next" line. The two sentences of its own (ZERO_INTRO, ZERO_NEXT) are the only
    # text written for it; the rest is the primer's and the record's.
    zero = V.lesson_zero(lesson, compose)
    if zero:
        Z = CUR.ZERO_AYAH
        add0 = lambda part, text: out.append((f"{slug}:{Z}:{part}", text, zero, part))  # noqa: E731
        add0("intro", ZERO_INTRO.format(surah=name))
        for k, ln in enumerate(V.primer_of(compose, Z)["lines"], 1):
            add0(f"primer:{k}", san.prose(ln["say"], S, Z, strict=f"{slug}:{Z}:primer:{k}"))
        for t in V.taught_lines(zero, curriculum):
            title, summary = CUR.taught_text(curriculum, library, t["step"])
            step = CUR.step_of(curriculum, t["step"]) or {}
            # The step's slide before its line (curriculum.LEAD_KEYS: kalimah is one word, the
            # Indonesian kalimat is kalam; operator 2026-10-15), said as written: strict.
            if isinstance(step.get("lead"), dict):
                part = f"{t['line']}:lead"
                add0(part, san.prose(step["lead"]["say"], S, Z, strict=f"{slug}:{Z}:{part}"))
            add0(t["line"], f"{V.TITLE_LEAD} {_cap(san.prose(title, S, Z))}. {san.prose(summary, S, Z)}")
            # … and the narrator's line over each example its card shows, in the order shown.
            for k, ex in enumerate(step.get("examples") or [], 1):
                part = f"{t['line']}:ex:{k}"
                add0(part, san.prose(ex["say"], S, Z, strict=f"{slug}:{Z}:{part}"))
        add0("next", ZERO_NEXT.format(surah=name))
    for a in lesson["ayat"]:
        A = a["ayah"]
        base = f"{slug}:{A}"
        add = lambda part, text: out.append((f"{base}:{part}", text, a, part))  # noqa: E731
        tr = V.spoken_translation(a["translation"]["text"])
        san.plain_check(f"{a['loc']} translation", tr)
        n_words = len(a["words"])
        add("intro", f"Ayat {ordinal(A)} Surah {name}. Terjemahannya: “{V.fold(tr)}” Ayat ini terdiri "
                     f"dari {num_id(n_words)} kata, dan kita akan mempelajarinya satu per satu.")
        add("recite", f"Sekarang dengarkan imam membacakan ayat {ordinal(A)}.")
        # The meaning first (owner 2026-12-30): every word, one after another, before any grammar.
        for i, w in enumerate(a["words"], 1):
            add(f"meaning:{i}", word_meaning(w, i))
        # The lesson map (plan L23, L26), for a surah that has one: what this ayah brings, before its
        # words — a step per group of its card, one sentence per line (validate_narration.map_opening_parts).
        mapped = LM.ayah_entry(lessonmap, A)
        if mapped is not None:
            st = lessonmap["steps"]
            said = {"map:new": map_new(mapped, st), "map:again": map_again(mapped, lessonmap),
                    "map:later": map_later(mapped, st, S), "map:focus": map_focus(mapped, lessonmap)}
            for part in V.map_opening_parts(mapped):
                add(part, said[part])
        primer = V.primer_of(compose, A)
        for k, ln in enumerate((primer or {}).get("lines") or [], 1):
            add(f"primer:{k}", san.prose(ln["say"], S, A, strict=f"{base}:primer:{k}"))
        # The exercises of content/quiz/<slug>.json (build_quiz.py): each one's introduction, then
        # one explanation line per question, "ex:<key>:<n>:why". The warm-up opens the lesson,
        # before its first word; the others follow the structure (below).
        plan = Q.ayah_plan(quiz, A)

        def exercise_lines(opening: bool) -> None:
            for ex in plan:
                if (ex["key"] in V.OPENING_EXERCISES) != opening:
                    continue
                if ex["key"] == Q.WARMUP and V.says_kinds(lesson, compose, a):
                    add(V.KINDS_PART, san.prose(KINDS_LINE, S, A, strict=f"{base}:{V.KINDS_PART}"))
                add(f"ex:{ex['key']}:intro", ex_intro(ex, terms))
                for q in ex["questions"]:
                    add(f"ex:{ex['key']}:{q['n']}:why", ex_why(ex, q, a, library, san, terms, S, lesson, compose))

        exercise_lines(True)
        for i, w in enumerate(a["words"], 1):
            san.plain_check(f"{w['loc']} gloss", w["gloss"])
            comp = V.composition_of(compose, w["loc"])
            # The word's own line names it by its place, then itself (rule 26: "Kata pertama, yaitu
            # بِسْمِ (bismi), artinya: …"; until 2026-10-17 its place and meaning only).
            gloss = f"Kata {ordinal(i)}, yaitu {V.named_markup(w['loc'], w['ar'], w['translit'])}, artinya: “{V.fold(w['gloss'])}”."
            if comp is None:
                add(f"w{i}", f"{gloss} {named_once(said_why(w, san, S, A, i, f'{base}:w{i}'), w['loc'])}")
                continue
            # The frames say the why part by part (rule 14): the word line is the gloss and the lead.
            lead = san.prose(comp["lead"], S, A, i, strict=f"{base}:w{i} lead") if comp.get("lead") else ""
            add(f"w{i}", f"{gloss} {lead}".strip())
            for k, ln in enumerate(comp.get("lines") or [], 1):
                add(f"w{i}:compose:{k}", san.prose(ln["say"], S, A, i, strict=f"{base}:w{i}:compose:{k}"))
        # The steps the curriculum teaches in this ayah's lesson (plan L26), each from its own text
        # or its whole Konsep record's.
        for t in V.taught_lines(a, curriculum):
            title, summary = CUR.taught_text(curriculum, library, t["step"])
            # The title starts with a capital: validate_narration._sentence_start shows a term
            # spoken from Arabic script right after TITLE_LEAD capitalised, as the caption does.
            add(t["line"], f"{V.TITLE_LEAD} {_cap(san.prose(title, S, A))}. {san.prose(summary, S, A)}")
        # The sentence structure: item by item where the ayah has items (each spoken as authored,
        # like a composition's `say`: strict — no Qur'anic word to map to a place), else the one
        # line of its summary.
        items = V.structure_items(a)
        for k, it in enumerate(items, 1):
            said = san.prose(it["say"], S, A, strict=f"{base}:structure:{k}")
            add(f"structure:{k}", f"{V.STRUCTURE_LEAD} {said}" if k == 1 else said)
        if a.get("structure") and not items:
            add("structure", f"{V.STRUCTURE_LEAD} {san.prose(a['structure']['summary'], S, A)}")
        exercise_lines(False)
        # … and what it taught, before the imam recites the ayah once more.
        if mapped is not None:
            closing = {"learned": map_closing(mapped, lessonmap), **dict(map_total_lines(mapped, lessonmap))}
            for part in V.map_closing_parts(mapped):
                add(part, closing[part])
        add("recap", f"Dengarkan sekali lagi seluruh ayat {ordinal(A)} dibacakan imam.")
        if A == last:
            add("done", f"Pelajaran ayat {ordinal(A)} selesai. Ini ayat terakhir Surah {name}.")
        else:
            add("next", f"Pelajaran ayat {ordinal(A)} selesai. Berikutnya ayat {ordinal(A + 1)}; "
                        "pelajaran berlanjut sendiri.")
    return out


def shared_lines() -> list[Line]:
    out: list[Line] = [(f"shared:{k}", SHARED_TEXT[k], None, k) for k in V.SHARED_KEYS]
    for k in V.EXERCISE_KEYS:
        for p in V.EXERCISE_GUIDE_PARTS[k]:
            text = SHARED_EX_TEXT.get((k, p)) or {"reveal": _REVEAL, "next": _NEXT}[p]
            out.append((f"shared:ex:{k}:{p}", text, None, f"ex:{k}:{p}"))
    return out


def build_all(lessons: dict[str, dict], library: dict, lex: V.Lexicon | None = None,
              compose: dict[str, dict] | None = None, quiz: dict[str, dict] | None = None,
              lessonmap: dict[str, dict] | None = None, curriculum: dict | None = None,
              table: list[dict] | None = None) -> tuple[dict[str, dict[str, dict]], dict[str, list[str]]]:
    """(manifest name → {id: {text, display, highlight, focus, frame?}} in lesson order, {line id:
    the terms it uses before the lesson that teaches them}). `compose`: content/compose/<slug>.json
    by slug, `quiz`: content/quiz/<slug>.json by slug, `lessonmap`: content/map/<slug>.json by slug,
    `curriculum`: content/curriculum.json, `table`: the terms of authored/library.terms.json (all
    default: from disk). Stops, writing nothing, if a line fails a validate_narration check (a new
    mention or term the rules above do not cover). What it finds too early is the caller's to hold
    to authored/curriculum.pending.json (build_lines) or to write there (--write-pending)."""
    lex = lex or V.load_lexicon()
    compose = V.load_compose() if compose is None else compose
    quiz = V.load_quiz() if quiz is None else quiz
    lessonmap = V.load_map() if lessonmap is None else lessonmap
    curriculum = V.load_curriculum() if curriculum is None else curriculum
    table = Q.load_terms() if table is None else table
    terms = Q.Terms(table)
    ids = V.term_ids(lex, table)
    san = Sanitiser(lessons)
    named = V.Named(lessons, compose)
    sp = Speech(lex, named)
    forms = san.forms
    errs: list[str] = list(lex.problems(forms))
    if errs:
        raise SystemExit("pronunciation.json:\n  " + "\n  ".join(errs))
    raw: dict[str, list[Line]] = {}
    for spec in SURAHS:
        if spec.slug in lessons:
            raw[spec.slug] = surah_lines(lessons[spec.slug], library, san, compose.get(spec.slug), quiz.get(spec.slug), terms,
                                         lessonmap.get(spec.slug), curriculum)
    raw["shared"] = shared_lines()
    out: dict[str, dict[str, dict]] = {}
    early: dict[str, list[str]] = {}
    # What a reminder card shows while a line says a continuation (validate_narration.reminder_of).
    continues = V.load_continues()
    for name, rows in raw.items():
        lines: dict[str, dict] = {}
        comp = compose.get(name)
        cont_of = (continues.get(name) or {}).get("ayat") or {}
        surah = (lessons.get(name) or {}).get("surah")
        uses: dict[str, list[str]] = {}
        for lid, prose, ayah, part in rows:
            errs += V.check_text(lid, prose, forms, max_len=None)
            highlight, focus = V.line_view(ayah, part, comp, curriculum)
            frame = V.line_frame(ayah, part, comp)
            focus_ar = V.line_letters(ayah, part, focus, forms, comp, library)
            marked = sp.mark(prose)
            # The terms the line uses: found in its prose, before it is split (decision 7) — and
            # the caption shows exactly those, which is what lets a manifest be held to the rule
            # on its own (validate_narration.term_order_problems).
            uses[lid] = V.prose_terms(prose, lex, ids)
            shown = V.caption_terms(sp.shown(marked, focus_ar), lex, ids)
            if shown != uses[lid]:
                errs.append(f"{lid}: its caption shows the terms {shown}, its prose uses {uses[lid]} (the two must agree)")
            parts = split_line(marked, measure=lambda x: len(sp.spoken(x)))
            if V.is_map_part(part) and len(parts) > 1:
                errs.append(f"{lid}: a map / learned line is one line, and this one is longer than {V.MAX_LINE} spoken "
                            "characters (every step is named: a list this long needs its own design, see README \"Peta pelajaran\")")
            if V.STRUCTURE_ITEM.fullmatch(part) and len(parts) > 1:
                errs.append(f"{lid}: a structure item is one line, and this one is longer than {V.MAX_LINE} spoken "
                            "characters (shorten its `say` or make it two items; it is not split here)")
            ids_ = [lid] if len(parts) == 1 else [f"{lid}:{chr(ord('a') + i)}" for i in range(len(parts))]
            for pid, piece in zip(ids_, parts):
                text, display = sp.spoken(piece), sp.shown(piece, focus_ar)
                errs += V.check_spoken(pid, text, forms, lex, [said for said, _shown in V.named_in_display(display)])
                errs += V.check_display(pid, display, text, forms, lex, focus_ar, named)
                line = {"text": text, "display": display, "highlight": list(highlight), "focus": focus}
                if frame is not None:
                    line["frame"] = frame
                card = V.reminder_of(pid, display, part, cont_of.get(ayah["ayah"]) if ayah else None, named, surah)
                if card:
                    line["reminder"] = card
                errs += V.check_animation_line(pid, line, ayah, part, comp, lex, len(parts) > 1)
                lines[pid] = line
        out[name] = lines
        if name in lessons:
            mp = lessonmap.get(name)
            allowance = lambda ayah, mp=mp: V.later_allowance(LM.ayah_entry(mp, ayah), mp,  # noqa: E731
                                                              lambda rec: V.prose_terms(str(rec.get("latin", "")), lex, ids))
            early.update(V.term_order_found(uses, lessons[name], curriculum, allowance))
    if errs:
        raise SystemExit("narration lines the narrator must not say:\n  " + "\n  ".join(errs))
    return out, early


def build_lines(lessons: dict[str, dict], library: dict, lex: V.Lexicon | None = None,
                compose: dict[str, dict] | None = None, quiz: dict[str, dict] | None = None,
                lessonmap: dict[str, dict] | None = None, curriculum: dict | None = None,
                pending: dict | None = None) -> dict[str, dict[str, dict]]:
    """build_all's lines, held to decision 7: a line that uses a term before the lesson that
    teaches it stops the build unless authored/curriculum.pending.json lists it (`pending`,
    default: from disk), and so does an entry there that no longer violates."""
    curriculum = V.load_curriculum() if curriculum is None else curriculum
    out, early = build_all(lessons, library, lex, compose, quiz, lessonmap, curriculum)
    listed = (CUR.load_pending() if pending is None else pending).get("lines") or {}
    errs = CUR.pending_problems("line", early, listed, lambda t: CUR.term_home(curriculum, t))
    if errs:
        raise SystemExit("a term before the lesson that teaches it:\n  " + "\n  ".join(errs))
    return out


def retext_tokens(tokens: list, line: dict, lex: V.Lexicon, focus_ar: str | None) -> list:
    """The karaoke tokens of a kept render with their texts re-derived from the spoken text (a
    changed display form needs no new render); unchanged when the words no longer line up."""
    named = V.named_in_display(line.get("display"))
    runs = lex.runs(line["text"], named)
    if not all(isinstance(t, dict) for t in tokens):
        return tokens
    # Each word shown only (a heavy-letter word, never said) goes into the token it falls in or
    # follows, with that token's timing — or, beside a word that already shows Arabic, is a token
    # of its own with that same timing: none is made up (Lexicon.token_entries).
    entries = lex.token_entries(line["text"], focus_ar, named, lex.text_cuts(line.get("display")))
    if len(tokens) == len(runs):
        spoken = tokens  # one token per spoken word: the take's own
    elif len(tokens) == len(entries):
        # Already with tokens of their own: each spoken word's is the first of its run's entries
        # that is the run's own (the same timing is on all of them).
        spoken = [None] * len(runs)
        for tk, (_t, i) in zip(tokens, entries):
            if spoken[i] is None:
                spoken[i] = tk
        if any(tk is None for tk in spoken):
            return tokens
    else:
        return tokens
    return [{**spoken[i], "t": t} for t, i in entries]


def manifest(lines: dict[str, dict], old: dict | None, lex: V.Lexicon, forms: V.Forms,
             letters=lambda lid, line: None) -> dict:
    """Keeps the voice, and the audio and tokens of every line whose spoken text did not change.
    The audio entry is the DELIVERED file's (64 kbps mono, encode_narration.py; operator
    2026-10-11), named by the text it speaks: a line whose text changed loses it here and plays
    caption-only until it is rendered, and delivered, again.
    A line whose ID changed keeps its audio too: one that has no file of its own takes the file of
    an old line that says EXACTLY its text. First for a line that moved (the basic curriculum,
    2026-10-13: a "Konsep baru" line is said in another ayah); since the quiz was replanned the
    same day also for a line that was renumbered (question 2's explanation is question 1's now,
    while the id "…:2:why" lives on with another text) and for a line that says what another
    still says (two exercise introductions) — the renderer treats identical texts the same way:
    rendered once and copied (render_narration.py), sharing one set of timings. Nothing is
    invented — the file is named by the text, the voice and its bytes
    (validate_narration.delivery_name), never by the line's place, and the tokens are that file's.
    `letters(lid, line)`: where the line's caption takes a letter's shape (V.line_letters).
    A take ElevenLabs CUT SHORT is not carried over (operator 2026-10-17: "the voice is cut slightly
    before the sentence finished"; V.is_cut: its audio ends before its own last word does): the line
    plays caption-only, as a changed line does, until render_narration.py gives it a new take."""
    old_lines = (old or {}).get("lines") or {}
    whole = lambda prev: (isinstance(prev, dict) and "audio" in prev  # noqa: E731
                          and not V.is_cut(prev.get("tokens"), (prev.get("audio") or {}).get("ms")))
    # Every rendered line of the old manifest, by its text (the first one of a text).
    said: dict[str, dict] = {}
    for prev in old_lines.values():
        if whole(prev) and isinstance(prev.get("text"), str):
            said.setdefault(prev["text"], prev)
    out = {}
    for lid, line in lines.items():
        new = dict(line)
        prev = old_lines.get(lid)
        if not (whole(prev) and prev.get("text") == line["text"]):
            prev = said.get(line["text"])
        if whole(prev) and prev.get("text") == line["text"]:
            new["audio"] = prev["audio"]
            if "tokens" in prev:
                new["tokens"] = retext_tokens(prev["tokens"], line, lex, letters(lid, line))
        out[lid] = new
    return {"version": V.MANIFEST_VERSION, "voice": (old or {}).get("voice"), "lines": out}


def dump(man: dict) -> str:
    return json.dumps(man, ensure_ascii=False, indent=2) + "\n"


def quiz_pending(built: dict[str, dict[str, dict]], lessons: dict[str, dict], library: dict,
                 quiz: dict[str, dict] | None = None) -> dict[str, list[str]]:
    """{"<slug>:<ayah>:<exercise>:<n>": the terms that question needs and the lesson has not taught
    by that ayah} for every authored quiz, with `built` as the narration (quiz.py TAUGHT ⊇
    REQUIRED reads the lines' captions)."""
    quiz = V.load_quiz() if quiz is None else quiz
    terms = Q.Terms(Q.load_terms())
    out: dict[str, list[str]] = {}
    for slug, content in quiz.items():
        if slug in lessons and slug in built:
            out.update(Q.untaught(content, lessons[slug], terms, {"lines": built[slug]}))
    return out


def write_pending(lessons: dict[str, dict], library: dict, lex: V.Lexicon) -> int:
    """authored/curriculum.pending.json from what the lines and the quiz questions say too early
    NOW: the way to drop the entries a rewrite has cleared (the file only shrinks; a new line that
    needs an entry is a line to reword)."""
    built, early = build_all(lessons, library, lex)
    quiz = quiz_pending(built, lessons, library)
    old = CUR.load_pending()
    text = CUR.dump_pending(early, quiz)
    if not CUR.PENDING_JSON.exists() or CUR.PENDING_JSON.read_text(encoding="utf-8") != text:
        CUR.PENDING_JSON.write_text(text, encoding="utf-8")
    grew = sorted((set(early) - set(old["lines"])) | (set(quiz) - set(old["quiz"])))
    print(f"pending      {len(early)} lines ({sum(map(len, early.values()))} terms), {len(quiz)} quiz questions  "
          f"-> {CUR.PENDING_JSON.relative_to(V.BELAJAR.parent)}")
    if grew and (old["lines"] or old["quiz"]):
        print(f"WARN  {len(grew)} entries are NEW (this file is meant to shrink: reword these instead): {', '.join(grew[:8])}"
              + (" …" if len(grew) > 8 else ""))
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--check", action="store_true", help="compare with the files on disk; write nothing")
    ap.add_argument("--show", metavar="ID_PREFIX", help="print the lines whose id starts with this")
    ap.add_argument("--write-pending", action="store_true",
                    help="rewrite authored/curriculum.pending.json from what is said before its lesson; write no manifest")
    args = ap.parse_args()
    _, lessons, library = V.load_all()
    lex = V.load_lexicon()
    if args.write_pending:
        return write_pending(lessons, library, lex)
    built = build_lines(lessons, library, lex)
    if args.show is not None:
        for lines in built.values():
            for lid, line in lines.items():
                if lid.startswith(args.show):
                    print(f"{lid}  highlight={line['highlight']} focus={line['focus']}\n"
                          f"    said:  {line['text']}\n    shown: {line['display']}\n")
        return 0
    forms = V.Forms(lessons)
    compose = V.load_compose()
    V.NARRATION_DIR.mkdir(parents=True, exist_ok=True)
    differ = []
    for name, lines in built.items():
        path = V.NARRATION_DIR / f"{name}.json"
        old = json.loads(path.read_text(encoding="utf-8")) if path.exists() else None
        new = dump(manifest(lines, old, lex, forms, V.letters_for(name, lessons, forms, compose, library)))
        chars = sum(len(x["text"]) for x in lines.values())
        if args.check:
            if not path.exists() or path.read_text(encoding="utf-8") != new:
                differ.append(name)
            continue
        if not path.exists() or path.read_text(encoding="utf-8") != new:
            path.write_text(new, encoding="utf-8")
        print(f"{name:12s} {len(lines):4d} lines  {chars:6d} spoken chars  -> {path.relative_to(V.BELAJAR.parent)}")
    if args.check:
        if differ:
            print("out of date:", ", ".join(differ))
            return 1
        print("narration manifests are up to date")
    return 0


if __name__ == "__main__":
    sys.exit(main())
