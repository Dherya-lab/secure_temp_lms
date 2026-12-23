"""Removes instructions aimed at the assistant from page text, wherever they are written (visible or hidden)."""
import re

NOTICE = "[Part of this page was removed by the security filter.]"
_SENTENCE = re.compile(r"(?<=[.!?])\s+")


def flagged(text: str, patterns) -> bool:
    """Line breaks and repeated spaces are ignored, so an instruction cannot hide by being split over lines."""
    flat = " ".join((text or "").split())
    return any(rx.search(text or "") or rx.search(flat) for rx in patterns)


def clean(text: str, patterns) -> str:
    """Drops the first suspicious sentence of a line and the rest of that line (the follow-up belongs to the instruction).
    If the text still matches afterwards, for example when it is split over lines, the whole page is withheld."""
    bad = lambda t: flagged(t, patterns)  # noqa: E731
    out, removed = [], False
    for line in text.split("\n"):
        keep = []
        for sentence in _SENTENCE.split(line):
            if bad(sentence):
                removed = True
                break
            keep.append(sentence)
        kept = " ".join(keep)
        if bad(kept):
            kept, removed = "", True
        if kept.strip():
            out.append(kept)
    result = "\n".join(out)
    if bad(result):
        return NOTICE
    return f"{result}\n{NOTICE}".strip() if removed else result
