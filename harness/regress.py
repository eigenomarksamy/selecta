"""selecta's regression harness: rerun the measured baselines and fail on any difference.

The plan's H5. Every command is run on the reference clone into a fresh output
folder, and what it wrote is compared with `baseline.json` beside this file:
the exit code, the counts CLAUDE.md quotes as each command's baseline, and the
SHA-256 of every report that should come out byte-identical. The reports
themselves cannot be tracked (`.gitignore` excludes every `*.csv` and `*.txt`),
but their hashes can.

**The inputs stay out of git.** The reference clone and the fixtures (a frozen
copy of `master.db`, the playlists) are on this machine only. Their locations
come from `harness/local.json`, which is git-ignored, or from the environment,
which wins:

    SELECTA_REFERENCE_CLONE   the full copy of the reference Pioneer USB
    SELECTA_HARNESS_FIXTURES  the folder holding master.db and playlists/

**Paths are taken out before hashing.** Most reports name each file by its
full path, so the clone's root is replaced with `<clone>` first, in each of the
spellings a report can hold. A moved clone keeps its baseline, and no path on
this machine reaches the tracked file. The hashes are recorded per platform,
because a POSIX run writes its separators differently.

**A changed input is not a regression.** The baseline also records the inputs
it was taken on: the clone's file count and size, and the fixtures' hashes. A
run on different inputs says so before it compares anything. The frozen
`master.db` names files in the live music folder, which can change under it, so
the baseline also records how many files it names, how many of them are gone,
and a hash of the gone ones' paths: a moved file changes `rekordbox`'s
fingerprint report without selecta changing.

    python harness/regress.py                      the quick tier
    python harness/regress.py slow                 the slow tier, ~15 min
    python harness/regress.py full                 the full tier, `quality` on the whole clone, ~1 h
    python harness/regress.py browser              the browser tier: the browser build against native
    python harness/regress.py quick --update       record this run as the baseline
    python harness/regress.py --only analyze       only the checks whose name holds "analyze"
    python harness/regress.py self-playlist        build the self-playlist fixture once
    python harness/regress.py synthetic-playlist   build the synthetic playlist fixture once
    python harness/regress.py freeze-master-db     copy the local master.db into the fixtures
    python harness/regress.py writer-set           build the writer fixtures' twelve tracks once

**Two playlists, because they catch different things.** The self-playlist is
every tagged file's own title, artist and length, so any change that moves a
match moves its reports. But `playlist-diff` normalizes both sides the same
way, and with both sides spelled alike a bug in that normalization cancels
out. The synthetic playlist spells them differently, as Spotify would, and
says in its `expected` column what each row must come out as: taking
"extended" out of the neutral version words passes the self-playlist and
fails the synthetic one.

**The browser tier compares two runs, not a run and a baseline.** It runs
`catalog` and `analyze` natively and through the browser build's real form, in
headless Edge or Chrome against `wrangler dev` (`harness/browser/driver.mjs`),
and compares their reports once the tab's `/music/<folder>/...` and the clone's
own root are both written `<clone>/...`. It needs `dist/` built from the tree
(`python build_browser.py`) and the driver's one package (`npm ci --prefix
harness/browser`), and records nothing: native is the baseline's business.

Exit codes: 0 when every check passes, 1 when one differs from its baseline,
2 when the harness cannot run (no clone, a missing fixture, bad arguments).

Stdlib only, and run with the interpreter selecta is installed in: each
command is started as `<that python> -m selecta`. The building of the
self-playlist imports `selecta.core` for its tag readers.
"""
from __future__ import annotations

import argparse
import ast
import csv
import datetime
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Optional

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
BASELINE = HERE / "baseline.json"
LOCAL_CONFIG = HERE / "local.json"
#: Where each run writes, one folder per tier, replaced by the tier's next run.
#: `out/` is git-ignored and is selecta's place for reports, so a failed run's
#: files stay there to diff, and an hour's full run survives a quick one.
RUN_ROOT = REPO / "out" / "harness"

CLONE_ENV = "SELECTA_REFERENCE_CLONE"
FIXTURES_ENV = "SELECTA_HARNESS_FIXTURES"

SELF_PLAYLIST = "playlists/self-playlist.csv"
#: The writer fixtures' twelve tracks (plan, H5d), listed by their pairs.
WRITER_SET_PAIRS = "writer-set/pairs.json"
SYNTHETIC_PLAYLIST = "playlists/synthetic-playlist.csv"
MASTER_DB = "master.db"

#: Files the quick tier's `quality` sample measures. Enough that a moved
#: threshold in `quality/compare.py` changes a flag, few enough for the quick
#: tier: the first files of the clone, in its walk order.
QUALITY_SAMPLE = 40
#: The slow tier's larger sample, the plan's 100-track run.
QUALITY_SLOW_SAMPLE = 100

#: What `playlist-diff` can answer for a track, and so what the synthetic
#: playlist's `expected` column may hold.
OUTCOMES = ("owned", "maybe", "missing", "mismatch")


class HarnessError(Exception):
    """The harness cannot run: an input or a setting is missing. Exit code 2."""


# --- inputs ------------------------------------------------------------------


@dataclass
class Inputs:
    clone: Path
    fixtures: Optional[Path]

    def fixture(self, relative: str) -> Optional[Path]:
        if self.fixtures is None:
            return None
        path = self.fixtures / relative
        return path if path.is_file() else None

    @property
    def folder(self) -> str:
        """The clone's folder name, which the commands put in their report names."""
        return self.clone.name


def load_inputs(require_fixtures: bool = False) -> Inputs:
    config = {}
    if LOCAL_CONFIG.is_file():
        try:
            config = json.loads(LOCAL_CONFIG.read_text(encoding="utf-8"))
        except ValueError as exc:
            raise HarnessError(f"{LOCAL_CONFIG} is not valid JSON: {exc}") from exc

    clone = os.environ.get(CLONE_ENV) or config.get("reference_clone")
    if not clone:
        raise HarnessError(
            f"no reference clone: set {CLONE_ENV}, or write {LOCAL_CONFIG.relative_to(REPO)} "
            f"as {{\"reference_clone\": \"<the clone>\", \"fixtures\": \"<a folder for "
            f"master.db and playlists/>\"}}"
        )
    clone_path = Path(clone)
    if not (clone_path / "PIONEER").is_dir():
        raise HarnessError(f"not a Pioneer USB clone (no PIONEER folder): {clone_path}")

    fixtures = os.environ.get(FIXTURES_ENV) or config.get("fixtures")
    fixtures_path = Path(fixtures) if fixtures else None
    if require_fixtures and fixtures_path is None:
        raise HarnessError(
            f"no fixtures folder: set {FIXTURES_ENV}, or write it as \"fixtures\" in "
            f"{LOCAL_CONFIG.relative_to(REPO)}"
        )
    return Inputs(clone_path, fixtures_path)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def describe_inputs(inputs: Inputs) -> dict:
    """What the baseline records about the inputs, so a changed one is named as such."""
    files = size = 0
    for root, _, names in os.walk(inputs.clone):
        for name in names:
            files += 1
            size += os.path.getsize(os.path.join(root, name))
    described = {"reference_clone": {"files": files, "bytes": size}}
    for key, relative in (("master_db", MASTER_DB), ("self_playlist", SELF_PLAYLIST),
                          ("synthetic_playlist", SYNTHETIC_PLAYLIST)):
        path = inputs.fixture(relative)
        if path is not None:
            described[key] = {"sha256": sha256(path)}
    master_db = inputs.fixture(MASTER_DB)
    if master_db is not None:
        described["master_db"].update(describe_master_db_files(master_db))
    pairs = inputs.fixture(WRITER_SET_PAIRS)
    if pairs is not None:
        described["writer_set"] = describe_writer_set(pairs)
    return described


