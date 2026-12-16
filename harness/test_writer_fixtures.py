"""The writer fixtures' own test (plan, H5d): a write to the copies passes, a write to an original fails first.

    python harness/test_writer_fixtures.py

It writes as the writers of Phases 4, 5 and 7 will: a tag into each of the
twelve tracks, through mutagen, and a row into `master.db`, through
sqlcipher3. Pointed at the copies, every write lands and reads back. Pointed
at the originals, the same writes stop at `require_copy` before the first one,
and the writes that skip it stop on the originals' read-only flag; either way
no original's hash moves, which `writer_copies` checks on the way out.

Needs selecta's `.[rekordbox]` extra installed (mutagen, and sqlcipher3 for
the database write, which is skipped without it), the fixtures folder
`harness/local.json` names, and `regress.py writer-set` run once.
"""
from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "src"))

import regress  # noqa: E402
from writer_fixtures import OriginalTouched, originals, writer_copies  # noqa: E402

MARK = "selecta harness H5d"


def have_sqlcipher() -> bool:
    try:
        import sqlcipher3  # noqa: F401
        return True
    except ImportError:
        return False


def write_tag(path: Path) -> None:
    """A comment on the track, the kind of field a tagger writes."""
    import mutagen
    audio = mutagen.File(str(path), easy=False)
    if audio is None:
        raise ValueError(f"mutagen cannot open {path}")
    suffix = path.suffix.lower()
    if suffix == ".mp3":
        from mutagen.id3 import COMM
        if audio.tags is None:
            audio.add_tags()
        audio.tags.add(COMM(encoding=3, lang="eng", desc="selecta", text=[MARK]))
    elif suffix == ".m4a":
        audio["\xa9cmt"] = [MARK]
    else:  # FLAC, Ogg and the rest of mutagen's Vorbis-comment formats
        audio["comment"] = [MARK]
    audio.save()


def read_tag(path: Path) -> bool:
    import mutagen
    audio = mutagen.File(str(path), easy=False)
    return MARK in str(audio.tags)


def database_key() -> str:
    from pyrekordbox.db6.database import BLOB
    from pyrekordbox.utils import deobfuscate
    return deobfuscate(BLOB)


def write_row(master_db: Path) -> str:
    """A comment on the first track in `djmdContent`, as a library writer would; its ID."""
    import sqlcipher3
    connection = sqlcipher3.connect(str(master_db))
    try:
        connection.execute(f"PRAGMA key='{database_key()}'")
        (track,) = connection.execute("SELECT ID FROM djmdContent ORDER BY ID LIMIT 1").fetchone()
        connection.execute("UPDATE djmdContent SET Commnt = ? WHERE ID = ?", (MARK, track))
        connection.commit()
        return track
    finally:
        connection.close()


def read_row(master_db: Path, track: str) -> str:
    import sqlcipher3
    connection = sqlcipher3.connect(str(master_db))
    try:
        connection.execute(f"PRAGMA key='{database_key()}'")
        return connection.execute("SELECT Commnt FROM djmdContent WHERE ID = ?", (track,)).fetchone()[0]
    finally:
        connection.close()


def write_everything(fixtures, master_db: Path, tracks: list) -> dict:
    """The writer under test: every target checked first, then every write made."""
    for target in [master_db, *tracks]:
        fixtures.require_copy(target)
    for track in tracks:
        write_tag(track)
    return {"track": write_row(master_db) if have_sqlcipher() else None}


class WriterFixtures(unittest.TestCase):
    def setUp(self):
        try:
            inputs = regress.load_inputs(require_fixtures=True)
            self.databases, pairs, _ = originals(inputs)
        except regress.HarnessError as exc:
            self.skipTest(str(exc))
        self.original_tracks = [path for pair in pairs for path in pair]

    def test_writes_to_the_copies(self):
        with writer_copies() as fixtures:
            self.assertEqual(len(fixtures.track_files), 12)
            self.assertEqual(len(fixtures.pairs), 6)
            written = write_everything(fixtures, fixtures.master_db, fixtures.track_files)
            for track in fixtures.track_files:
                self.assertTrue(read_tag(track), f"no tag written to {track}")
            if written["track"] is None:
                print("sqlcipher3 is not installed: the master.db write was skipped", file=sys.stderr)
            else:
                self.assertEqual(read_row(fixtures.master_db, written["track"]), MARK)
        # writer_copies raised on the way out had an original moved.

    def test_the_same_writes_to_the_originals_fail_first(self):
        with writer_copies() as fixtures:
            with self.assertRaises(OriginalTouched):
                write_everything(fixtures, self.databases[0], self.original_tracks)
            # And a write that skips the check fails on the read-only original:
            # tried only where the flag holds, since root ignores it on POSIX.
            if any(os.access(p, os.W_OK) for p in [self.databases[0], *self.original_tracks]):
                print("the originals are writable despite their read-only flag: the unchecked "
                      "writes were not tried", file=sys.stderr)
                return
            with self.assertRaises(Exception) as failed:
                write_tag(self.original_tracks[0])
            self.assertNotIsInstance(failed.exception, AssertionError)
            if have_sqlcipher():
                with self.assertRaises(Exception):
                    write_row(self.databases[0])
        # No original moved, or writer_copies would have raised OriginalTouched.


if __name__ == "__main__":
    unittest.main(verbosity=2)
