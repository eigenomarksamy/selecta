"""Opening a Rekordbox `master.db` and reading its rows, for any feature.

Two features read the database, for different things: `rekordbox` turns rows
into `Track`s for duplicate detection, and `quality` reads what Rekordbox
recorded about each *file* — bitrate, sample rate, bit depth — to diff against
what the audio measures. Rule 1 puts what they share here: opening the database
(an explicit `master.db`, or the local install's, which pyrekordbox locates)
and walking its content rows. What each feature makes of a row stays in the
feature; `RekordboxFile` is this module's own conversion, kept plain so
`quality` never sees a pyrekordbox ORM object.

A USB's own `export.pdb` is the third source, read by `core.pdb` without
pyrekordbox: `load_export_files` turns its tracks into the same
`RekordboxFile`s, so a USB with no library behind it still has Rekordbox's
claims.

Read-only, like everything that opens the database: pyrekordbox is only ever
asked to query. Where sqlcipher3 is missing the query runs against a
decrypted copy (`open_database`), which is no less read-only for the original.
"""
from __future__ import annotations

import os
import re
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Callable, Iterator, Optional


@dataclass(frozen=True)
class RekordboxFile:
    """What Rekordbox's database says about one audio file.

    These are Rekordbox's *claims*, read when it imported the file, and they can
    be wrong: 54 rows of the reference library record a VBR mp3 averaging
    ~130 kbps as 32 kbps. Zero means "not recorded" in these columns and is
    read as None.
    """
    file_path: str                    # as the database stores it, normalized
    file_size: Optional[int]
    file_type: Optional[str]          # "mp3", "flac", ...; "type 25" for a code pyrekordbox does not name
    bitrate_kbps: Optional[int]
    sample_rate: Optional[int]
    bit_depth: Optional[int]
    duration_seconds: Optional[int]   # whole seconds: Rekordbox stores no fraction


@contextmanager
def open_database(db_path: Optional[str] = None, *, log: Optional[Callable[[str], None]] = None) -> Iterator:
    """A pyrekordbox `Rekordbox6Database` for `db_path`, or the local install's.

    Through sqlcipher3 when it is installed, which is what pyrekordbox does by
    default. Without it — it has no Pyodide build, so this is always the case
    in the browser build — `core.sqlcipher` decrypts the file into a plain
    copy under `tmp/`, pyrekordbox opens that with `unlock=False`, and the copy
    is deleted when the block exits. The rows are the same either way.
    """
    _require_supported_pyrekordbox()
    from pyrekordbox.db6.database import Rekordbox6Database

    if _have_sqlcipher():
        db = Rekordbox6Database(path=db_path) if db_path else Rekordbox6Database()
        try:
            yield db
        finally:
            db.close()
        return

    from pyrekordbox.db6.database import BLOB
    from pyrekordbox.utils import deobfuscate

    from selecta.core.paths import scratch
    from selecta.core.sqlcipher import decrypt_file

    source = db_path or _local_db_path()
    wal = source + "-wal"
    if log and os.path.isfile(wal) and os.path.getsize(wal):
        # Pages in the write-ahead log are not in the file this decrypts, and
        # decrypting them would break the checksums SQLite reads them by.
        log(f"warning: {wal} is not empty - Rekordbox is open or did not close "
            "cleanly, so its latest changes may be missing. Close it for a full read.")
    if log:
        log(f"sqlcipher3 is not installed: decrypting {source} into a temporary plain copy")
    with scratch("rekordbox-") as tmp:
        plain = os.path.join(tmp, "master.db")
        decrypt_file(source, plain, deobfuscate(BLOB))
        db = Rekordbox6Database(path=plain, db_dir=os.path.dirname(os.path.abspath(source)), unlock=False)
        try:
            yield db
        finally:
            db.close()
            db.engine.dispose()  # or Windows refuses to delete the copy


class UnsupportedPyrekordbox(RuntimeError):
    """pyrekordbox is installed, but at a version without the database layer used here.

    Not an `ImportError`, deliberately: callers read that as "not installed"
    and say so, which sends someone to install what they already have.
    """


def _require_supported_pyrekordbox() -> None:
    """Raise `UnsupportedPyrekordbox` when the installed pyrekordbox has no `db6`.

    0.5.0 moved the database layer to `pyrekordbox.masterdb`, and the extras
    are bounded below 0.5 for it (pyproject.toml). A pyrekordbox that is not
    installed at all, or a dependency it cannot import, raises as before.
    """
    try:
        import pyrekordbox.db6.database  # noqa: F401
    except ModuleNotFoundError as exc:
        if not (exc.name or "").startswith("pyrekordbox."):
            raise
        from importlib.metadata import PackageNotFoundError, version

        try:
            installed = version("pyrekordbox")
        except PackageNotFoundError:
            installed = "unknown"
        raise UnsupportedPyrekordbox(
            f"pyrekordbox {installed} is installed, but selecta reads master.db "
            f'with pyrekordbox 0.4 (pip install -e ".[rekordbox]" installs it)'
        ) from exc


