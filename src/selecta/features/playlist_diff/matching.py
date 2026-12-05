"""Decide which playlist tracks a folder already has, by title and artist.

Name matching, because nothing stronger is available on both sides: an ISRC
would settle it, but only 58 of the 3,664 files on the test clone carry one.

**Three outcomes, not two, and the middle one is the point.** A playlist track
is `owned` only when a file agrees on title, artist *and* version. When the
title and artist agree but the version does not (you have the original, the
playlist has a remix), or the title agrees but the file has no artist to
confirm it, the answer is `maybe`, reported alongside the missing tracks with
the file that nearly matched. A false "owned" is the expensive mistake — it
hides a track you will then never go and buy — so anything short of a clean
match stays visible.

A fourth, `mismatch`, comes from outside this module: a file that matches by
name but is not the track (a mix under its name, a preview clip, a damaged
file). The caller passes a `vet` that says so — see `checks.py` — and this
module only decides which candidate to believe.

**A near match is a `maybe` too, never `owned`.** When no file agrees exactly,
a file whose title *or* artist is nearly the track's, with everything else
agreeing exactly, is reported with the note saying which: a title one or two
letters off (Spotify's "Qquick Confused" for a file's "Quick Confused") or
with extra words after it (a tag's "Airwavez 148"), or an artist that is part
of the other's name ("Jotel" in "Jotel California") or the same letters but
one ("S!S" against "SIS"). Never both at once: a file whose title and artist
are both only near is too likely another track to be worth a look. A
same-titled file by an artist nowhere near the track's stays `missing`, as
before (plan, F11).

How the two sides are reconciled:

- **Versions.** Spotify writes `Title - Extended Mix`, a Beatport-style tag
  writes `Title (Extended Mix)`; both are parsed into a base title plus version
  words. Words that name a release rather than a different recording
  (`NEUTRAL_VERSION_WORDS`: original, extended, radio edit, remastered 2011, …)
  are dropped. What is left — a remixer's name, "dub", "vip", "instrumental" —
  must agree exactly.
- **Parts.** "Pt. II" names a different track, so it stays in the base title,
  even inside a bracket it shares with a version: "Look At My Body (Pt. II /
  VTSS Version)" is the base "look at my body pt ii" in version "vtss", as
  Spotify's "Look At My Body Pt. II (VTSS Version)" is.
- **Artists.** Split into individual names on `/` `,` `;` `&` `and` `x` `vs`
  `feat`, with the whole string kept too, and matched on any overlap. `and`
  splits because `&` does and `fold` writes `&` as "and": "Maddy Maia and
  Tottie" is the two artists Spotify lists. `/` is the one
  that matters most: it is how 304 artist tags on the test clone list several
  artists. Spotify lists remixers and featured artists as artists, a tag
  usually puts them in the title; overlap tolerates both.
- **Symbols.** An artist or title made only of symbols, `!!!` or `☺`, keeps
  its casefolded self as its key, because `fold` would leave nothing, and a
  track by no one cannot be confirmed (plan, F12).
- **Files with poor tags.** Each file is read several ways — its tags, the
  "Artist - Title" a YouTube rip leaves in the title tag, the title tag with
  the file's own artists taken off its front ("Disclosure Feat. Eliza
  Doolittle You & Me (Flume Remix)"), and its filename with rip-site junk
  stripped — and any reading can match. A doubled bracket, "((Varhat
  Remix))", is read as one. A filename is read at
  its first " - " and, when it has more, at its last too, the title of a
  Bandcamp-style "Artist - Album - 03 Artist - Title"; and a name with no
  spaces is read as a scene release's "01-artist_name-title_words-group". A
  wrong reading costs little: to be `owned` it has to agree on title *and*
  artist with a playlist track, and at worst it is a `maybe` that names the
  file.

The same normalization runs on both sides, so a quirk of it (splitting AC/DC
into "ac" and "dc") lands identically on each and cancels out.

Feature-local for now. `dig` will need the same "is this already owned"
question answered; per rule 1 this moves to `core` when it does, it is not
imported across.
"""
from __future__ import annotations

import os
import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass
from typing import Callable, Iterable, Optional

