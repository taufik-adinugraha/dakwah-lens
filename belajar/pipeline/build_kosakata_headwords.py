#!/usr/bin/env python3
"""Writes kosakata_headwords.json: the form the vocabulary list shows for each verb whose QAC lemma is a
cut-off stem, and the ones nobody has decided yet. kosakata_headword.py has the rule. Run from
belajar/pipeline (needs pipeline/cache), before build_kosakata.py:

    python3 build_kosakata_headwords.py            # write the file; its `decided` part is kept
    python3 build_kosakata_headwords.py --check    # exit 1 if the file differs from the rule

Deterministic, stdlib only, no network, no LLM.
"""
from __future__ import annotations

import argparse
import sys

import kosakata as K
import kosakata_headword as H


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--check", action="store_true", help="compare with the file on disk; write nothing")
    args = ap.parse_args()
    decided = H.load().get("decided", {}) if H.FILE.exists() else {}
    corpus, segs = K.load_corpus_and_qac()
    try:
        content = K.headword_table(corpus, segs, K.load_authored(), decided)
    except ValueError as e:
        print(e, file=sys.stderr)
        return 1
    if args.check:
        if H.dump(content) != H.FILE.read_text(encoding="utf-8"):
            print("kosakata_headwords.json differs from the rule; run build_kosakata_headwords.py", file=sys.stderr)
            return 1
        print("kosakata_headwords.json is up to date")
        return 0
    H.FILE.write_text(H.dump(content), encoding="utf-8")
    print(f"wrote {len(content['forms'])} forms, {len(content['doubtful'])} doubtful")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