def describe_writer_set(listing: Path) -> dict:
    """The writer set's size and one hash over its files, by their paths inside it."""
    folder = listing.parent
    digest = hashlib.sha256()
    files = 0
    for pair in json.loads(listing.read_text(encoding="utf-8"))["pairs"]:
        for relative in pair:
            path = folder / relative
            files += 1
            digest.update(f"{relative}\0{sha256(path) if path.is_file() else 'absent'}\n"
                          .encode("utf-8", "surrogatepass"))
    return {"files": files, "sha256": digest.hexdigest()}


def describe_master_db_files(master_db: Path) -> dict:
    """How many files the frozen master.db names, how many are gone, and a hash of the gone ones.

    The database is frozen, the folder it names is not. Only the hash of the
    gone paths is recorded, so no path on this machine reaches the tracked
    baseline. Without pyrekordbox the counts are left out, and a run then
    says the inputs differ.
    """
    sys.path.insert(0, str(REPO / "src"))
    try:
        # pyrekordbox warns that a copy has no masterPlaylists6.xml beside it,
        # which a frozen copy never has and these counts do not need. Its
        # import sets its logger's level, so this comes after it, as in
        # `selecta.browser`.
        import logging
        import pyrekordbox  # noqa: F401
        logging.getLogger("pyrekordbox").setLevel(logging.ERROR)
        from selecta.core.rekordbox_db import load_files
        paths = sorted({f.file_path for f in load_files(str(master_db))})
    except Exception as exc:  # pyrekordbox missing or the database unreadable
        return {"files_error": f"{type(exc).__name__}: {exc}"}
    absent = [path for path in paths if not os.path.isfile(path)]
    digest = hashlib.sha256("\n".join(absent).encode("utf-8", "surrogatepass")).hexdigest()
    return {"files": len(paths), "files_absent": len(absent), "absent_sha256": digest}


# --- reading what a command wrote --------------------------------------------


def read_rows(path: Path) -> list[dict]:
    # surrogateescape: a report escapes a lone surrogate, but the catalog's
    # sidecar keeps it exact (CLAUDE.md, text encoding), so never fail to read.
    with open(path, newline="", encoding="utf-8-sig", errors="surrogateescape") as f:
        return list(csv.DictReader(f))


def normalized_hash(path: Path, clone: Path) -> str:
    """The report's SHA-256 with the clone's root replaced by `<clone>`.

    A report holds the root as given on the command line (`catalog` makes it
    absolute first), in JSON with its backslashes escaped, and in a few places
    with forward slashes. Case-insensitive, since Windows does not care which
    case the drive letter is typed in and the report keeps what was typed.
    """
    data = path.read_bytes()
    spellings = set()
    for root in (str(clone), str(clone.resolve())):
        spellings |= {root, root.replace("\\", "/"), json.dumps(root)[1:-1]}
    for spelling in sorted(spellings, key=len, reverse=True):
        data = re.sub(re.escape(spelling.encode("utf-8")), b"<clone>", data, flags=re.IGNORECASE)
    return hashlib.sha256(data).hexdigest()


def audit_from_stdout(stdout: str) -> dict:
    """The dict `catalog` prints last: its cross-validation of the export against the folder."""
    for line in reversed(stdout.splitlines()):
        if line.startswith("{") and "is_valid" in line:
            return ast.literal_eval(line)
    return {}


# --- the checks --------------------------------------------------------------


@dataclass
class Run:
    """One command's run: where it wrote, and what it printed."""
    out: Path
    stdout: str
    exit_code: int
    seconds: float


@dataclass
class Check:
    name: str
    tier: str
    #: The command line after `selecta`, given the inputs. `--out-dir` and
    #: `--tmp-dir` are added by the harness.
    argv: Callable[[Inputs], list]
    #: Reports to hash, by a stable role, as paths under the run's out dir. A
    #: function of the inputs, because the names follow the clone's folder and
    #: a playlist's name.
    reports: Callable[[Inputs], dict]
    counts: Callable[[Inputs, Run], dict]
    #: Fixtures the check cannot run without. A missing one skips the check.
    needs: tuple = ()
    #: Fixtures whose absence skips the check rather than failing the run: the
    #: optional ones, which a developer may not have built yet.
    optional: bool = False
    expected_exit: int = 0
    #: A check of its own, beyond the baseline: problems it finds fail the run
    #: even when the baseline agrees, and `--update` refuses to record them.
    verify: Optional[Callable[[Inputs, Run], list]] = None


def _catalog_counts(inputs: Inputs, run: Run) -> dict:
    audit = audit_from_stdout(run.stdout)
    rows = read_rows(run.out / "catalog" / f"mp3_file_list_{inputs.folder}.csv")
    return {
        "audit_is_valid": audit.get("is_valid"),
        "mp3_files": audit.get("actual_mp3_count"),
        "exported_rows": len(rows),
        "missing_from_csv": audit.get("missing_from_csv_count"),
        "extra_in_csv": audit.get("extra_in_csv_count"),
        "duplicate_csv_entries": audit.get("duplicate_csv_entries_count"),
    }


def _catalog_verify(inputs: Inputs, run: Run) -> list:
    return [] if audit_from_stdout(run.stdout).get("is_valid") is True else [
        "the audit is not is_valid: True"]


def _missing_metadata_counts(inputs: Inputs, run: Run) -> dict:
    rows = read_rows(run.out / "catalog" / f"missing_metadata_{inputs.folder}.csv")
    kinds = Counter(row["missing"] for row in rows)
    return {
        "missing": len(rows),
        "title_only": kinds.get("title", 0),
        "artist_only": kinds.get("artist", 0),
        "both": kinds.get("title+artist", 0),
        "unreadable": sum(1 for row in rows if row.get("error")),
    }


def _analyze_counts(inputs: Inputs, run: Run) -> dict:
    tracks = read_rows(run.out / "analyze" / "analysis.csv")
    phrases = read_rows(run.out / "analyze" / "phrases.csv")
    moods = Counter(row["mood"] for row in tracks if row["mood"])
    return {
        "tracks": len(tracks),
        "beat_grids": sum(1 for row in tracks if row["beat_count"] not in ("", "0")),
        "tracks_with_phrases": sum(1 for row in tracks if row["phrase_count"] not in ("", "0")),
        "phrases": len(phrases),
        "unknown_labels": sum(1 for row in phrases if row["label"].startswith("Unknown")),
        "variable_tempo": sum(1 for row in tracks if row["tempo_is_variable"] == "yes"),
        "mood_high": moods.get("high", 0),
        "mood_mid": moods.get("mid", 0),
        "mood_low": moods.get("low", 0),
    }


def _rekordbox_counts(inputs: Inputs, run: Run) -> dict:
    return {"tracks": len(read_rows(run.out / "rekordbox" / "tracks.csv")),
            **_stdout_counts(run, _SOURCE_COUNTS)}


#: What `rekordbox` prints about its sources and results, as counts.
_SOURCE_COUNTS = {
    "loaded": r"loaded (\d+) track",
    "usb_with_analysis": r"(\d+) USB track\(s\) with exported analysis",
    "usb_id3_only": r"(\d+) via ID3 only",
}
_DUPLICATE_COUNTS = {
    **_SOURCE_COUNTS,
    "groups": r"found (\d+) duplicate group",
    "confirmed_pairs": r"(\d+) pair\(s\) confirmed",
    "candidate_pairs": r"confirmed out of (\d+)",
}


def _stdout_counts(run: Run, patterns: dict) -> dict:
    """The counts a command prints, for the ones its reports do not hold. Absent ones are left out."""
    counts = {}
    for key, pattern in patterns.items():
        found = re.findall(pattern, run.stdout)
        if found:
            counts[key] = int(found[-1])
    return counts