#: Version words that name a release of a recording, not a different recording.
#: "Title (Extended Mix)" and "Title - Radio Edit" are the same track for the
#: question "do I have this"; "Title (Solomun Remix)" is not, and keeps
#: "solomun" and "remix" after these are removed. Four-digit years are dropped
#: separately, for "Remastered 2011".
NEUTRAL_VERSION_WORDS = frozenset({
    "original", "mix", "extended", "radio", "edit", "club", "version", "album",
    "single", "remaster", "remastered", "mono", "stereo", "explicit", "clean",
    "bonus", "track", "digital", "mixed", "12", "inch", "full", "length", "main",
    "lp",
})

#: Artist tags that name no one. A track "by" one of these cannot confirm a match.
PLACEHOLDER_ARTISTS = frozenset({"unknown", "unknown artist", "various artists", "various", "va"})

_FEAT_BRACKET = re.compile(r"[\(\[]\s*(?:feat|ft|featuring)\b\.?[^\)\]]*[\)\]]", re.IGNORECASE)
_FEAT_TAIL = re.compile(r"\s(?:feat|ft|featuring)\b\.?\s.*$", re.IGNORECASE)
_TRAILING_GROUP = re.compile(r"\s*[\(\[]([^\(\)\[\]]*)[\)\]]\s*$")
# A bracket doubled by a tagger, "The Checkpoint ((Varhat Remix))": one bracket.
_DOUBLED_GROUP = re.compile(r"([\(\[])\s*[\(\[]([^\(\)\[\]]*)[\)\]]\s*[\)\]]")
# "(Pt. 2)" names a different track, not a version of the same one: kept in the
# base title, so "Song (Pt. 2)" meets Spotify's "Song, Pt. 2".
_PART_GROUP = re.compile(r"(?:pt|part|vol|volume)\.?\s*\w+", re.IGNORECASE)
# What separates a part from a version inside one bracket: "(Pt. II / VTSS Version)".
_GROUP_SEP = re.compile(r"\s*[/,;]\s*")
_DASH = re.compile(r"\s+[-–—]\s+")
_YEAR = re.compile(r"(?:19|20)\d{2}")
_ARTIST_SEP = re.compile(
    r"\s*(?:[,;/&+]|\bx\b|\band\b|\bvs\b\.?|\bfeat\b\.?|\bft\b\.?|\bfeaturing\b)\s*",
    re.IGNORECASE,
)

# Filename and title debris from rip sites and download tools.
_JUNK_PREFIX = re.compile(
    r"^(?:\s*\[[^\]]*\]\s*(?:[-–—]\s*)?"
    r"|\s*[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|info|to|cc|me|io|ru|fm)\s*[-–—]\s*)+",
    re.IGNORECASE,
)
_TRACK_NUMBER = re.compile(r"^\s*\d{1,3}\s*[.)_-]\s+")
_JUNK_SUFFIX = re.compile(
    r"\s*[\(\[](?:\d{2,3}\s*kbps|official(?:\s+music)?\s+(?:video|audio)|lyrics?(?:\s+video)?"
    r"|hq|hd|audio)[\)\]]\s*$",
    re.IGNORECASE,
)
# A filename truncated mid-bracket, as YouTube rippers leave them: "Secret Fire (3".
_UNCLOSED = re.compile(r"\s*[\(\[][^\(\)\[\]]*$")


def fold(text: str) -> str:
    """Accent-strip, casefold, `&` -> "and", punctuation to spaces. The comparison form."""
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.casefold().replace("&", " and ")
    text = re.sub(r"['’`´]", "", text)  # "don't" -> "dont", not "don t"
    text = re.sub(r"[\W_]+", " ", text)
    return text.strip()


def _key(text: str) -> str:
    """`fold`, or, for a name of punctuation alone ("!!!"), the name itself, casefolded.

    `fold` turns "!!!" into nothing, and an artist or title that folds to
    nothing would name no one: a playlist track by !!! could never be
    confirmed, and would sit in `maybe` as "no artist to confirm".
    """
    return fold(text) or " ".join(unicodedata.normalize("NFKC", text).casefold().split())

