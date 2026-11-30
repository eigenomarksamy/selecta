"""Runs the `selecta library` subcommand.

The source is one thing, and a run reads that thing or fails: a `master.db`
that cannot be opened is an error, never a quiet fall back to another library,
which `rekordbox`'s tiers do. So the readers are `core.rekordbox_tracks`'
single tiers, `load_master_db` and `load_export_pdb`, not `load_tracks`.

The report is the format setcraft reads (`frontend/src/setcraft/selectaLibrary.ts`):
its name and version, the library's name, its source, and every track with
`Track`'s fields, in the order the source gave them. Nothing in it is stamped
with the time and its lines end in LF, so the same source gives the same bytes
on every run, natively and in a browser tab, once paths are mapped.
"""
from __future__ import annotations

import argparse
import os
import sys
from dataclasses import asdict
from typing import Optional

from selecta.core.paths import out_dir
from selecta.core.pdb import EXPORT_PDB, usb_root
from selecta.core.rekordbox_tracks import load_export_pdb, load_master_db
from selecta.core.report import write_json
from selecta.core.tags import library_tracks_from_files
from selecta.core.track import Track, iter_audio_files

#: What the report says it is. Setcraft refuses another format, and a newer version.
FORMAT = "selecta-library"
FORMAT_VERSION = 1


class _SourceError(Exception):
    """The source cannot be used as given. The message is for the user."""


def run(args: argparse.Namespace) -> int:
    if args.source and args.db_path:
        print("error: give a SOURCE or --db-path, not both", file=sys.stderr)
        return 2
    try:
        kind, path, usb = _resolve(args.db_path or args.source)
    except _SourceError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2

    print(f"reading {kind} {path}")
    try:
        tracks = _read(kind, path, usb)
    except ImportError as exc:
        print(f"error: reading a master.db needs pyrekordbox ({exc}). "
              'Install it with: pip install -e ".[rekordbox]"', file=sys.stderr)
        return 1
    except Exception as exc:
        # Any failure, SQLAlchemy's for a file that is no database among them,
        # whose message carries the whole query: its first line says enough.
        first = (str(exc).strip().splitlines() or [type(exc).__name__])[0]
        print(f"error: could not read {path}: {first}", file=sys.stderr)
        return 1

    print(f"loaded {len(tracks)} track(s)")
    _print_blanks(tracks)

    name = _name(kind, path, usb)
    report = os.path.join(out_dir("library"), f"library_{name}.json")
    write_json(report, {
        "format": FORMAT,
        "version": FORMAT_VERSION,
        "name": name,
        "source": {"kind": kind, "path": path},
        "tracks": [asdict(t) for t in tracks],
    }, newline="\n")
    print(f"wrote {report}")
    return 0


def _resolve(given: Optional[str]) -> tuple[str, str, Optional[str]]:
    """The source's kind, its absolute path, and the USB it is on (an `export.pdb`'s only)."""
    if not given:
        return "master.db", _local_master_db(), None
    path = os.path.abspath(given)
    if os.path.isdir(path):
        # A USB is a folder with the players' database at its root. A folder
        # inside a USB is read as a folder, from its tags.
        pdb = os.path.join(path, EXPORT_PDB)
        if os.path.isfile(pdb):
            return "export.pdb", pdb, path
        return "folder", path, None
    if os.path.isfile(path):
        if path.lower().endswith(".pdb"):
            return "export.pdb", path, usb_root(path)
        return "master.db", path, None
    raise _SourceError(f"{given} is not a file or a folder")


def _local_master_db() -> str:
    from selecta.core.rekordbox_db import local_db_path

    try:
        return local_db_path()
    except ImportError as exc:
        raise _SourceError(
            f"finding the local Rekordbox library needs pyrekordbox ({exc}). "
            'Install it with: pip install -e ".[rekordbox]", or give a SOURCE') from exc
    except FileNotFoundError as exc:
        raise _SourceError(f"{exc} Or give a folder or a USB as SOURCE.") from exc


def _read(kind: str, path: str, usb: Optional[str]) -> list[Track]:
    if kind == "master.db":
        return load_master_db(path, log=print)
    if kind == "export.pdb":
        return load_export_pdb(path, usb_path=usb, log=print, read_files=library_tracks_from_files)
    files = list(iter_audio_files(path))
    print(f"reading the tags of {len(files)} audio file(s)")
    return library_tracks_from_files(files, log=print)


def _name(kind: str, path: str, usb: Optional[str]) -> str:
    """The report's name: a folder's or USB's own name, or a database file's (`master`)."""
    if kind == "master.db":
        return os.path.splitext(os.path.basename(path))[0] or "library"
    folder = usb if kind == "export.pdb" and usb else path
    name = os.path.basename(os.path.normpath(folder))
    if name:
        return name
    drive = os.path.splitdrive(folder)[0]  # a drive root ("D:\") has no basename
    return drive.rstrip(":\\/") or "library"


def _print_blanks(tracks: list[Track]) -> None:
    """How many tracks lack each field, which setcraft flags."""
    blanks = {
        "artist": sum(1 for t in tracks if not t.artist),
        "title": sum(1 for t in tracks if not t.title),
        "BPM": sum(1 for t in tracks if not t.bpm),
        "key": sum(1 for t in tracks if not t.key),
        "length": sum(1 for t in tracks if not t.duration_seconds),
    }
    missing = [f"{count} no {field}" for field, count in blanks.items() if count]
    print(f"  {', '.join(missing) if missing else 'every track has an artist, title, BPM, key and length'}")