def _have_sqlcipher() -> bool:
    try:
        import sqlcipher3  # noqa: F401
    except ImportError:
        return False
    return True


def _local_db_path() -> str:
    """Where the local Rekordbox keeps `master.db`, as pyrekordbox finds it."""
    from pyrekordbox.config import get_config

    for version in ("rekordbox7", "rekordbox6"):
        path = (get_config(version) or {}).get("db_path")
        if path:
            return str(path)
    raise FileNotFoundError("No local Rekordbox 6/7 library found; pass the master.db path.")


def iter_content(db) -> Iterator:
    """Every content (track) row, across the pyrekordbox API spellings seen so far."""
    if hasattr(db, "get_content"):
        return iter(db.get_content())
    if hasattr(db, "djmd_content"):
        return iter(db.djmd_content)
    raise RuntimeError("Unrecognized pyrekordbox v6 API.")


#: A streaming service's URI where a file's path would be. Rekordbox stores a
#: Spotify track added to the library as `spotify:track:<id>`, with its title
#: and artist encrypted (`$A7:v1:…`), and other services take the same form. A
#: scheme of two or more letters, so a drive letter's `C:` is still a path.
_STREAMING_URI = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]+:")


def row_file_path(row) -> Optional[str]:
    """The file a content row names, as the database stores it, or None for a row that names none.

    A row names no file when its `FolderPath` is empty or a streaming
    service's URI: a streaming entry, with nothing on disk to read, compare or
    list as a track. Every loop over `master.db`'s rows asks this, so none of
    them takes a URI for a path (plan, F10).
    """
    folder = getattr(row, "FolderPath", None) or ""
    if not folder or _STREAMING_URI.match(folder):
        return None
    return folder


def skipped_note(skipped: int) -> str:
    """What a loop that skipped rows naming no file prints about them."""
    return f"skipped {skipped} row(s) naming no file: streaming entries, such as Spotify's"


def load_files(db_path: Optional[str] = None, *, log: Optional[Callable[[str], None]] = None) -> list[RekordboxFile]:
    """One `RekordboxFile` per content row that names a file.

    Rows that name none (`row_file_path`) are skipped: they are streaming
    entries, with no file on disk to compare anything against.
    """
    try:
        from pyrekordbox.db6.tables import FileType
    except ImportError:  # an older pyrekordbox: codes are reported as numbers
        FileType = None

    files: list[RekordboxFile] = []
    skipped = 0
    with open_database(db_path, log=log) as db:
        for row in iter_content(db):
            folder = row_file_path(row)
            if folder is None:
                skipped += 1
                continue
            files.append(
                RekordboxFile(
                    file_path=os.path.normpath(folder),
                    file_size=_positive(getattr(row, "FileSize", None)),
                    file_type=_file_type(getattr(row, "FileType", None), FileType),
                    bitrate_kbps=_positive(getattr(row, "BitRate", None)),
                    sample_rate=_positive(getattr(row, "SampleRate", None)),
                    bit_depth=_positive(getattr(row, "BitDepth", None)),
                    duration_seconds=_positive(getattr(row, "Length", None)),
                )
            )
    if skipped and log:
        log(skipped_note(skipped))
    return files


def load_export_files(pdb_path: str) -> list[RekordboxFile]:
    """One `RekordboxFile` per track in a USB's own `export.pdb` (`core.pdb`).

    The same claims as `load_files`, from the database the USB carries rather
    than the library it was exported from, so a USB on its own has them. Paths
    are the USB's `/Contents/...`, made absolute under the USB the file sits on.
    Stdlib only: no pyrekordbox, no decryption, since the file is not encrypted.
    """
    from selecta.core.pdb import FILE_TYPES, on_disk, read_tracks, usb_root

    root = usb_root(pdb_path)
    return [
        RekordboxFile(
            file_path=on_disk(root, t.file_path),
            file_size=_positive(t.file_size),
            file_type=FILE_TYPES.get(t.file_type, f"type {t.file_type}") if t.file_type else None,
            bitrate_kbps=_positive(t.bitrate_kbps),
            sample_rate=_positive(t.sample_rate),
            bit_depth=_positive(t.bit_depth),
            duration_seconds=_positive(t.duration_seconds),
        )
        for t in read_tracks(pdb_path)
        if t.file_path
    ]


def _positive(value) -> Optional[int]:
    try:
        number = int(value)
    except (TypeError, ValueError):
        return None
    return number if number > 0 else None


def _file_type(code, enum) -> Optional[str]:
    if code is None:
        return None
    if enum is not None:
        try:
            return enum(code).name.lower()
        except ValueError:
            pass
    return f"type {code}"