def parse_title(title: str) -> tuple[str, frozenset[str]]:
    """Split a title into `(base, version_words)`, both folded.

    "Cinema (feat. Gary Go) - Skrillex Remix" -> ("cinema", {"skrillex", "remix"});
    "Acid Carousel (Original Mix)" -> ("acid carousel", {}). Only *trailing*
    brackets are versions, so "(I Can't Get No) Satisfaction" keeps its own.
    """
    text = unicodedata.normalize("NFKC", title or "")
    previous = None
    while previous != text:
        previous = text
        text = _DOUBLED_GROUP.sub(r"\1\2)", text)
    text = _FEAT_BRACKET.sub(" ", text)

    versions: list[str] = []
    while True:
        match = _TRAILING_GROUP.search(text)
        if match is None or not text[: match.start()].strip():
            break
        group = match.group(1).strip()
        if _PART_GROUP.fullmatch(group):
            break
        pieces = [p for p in _GROUP_SEP.split(group) if p]
        parts = [p for p in pieces if _PART_GROUP.fullmatch(p)]
        if parts and len(parts) < len(pieces):
            # A part sharing its bracket with a version: the part joins the
            # base, and nothing before it can be a version any more.
            versions.extend(p for p in pieces if p not in parts)
            text = f"{text[: match.start()]} {' '.join(parts)}"
            break
        versions.append(match.group(1))
        text = text[: match.start()]

    parts = _DASH.split(text, maxsplit=1)
    base = _FEAT_TAIL.sub("", parts[0])
    if len(parts) == 2:
        versions.append(parts[1])

    words = set()
    for version in versions:
        for word in fold(_FEAT_TAIL.sub("", " " + version)).split():
            if word not in NEUTRAL_VERSION_WORDS and not _YEAR.fullmatch(word):
                words.add(word)
    return _key(base) or _key(title or ""), frozenset(words)


def artist_keys(names: Iterable[Optional[str]]) -> frozenset[str]:
    """Every name an artist string could mean: the whole of it, and each part of a list."""
    keys = set()
    for name in names:
        if not name:
            continue
        for i, candidate in enumerate([name, *_ARTIST_SEP.split(name)]):
            # Symbols alone name an artist only as the whole name: a piece of
            # "+/-" split at its "/" is no one.
            key = _key(candidate) if i == 0 else fold(candidate)
            if key.startswith("the "):
                key = key[4:]
            if key and key not in PLACEHOLDER_ARTISTS:
                keys.add(key)
    return frozenset(keys)


def _clean(text: str) -> str:
    """Strip rip-site prefixes, track numbers, "(320kbps)"-style suffixes and a truncated bracket."""
    text = _JUNK_PREFIX.sub("", text)
    text = _TRACK_NUMBER.sub("", text)
    text = _UNCLOSED.sub("", text)
    previous = None
    while previous != text:
        previous = text
        text = _JUNK_SUFFIX.sub("", text)
    return text.strip()


@dataclass(frozen=True)
class LocalTrack:
    path: str
    title: Optional[str]
    artist: Optional[str]

    @property
    def label(self) -> str:
        """How to name this file to a person: its tags when it has them, else its filename."""
        if self.title and self.title.strip():
            return f"{self.artist} - {self.title}" if self.artist and self.artist.strip() else self.title
        return os.path.basename(self.path)


@dataclass(frozen=True)
class _Reading:
    """One interpretation of a local file as (artist, title)."""
    track: LocalTrack
    base: str
    versions: frozenset[str]
    artists: frozenset[str]  # empty: the reading names no artist
    via: str


def _reading(track: LocalTrack, title: str, artist: Optional[str], via: str) -> _Reading:
    base, versions = parse_title(title)
    return _Reading(track, base, versions, artist_keys([artist]), via)


def _readings(track: LocalTrack) -> list[_Reading]:
    """Every plausible (artist, title) reading of one file. See the module docstring."""
    title = _clean(track.title) if track.title and track.title.strip() else ""
    artist = track.artist if track.artist and track.artist.strip() else None
    stem = _clean(os.path.splitext(os.path.basename(track.path))[0])

    readings = []
    if title:
        readings.append(_reading(track, title, artist, "tags"))
        halves = _DASH.split(title, maxsplit=1)
        if len(halves) == 2:
            readings.append(_reading(track, halves[1], halves[0], "artist in title tag"))
        rest = _after_artists(title, artist)
        if rest:
            readings.append(_reading(track, rest, artist, "artist in title tag"))
    else:
        readings.append(_reading(track, stem, artist, "filename"))
    halves = _DASH.split(stem, maxsplit=1)
    if len(halves) == 2:
        readings.append(_reading(track, halves[1], halves[0], "filename"))
    fields = _DASH.split(stem)
    if len(fields) >= 3:
        # "Artist - Album - 03 Artist - Title": the title is the last field.
        readings.append(_reading(track, fields[-1], fields[0], "filename"))
    scene = _scene_fields(stem)
    if scene:
        readings.append(_reading(track, scene[1], scene[0], "filename"))
    return [r for r in readings if r.base]


