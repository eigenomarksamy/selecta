"""The writer fixtures (plan, H5d): fresh copies for a writer's test, and the originals kept still.

Every writer test runs against copies only, and a writer that touches an
original in a test is a bug. So a test takes its inputs from `writer_copies()`:

    from writer_fixtures import writer_copies

    with writer_copies() as fixtures:
        fixtures.require_copy(target)   # before every write, for every target
        ...write to fixtures.master_db and fixtures.tracks...

The copies are a fresh temporary folder per `with`: the frozen `master.db`
(with its `-wal` when that holds pages) and the writer set, twelve tracks of the
reference clone in six duplicate pairs, as `regress.py writer-set` built them
into the fixtures folder. Three things keep the originals still:

- **`require_copy(path)`** raises `OriginalTouched` for any path outside the
  copies, so a test pointed at an original fails before it writes.
- **The originals are read-only for the `with`**, so a write that skips the
  check still fails before its first byte, on the open.
- **Their hashes are checked on the way out**, the live library's `master.db`
  among them (hashed, never made read-only, since Rekordbox may have it open):
  a moved one raises `OriginalTouched`, whatever the test did.

Stdlib only, like `regress.py`, whose inputs it shares.
"""
from __future__ import annotations

import json
import os
import shutil
import stat
import tempfile
from contextlib import contextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterator, Optional

import regress

#: The writer set's folder in the fixtures, and the list of its pairs in it.
WRITER_SET = "writer-set"
PAIRS = "pairs.json"


class OriginalTouched(AssertionError):
    """A writer test reached, or would have reached, an original."""


@dataclass
class WriterCopies:
    #: The folder holding every copy; deleted when the `with` ends.
    root: Path
    master_db: Path
    #: The writer set's copy, with the clone's folders under it.
    tracks: Path
    #: The twelve tracks' copies, as six pairs of duplicates.
    pairs: list
    #: What may not move: each original, with its hash when the copies were made.
    originals: dict = field(default_factory=dict)

    @property
    def track_files(self) -> list:
        return [path for pair in self.pairs for path in pair]

    def require_copy(self, path) -> Path:
        """`path`, if it is one of the copies; `OriginalTouched` before any write if it is not."""
        resolved = Path(path).resolve()
        if resolved != self.root.resolve() and self.root.resolve() not in resolved.parents:
            raise OriginalTouched(f"not a copy: {path} is outside {self.root}, and a writer "
                                  f"test writes to its copies only")
        return resolved


def originals(inputs: regress.Inputs) -> tuple:
    """The frozen master.db's files, the writer set's tracks, and its list of pairs."""
    master_db = inputs.fixture(regress.MASTER_DB)
    folder = inputs.fixtures / WRITER_SET if inputs.fixtures else None
    listing = folder / PAIRS if folder else None
    if master_db is None or listing is None or not listing.is_file():
        raise regress.HarnessError(
            f"no writer fixtures in {inputs.fixtures}: they are {regress.MASTER_DB} "
            f"(regress.py freeze-master-db) and {WRITER_SET}/ (regress.py writer-set)")
    # The database, and its write-ahead log when that holds pages. Never its
    # `-shm`: that is SQLite's shared index, rebuilt from the other two, and
    # any reader of the frozen copy (a harness run, say) creates and changes it.
    wal = master_db.with_name(master_db.name + "-wal")
    databases = [master_db] + ([wal] if wal.is_file() and wal.stat().st_size else [])
    pairs = [[folder / rel for rel in pair] for pair in json.loads(listing.read_text("utf-8"))["pairs"]]
    return databases, pairs, folder


@contextmanager
def writer_copies() -> Iterator[WriterCopies]:
    inputs = regress.load_inputs(require_fixtures=True)
    databases, pairs, folder = originals(inputs)
    tracks = [path for pair in pairs for path in pair]
    missing = [str(p) for p in tracks if not p.is_file()]
    if missing:
        raise regress.HarnessError(f"the writer set is missing {', '.join(missing)}")

    guarded = [*databases, *tracks]
    # The live library is watched only while Rekordbox is closed: open, it
    # writes the file itself, and that is no test's doing.
    live: Optional[Path] = regress.default_master_db()
    watch_live = live is not None and live.is_file() and not regress.rekordbox_running()
    watched = guarded + ([live] if watch_live else [])
    before = {path: regress.sha256(path) for path in watched}
    # SQLite's side files for the frozen copy: an open of the read-only
    # original leaves an empty `-wal` and a `-shm` it may not clean up.
    sides = [databases[0].with_name(databases[0].name + s) for s in ("-wal", "-shm")]
    sides_before = {side for side in sides if side.exists()}

    root = Path(tempfile.mkdtemp(prefix="selecta-writer-"))
    modes = {}
    try:
        for path in databases:
            shutil.copy2(path, root / path.name)
        copied_pairs = []
        for pair in pairs:
            copied = []
            for path in pair:
                target = root / WRITER_SET / path.relative_to(folder)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, target)
                os.chmod(target, stat.S_IREAD | stat.S_IWRITE)  # a copy is always writable
                copied.append(target)
            copied_pairs.append(copied)
        for path in databases:
            os.chmod(root / path.name, stat.S_IREAD | stat.S_IWRITE)
        for path in guarded:
            modes[path] = path.stat().st_mode
            os.chmod(path, stat.S_IREAD)
        yield WriterCopies(root, root / databases[0].name, root / WRITER_SET, copied_pairs,
                           dict(before))
    finally:
        for path, mode in modes.items():
            os.chmod(path, stat.S_IMODE(mode))
        shutil.rmtree(root, ignore_errors=True)
        wal = sides[0]
        if not (wal.is_file() and wal.stat().st_size):
            for side in sides:
                if side not in sides_before and side.exists():
                    side.unlink()
        moved = [str(path) for path, digest in before.items()
                 if not path.is_file() or regress.sha256(path) != digest]
        if moved:
            raise OriginalTouched(f"an original moved during a writer test: {', '.join(moved)}")