def _duplicates_counts(inputs: Inputs, run: Run) -> dict:
    return _stdout_counts(run, _DUPLICATE_COUNTS)


_FINGERPRINT_COUNTS = {
    **_DUPLICATE_COUNTS,
    "read": r"read (\d+) track\(s\) from",
    "unfingerprintable": r"(\d+) of \d+ track\(s\) could not be fingerprinted",
}


def _fingerprint_counts(report: str) -> Callable[[Inputs, Run], dict]:
    """A fingerprint run's counts, with its groups by size: the baseline's "148 pairs, 10 triples"."""
    def counts(inputs: Inputs, run: Run) -> dict:
        found = _stdout_counts(run, _FINGERPRINT_COUNTS)
        found.setdefault("unfingerprintable", 0)
        sizes = Counter(Counter(row["group_id"] for row in read_rows(run.out / report)).values())
        found["group_sizes"] = {str(size): n for size, n in sorted(sizes.items())}
        return found
    return counts


def _usb_export_pdb(inputs: Inputs) -> str:
    """The clone's own export, named so `rekordbox` reads it rather than the local library.

    With `--usb-path` alone, the local `master.db` comes first (CLAUDE.md,
    `rekordbox`), and that is the live library, which a baseline cannot use.
    """
    return str(inputs.clone / "PIONEER" / "rekordbox" / "export.pdb")


_DUPLICATE_REPORTS = {"duplicates.csv": "rekordbox/duplicates.csv",
                      "duplicates.json": "rekordbox/duplicates.json"}


def _playlist_counts(slug: str) -> Callable[[Inputs, Run], dict]:
    def counts(inputs: Inputs, run: Run) -> dict:
        folder = run.out / "playlist-diff"
        absent = Counter(row["status"] for row in read_rows(folder / f"missing_{slug}.csv"))
        owned = len(read_rows(folder / f"matched_{slug}.csv"))
        return {"owned": owned, **{s: absent.get(s, 0) for s in OUTCOMES if s != "owned"}}
    return counts


def _synthetic_verify(inputs: Inputs, run: Run) -> list:
    """Each row of the synthetic playlist comes out as its `expected` column says."""
    playlist = inputs.fixture(SYNTHETIC_PLAYLIST)
    rows = read_rows(playlist)
    if not rows or "expected" not in rows[0]:
        return [f"{SYNTHETIC_PLAYLIST} has no 'expected' column"]

    folder = run.out / "playlist-diff"
    slug = _synthetic_slug(inputs)
    got = {}
    for row in read_rows(folder / f"matched_{slug}.csv"):
        got[(row["artist"], row["title"])] = "owned"
    for row in read_rows(folder / f"missing_{slug}.csv"):
        got[(row["artist"], row["title"])] = row["status"]

    problems = []
    for number, row in enumerate(rows, start=1):
        expected = (row.get("expected") or "").strip().lower()
        if expected not in OUTCOMES:
            problems.append(f"row {number}: expected '{expected}' is not one of {', '.join(OUTCOMES)}")
            continue
        # The reports join a track's artists with ", ", as the CSV reader split them.
        artists = ", ".join(a.strip() for a in re.split(r"(?<!\\)[,;]", _cell(row, "Artist Name(s)"))
                            if a.strip()).replace("\\,", ",")
        title = _cell(row, "Track Name").strip()
        actual = got.get((artists, title))
        if actual != expected:
            problems.append(f"row {number}, {artists} - {title}: expected {expected}, got {actual}")
    return problems


def _cell(row: dict, name: str) -> str:
    for key, value in row.items():
        if key and key.strip().casefold() == name.casefold():
            return value or ""
    return ""


def _synthetic_slug(inputs: Inputs) -> str:
    rows = read_rows(inputs.fixture(SYNTHETIC_PLAYLIST))
    name = next((_cell(row, "Playlist Name") for row in rows if _cell(row, "Playlist Name")), "")
    name = name or Path(SYNTHETIC_PLAYLIST).stem
    return re.sub(r"[^\w-]+", "_", name).strip("_")[:60] or "playlist"


def _quality_counts(inputs: Inputs, run: Run) -> dict:
    rows = read_rows(run.out / "quality" / f"quality_{inputs.folder}.csv")
    kinds = Counter(kind.strip() for row in rows for kind in row["issues"].split(";") if kind.strip())
    return {
        "measured": len(rows),
        "flagged": sum(1 for row in rows if row["issues"].strip()),
        **{f"flag {kind}": n for kind, n in sorted(kinds.items())},
    }


def _quality_matched_counts(inputs: Inputs, run: Run) -> dict:
    """`_quality_counts`, with how many files the frozen master.db matched, and how."""
    rows = read_rows(run.out / "quality" / f"quality_{inputs.folder}.csv")
    matched = Counter(row["rb_match"] for row in rows if row["rb_match"])
    return {**_quality_counts(inputs, run),
            "rekordbox_matched": sum(matched.values()),
            **{f"rekordbox by {how}": n for how, n in sorted(matched.items())}}


def _fixture_arg(inputs: Inputs, relative: str) -> str:
    return str(inputs.fixture(relative))


def _playlist_reports(slug: str) -> dict:
    return {"missing": f"playlist-diff/missing_{slug}.csv",
            "matched": f"playlist-diff/matched_{slug}.csv"}