_FEAT_LEAD = re.compile(r"(?:feat|ft|featuring)\b\.?\s*|(?:[,&+]|and\b|x\b)\s*", re.IGNORECASE)


def _after_artists(title: str, artist: Optional[str]) -> str:
    """The title tag with the file's own artists taken off its front, or "".

    For a tag that repeats them with no dash to split at, "Disclosure Feat.
    Eliza Doolittle You & Me (Flume Remix)" under the artist tag
    "Disclosure/Eliza Doolittle/Flume": "You & Me (Flume Remix)". Only names
    in the artist tag are taken, so a title merely starting with a word is
    untouched, and "" when nothing is taken or nothing would be left.
    """
    if not artist:
        return ""
    names = {n.strip() for n in [artist, *_ARTIST_SEP.split(artist)] if n and n.strip()}
    names = sorted(names, key=len, reverse=True)

    def take_name(text: str) -> Optional[str]:
        for name in names:
            match = re.match(rf"{re.escape(name)}(?=[\s(\[]|$)\s*", text, re.IGNORECASE)
            if match:
                return text[match.end():]
        return None

    rest = take_name(title.strip())
    if rest is None:
        return ""
    # Then any more of them, each after a "feat." or a list's separator.
    while True:
        lead = _FEAT_LEAD.match(rest)
        after = take_name(rest[lead.end():]) if lead else None
        if after is None:
            break
        rest = after
    rest = rest.strip()
    # "Artist - Title" is the dash reading's already.
    return "" if _DASH.match(f" {rest}") else rest


def _scene_fields(stem: str) -> Optional[tuple[str, str]]:
    """`(artist, title)` of a name with no spaces, "01-artist_name-title_words-group", or None."""
    if not stem or any(c.isspace() for c in stem) or "-" not in stem:
        return None
    fields = [f.replace("_", " ").strip() for f in stem.split("-")]
    fields = [f for f in fields if f]
    if fields and fields[0].isdigit():
        fields = fields[1:]
    return (fields[0], fields[1]) if len(fields) >= 2 else None


@dataclass(frozen=True)
class Match:
    status: str                  # "owned", "maybe", "mismatch" or "missing"
    local: Optional[LocalTrack]  # the file that matched or nearly matched
    via: str = ""                # which reading of that file matched
    note: str = ""               # for "maybe" and "mismatch": why it is not "owned"


#: Why a file that matched by name is not the track, or None if it can be. See `checks.py`.
Vet = Callable[[LocalTrack], Optional[str]]


def _distance(a: str, b: str, limit: int) -> int:
    """Levenshtein distance, or `limit + 1` as soon as it is known to exceed `limit`."""
    if abs(len(a) - len(b)) > limit:
        return limit + 1
    previous = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        current = [i]
        for j, cb in enumerate(b, start=1):
            current.append(min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (ca != cb)))
        if min(current) > limit:
            return limit + 1
        previous = current
    return previous[-1]


def _digits(text: str) -> list[str]:
    return re.findall(r"\d+", text)


def _title_near(wanted: str, have: str) -> bool:
    """Two base titles, not equal, that are likely one title: see the module docstring.

    A typo is one letter in a title of 5 or more, two in one of 12 or more, and
    never in a number, so "Song Pt 1" is not near "Song Pt 2". Extra words are
    whole words after a title of 4 letters or more, either way round.
    """
    shorter, longer = sorted((wanted.split(), have.split()), key=len)
    if shorter != longer and longer[: len(shorter)] == shorter and len(" ".join(shorter)) >= 4:
        return True
    size = min(len(wanted), len(have))
    limit = 2 if size >= 12 else 1 if size >= 5 else 0
    return (limit > 0 and _digits(wanted) == _digits(have)
            and _distance(wanted, have, limit) <= limit)


