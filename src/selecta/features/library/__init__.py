"""`selecta library` — a library for setcraft from `master.db`, `export.pdb` or a folder.

Setcraft reads a Rekordbox collection XML in the page itself. What the page
cannot read is here (plan, SET4): an encrypted `master.db`, a USB's
`export.pdb`, and a folder's tags. This command reads one of them and writes
`<out-dir>/library/library_<name>.json`, which setcraft opens from the page's
report list or from a file picked from disk.

Read-only, like `rekordbox`: the database, the USB and the files are read and
never written.
"""
from __future__ import annotations

import argparse


def add_parser(subparsers, parents=()) -> argparse.ArgumentParser:
    p = subparsers.add_parser(
        "library",
        parents=list(parents),
        help="Read a library for setcraft from master.db, a USB's export.pdb or a folder.",
        description="Read a Rekordbox master.db, a Pioneer USB's export.pdb or "
                    "a folder's tags (read-only), and write every track to "
                    "<out-dir>/library/library_<name>.json for setcraft to open. "
                    "With no source, the local Rekordbox library's master.db.",
    )
    p.add_argument("source", nargs="?", default=None, metavar="SOURCE",
                   help="A folder, read from its tags; a USB, read from its "
                        "PIONEER/rekordbox/export.pdb; or a master.db or "
                        "export.pdb file. Default: the local Rekordbox library.")
    p.add_argument("--db-path", default=None, metavar="PATH",
                   help="A master.db, or a USB's export.pdb, to read instead of "
                        "SOURCE.")
    p.set_defaults(handler=_run)
    return p


def _run(args: argparse.Namespace) -> int:
    from selecta.features.library.command import run

    return run(args)