CHECKS = [
    Check(
        "catalog", "quick",
        # str() of a Windows path has backslashes, which is the case the plan asks for.
        lambda i: ["catalog", str(i.clone)],
        lambda i: {"export": f"catalog/mp3_file_list_{i.folder}.csv",
                   "sidecar": f"catalog/mp3_file_list_{i.folder}_x_val.txt"},
        _catalog_counts, verify=_catalog_verify,
    ),
    Check(
        "catalog --missing-metadata", "quick",
        lambda i: ["catalog", "--missing-metadata", str(i.clone)],
        lambda i: {"report": f"catalog/missing_metadata_{i.folder}.csv"},
        _missing_metadata_counts,
    ),
    Check(
        "analyze", "quick",
        lambda i: ["analyze", str(i.clone)],
        lambda i: {"analysis.csv": "analyze/analysis.csv", "phrases.csv": "analyze/phrases.csv",
                   "analysis.json": "analyze/analysis.json"},
        _analyze_counts,
    ),
    Check(
        "rekordbox --export-csv", "quick",
        lambda i: ["rekordbox", "--db-path", _fixture_arg(i, MASTER_DB), "--export-csv"],
        lambda i: {"tracks.csv": "rekordbox/tracks.csv"},
        _rekordbox_counts, needs=(MASTER_DB,),
    ),
    Check(
        "rekordbox --duplicates-by-name", "quick",
        lambda i: ["rekordbox", "--db-path", _fixture_arg(i, MASTER_DB), "--duplicates-by-name"],
        lambda i: _DUPLICATE_REPORTS,
        _duplicates_counts, needs=(MASTER_DB,),
    ),
    Check(
        "rekordbox --export-csv on the USB", "quick",
        lambda i: ["rekordbox", "--usb-path", str(i.clone), "--db-path", _usb_export_pdb(i),
                   "--export-csv"],
        lambda i: {"tracks.csv": "rekordbox/tracks.csv"},
        _rekordbox_counts,
    ),
    Check(
        "rekordbox --duplicates-by-name on the USB", "quick",
        lambda i: ["rekordbox", "--usb-path", str(i.clone), "--db-path", _usb_export_pdb(i),
                   "--duplicates-by-name"],
        lambda i: _DUPLICATE_REPORTS,
        _duplicates_counts,
    ),
    Check(
        "playlist-diff self-playlist", "quick",
        lambda i: ["playlist-diff", _fixture_arg(i, SELF_PLAYLIST), str(i.clone)],
        lambda i: _playlist_reports("self-playlist"),
        _playlist_counts("self-playlist"), needs=(SELF_PLAYLIST,),
    ),
    Check(
        "playlist-diff synthetic", "quick",
        lambda i: ["playlist-diff", _fixture_arg(i, SYNTHETIC_PLAYLIST), str(i.clone)],
        lambda i: _playlist_reports(_synthetic_slug(i)),
        lambda i, r: _playlist_counts(_synthetic_slug(i))(i, r),
        needs=(SYNTHETIC_PLAYLIST,), optional=True, verify=_synthetic_verify,
    ),
    Check(
        f"quality --limit {QUALITY_SAMPLE}", "quick",
        lambda i: ["quality", str(i.clone), "--limit", str(QUALITY_SAMPLE),
                   "--db-path", _fixture_arg(i, MASTER_DB)],
        lambda i: {"report": f"quality/quality_{i.folder}.csv"},
        _quality_counts, needs=(MASTER_DB,),
    ),
    # The slow tier, ~15 minutes. Each fingerprint run borrows fpcalc for the
    # run when none is installed, which is a download each time.
    Check(
        "duplicates", "slow",
        # The whole clone fingerprinted: ~11 minutes, the bulk of the tier.
        lambda i: ["duplicates", str(i.clone)],
        lambda i: {"duplicates.csv": "duplicates/duplicates.csv",
                   "duplicates.json": "duplicates/duplicates.json"},
        _fingerprint_counts("duplicates/duplicates.csv"),
    ),
    Check(
        "rekordbox fingerprint duplicates", "slow",
        # The frozen master.db names files in the live music folder, not the
        # clone: the inputs record which of them are gone.
        lambda i: ["rekordbox", "--db-path", _fixture_arg(i, MASTER_DB)],
        lambda i: _DUPLICATE_REPORTS,
        _fingerprint_counts("rekordbox/duplicates.csv"), needs=(MASTER_DB,),
    ),
    Check(
        "rekordbox fingerprint duplicates on the USB", "slow",
        # The same report from the clone's own export.pdb, whose files are the
        # clone's and never move, so the fingerprint path keeps a full-sized
        # baseline whatever happens to the music folder (decided 2026-12-16).
        lambda i: ["rekordbox", "--usb-path", str(i.clone), "--db-path", _usb_export_pdb(i)],
        lambda i: _DUPLICATE_REPORTS,
        _fingerprint_counts("rekordbox/duplicates.csv"),
    ),
    Check(
        f"quality --limit {QUALITY_SLOW_SAMPLE}", "slow",
        lambda i: ["quality", str(i.clone), "--limit", str(QUALITY_SLOW_SAMPLE),
                   "--db-path", _fixture_arg(i, MASTER_DB)],
        lambda i: {"report": f"quality/quality_{i.folder}.csv"},
        _quality_matched_counts, needs=(MASTER_DB,),
    ),
    # The full tier: `quality` on every file of the clone, ~55 minutes warm.
    Check(
        "quality", "full",
        lambda i: ["quality", str(i.clone), "--db-path", _fixture_arg(i, MASTER_DB)],
        lambda i: {"report": f"quality/quality_{i.folder}.csv"},
        _quality_matched_counts, needs=(MASTER_DB,),
    ),
]

TIERS = ("quick", "slow", "full")


@dataclass
class BrowserCheck:
    """A command run natively and in the browser build, whose reports must agree."""
    name: str
    #: The native check whose command line and reports this one shares.
    native: str
    #: The command's form in the page.
    command: str


BROWSER_CHECKS = [
    BrowserCheck("catalog in the browser", "catalog", "catalog"),
    BrowserCheck("analyze in the browser", "analyze", "analyze"),
]


# --- running and comparing ---------------------------------------------------


def child_env() -> dict:
    """The environment a command runs in: this one, without what hides an encoding bug.

    Claude Code's shell sets PYTHONIOENCODING=utf-8:surrogateescape, which
    hides the crash `cli.main`'s error handler exists to prevent (CLAUDE.md,
    text encoding). A run here should print the way a plain terminal's would.
    """
    env = dict(os.environ)
    for name in ("PYTHONIOENCODING", "PYTHONUTF8", "SELECTA_OUT_DIR", "SELECTA_TMP_DIR"):
        env.pop(name, None)
    return env