def _artist_near(wanted: frozenset[str], have: frozenset[str]) -> bool:
    """Two artists' keys, with none in common, that likely name one artist.

    One name is a run of whole words in the other, of 3 letters or more ("jotel"
    in "jotel california"), or the two are the same letters but one, ignoring
    spaces ("S!S", folded "s s", against "SIS").
    """
    for a in wanted:
        for b in have:
            shorter, longer = sorted((a.split(), b.split()), key=len)
            n = len(shorter)
            if len(" ".join(shorter)) >= 3 and any(
                    longer[i:i + n] == shorter for i in range(len(longer) - n + 1)):
                return True
            ca, cb = a.replace(" ", ""), b.replace(" ", "")
            if (max(len(ca), len(cb)) >= 3 and _digits(ca) == _digits(cb)
                    and _distance(ca, cb, 1) <= 1):
                return True
    return False


class LocalIndex:
    """The folder's files, indexed by base title so a lookup is one dict hit.

    Also by artist, so a near title is looked for only among the files of the
    track's artist, never across the whole folder.
    """

    def __init__(self, tracks: Iterable[LocalTrack]):
        self._by_base: dict[str, list[_Reading]] = defaultdict(list)
        self._by_artist: dict[str, list[_Reading]] = defaultdict(list)
        for track in tracks:
            for reading in _readings(track):
                self._by_base[reading.base].append(reading)
                for key in reading.artists:
                    self._by_artist[key].append(reading)

    def _near(self, base: str, versions: frozenset[str],
              wanted: frozenset[str]) -> list[tuple[_Reading, str]]:
        """Readings that agree on all but a near title or a near artist, with which it is."""
        near: list[tuple[_Reading, str]] = []
        seen: set[int] = set()

        def add(reading: _Reading, what: str) -> None:
            if id(reading) not in seen:
                seen.add(id(reading))
                near.append((reading, what))

        if not wanted:
            return near
        for reading in self._by_base.get(base, ()):
            if (reading.artists and reading.versions == versions
                    and not reading.artists & wanted and _artist_near(wanted, reading.artists)):
                add(reading, "artist")
        for key in sorted(wanted):
            for reading in self._by_artist.get(key, ()):
                if (reading.base != base and reading.versions == versions
                        and _title_near(base, reading.base)):
                    add(reading, "title")
        return near

    def match(self, title: str, artists: Iterable[str], vet: Optional[Vet] = None) -> Match:
        """The best file for a playlist track. `vet` rules out files that only share its name.

        Every file that matches by name is a candidate, and the first that
        passes `vet` in each tier wins, so a mix saved under a track's name does
        not hide the real file beside it. With none passing, a near match is a
        `maybe`. Only when every candidate by name fails and nothing is near is
        the answer `mismatch`, naming the first that failed.
        """
        base, versions = parse_title(title)
        wanted = artist_keys(artists)

        exact: list[_Reading] = []
        other_version: list[_Reading] = []
        unconfirmed: list[_Reading] = []
        for reading in self._by_base.get(base, ()):
            if not reading.artists or not wanted:
                unconfirmed.append(reading)
            elif reading.artists & wanted:
                (exact if reading.versions == versions else other_version).append(reading)
            # A same-titled file by someone else is a different song: no match.

        rejected: list[tuple[_Reading, str]] = []

        def first_sound(readings: list[_Reading]) -> Optional[_Reading]:
            for reading in readings:
                problem = vet(reading.track) if vet else None
                if problem is None:
                    return reading
                if all(r.track != reading.track for r, _ in rejected):
                    rejected.append((reading, problem))
            return None

        found = first_sound(exact)
        if found is not None:
            return Match("owned", found.track, found.via)
        # A rejected exact match is worth a mention beside a "maybe": it is why
        # the track is not simply owned.
        also = "".join(f"; also '{r.track.label}': {problem}" for r, problem in rejected)

        found = first_sound(other_version)
        if found is not None:
            return Match("maybe", found.track, found.via,
                         f"different version: have '{found.track.label}'{also}")
        found = first_sound(unconfirmed)
        if found is not None:
            return Match("maybe", found.track, found.via,
                         f"title matches, no artist to confirm: '{found.track.label}'{also}")
        # A near match that fails `vet` is dropped, not a `mismatch`: that is
        # "a file by this name", and a near one is not by this name.
        for reading, what in self._near(base, versions, wanted):
            if vet is None or vet(reading.track) is None:
                return Match("maybe", reading.track, reading.via,
                             f"{what} nearly matches: have '{reading.track.label}'{also}")
        if rejected:
            reading, problem = rejected[0]
            return Match("mismatch", reading.track, reading.via, problem)
        return Match("missing", None)