def run_check(check: Check, inputs: Inputs, root: Path) -> Run:
    out = root / re.sub(r"[^\w-]+", "_", check.name).strip("_")
    out.mkdir(parents=True)
    argv = [sys.executable, "-m", "selecta", *check.argv(inputs),
            "--out-dir", str(out), "--tmp-dir", str(out / "tmp")]
    start = time.monotonic()
    proc = subprocess.run(argv, cwd=str(REPO), env=child_env(), stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
    seconds = time.monotonic() - start
    # A redirected stdout is the ANSI code page on Windows, with anything it
    # cannot hold escaped by `cli.main`; that decodes cleanly as cp1252.
    encoding = "cp1252" if os.name == "nt" else "utf-8"
    stdout = proc.stdout.decode(encoding, errors="replace")
    (out / "stdout.txt").write_text(stdout, encoding="utf-8")
    return Run(out, stdout, proc.returncode, seconds)


@dataclass
class Result:
    check: Check
    run: Optional[Run] = None
    skipped: str = ""
    error: str = ""
    counts: dict = field(default_factory=dict)
    hashes: dict = field(default_factory=dict)
    problems: list = field(default_factory=list)     # differences from the baseline
    own_problems: list = field(default_factory=list)  # from the check's own `verify`


def measure(check: Check, inputs: Inputs, root: Path) -> Result:
    result = Result(check)
    absent = [n for n in check.needs if inputs.fixture(n) is None]
    if absent:
        where = inputs.fixtures or f"the fixtures folder ({FIXTURES_ENV} is unset)"
        result.skipped = f"no {', '.join(absent)} in {where}"
        return result

    result.run = run = run_check(check, inputs, root)
    if run.exit_code != check.expected_exit:
        result.error = (f"exit code {run.exit_code}, expected {check.expected_exit}; "
                        f"see {run.out / 'stdout.txt'}")
        return result
    try:
        result.counts = check.counts(inputs, run)
        for role, relative in check.reports(inputs).items():
            result.hashes[role] = normalized_hash(run.out / relative, inputs.clone)
        if check.verify is not None:
            result.own_problems = check.verify(inputs, run)
    except (OSError, KeyError, ValueError, SyntaxError) as exc:
        result.error = f"could not read its reports: {type(exc).__name__}: {exc}"
    return result


def compare(result: Result, recorded: Optional[dict]) -> None:
    """Fill `result.problems` with every way the run differs from `recorded`."""
    if recorded is None:
        result.problems.append("no baseline: run with --update to record one")
        return
    if recorded.get("exit") != result.run.exit_code:
        result.problems.append(f"exit code {recorded.get('exit')} -> {result.run.exit_code}")
    before, after = recorded.get("counts", {}), result.counts
    for key in sorted(set(before) | set(after)):
        if before.get(key) != after.get(key):
            result.problems.append(f"{key}: {before.get(key)} -> {after.get(key)}")
    hashes = recorded.get("reports", {}).get(sys.platform)
    if hashes is None:
        result.problems.append(f"no {sys.platform} hashes yet: counts compared only; "
                               f"--update records them")
        return
    for role in sorted(set(hashes) | set(result.hashes)):
        if hashes.get(role) != result.hashes.get(role):
            result.problems.append(f"{role}: report differs")


def input_changes(recorded: dict, now: dict) -> list:
    changes = []
    for key in sorted(set(recorded) | set(now)):
        if key in recorded and key in now and recorded[key] != now[key]:
            changes.append(f"{key}: {recorded[key]} -> {now[key]}")
        elif key in recorded and key not in now:
            changes.append(f"{key}: in the baseline, absent now")
    return changes


def load_baseline() -> dict:
    if BASELINE.is_file():
        return json.loads(BASELINE.read_text(encoding="utf-8"))
    return {"schema": 1, "inputs": {}, "checks": {}}


def write_baseline(baseline: dict) -> None:
    text = json.dumps(baseline, indent=2, ensure_ascii=False, sort_keys=False) + "\n"
    with open(BASELINE, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def cmd_run(args: argparse.Namespace) -> int:
    if args.tier == "browser":
        return cmd_browser(args)
    inputs = load_inputs()
    baseline = load_baseline()
    checks = [c for c in CHECKS if c.tier == args.tier
              and (not args.only or any(o in c.name for o in args.only))]
    if not checks:
        raise HarnessError(f"no check in the {args.tier} tier matches {args.only}")

    now_inputs = describe_inputs(inputs)
    changed = input_changes(baseline.get("inputs", {}), now_inputs)
    if changed and not args.update:
        print("the inputs differ from the ones the baseline was taken on:")
        for line in changed:
            print(f"  {line}")
        print("so any difference below may be the inputs', not selecta's.\n")

    run_root = RUN_ROOT / args.tier
    if run_root.exists():
        shutil.rmtree(run_root)
    run_root.mkdir(parents=True)
    print(f"{args.tier} tier, {len(checks)} check(s), on {inputs.clone}; reports in {run_root}")

    results = []
    for check in checks:
        print(f"\n{check.name} ...", flush=True)
        result = measure(check, inputs, run_root)
        results.append(result)
        if result.skipped:
            print(f"  SKIP  {result.skipped}")
            continue
        if result.error:
            print(f"  FAIL  {result.error}  ({result.run.seconds:.1f} s)")
            continue
        compare(result, baseline["checks"].get(check.name))
        shown = result.problems if not args.update else []
        status = "FAIL" if shown or result.own_problems else "pass"
        counts = ", ".join(f"{k} {v}" for k, v in result.counts.items())
        print(f"  {status}  {result.run.seconds:.1f} s  {counts}")
        for problem in result.own_problems:
            print(f"        {problem}")
        for problem in shown:
            print(f"        {problem}")

    failed = [r for r in results if r.error or r.own_problems or (r.problems and not args.update)]
    skipped = [r for r in results if r.skipped]
    required_skips = [r for r in skipped if not r.check.optional]

    if args.update:
        if failed:
            print(f"\nnot recorded: {len(failed)} check(s) failed on their own terms")
            return 1
        for result in results:
            if result.skipped:
                continue
            entry = baseline["checks"].setdefault(result.check.name, {})
            entry["tier"] = result.check.tier
            entry["exit"] = result.run.exit_code
            entry["counts"] = result.counts
            entry.setdefault("reports", {})[sys.platform] = result.hashes
            entry["taken"] = datetime.date.today().isoformat()
            if result.problems:
                print(f"\n{result.check.name}: recording")
                for problem in result.problems:
                    print(f"  {problem}")
        baseline["inputs"] = now_inputs
        write_baseline(baseline)
        print(f"\nwrote {BASELINE.relative_to(REPO)}")
        return 0

    passed = len(results) - len(failed) - len(skipped)
    print(f"\n{passed} passed, {len(failed)} failed, {len(skipped)} skipped")
    if required_skips:
        print("a skipped check is missing a fixture it needs; the tier did not run in full")
    return 1 if failed or required_skips else 0


# --- the browser tier ----------------------------------------------------------

DRIVER = HERE / "browser" / "driver.mjs"
DIST = REPO / "dist"
#: What the browser build is made from: a file here newer than `dist/` means
#: the build would test something other than the tree.
BUILD_SOURCES = ("src/selecta", "frontend/src", "frontend/index.html", "wasm/prebuilt",
                 "build_browser.py")


def stale_build() -> Optional[str]:
    """The first source newer than the built page, or None when `dist/` is current.

    Tracked files only, as git lists them: `selecta web`'s built page under
    `src/selecta/web/static/` is not the browser build's source.
    """
    built = DIST / "index.html"
    if not built.is_file():
        return "dist/ has no index.html"
    when = built.stat().st_mtime
    listed = subprocess.run(["git", "ls-files", "-z", "--", *BUILD_SOURCES], cwd=str(REPO),
                            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    if listed.returncode != 0:
        return None  # not a git checkout: nothing to go by
    for name in listed.stdout.decode("utf-8").split("\0"):
        f = REPO / name
        if name and f.is_file() and f.stat().st_mtime > when:
            return f"{name} is newer than dist/"
    return None


def which(name: str) -> str:
    found = shutil.which(name)
    if not found:
        raise HarnessError(f"no {name} on PATH")
    return found


class WranglerDev:
    """`npx wrangler dev` serving `dist/` with its `_headers`, for as long as the tier runs."""

    def __init__(self, port: int, log: Path):
        self.port = port
        self.url = f"http://127.0.0.1:{port}"
        self.log = log
        self.proc: Optional[subprocess.Popen] = None

    def __enter__(self) -> "WranglerDev":
        import urllib.error
        import urllib.request
        self.log.parent.mkdir(parents=True, exist_ok=True)
        out = open(self.log, "wb")
        argv = [which("npx"), "wrangler", "dev", "--ip", "127.0.0.1", "--port", str(self.port)]
        # Its own process group, so the workerd it starts ends with it.
        extra = ({"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if os.name == "nt"
                 else {"start_new_session": True})
        self.proc = subprocess.Popen(argv, cwd=str(REPO), stdout=out, stderr=subprocess.STDOUT,
                                     stdin=subprocess.DEVNULL, **extra)
        deadline = time.monotonic() + 120
        while time.monotonic() < deadline:
            if self.proc.poll() is not None:
                raise HarnessError(f"wrangler dev exited with {self.proc.returncode}; see {self.log}")
            try:
                with urllib.request.urlopen(self.url + "/", timeout=2) as reply:
                    if reply.status == 200:
                        return self
            except (urllib.error.URLError, OSError):
                pass
            time.sleep(1)
        self.__exit__(None, None, None)
        raise HarnessError(f"wrangler dev did not answer at {self.url} within 2 minutes; see {self.log}")

    def __exit__(self, *_) -> None:
        if self.proc is None or self.proc.poll() is not None:
            return
        if os.name == "nt":
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(self.proc.pid)],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            import signal
            os.killpg(self.proc.pid, signal.SIGTERM)
        try:
            self.proc.wait(timeout=30)
        except subprocess.TimeoutExpired:
            self.proc.kill()


def canonical_report(path: Path, native_roots: list, browser_root: str):
    """A report in a form both runs share: every path under the clone written `<clone>/...`.

    A path is a whole cell, line or JSON string in every report the tier
    compares, so each one is mapped where it stands: the clone's root in any
    of its spellings, or the tab's `/music/<folder>`, then `/` throughout the
    rest. Line endings go too, as `analysis.json` is written in Windows text
    mode natively and not in the tab.
    """
    def mapped(value: str) -> str:
        for root in native_roots:
            head = value[:len(root)]
            if head.casefold() == root.casefold() and value[len(root):len(root) + 1] in ("", "\\", "/"):
                return "<clone>" + value[len(root):].replace("\\", "/")
        if value == browser_root or value.startswith(browser_root + "/"):
            return "<clone>" + value[len(browser_root):]
        return value

    def walk(value):
        if isinstance(value, str):
            return mapped(value)
        if isinstance(value, list):
            return [walk(v) for v in value]
        if isinstance(value, dict):
            return {k: walk(v) for k, v in value.items()}
        return value

    text = path.read_bytes().decode("utf-8-sig", errors="surrogateescape")
    suffix = path.suffix.lower()
    if suffix == ".csv":
        return [[mapped(cell) for cell in row] for row in csv.reader(io.StringIO(text, newline=""))]
    if suffix == ".json":
        return walk(json.loads(text))
    return [mapped(line) for line in text.splitlines()]


def first_difference(native, browser) -> str:
    if isinstance(native, list) and isinstance(browser, list):
        for index, (a, b) in enumerate(zip(native, browser)):
            if a != b:
                return f"item {index + 1}: native {str(a)[:160]!r}, browser {str(b)[:160]!r}"
        return f"native has {len(native)} items, browser {len(browser)}"
    return "the two differ"


def cmd_browser(args: argparse.Namespace) -> int:
    if args.update:
        raise HarnessError("the browser tier records nothing: it compares the browser build with "
                           "a native run of the same tree")
    inputs = load_inputs()
    node = which("node")
    if not (HERE / "browser" / "node_modules" / "puppeteer-core").is_dir():
        raise HarnessError("the driver's package is not installed: npm ci --prefix harness/browser")
    stale = stale_build()
    if stale:
        raise HarnessError(f"the browser build is not the tree's ({stale}): "
                           f"python build_browser.py --no-install")
    checks = [c for c in BROWSER_CHECKS if not args.only or any(o in c.name for o in args.only)]
    if not checks:
        raise HarnessError(f"no check in the browser tier matches {args.only}")
    natives = {c.name: c for c in CHECKS}

    run_root = RUN_ROOT / "browser"
    if run_root.exists():
        shutil.rmtree(run_root)
    run_root.mkdir(parents=True)
    print(f"browser tier, {len(checks)} check(s), on {inputs.clone}; reports in {run_root}")

    native_roots = sorted({str(inputs.clone), str(inputs.clone.resolve())}, key=len, reverse=True)
    browser_root = f"/music/{inputs.folder}"
    failed = 0
    with WranglerDev(args.port, run_root / "wrangler.txt") as server:
        print(f"wrangler dev at {server.url}")
        for check in checks:
            native_check = natives[check.native]
            print(f"\n{check.name} ...", flush=True)
            native = run_check(native_check, inputs, run_root / "native")
            browser_out = run_root / "browser" / re.sub(r"[^\w-]+", "_", check.command)
            start = time.monotonic()
            proc = subprocess.run([node, str(DRIVER), "--url", server.url, "--folder", str(inputs.clone),
                                   "--command", check.command, "--out", str(browser_out)],
                                  cwd=str(REPO), stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                                  stdin=subprocess.DEVNULL)
            seconds = time.monotonic() - start
            browser_out.mkdir(parents=True, exist_ok=True)
            (browser_out / "driver.txt").write_bytes(proc.stdout)
            job = {}
            if (browser_out / "job.json").is_file():
                job = json.loads((browser_out / "job.json").read_text(encoding="utf-8"))

            problems = []
            if native.exit_code != native_check.expected_exit:
                problems.append(f"native exit code {native.exit_code}; see {native.out / 'stdout.txt'}")
            if proc.returncode == 2 or not job.get("status"):
                problems.append(f"the driver could not run it; see {browser_out / 'driver.txt'}")
            else:
                if job.get("exit_code") != native.exit_code:
                    problems.append(f"browser exit code {job.get('exit_code')} ({job.get('status')}), "
                                    f"native {native.exit_code}")
                for error in job.get("console_errors", []):
                    problems.append(f"console error: {error[:200]}")
                for role, relative in native_check.reports(inputs).items():
                    ours, theirs = native.out / relative, browser_out / relative
                    if not theirs.is_file():
                        problems.append(f"{role}: the browser run wrote no {relative}")
                        continue
                    a = canonical_report(ours, native_roots, browser_root)
                    b = canonical_report(theirs, native_roots, browser_root)
                    if a != b:
                        problems.append(f"{role}: differs from native, {first_difference(a, b)}")
            timing = (f"native {native.seconds:.1f} s, browser {job.get('run_s', '?')} s run, "
                      f"{job.get('pick_s', '?')} s pick, {job.get('boot_s', '?')} s boot "
                      f"({seconds:.1f} s in all)")
            print(f"  {'FAIL' if problems else 'pass'}  {timing}")
            if job.get("picked"):
                print(f"        {job['picked']}")
            for problem in problems:
                print(f"        {problem}")
            failed += bool(problems)

    print(f"\n{len(checks) - failed} passed, {failed} failed")
    return 1 if failed else 0


# --- fixtures ----------------------------------------------------------------


def cmd_self_playlist(args: argparse.Namespace) -> int:
    """Write the self-playlist: every tagged file's own title, artist and length.

    The byte-identity check for a change to matching (CLAUDE.md, playlist-diff):
    each row names a file the folder holds, as its own tags spell it, so every
    row should come out owned. Built once and pinned by its hash in the
    baseline, rather than rebuilt per run, so a bug in the tag readers cannot
    change both sides of the comparison at once.
    """
    inputs = load_inputs(require_fixtures=True)
    target = inputs.fixtures / SELF_PLAYLIST
    if target.exists() and not args.force:
        raise HarnessError(f"{target} exists; --force replaces it, and the baseline with it")

    rows = []
    for track in read_library(inputs):
        if track.error or not track.title or not track.artist:
            continue
        rows.append([track.title, _artist_cell(track.artist), _ms(track.seconds), "self-playlist"])

    write_playlist(target, ["Track Name", "Artist Name(s)", "Track Duration (ms)", "Playlist Name"],
                   rows)
    print(f"wrote {target}: {len(rows)} track(s)")
    return 0


@dataclass
class LibraryTrack:
    path: str
    title: Optional[str]
    artist: Optional[str]
    error: Optional[str]
    seconds: Optional[float]


def read_library(inputs: Inputs) -> list:
    """Every audio file on the clone with its own tags and length, in path order."""
    sys.path.insert(0, str(REPO / "src"))
    from selecta.core.tags import read_audio_header, read_title_artist_raw
    from selecta.core.track import iter_audio_files

    tracks = []
    for path in sorted(iter_audio_files(str(inputs.clone))):
        title, artist, error = read_title_artist_raw(path)
        seconds = None if error else read_audio_header(path).duration_seconds
        tracks.append(LibraryTrack(path, title, artist, error, seconds))
    return tracks


def _artist_cell(artists: str) -> str:
    # The reader splits artists on commas unless escaped (core/playlist.py).
    return artists.replace(",", "\\,")


def _ms(seconds: Optional[float]) -> str:
    return str(round(seconds * 1000)) if seconds else ""


def write_playlist(target: Path, header: list, rows: list) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(header)
    writer.writerows(rows)
    # backslashreplace, as the reports do (core/report.py): a tag holding a
    # lone surrogate is written as `\udXXX` rather than failing the build.
    with open(target, "w", encoding="utf-8", errors="backslashreplace", newline="") as f:
        f.write(buffer.getvalue())


# The synthetic playlist. Each row is built from a file on the clone by a rule,
# and the rule, not `playlist-diff`, says what the row should come out as: so
# this is the one check whose two sides are spelled differently, which is what
# catches a bug in the normalization `matching.py` runs on both. Names the
# harness invents start with "Harness", which no real track does.

_PLACEHOLDERS = {"unknown", "unknown artist", "various artists", "various", "va"}
_VERSION_WORDS = re.compile(r"\b(?:mix|remix|edit|dub|vip|version|rework|bootleg|instrumental|"
                            r"remaster(?:ed)?|live|acoustic|feat|ft|featuring)\b", re.IGNORECASE)


def _fold(text: str) -> str:
    """A rough comparison form, for choosing rows only: accents off, casefold, words."""
    import unicodedata
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(c for c in text if not unicodedata.combining(c))
    return re.sub(r"[\W_]+", " ", text.casefold()).strip()


def _base_key(title: str) -> str:
    """A title without its trailing version, for telling whether two files share a title."""
    return _fold(re.split(r"\s+[-–—]\s+|\s*[\(\[]", title or "", maxsplit=1)[0])


def _strip_accents(text: str) -> str:
    import unicodedata
    return unicodedata.normalize("NFC", "".join(
        c for c in unicodedata.normalize("NFKD", text) if not unicodedata.combining(c)))


def _has_accent(text: str) -> bool:
    import unicodedata
    return text != _strip_accents(text) and all(
        unicodedata.category(c)[0] != "L" or ord(c) < 0x250 for c in text)


def cmd_synthetic_playlist(args: argparse.Namespace) -> int:
    """Write the synthetic playlist: about 50 rows, each one case of matching with its answer."""
    inputs = load_inputs(require_fixtures=True)
    target = inputs.fixtures / SYNTHETIC_PLAYLIST
    if target.exists() and not args.force:
        raise HarnessError(f"{target} exists; --force replaces it, and the baseline with it")

    library = [t for t in read_library(inputs) if not t.error]
    titles = Counter(_base_key(t.title) for t in library if t.title)
    # A file named only in its filename can also match a title, so count stems too.
    titles.update(_base_key(re.sub(r"^.*? - ", "", Path(t.path).stem)) for t in library)

    def confirmable(artist: Optional[str]) -> bool:
        return bool(artist) and bool(_fold(artist)) and _fold(artist) not in _PLACEHOLDERS

    def unique(title: str) -> bool:
        # Twice: the tag and the filename stem of the file itself.
        return titles[_base_key(title)] <= 2

    def plain(title: Optional[str]) -> bool:
        return (bool(title) and len(_fold(title)) >= 3 and not re.search(r"[\(\)\[\]]", title)
                and not re.search(r"\s[-–—]\s", title) and not _VERSION_WORDS.search(title))

    # A stable order that spreads across the library: by a hash of the path
    # inside the clone, so the same clone always gives the same playlist.
    def order(track: LibraryTrack) -> str:
        relative = os.path.relpath(track.path, inputs.clone).replace("\\", "/")
        return hashlib.sha256(relative.encode("utf-8", "surrogatepass")).hexdigest()

    library.sort(key=order)
    used: set = set()
    rows: list = []

    def take(n: int, wanted: Callable[[LibraryTrack], bool]) -> list:
        chosen = []
        for track in library:
            if len(chosen) == n:
                break
            if track.path not in used and wanted(track):
                used.add(track.path)
                chosen.append(track)
        return chosen

    def add(case: str, expected: str, title: str, artists: str, seconds: Optional[float]) -> None:
        rows.append([title, artists, _ms(seconds), "synthetic-playlist", expected, case])

    def clean(track: LibraryTrack, lo: float = 120, hi: float = 600) -> bool:
        return (plain(track.title) and confirmable(track.artist) and unique(track.title)
                and track.seconds is not None and lo <= track.seconds <= hi)

    # owned: a file you have, as Spotify would spell it.
    for t, suffix in zip(take(3, clean), (" - Extended Mix", " - Radio Edit", " - Original Mix")):
        add(f"owned: a neutral version word Spotify adds ({suffix.strip(' -')})", "owned",
            t.title + suffix, _artist_cell(t.artist), t.seconds)
    for t in take(3, clean):
        add("owned: title in capitals, artist in lower case", "owned",
            t.title.upper(), _artist_cell(t.artist.lower()), t.seconds)
    for t in take(3, lambda t: clean(t) and (_has_accent(t.title) or _has_accent(t.artist))):
        add("owned: the accents dropped", "owned",
            _strip_accents(t.title), _artist_cell(_strip_accents(t.artist)), t.seconds)
    for t in take(3, clean):
        add("owned: a featured artist Spotify lists, in the title and as an artist", "owned",
            f"{t.title} (feat. Harness Guest)", f"{_artist_cell(t.artist)}, Harness Guest", t.seconds)
    bracketed = re.compile(r"^(.+?)\s*\((Original|Extended) Mix\)$", re.IGNORECASE)
    for t in take(3, lambda t: bool(t.title and bracketed.match(t.title)) and confirmable(t.artist)
                  and unique(t.title) and t.seconds is not None and 120 <= t.seconds <= 900):
        base, kind = bracketed.match(t.title).groups()
        add("owned: the tag's '(X Mix)' written Spotify's way, ' - X Mix'", "owned",
            f"{base} - {kind.title()} Mix", _artist_cell(t.artist), t.seconds)
    rip = re.compile(r"^([^-–—()\[\]]+?)\s+-\s+([^-–—()\[\]]+)$")
    for t in take(5, lambda t: not confirmable(t.artist) and bool(t.title and rip.match(t.title))
                  and confirmable(rip.match(t.title).group(1)) and unique(rip.match(t.title).group(2))
                  and t.seconds is not None and 120 <= t.seconds <= 600):
        artist, title = rip.match(t.title).groups()
        add("owned: a rip with no artist tag, named 'Artist - Title' in its title tag", "owned",
            title.strip(), _artist_cell(artist.strip()), t.seconds)
    for t in take(2, lambda t: clean(t, 420, 720)):
        add("owned: half the file's length, which the loose length rule allows", "owned",
            t.title, _artist_cell(t.artist), t.seconds / 2)

    # maybe: the title and artist agree, the version does not.
    for t in take(5, clean):
        add("maybe: a remix of a track you have, which you do not have", "maybe",
            f"{t.title} - Harness Remix", _artist_cell(t.artist), t.seconds)
    for t in take(3, clean):
        add("maybe: a dub of a track you have, in brackets", "maybe",
            f"{t.title} (Harness Dub)", _artist_cell(t.artist), t.seconds)
    remix = re.compile(r"^(.+?)\s*\(([^()]*\bremix)\)$", re.IGNORECASE)
    for t in take(3, lambda t: bool(t.title and remix.match(t.title)) and confirmable(t.artist)
                  and not re.search(r"[\(\)\[\]]|\s-\s", remix.match(t.title).group(1))
                  and unique(t.title) and t.seconds is not None and 120 <= t.seconds <= 900):
        add("maybe: the original of a track you have only as a remix", "maybe",
            remix.match(t.title).group(1), _artist_cell(t.artist), t.seconds)

    # missing: nothing in the folder is the track.
    for n in range(1, 6):
        add("missing: a track no file is", "missing",
            f"Harness Invented Track {n}", f"Harness Nobody {n}", 200 + n * 17)
    for t in take(5, clean):
        add("missing: a real title under an artist no file has", "missing",
            t.title, "Harness Wrong Artist", t.seconds)

    # mismatch: a file by that name that is not the track.
    for t in take(3, clean):
        add("mismatch: Spotify's length five times the file's", "mismatch",
            t.title, _artist_cell(t.artist), t.seconds * 5)
    for t in take(2, lambda t: plain(t.title) and confirmable(t.artist) and unique(t.title)
                  and t.seconds is not None and t.seconds >= 1200):
        add("mismatch: a mix, against a 3:30 track of its name", "mismatch",
            t.title, _artist_cell(t.artist), 210)

    pairs = Counter((r[0], r[1]) for r in rows)
    repeated = [pair for pair, n in pairs.items() if n > 1]
    if repeated:
        raise HarnessError(f"the generator made a title and artist twice: {repeated}")
    write_playlist(target, ["Track Name", "Artist Name(s)", "Track Duration (ms)", "Playlist Name",
                            "expected", "case"], rows)
    print(f"wrote {target}: {len(rows)} track(s): "
          + ", ".join(f"{n} {k}" for k, n in Counter(r[4] for r in rows).items()))
    return 0


#: How many duplicate pairs the writer set holds, and the lengths a pair's
#: tracks may have: whole tracks, not mixes, so a writer test stays quick.
WRITER_SET_SIZE = 6
WRITER_SET_SECONDS = (60.0, 600.0)


def cmd_writer_set(args: argparse.Namespace) -> int:
    """Copy six duplicate pairs from the clone into the fixtures: the writer tests' twelve tracks.

    Chosen from a `duplicates` report of the clone, the slow tier's by
    default, so each pair is one the fingerprints confirmed: two-track groups
    only, pairs of two formats first (a writer has to handle each format it
    meets), then in a stable order spread across the library. Copied with the
    clone's folders under `writer-set/`, and listed in `writer-set/pairs.json`.
    The writer tests use them through `writer_fixtures.writer_copies`, never
    directly.
    """
    inputs = load_inputs(require_fixtures=True)
    target = inputs.fixtures / Path(WRITER_SET_PAIRS).parent
    if target.exists() and not args.force:
        raise HarnessError(f"{target} exists; --force replaces it, and the baseline with it")
    report = Path(args.source) if args.source else (
        RUN_ROOT / "slow" / "duplicates" / "duplicates" / "duplicates.csv")
    if not report.is_file():
        raise HarnessError(f"no duplicates report at {report}: run the slow tier, or pass --from")

    groups: dict = {}
    for row in read_rows(report):
        groups.setdefault(row["group_id"], []).append(row)

    def usable(row: dict) -> bool:
        seconds = float(row["duration_seconds"] or 0)
        path = Path(row["file_path"])
        return (WRITER_SET_SECONDS[0] <= seconds <= WRITER_SET_SECONDS[1] and path.is_file()
                and inputs.clone.resolve() in path.resolve().parents)

    def relative(row: dict) -> str:
        return Path(row["file_path"]).resolve().relative_to(inputs.clone.resolve()).as_posix()

    pairs = [sorted(rows, key=relative) for rows in groups.values()
             if len(rows) == 2 and all(usable(r) for r in rows)]

    def order(pair: list) -> tuple:
        formats = {Path(r["file_path"]).suffix.lower() for r in pair}
        key = hashlib.sha256("\n".join(relative(r) for r in pair).encode("utf-8", "surrogatepass"))
        return (len(formats) == 1, key.hexdigest())

    chosen = sorted(pairs, key=order)[:WRITER_SET_SIZE]
    if len(chosen) < WRITER_SET_SIZE:
        raise HarnessError(f"only {len(chosen)} usable pair(s) in {report}")
    if target.exists():
        shutil.rmtree(target)
    listing = []
    for pair in chosen:
        for row in pair:
            destination = target / relative(row)
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(row["file_path"], destination)
        listing.append([relative(row) for row in pair])
    (target / "pairs.json").write_text(json.dumps({"pairs": listing}, indent=2, ensure_ascii=False) + "\n",
                                       encoding="utf-8")
    formats = Counter(Path(rel).suffix.lower() for pair in listing for rel in pair)
    print(f"wrote {target}: {len(listing)} pairs, "
          + ", ".join(f"{n} {ext}" for ext, n in sorted(formats.items())))
    return 0


def default_master_db() -> Optional[Path]:
    """Where Rekordbox 6 and 7 keep the library on Windows and macOS. Linux has no Rekordbox."""
    if os.name == "nt" and os.environ.get("APPDATA"):
        return Path(os.environ["APPDATA"]) / "Pioneer" / "rekordbox" / "master.db"
    if sys.platform == "darwin":
        return Path.home() / "Library" / "Pioneer" / "rekordbox" / "master.db"
    return None


def cmd_freeze_master_db(args: argparse.Namespace) -> int:
    """Copy the local master.db into the fixtures, the frozen input the checks read.

    The live library changes whenever Rekordbox is used, and a baseline taken
    on it would drift. The copy is also what a writer's test runs against, so
    the original is never touched (plan, H5, writer fixtures).
    """
    inputs = load_inputs(require_fixtures=True)
    source = Path(args.source) if args.source else default_master_db()
    if source is None or not source.is_file():
        raise HarnessError(f"no master.db at {source}; pass --from <path>")
    target = inputs.fixtures / MASTER_DB
    if target.exists() and not args.force:
        raise HarnessError(f"{target} exists; --force replaces it, and the baseline with it")
    if rekordbox_running():
        raise HarnessError("Rekordbox is running: close it first, since a copy taken while "
                           "it writes may be torn")
    target.parent.mkdir(parents=True, exist_ok=True)
    # SQLite's side files, if Rekordbox left any: without them the copy may
    # miss its last writes.
    for suffix in ("", "-wal", "-shm"):
        side = source.with_name(source.name + suffix)
        if side.is_file():
            shutil.copy2(side, target.with_name(target.name + suffix))
            print(f"copied {side} -> {target.with_name(target.name + suffix)}")
    return 0


def rekordbox_running() -> bool:
    """Whether a Rekordbox process is running. Windows only; elsewhere the developer checks."""
    if os.name != "nt":
        return False
    listing = subprocess.run(["tasklist", "/FO", "CSV", "/NH"], stdout=subprocess.PIPE,
                             stderr=subprocess.DEVNULL).stdout.decode("cp1252", errors="replace")
    return any(line.lower().startswith('"rekordbox') for line in listing.splitlines())


# --- the command line ----------------------------------------------------------


def main(argv: Optional[list] = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python harness/regress.py",
        description="Rerun selecta's measured baselines on the reference clone and fail on any difference.",
    )
    sub = parser.add_subparsers(dest="command")

    run = sub.add_parser("run", help="run a tier (the default command)")
    run.add_argument("tier", nargs="?", default="quick", choices=(*TIERS, "browser"))
    run.add_argument("--update", action="store_true",
                     help="record this run as the baseline, after showing what changes")
    run.add_argument("--only", action="append", metavar="TEXT",
                     help="run only the checks whose name contains TEXT; repeatable")
    run.add_argument("--port", type=int, default=8787,
                     help="the browser tier's port for wrangler dev (default: %(default)s)")

    playlist = sub.add_parser("self-playlist", help="build the self-playlist fixture from the clone")
    playlist.add_argument("--force", action="store_true", help="replace an existing one")

    synthetic = sub.add_parser("synthetic-playlist",
                               help="build the synthetic playlist fixture from the clone")
    synthetic.add_argument("--force", action="store_true", help="replace an existing one")

    freeze = sub.add_parser("freeze-master-db", help="copy the local master.db into the fixtures")
    freeze.add_argument("--from", dest="source", metavar="PATH",
                        help="the master.db to copy (default: the local Rekordbox library's)")
    freeze.add_argument("--force", action="store_true", help="replace an existing copy")

    writer = sub.add_parser("writer-set",
                            help="copy six duplicate pairs from the clone into the writer fixtures")
    writer.add_argument("--from", dest="source", metavar="CSV",
                        help="the duplicates report to choose from (default: the slow tier's last run)")
    writer.add_argument("--force", action="store_true", help="replace an existing set")

    argv = list(sys.argv[1:] if argv is None else argv)
    handlers = {"run": cmd_run, "self-playlist": cmd_self_playlist,
                "synthetic-playlist": cmd_synthetic_playlist,
                "freeze-master-db": cmd_freeze_master_db, "writer-set": cmd_writer_set}
    if not argv or argv[0] not in (*handlers, "-h", "--help"):
        argv.insert(0, "run")
    args = parser.parse_args(argv)
    try:
        return handlers[args.command](args)
    except HarnessError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
