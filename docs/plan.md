# selecta plan

What comes next for selecta, and in what order: verification first, then
foundations, then the new features. Close the open checks on what is built
(Phase 0), clear the known debt (Phase 1), and build two foundations: a
regression harness (Phase 2) and a place for state that persists between runs
(Phase 3). The five planned features come after that. None of them has been
started.

This is a plan, not a record of state. [README.md](../README.md) says what each
command does today, and [CLAUDE.md](../CLAUDE.md) says how it works. Where this
plan and CLAUDE.md disagree about what exists, CLAUDE.md wins.

## How this plan works

**Lanes.** Each phase is a lane with its own prefix. Every ticket has a stable
anchor, its id in lowercase (`#f5`), which does not change when its heading
does.

| Prefix | Lane |
| --- | --- |
| V | Phase 0: verification |
| F | Phase 1: known debt (fixes) |
| H | Phase 2: the regression harness |
| S | Phase 3: the state root |
| L | Phase 4: the library manager |
| G | Phase 5: genre enrichment and tagging. G0 comes before Phases 5 and 6 |
| R | Phase 6: `dig`, records not yet in the library |
| X | Phase 7: export to Traktor and Serato |
| C | Outside the phases: `convert`, new audio files made from the library's |
| W | Outside the phases: changes to the page |
| SET | Outside the phases: setcraft, composing and documenting DJ sets in the page |
| DOC | Outside the phases: the product's documents, vision, architecture, design, testing strategy, and verification and validation, and the user guide |
| SCM | Outside the phases: source control and delivery, CI, branching, protection, releases and versioning |
| QA | Outside the phases: quality, the tests and the CI that runs them on every pull request |
| MI | Outside the phases: music intelligence, grouping and finding tracks by how they sound and feel, research first |
| D | Decisions. These are not tickets |

**Ids.** Tickets keep the ids they were first planned under, so V starts at V1
with no V2, and F starts at F5: V2 and F1–F4 were done before this plan was
written, and the [log](#log) keeps what they found that the open tickets need.
An id is never reused or renumbered.

**Needs and order.** *Needs* is a hard need: the ticket cannot start until that
ticket is done, and in the GitHub Project it is a blocked-by link. *After* is
order only, a choice that can change. A phase's needs from
[Sequence and dependencies](#sequence-and-dependencies) are hard needs only for
the tickets that use what the other phase delivers. For the phase's other
tickets they are an *after*, and the phase's introduction says which is which.
A ticket that needs an open decision stays `backlog` in the Project until the
decision is made, because a decision has no issue to link.

**Size** ends each open ticket's heading, before *parked*, and is the same
value as its issue's `Size` in the ecosystem's GitHub Project, on the
ecosystem's scale: **xxs** takes minutes, **xs** under an hour, **s** an hour
or two, **m** about a session, **l** two or three, **xl** four to six and
**xxl** more. **tbd** means an open decision, a parked gate or work not yet
planned decides it. A change to one is made to the other in the same session.

**Done when** is a ticket's acceptance check. Once it holds, the ticket's
heading ends in *done*, it gets a *Result*, and the [log](#log) records what the
work found.

**Priority.** The dependency diagram puts the phases in three columns, which
map onto the Project's priorities: Phases 0 and 1 (*now*) are P1, Phases 2 and
3 (*foundations*) are P2, and Phases 4–7 (*features*) are P3. W15–W18, W24, W25, W30, W31, W34, C4, DOC2,
DOC11, SCM2, SCM11, MIG2 and QA3 are P2, W26, the page's redesign, is P1, C5 and W33, which reviews Phase 5's report, are P3, and so is MI1, the music-intelligence lane's assessment. F13 is P2 too, though in Phase 1: it names what a run already counts. V12 is P2, though in Phase 0. SET1–SET6 and SET12, setcraft's first version,
are P2, and so are SET17 and SET18, the developer's comments on it, SET13, raised on 2026-11-30 to import Rekordbox's playlist `.txt`, and SET19, BPM and key from the audio, which the developer raised. The rest of the SET lane is P3. A priority set in the Project
overrides this.

**Adding work.** A new ticket takes the next number in its lane. A split ticket
keeps its number and adds a letter (F6a, F6b). A new lane takes a prefix no
lane uses, and the ecosystem's shared rules say what to check before adding
one. **Confidential work never goes in this file**; the ecosystem's shared rules
say where it goes. Every open ticket has exactly one GitHub issue, titled
`<id>: <title>`, whose body links the ticket's anchor and copies nothing from
it. A new ticket gets its issue when it is added.

## Where selecta stands

Checked 2026-11-18. All seven commands run natively, in `selecta web`, and in
the browser build, and so does the eighth, `library`, since
[SET4](#set4) (2026-11-30). Version 0.2.0, no unit tests and no CI; the regression
harness's quick tier exists since 2026-11-29 ([H5](#h5)), and its slow, full
and browser tiers and the writer fixtures since 2026-12-16. This is what is
still open in each command:

| Command | Status | What is still open | Tickets |
| --- | --- | --- | --- |
| `catalog` | partial | The export reads `.mp3` only | None: the `.mp3`-only export is deferred ([Phase 1](#deferred-on-purpose)) |
| `duplicates` | done | Nothing. Baseline: 158 groups from 3,664 files in 9m12s | — |
| `rekordbox` | partial | Artists are blank on a run from the local database alone. A USB's `export.pdb` is read since [F6](#f6), in the browser build too since [F9](#f9); its `exportLibrary.db` is not read. Streaming entries in `master.db` are skipped since [F10](#f10). A track whose file is gone is not named | [F13](#f13). The artists need none: attaching the USB fills them (CLAUDE.md) |
| `analyze` | done | Cue points and waveforms are skipped on purpose | — |
| `quality` | done | Nothing. A USB alone gets its Rekordbox claims from its `export.pdb` since [F6](#f6), in the browser build too since [F9](#f9) | — |
| `playlist-diff` | done | No saved login in the CLI or `selecta web`. Spotify only serves playlists you own or collaborate on | [S5](#s5). The second is Spotify's rule |
| `playlist-export` | done | No saved login in the CLI or `selecta web`. Spotify only serves playlists you own or collaborate on | [S5](#s5). The second is Spotify's rule |
| `library` | done | Nothing. Setcraft's library from `master.db`, `export.pdb` or a folder, since [SET4](#set4) | — |

Of the front ends, `selecta web` is done. Its one planned item, a timeline view
of `analyze`'s phrases, is deferred ([Phase 1](#deferred-on-purpose)). The
browser build runs every command and deploys to selecta.eigenomar.com. The
playlist commands were checked there with a real Spotify login on 2026-11-19
([V1](#v1)). Firefox and WebKit were checked on 2026-11-24 ([V3](#v3)).
WebKit's failed reads of a real library's files were worked around on
2026-11-29 ([V9](#v9)), and real Safari is untested.

The five planned features are the library manager, Serato/Traktor export,
rbxport integration, genre enrichment and `selecta dig`. They are designed in
the README's [Ideas](../README.md#ideas--not-implemented) section, and none has
any code yet. Setcraft, a part of the page for composing DJ sets, is planned in
[the SET lane](#the-set-lane-setcraft). Its area, model and a set's properties
exist since [SET1](#set1), a library from a Rekordbox XML since
[SET2](#set2), and from `master.db`, `export.pdb` or a folder through
`selecta library` since [SET4](#set4), its own format with the tab's autosave
since [SET5](#set5), a set's order and pool since [SET6](#set6), and its
exports as text, `.m3u8` and HTML since [SET12](#set12), which completed its
first version on 2026-11-30 and gave it its sidebar entry, **Sets**. Its
transition checks and a set's warnings exist since [SET9](#set9), and the
library's *Mixes with* filter since [SET20](#set20), suggestions by key
and BPM for a place in a set since [SET14](#set14), and building a set by
slots with candidates since [SET7](#set7).
[SET17](#set17) takes the developer's comments on moving around it.

## Rules every phase keeps

No phase in this plan relaxes any of these rules. A task that seems to need an
exception is a task to redesign.

- **Features import `selecta.core`, never a sibling.** When two features need
  the same code, it moves to `core` first. `playlist_diff/matching.py` is the
  next candidate, once enrichment or `dig` needs "is this the same track"
  ([G9](#g9)).
- **`add_parser` is argparse only.** A new dependency becomes an extra, imported
  inside the handler, and `selecta --help` keeps working without it.
- **Read-only commands stay read-only.** Each writer gets its own command. It
  backs up `master.db` before writing and refuses to run while Rekordbox has the
  file open.
- **Front ends import no feature.** Behaviour only the browser needs goes through
  a hook in `core`, like `core.tools.runner` and `core.spotify.transport`. No
  feature checks whether it is running in a browser.
- **The browser CSP stays closed.** Today it allows two Spotify hosts and
  nothing else. Adding any origin is a decision recorded in this plan.
- **Every change is checked with a measured run** on the reference clone, and
  each figure states how many tracks it was measured on.

## Phase 0 — Close the verification gaps

The check no simulation could stand in for, a real Spotify login
([V1](#v1)), passed on 2026-11-19. The real pickers ([V4](#v4)) passed by hand
on 2026-11-21, and the library-scale runs ([V5](#v5)) and the three cancel
paths ([V7](#v7)) on 2026-11-24. The same day, a session checked Firefox and
WebKit ([V3](#v3)) and the encoding leftovers ([V8](#v8)), and WebKit's failure
to read the clone's files became [V9](#v9). Its cause, WebKit's check of a
picked file's modification time, was found and worked around on 2026-11-29,
and timing WebKit's whole-clone run became [V12](#v12). A real Cloudflare deploy of the browser build was checked on
2026-11-09 ([log](#log)). Beyond that, both front ends were tested only against
fakes: a simulated Spotify API, `wrangler dev`, and headless Edge driven through
CDP. This phase needs no new code unless a check fails.

Each ticket here is done when its check passes, or when its result is written
into the README as a known limit. The phase is done when all of them are. No
ticket in this phase needs another.

<a id="v1"></a>
### V1 · Real Spotify login with a real client ID · *done*

- **Check:** run `playlist-export` and `playlist-diff` from the CLI, from
  `selecta web` and from the browser build. This includes the `/me` 403 for an
  account that is not on the app's user list.
- **Done when:** both commands read a real playlist with a real client ID from
  each of the three front ends, and an account that is not on the app's user
  list gets the `/me` 403 message. Otherwise, the README records the limit.
- **Before the check:** the Spotify app lists `https://selecta.eigenomar.com/`
  among its redirect URIs. The browser build sends its own origin, so a login
  from the live site fails until it is registered. Done on 2026-11-19
  ([log](#log)).
- **Needs:** nothing.
- **Result:** both commands read a real playlist with a real client ID from
  the CLI, `selecta web` and the live site, and an account not on the app's
  user list got the `/me` 403 message. Nothing failed, so the README records
  no new limit ([log](#log)).

<a id="v3"></a>
### V3 · Firefox and Safari · *done*

- **Check:** the `webkitdirectory` picker, the module worker, and cancel through
  SharedArrayBuffer.
- **Done when:** all three work in both browsers, or the README says where they
  don't.
- **How:** a session runs the three checks in Playwright's Firefox and WebKit.
  The developer decided on 2026-11-24 that WebKit on Windows stands in for
  Safari, rather than waiting for a Mac or an iPhone. The README records
  WebKit's results as WebKit's and says real Safari is untested ([log](#log)).
- **Needs:** nothing.
- **Result:** all three work in both, on the live site through Playwright
  1.64.1, Firefox 157.0 and WebKit 27.2 on Windows, both cross-origin isolated.
  Firefox ran `catalog` over the whole reference clone with reports identical
  to native, and a cancel stopped through the interrupt with exit code 130.
  WebKit passed the same three checks on a 1,001-file folder. But its runs
  over the clone's own files fail with a Pyodide fatal error while reading a
  picked file. The README records that as a limit, with real Safari untested,
  and [V9](#v9) takes the failure ([log](#log)).

<a id="v4"></a>
### V4 · Real pickers · *done*

- **Check:** `showDirectoryPicker` on a real folder, a drive root (`D:\`) in
  both pickers, and `master.db` picked through the real Windows file dialog.
- **Done when:** each pick mounts and a command runs on it, or the README
  records the limit.
- **How:** [system tests, V4](system-tests.md#v4--real-pickers).
- **Needs:** nothing.
- **Result:** every pick mounted and its command ran on the live site, so the
  README records no new limit. That covers `showDirectoryPicker` on a real
  folder, `D:\` in both pickers, and the real `master.db` through the Windows
  file dialog, with Rekordbox closed and with it open. With *use the other
  picker*, the browser words the pick as an upload. That's the browser's own
  dialog, which the README already explains ([log](#log)).

<a id="v5"></a>
### V5 · Browser runs at library scale · *done*

- **Check:** `rekordbox` with fingerprints over all 3,664 tracks in a tab, and
  `quality` on a file several hours long.
- **Done when:** both finish in a tab, or the README records the limit.
- **How:** [system tests, V5](system-tests.md#v5--browser-runs-at-library-scale),
  with native baselines measured on 2026-11-21.
- **Needs:** nothing.
- **Result:** 5.1 and 5.2 passed by hand on the live site, as the system tests
  define a pass, so the README records no new limit. The developer confirmed
  the pass, but the run's figures weren't noted: browser version, elapsed
  times and the tab's peak memory ([log](#log)).

<a id="v6"></a>
### V6 · The `duplicates` stall in Edge · *done*

- **Check:** one run over 3,664 tracks stopped after about 27 minutes of CPU,
  and the rerun finished. Repeat the run 2–3 times. If it stalls again, capture
  the worker's state before closing the tab.
- **Done when:** 2–3 more runs finish, or a stall's worker state is captured and
  the README records the limit.
- **Needs:** nothing.
- **Result:** two more runs in headless Edge 158 both finished, in 21.4 and
  24.4 min, each with native's 158 groups and 178 of 64,157 pairs confirmed,
  and zero console errors. Nothing stalled, so the README records no limit.
  The first stall's cause stays unknown. The editor session driving that run
  restarted for an update, but the renderer's CPU time puts the stall about
  ten minutes before the restart ([log](#log)).

<a id="v7"></a>
### V7 · The three cancel paths no test could time · *done*

- **Check:** the grace-period fallback, a cancel that lands as a run ends, and a
  cancel sent while the run waits behind another call.
- **Done when:** each of the three ends with no report changed, as the other
  cancel paths do, or the README records the limit.
- **How:** [system tests, V7](system-tests.md#v7--the-three-cancel-paths-no-test-could-time).
  The third path is checked as a run held up by its first install. A run held
  up behind another call can't be timed by hand.
- **Needs:** nothing.
- **Result:** 7.1, 7.2 and 7.3 passed by hand on the live site, as the system
  tests define a pass. Each ended with its own signature and with *After*
  holding, so the README records no new limit. The developer confirmed the
  pass, but the browser version and which signatures 7.2's three hand runs
  gave weren't noted. As planned, 7.3 covered a run held up by its first
  install. The exact case of a run queued behind another call is left to a
  scripted check, which [H5c](#h5c), the harness's browser tier, could hold
  ([log](#log)).

<a id="v8"></a>
### V8 · Encoding leftovers · *done*

- **Check:** redirect `quality` and `playlist-export` output on a file with a
  name outside cp1252. Do one run on POSIX.
- **Done when:** both redirected runs exit 0 with every report written, and the
  POSIX run's result is recorded. Otherwise, the README records the limit.
- **Needs:** nothing.
- **Result:** both exit 0 with every report written, on Windows and on POSIX,
  so the README records no limit. On Windows, stdout was the cp1252 file
  CLAUDE.md describes, and every name outside it printed as `\uXXXX`. The
  reports kept the real names in UTF-8. `playlist-export` ran against a fake
  Spotify, through the `supplied_token` and `transport` hooks, because a real
  login can't be done from a session. The POSIX run, in WSL's Ubuntu 22.04,
  covered `playlist-export` and `catalog`, not `quality`, which needs an
  ffprobe that WSL lacks ([log](#log)).

<a id="v9"></a>
### V9 · WebKit can't read the clone's picked files · m · *done*

- **Check:** in Playwright's WebKit 27.2 on Windows, a run over files picked
  from the reference clone fails at its first read with a Pyodide fatal
  error, `NotFoundError: The object can not be found here.`, raised by the
  worker's `FileReaderSync` read. Sometimes it's `NoGilError` instead. Find out
  why, and whether real Safari does the same.
- **Done when:** the cause is known and fixed, or the README's limit says
  which browsers it covers and why.
- **Known so far:** whole-clone runs failed 3 of 3, and single files from the
  clone failed 6–9 of 10 per round, not the same files each round. Fresh
  copies of the same files mostly pass: a 1,001-file folder of hard links to
  one new copy passed 6 of 6. Firefox and Chromium read the same files without
  error. It isn't the names (`!`, `&`, `#`, `%`, non-ASCII), the hidden `._`
  stubs, the size of the pick, the 1,000-file staging chunks or the OS file
  cache ([log](#log)).
- **Needs:** nothing. A Mac or an iPhone would answer the Safari half.
- **Result:** the cause is WebKit's, not selecta's or Pyodide's, and the
  worker now works around it. WebKit checks each read of a picked file against
  the modification time it noted at the pick, both cut to whole seconds
  (`FileStream::getSize`). On Windows it converts a file's time through two
  clocks' `now()` (`toTimeT` in `WTF/FileSystem.cpp`), so a time on an exact
  whole second comes out as itself or as the second before, and a read that
  disagrees with the pick fails with `NotFoundError`. Every audio file on the
  clone has a time on a whole, even second, FAT's resolution carried over by
  the copy, and the fresh copies that passed had new times. On 60 of the
  clone's files, copied into a scratch folder: old times failed 36–47 per run,
  new times 0, old times plus 1 ms 0, and recent times on a whole second
  34–47. A plain page reading them with `FileReaderSync`, with no Pyodide,
  failed the same way, and Firefox read all 3,856 files. Each try is a fresh
  coin toss, so the worker retries a read that fails with `NotFoundError`, up
  to 64 times (`READ_ATTEMPTS`): the WORKERFS reads Python and the audio tools
  make, and the copy of a single picked file. Over the clone's 3,856 files the
  longest run of failures before a read went through was 23. In WebKit 27.2,
  on a local build under `wrangler dev`, `catalog` over the whole clone exited
  0 with 3,840 tracks, native's count, and on `Contents/UnknownArtist` (24
  tracks) its CSV and cross-validation were identical to native once paths
  were mapped and line endings ignored. WebKit logs a "Failed to load
  resource" console error for every failed try, 12,057 in the whole-clone
  run, which a page can't silence. Playback is unchecked in WebKit: Playwright's
  WebKit on Windows plays no MP3, fresh copies included. Whether real Safari
  fails too is still open: the two-clock conversion is WebKit's fallback for a
  standard library whose file clock has no exact one, and which branch macOS
  takes wasn't checked. [V12](#v12) times the whole-clone run ([log](#log)).

<a id="v12"></a>
### V12 · Time WebKit's whole-clone run with V9's read retries · s

- **Check:** time `catalog` over the whole reference clone in Playwright's
  WebKit on the live site once V9's change is deployed, from the click on
  *Run* to the exit code the job page prints, with the console captured and
  without, and set it beside Firefox's 14–17 s and native's.
- **Done when:** this plan and CLAUDE.md's measured baseline give WebKit's
  time on the clone's 3,856 audio files, its count of retried reads, and
  whether capturing the console's per-retry errors costs time. If the retries
  make WebKit much slower than Firefox, the README says so beside the WebKit
  limit.
- **Known so far:** one run on 2026-11-29, against a local build with the
  console captured, took about 113 s from the first click on *Run*. That
  figure counts the wait for the pick to mount, so it isn't a measurement.
- **Needs:** V9 deployed.

## Phase 1 — Known debt in what exists

F5 was a small, local fix with a check that was already known. F6, an
`export.pdb` reader, filled the last gap shared by `quality` and `rekordbox`.
Both are done. F8 and F9 are two bugs F6's work found, added on 2026-11-20,
and both are done too. F10 is a bug SET2's check found, added on 2026-11-30,
and done the same day. F11 is a bug the developer found in `playlist-diff`,
added on 2026-12-02 and done the same day. F12 is three more the developer
found there, added on 2026-12-05 and done the same day.
F13 is a gap in `rekordbox` that H5b's slow tier found, added on 2026-12-05.
Each ticket's check is its *done when*.

<a id="f5"></a>
### F5 · fpcalc cannot fingerprint a file whose name contains a lone surrogate · *done*

- **Where:** `core/fingerprint.py`.
- **Change:** find out first whether the name is lost when fpcalc converts its
  argument. If so, fingerprint the file through a temporary name made of plain
  characters.
- **Done when:** the two fixture files fingerprint, and each matches its copy
  saved under an ordinary name.
- **Needs:** nothing.
- **Result:** the name was lost in fpcalc's own conversion of its argument to
  UTF-8. On Windows, a path with no UTF-8 form is now fingerprinted through a
  copy under `tmp/`. Both fixtures fingerprint, identical to their copies, and
  a report on 646 files with no such name is byte-identical before and after
  ([log](#log)).

<a id="f6"></a>
### F6 · `export.pdb` is unread · *done*

- **Where:** a new reader in `core`.
- **Change:** a Python reader for the DeviceSQL tables `quality` and
  `rekordbox` need. Check it against rbxport's `rbl-pdb`, built at a pinned
  commit outside this tree. That build is the oracle Phase 4 extends
  ([L11](#l11)).
- **Done when:** its rows equal `rbl-pdb`'s on the reference USB, and a run of
  `quality` on the USB alone, with no local library behind it, fills the `rb_`
  columns. Today that run matches 0 rows, against 3,069 of 3,664 with the local
  library.
- **Needs:** nothing. **After:** F5.
- **Result:** `export.pdb` is not encrypted, so `core/pdb.py` reads it with
  the stdlib alone. Its rows equal `rbl-pdb`'s on the reference USB, built at
  rbxport `d0ff75b` (1.10.0): 3,587 tracks and the genres, artists, albums,
  labels and keys tables, every field in file order. `quality` on the USB
  alone now matches 3,586 of 3,664 files by path, and `rekordbox` reads the
  USB's exported BPM and key ([log](#log)).

<a id="f7"></a>
### F7 · The ffmpeg tool still carries the old prefix · *done*

- **Where:** `wasm/sdm_ffmpeg.c`, `wasm/build.sh`, `wasm/prebuilt/`,
  `build_browser.py`'s `TOOL_FILES` and `TOOL_SOURCES`,
  `frontend/src/browser/tools.ts`, and the README's and `CLAUDE.md`'s lines on
  the audio tools.
- **Change:** rename the tool to `selecta_ffmpeg`: its source, its error
  messages and the files it builds. Rename `build.sh`'s cache folder to
  `selecta-ffmpeg-wasm`, and point its comment at `selecta.core.tools`. Rebuild
  `wasm/prebuilt/` with `wsl bash wasm/build.sh`, since `stamp.json` hashes the
  sources.
- **Done when:** `git grep -i sdm` finds only this plan, `build_browser.py`
  accepts the new stamp, and `quality` in the browser build gives the same
  output as before the rename on the same files.
- **Needs:** nothing, though the rebuild needs Linux or WSL. **After:** F5.
- **Result:** the tool is `selecta_ffmpeg`, rebuilt into `wasm/prebuilt/` with
  a new stamp, and `quality`'s report is byte-identical before and after on
  23 files ([log](#log)). Done before F5, which was only an *after*.

<a id="f8"></a>
### F8 · pyrekordbox 0.5 cannot open `master.db` · *done*

- **Where:** `pyproject.toml`'s extras, and the message `quality` prints in
  `features/quality/command.py`.
- **Problem:** pyrekordbox 0.5.0 has no `pyrekordbox.db6`, which
  `core/rekordbox_db.py` imports, and the extras allow `pyrekordbox>=0.4.0`. A
  fresh install gets 0.5.0, so `rekordbox` and `quality` cannot open any
  `master.db`, the local library's included. `quality` then says
  `pyrekordbox.db6 is not installed`, which reads as a missing install. The
  browser build pins 0.4.4 and is not affected.
- **Change:** bound the extras below 0.5, as the browser build's pin already
  is. When the missing module is inside an installed package, say the
  installed version is not supported instead. Moving to 0.5's `masterdb` is a
  separate choice, for when there is a reason to.
- **Done when:** a fresh `pip install -e ".[all]"` installs pyrekordbox 0.4.x;
  `rekordbox --export-csv` reads the local library's 3,514 tracks; `quality
  --limit 100` on the reference clone reads the local library again; and with
  0.5.0 installed, the message names the unsupported version.
- **Needs:** nothing.
- **Result:** the extras are bounded `>=0.4.0,<0.5`, and a fresh install
  gets 0.4.4. `rekordbox --export-csv` reads the local library's 3,514 tracks,
  identically on two runs, and `quality --limit 100` reads it again. With
  0.5.0 installed, both commands name the version and the fix
  ([log](#log)).

<a id="f9"></a>
### F9 · The browser build does not mount `export.pdb` · *done*

- **Where:** the mount filter, `frontend/src/browser/files.ts`, and the rules
  `selecta.browser.boot` gives it.
- **Problem:** a picked USB is mounted with its audio and `USBANLZ` only, so
  its `PIONEER/rekordbox/export.pdb` is not in the tab. `quality` and
  `rekordbox` on a USB alone therefore get none of the Rekordbox data
  [F6](#f6) reads natively.
- **Change:** mount the USB's `export.pdb` as well, with the rule in
  `browser.boot` beside the others, taken from `core.pdb.EXPORT_PDB` so the
  two cannot drift.
- **Done when:** in the browser build, with no `master.db` picked, `quality
  --limit 100` on the picked reference USB matches 100 of 100 files by path,
  and `rekordbox --export-csv` is byte-identical to native once paths are
  mapped.
- **Needs:** nothing. F6 is done.
- **Result:** `browser.boot`'s mount rules carry `core.pdb.EXPORT_PDB`, and
  the filter mounts it beside the audio and `USBANLZ`. In headless Edge with
  the CSP enforced and no `master.db` picked, `quality --limit 100` matches
  100 of 100 files by path, and `rekordbox --export-csv` is byte-identical to
  native ([log](#log)).

<a id="f10"></a>

### F10 · Spotify streaming entries are read from `master.db` as tracks · *done*

- **Where:** the content-row loops in `core/rekordbox_db.py` (`load_files`)
  and `features/rekordbox/reader.py` (`_load_v6_tracks`,
  `_load_local_master_db`).
- **Problem:** each skips a row with no `FolderPath` as a streaming entry, but
  a Spotify track added to the library has one: a `spotify:track:<id>` URI,
  with its title and artist stored encrypted (`$A7:v1:…`). So `rekordbox
  --export-csv` on the frozen `master.db` lists 3,803 tracks, 8 of them
  Spotify's, with the encrypted text as their title and artist, and every
  `rekordbox` report and `quality`'s Rekordbox rows carry them too. The
  collection XML the same library exports has the other 3,795 and leaves the
  8 out ([SET2](#set2)).
- **Change:** one test in `core/rekordbox_db.py` for a row that names no file,
  an empty `FolderPath` or a streaming service's URI (a scheme of two or more
  letters, so a drive letter's `C:` is still a path), used by all three loops.
  Each command says how many streaming entries it skipped.
- **Done when:** `rekordbox --export-csv` on the frozen `master.db` lists
  3,795 tracks, none of them titled `$A7:`, the 3,795 of the developer's
  collection XML. The harness's quick tier moves only in its two `rekordbox`
  checks on the frozen `master.db`, recorded with `--update`. The slow tier's
  fingerprint report still finds 16 groups, and `quality`'s check passes
  unchanged. [SET3](#set3)'s *done when* quotes the new count.
- **Needs:** nothing. Before [SET3](#set3), which moves `reader.py` to `core`
  and checks against the same baselines.
- **Result:** `core.rekordbox_db.row_file_path` is the one test, and
  `load_files`, `_load_v6_tracks` and `_load_local_master_db` all ask it, so
  `rekordbox`'s two loops no longer read `FolderPath` themselves. A loop that
  skips rows prints `skipped 8 row(s) naming no file: streaming entries, such as
  Spotify's`. `rekordbox --export-csv` on the frozen `master.db` lists 3,795
  tracks, none titled `$A7:`, and they match the collection XML's 3,795 one for
  one on title, BPM and length. The quick tier moved only in its two frozen
  `master.db` checks: 3,803 to 3,795 loaded, and the export's hash, while the
  name report kept its 4 groups and its hash. The slow tier's fingerprint report
  kept its 16 groups, its pairs and its hash, and moved only in the count
  loaded. Both were recorded with `--update`, and the quick tier passes again on
  the new baseline ([log](#log)).

<a id="f11"></a>
### F11 · `playlist-diff` reports owned tracks as missing, with no file named · s · *done*

- **Where:** `features/playlist_diff/matching.py`.
- **Problem:** a 42-track playlist against a folder of 11 downloads, 7 of them
  on the playlist, came out 42 `missing`, none with a `closest_local_file`. A
  file was found only when its base title agreed exactly *and* an artist
  agreed exactly, so anything short of that was silent, against the module's
  own rule that anything short of a clean match stays visible. Three of the
  seven were parsing bugs: a tag's `(Pt. II / VTSS Version)` put the part in
  the version, so the base titles differed; artists split on `&` but not on
  "and", which `fold` writes `&` as; and a filename was read only at its first
  " - ", so a tagless `Artist - Album - 03 Artist - Title.wav` had the title
  "Artist". Three were near misses: Spotify's typo `Qquick Confused`, a tag's
  `Airwavez 148` by `Jotel California` against `Jotel`, and `S!S` against
  `SIS`. The seventh, `Strawberry Fields Forever` by F4 against a file by
  Karen Souza 16 s shorter, is likely another recording.
- **Change:** fix the three parsing bugs, and read a spaceless scene name
  (`01-artist_name-title-group`). Add a last `maybe`, never `owned`: with no
  file agreeing exactly, a file whose title is one or two letters off or has
  words added, *or* whose artist is part of the track's or one letter off,
  the rest agreeing exactly. Never both near at once. A same-titled file by an
  unrelated artist stays `missing`, the developer's decision.
- **Done when:** on that playlist and folder, Look At My Body, Obsesión
  Romántica and Dancitronic are `owned`; Airwavez, Nesrib and Qquick Confused
  are `maybe` with their file and a note; Strawberry Fields Forever is still
  `missing`. The synthetic playlist stays 48 of 48 with identical reports, the
  self-playlist keeps its 3,619 `owned` and its matched report, and every row
  that moves is explained and recorded with `--update`.
- **Needs:** nothing. Before [G9](#g9), which moves this module to `core`.
- **Result:** on that playlist and folder, 3 `owned`, 3 `maybe` and 36
  `missing`, as the *done when* says; the folder's Dancitronic became a tagged
  MP3 during the work, so its filename reading was checked on the tagless
  name by itself, with `01-jotel_california-airwavez` and a scene name for
  Obsesión Romántica, all three `owned` through the filename. "Song Pt 2"
  against a file "Song Pt 1" by the same artist, and a real title under an
  unrelated artist, stay `missing`. The quick tier passes but for the
  self-playlist's `missing` report: its one `missing` row, a truncated tag
  `All In The Same Family (Syndromeda, … Peace Division...`, is now a `maybe`
  naming `African Dream - All In The Same Family (Original Mix)`, 6:06 against
  5:51, a near title; recorded with `--update`. The synthetic playlist passes
  with identical reports ([log](#log)).

<a id="f12"></a>
### F12 · `playlist-diff` misses tracks a doubled bracket, an artist in the title tag or an artist of symbols hides · s · *done*

- **Where:** `features/playlist_diff/matching.py`.
- **Problem:** a 14-track Spotify playlist against a folder of 3,873 files,
  run in the browser build, reported 3 `missing` and 11 `maybe`, and four of
  those rows are wrong. Three are matching bugs that a desktop run on the same
  folder reproduces. `The Checkpoint - Varhat Remix` is `missing` because its
  file's title tag is `The Checkpoint ((Varhat Remix))`, and a doubled bracket
  is not read as a version, so the base title keeps "varhat remix".
  `You & Me - Flume Remix` by Disclosure is `missing` because its file's title
  tag repeats the artists with no dash to split at, `Disclosure Feat. Eliza
  Doolittle You & Me (Flume Remix)`, and the "feat." rule cuts the rest of it,
  leaving the base title "disclosure". `Slyd` by `!!!` is a `maybe`, "no artist
  to confirm", because `fold` turns `!!!` into nothing on both sides. The
  fourth, `...Baby One More Time` by Britney Spears, is `missing` only in the
  browser build. A desktop run finds it `owned`, so the browser never
  saw the file, whose name starts with dots.
- **Change:** a doubled bracket is read as one. A reading of the title tag
  with the file's own artists taken off its front, after any "feat." or list
  separator, the artists the artist tag names and no others. An artist or
  title made only of symbols keeps its casefolded self as its key instead of
  folding to nothing.
- **Done when:** on that playlist and folder, The Checkpoint, You & Me and
  Slyd are `owned` on the desktop. The synthetic playlist stays 48 of 48 with
  identical reports. Every self-playlist row that moves is explained and
  recorded with `--update`. Why the browser build misses `...Baby One More
  Time.mp3` is found, and fixed here or given its own ticket.
- **Needs:** nothing. Before [G9](#g9), which moves this module to `core`.
- **Result:** on that playlist's tracks and the folder, 3,873 files, The
  Checkpoint is `owned` through the tags, You & Me through the new title-tag
  reading and Slyd through the tags. `...Baby One More Time` is `owned` on the
  desktop too. The browser build missed it because Chrome and Edge's folder
  picker never hands the page the file. Chromium's directory listing silently
  skips a name that, after one leading dot is taken off, still starts or
  ends with a dot, a space or `~` (`IsSafePathComponent`, through
  `IsFilenameLegal`), and a folder named so loses everything in it. Firefox's
  picker is not filtered this way. No matching can reach a file the page never
  gets, so the fix is the guide's: *Files the site leaves out* in
  `troubleshooting.md`, linked from `where-to-run.md` and `playlist-gaps.md`,
  says which names, how to tell, and to rename them or use `selecta web` or
  the command line. On the reference clone the rule hides four album folders,
  `...I Care Because You Do` and three more, one track each, from a Chrome run.
  The quick tier passes but for the self-playlist, which moves from 3,619 to
  3,621 `owned` and from 8 to 6 `maybe`: Slyd by `!!!` and Utopia by `☺`,
  artists made only of symbols, with no other row changed. Recorded with
  `--update`. The synthetic playlist passes with identical reports
  ([log](#log)).

<a id="f13"></a>
### F13 · `rekordbox` names the tracks whose file is gone · s

- **Where:** `core/rekordbox_tracks.py`, `core/duplicates.py`,
  `features/rekordbox/command.py`.
- **Problem:** a library keeps a track's path after its file is moved or
  renamed outside Rekordbox, and `rekordbox` trusts the path. `--export-csv`
  lists the track at a path that no longer exists, with no sign of it, and the
  fingerprint run prints only "2 of 606 track(s) could not be fingerprinted",
  naming neither, so a duplicate pair whose file moved drops out of the report
  without a word. H5b's slow tier found it on 2026-12-05: six files the frozen
  `master.db` names had been moved or renamed on purpose, and two of them, both
  copies of `SIS - Nesrib (2019 Remaster)`, were one of the fingerprint
  report's 16 groups, which became 15.
- **Change:** read-only, as `rekordbox` stays. A run that loads a library,
  `master.db` or an `export.pdb`, says how many of its tracks have no file on
  disk, and writes them to a report beside its others: title, artist and the
  path the library holds, so they can be relocated in Rekordbox. The
  fingerprint run names the tracks it could not fingerprint, and why, the file
  gone or fpcalc failing on it. When none of the library's files is found, as
  in the browser build with only the database picked, it says so in one line
  rather than listing every track. Relinking them is a write, which stays with
  the writers ([Phase 4](#phase-4--library-manager-with-rbxport-as-the-oracle)).
- **Done when:** on the frozen `master.db`, a run names the six tracks whose
  files were moved, and the fingerprint run names the two it could not
  fingerprint. A run on the reference clone's own `export.pdb`, whose files are
  all there, reports none. The harness's quick and slow tiers pass, and a new
  report is recorded with `--update`.
- **Needs:** nothing.

### Deferred on purpose

Two items are deferred on purpose. They are not tickets.

- **Non-MP3 files in the `catalog` export.** Adding them would change the
  export, which is the regression baseline. `--missing-metadata` already covers
  every format in `AUDIO_EXTS`.
- **The phrase timeline in `selecta web`.** It is a new view, not debt. Build it
  whenever the work on the page is convenient.

## Phase 2 — A regression harness before the first writer

Before the first writer, write one local script that reruns the baselines in
CLAUDE.md and fails on any difference. Today every baseline is checked by hand.
No verification script is tracked, and the `puppeteer-core` drivers used for
the browser checks are not in the tree. A regression in a reader produces a
wrong report. In the writers of Phases 4 and 7, it produces lost data.

This phase needs Phase 1: the baselines are taken after its fixes.

<a id="h5"></a>
### H5 · The regression harness

H5 was split on 2026-11-29, once its quick tier was done, into four parts:
the quick tier (H5a, done), the slow and full tiers (H5b), the browser tier
(H5c) and the writer fixtures (H5d). The writers need only H5d, which holds
what their tests run against.

**What it is.** The script runs each command on the reference clone into a
scratch `--out-dir`. It compares the counts and the SHA-256 of every report that
should come out byte-identical against a baseline file in JSON. The baseline can
be tracked even though the reports cannot, because `.gitignore` excludes every
`*.csv` and `*.txt`. The clone's path comes from an environment variable or a
git-ignored settings file, and the clone and the fixtures stay out of git.

| Tier | Runs | Fails when | Native time (measured) |
| --- | --- | --- | --- |
| Quick | `catalog` with a backslash path, `catalog --missing-metadata`, `analyze`, `rekordbox --export-csv` on the frozen `master.db`, `playlist-diff` against the self-playlist and the synthetic playlist, `quality --limit 40` | A hash changes. The audit is not `is_valid: True`. A synthetic row comes out other than its `expected`. A count moves off its baseline: 36 tracks missing metadata, 3,655 beat grids, 3,646 tracks with phrases, 76,118 phrases, 0 unknown labels, 3,795 exported tracks, the playlists' outcomes, and the sample's 10 flagged | 2–2.5 min in all: `catalog` 9–10 s, `--missing-metadata` 5 s, `analyze` 54–62 s, `rekordbox` 2 s, each `playlist-diff` 6–12 s, `quality` 28–34 s, on 3,664–3,665 tracks (the sample on 40) |
| Slow | `duplicates`, `quality --limit 100`, and `rekordbox`'s fingerprint duplicates on the frozen `master.db` and on the clone's own `export.pdb` | The count moves off 158 groups, 178 confirmed pairs or 64,157 candidate pairs, or off 148 pairs, 10 triples and 9 unfingerprintable. `rekordbox`'s groups move off 131 on the clone, or off the frozen `master.db`'s. A report is not identical | About 13 min: `duplicates` 8m50s on 3,664 tracks, `rekordbox` 1m29s on the frozen `master.db` and 1m55s on the clone, `quality` 58 s on 100 tracks at 8 jobs |
| Full | `quality` on the whole clone | The count moves off 484 flagged tracks or off the per-kind counts, or the report is not identical | 37m48s on 3,664 tracks |
| Browser | The `puppeteer-core` driver, committed, against `wrangler dev`: `catalog` and `analyze` natively and through the page's form | A report differs from native once paths are mapped. The page logs a console error | Measured beside the slow and full tiers' runs, so slow: `catalog` 90 s and `analyze` 311 s in the tab (native 44 s and 230 s beside it), each after a 13–15 s boot and a 55–61 s pick. Alone, earlier: `catalog` 21 s, `analyze` 85–88 s |

**Writer fixtures.** The harness also keeps a scratch copy of `master.db` and
the 12-track set, six duplicate pairs, already used for the browser checks.
Every writer test runs against copies only. A writer that touches the original
in a test is a bug.

<a id="h5a"></a>
#### H5a · The quick tier · *done*

- **Change:** `harness/regress.py` and `harness/baseline.json`, with the quick
  tier above. It carries a `quality` sample (decided 2026-11-29), so that a
  moved threshold in `quality/compare.py` fails the tier run on every change,
  not only the slow one.
- **Done when:** the quick tier passes on the current tree, and fails after a
  threshold in `quality/compare.py` is changed on purpose.
- **Needs:** [F5](#f5), [F6](#f6), [F8](#f8): its quick tier reads the local
  library, which pyrekordbox 0.5 cannot open. F1–F4 are done ([log](#log)).
- **Result:** 7 of 7 checks pass in about 2.5 minutes on the reference clone,
  twice with identical hashes, and moving `CLIP_RATE_PCT` from 0.1 to 0.2 fails
  the `quality` sample (clipping 7 to 5 of 40). Its fixtures are a frozen copy
  of `master.db`, 3,803 tracks, and two playlists built from the clone: the
  self-playlist (3,628 rows) and a synthetic one (48 rows, each with its
  expected outcome), which catches a bug in matching's shared normalization
  that the self-playlist cannot. CLAUDE.md, *commands*, says how it runs
  ([log](#log)).

<a id="h5b"></a>
#### H5b · The slow and full tiers · m · *done*

- **Change:** the slow and full tiers above, as checks in `harness/regress.py`,
  with their counts read from the reports and recorded in `baseline.json`. The
  slow tier exists already, holding `rekordbox`'s fingerprint duplicate report
  on the frozen `master.db`, added for [SET3](#set3) on 2026-11-29.
- **Done when:** both tiers pass on the current tree, their counts are the
  baselines in the table above, and the slow tier fails after
  `core/duplicates.py`'s fingerprint threshold is changed on purpose.
- **Needs:** nothing: H5a is done.
- **Result:** the slow tier holds `duplicates`, `quality --limit 100` and
  `rekordbox`'s fingerprint report twice, on the frozen `master.db` and, new,
  on the clone's own `export.pdb`; the full tier holds `quality` on the whole
  clone. Both pass twice with identical hashes. `duplicates`: 158 groups, 178 of
  64,157 pairs, 148 pairs and 10 triples, 9 unfingerprintable, 8m50s, the
  baseline above. `quality`: 484 flagged and every kind as its baseline, in
  37m48s, and the 100-track sample 16 flagged, 86 matched by name and size, in
  58 s. Comparing against `threshold + 0.10` in `_confirm_with_fingerprints`
  fails the slow tier, with `duplicates` at 177 pairs and 157 groups; the
  dataclass's threshold cannot show it, as both CLIs pass their own 0.85. The
  frozen `master.db`'s fingerprint report fell from 16 groups to 1, because 29
  of the 3,795 files it names are gone from the music folder, not because
  selecta changed. So the baseline now records how many it names, how many are
  gone and a hash of the gone paths, and the clone's `export.pdb`, whose files
  never move, has the second check: 131 groups of 446 candidate pairs, V5's
  baseline. Both recorded at the developer's decision ([log](#log)).

<a id="h5c"></a>
#### H5c · The browser tier · m · *done*

- **Change:** the `puppeteer-core` driver, committed this time, run by the
  harness against `wrangler dev` on the reference clone. Its reports are
  compared with the native run's once `/music/<folder>/…` is mapped back to the
  clone's paths. It can also hold the scripted cancel that [V7](#v7) left for a
  run queued behind another call.
- **Done when:** `catalog` and `analyze` in the browser tier match native once
  paths are mapped, and the tier fails when a report is changed on purpose.
- **Needs:** nothing: H5a is done. **After:** H5b.
- **Result:** `regress.py browser` serves `dist/` with `wrangler dev` and
  drives `harness/browser/driver.mjs`, `puppeteer-core` 26.2.0 in headless Edge,
  through the real form: *use the other picker* on the clone, the run, the job
  page's exit code, and each report's *Open raw* blob, read from a second tab
  with the CSP bypassed (the tab under test keeps it). `catalog` and `analyze`
  match native in every report once `/music/<folder>/…` and the clone's root
  are both written `<clone>/…`, with no console error, in Edge 159. Reversing
  the tab's listing order in `worker.ts` fails it at the export's second row.
  It refuses a `dist/` older than a tracked source of the build. The scripted
  cancel V7 left is not in it ([log](#log)).

<a id="h5d"></a>
#### H5d · The writer fixtures · s · *done*

- **Change:** the writer fixtures above in the harness's fixtures folder: the
  frozen `master.db` H5a already keeps, and the 12-track set of six duplicate
  pairs. A helper hands each writer test fresh copies, and checks afterwards
  that the originals' hashes did not move.
- **Done when:** a test that writes to its copy of `master.db` and of the
  12 tracks passes, and the same test pointed at an original fails before it
  writes.
- **Needs:** nothing: H5a is done.
- **Result:** the writer set is six pairs from the slow tier's
  `duplicates` report, two-format pairs first: one FLAC and MP3 pair and five
  same-audio MP3 pairs under different names, copied into the fixtures and
  pinned by its hash (`regress.py writer-set`). `harness/writer_fixtures.py`'s
  `writer_copies()` hands a test fresh copies with `require_copy`, keeps the
  originals read-only while it runs, and checks every original's hash, the live
  `master.db` too while Rekordbox is closed. `harness/test_writer_fixtures.py`
  writes a tag to each of the 12 copies through mutagen and a row to the copied
  `master.db` through sqlcipher3, and passes; the same writes aimed at the
  originals stop at `require_copy` before the first, and on the read-only flag
  without it, with no original's hash moved ([log](#log)).

## Phase 3 — A place for state that persists

Add a third root to `core/paths.py` for state that must outlive a run. Ship the
saved Spotify login on it first. Two things are waiting for this location
already: the CLI and `selecta web` log in on every run, and `dig` and enrichment
cannot work without an HTTP cache. Neither `out/` nor `tmp/` can hold this
state, because `out/` holds reports and `tmp/` is deleted on exit.

This phase needs the real Spotify login checked first ([V1](#v1)), done on
2026-11-19.

<a id="s5"></a>
### S5 · The state root, with the saved Spotify login · m

**Proposal.** A `state` root, set the way the other two are: `--state-dir`, then
`SELECTA_STATE_DIR`, then a default. The default is per-user,
`%LOCALAPPDATA%\selecta` on Windows and `$XDG_STATE_HOME/selecta`, by default
`~/.local/state/selecta`, on Linux, rather than `./state`, because a refresh
token is a credential and should not sit in a project folder
([D1](#open-decisions)). It holds two things:

- **`spotify/`: the login.** It stores the refresh token and renews it 5 minutes
  before expiry, the way the browser build already does. Add a `--logout` option
  or a flag to delete it. Only `core/spotify.py` reads or writes this folder.
- **`cache/<source>/`: HTTP responses for the network features.** Each response
  is stored with the time it was fetched, and each source sets its own expiry.
  This cache is the difference between usable and unusable at MusicBrainz's 1
  request per second. Looking up 3,664 tracks once is about 61 minutes uncached,
  and seconds when cached.

The browser build does not change. Its login stays in localStorage, and nothing
in this phase runs in a tab.

- **Done when:** two `playlist-export` runs in a row open the browser only once,
  and deleting the state folder makes the next run log in again. The README's
  *Saved login* row then moves to done for the CLI and for `selecta web`.
- **Needs:** [V1](#v1). [D1](#open-decisions) is decided.

## Phase 4 — Library manager, with rbxport as the oracle

Start the manager as a playlist producer, and hand the writing to Rekordbox or
rbxport. rbxport already edits playlists, tags, cues and beat grids on the same
library, with its own backup and undo, so a writer of selecta's own is worth
building only if handing off fails. This keeps every selecta command read-only
for as long as possible.

The tickets that import into Rekordbox or write need [H5d](#h5d), whose writer
fixtures they use: L12 and L14, and L5 through them. L11 and L13 touch no library,
so for them H5 is an *after*.

<a id="l11"></a>
### L11 · Extend the oracle from Phase 1 · s

- **Change:** add `rbl-onelibrary` and `rbl-anlz` at the same pinned commit as
  `rbl-pdb` ([F6](#f6)). Diff their output on the reference USB against
  `core/anlz.py`.
- **Done when:** both build at `rbl-pdb`'s pinned commit, and their output on
  the reference USB is diffed against `core/anlz.py`'s, with every difference
  recorded in the [log](#log).
- **Needs:** [F6](#f6). **After:** H5.

<a id="l12"></a>
### L12 · Find out what rbxport and Rekordbox import · m

- **Change:** Rekordbox XML is the likely format, and `rbl-db` has a module for
  it. Record which playlist fields survive the import: order, nesting and names.
- **Done when:** this plan records the format, and whether order, nesting and
  names each survive an import into Rekordbox and into rbxport.
- **Needs:** [H5d](#h5d). **After:** L11.

<a id="l13"></a>
### L13 · Produce playlists from reports · m

- **Change:** a new feature (name to be decided) turns existing reports into
  importable playlists, written to `out/`:
  - one keeper from each `duplicates` group,
  - the owned tracks from `playlist-diff`,
  - the tracks `quality` flagged, by issue kind.
- **Done when:** the feature writes all three kinds of playlist to `out/` in
  the format L12 found, from existing reports, and reads nothing else.
- **Needs:** [L12](#l12), which needs H5d.

<a id="l14"></a>
### L14 · Import them into Rekordbox for real · s

- **Change:** check against a scratch copy of `master.db` from H5d's fixtures,
  never the live library. Diff the database before and after with
  `rbl-difftool`.
- **Done when:** L13's playlists are imported into a scratch copy of `master.db`
  from H5d's fixtures, and `rbl-difftool`'s diff of that copy, before and after,
  is recorded in the [log](#log).
- **Needs:** [L13](#l13), [H5d](#h5d).

<a id="l5"></a>
### L5 · Decide on direct writes · tbd

- **Change:** build a writer to `master.db` only if L12–L14 show that importing
  cannot do the job. If one is built, it is its own command. It backs up
  `master.db` first, refuses to run while Rekordbox has the file open, and reads
  through `core/rekordbox_db.py`. Tag edits and moving analysis data in or out
  follow the same rules, and rbxport covers most of what they would do.
- **Done when:** whether a writer is built is recorded in D2's row. If one is
  built, its tests pass on H5d's writer fixtures and never touch the original.
- **Needs:** [L12](#l12), [L13](#l13), [L14](#l14). [D2](#open-decisions) is decided:
  hand off first.

## Phases 5 and 6 — Enrichment and tagging, then `dig`

Build enrichment first, as a read-only report. `dig` cannot score a result as a
percentile within its genre until the genres of the owned tracks are known. Both
phases need the cache from Phase 3 ([S5](#s5)). Both also need the same shared
code in `core`: source adapters ([G10](#g10)) and the same-track matcher
([G9](#g9)).

<a id="g0"></a>
### G0 · Before either phase: re-verify the source table · s

- **Change:** re-verify the README's source table, because access rules move.
  Spotify's February 2026 changes are the precedent: 10 results per search page,
  `popularity` gone for new apps, 5 users per app. Add AcoustID, which
  identifies a recording by its Chromaprint fingerprint ([G17](#g17)), and say
  whether Spotify's audio features (energy, danceability, mood) are open to a
  new app at all.
- **Done when:** the README's source table gives each source's current access
  rules and the date they were checked, AcoustID's row included.
- **Needs:** nothing.

### Phase 5 — Genre enrichment and tagging

The developer's request (2026-12-08): selecta tags the library's files
automatically, as [OneTagger](https://github.com/Marekkon5/onetagger) does. Its
features are the model, not its code: it is GPL-3.0, and the browser build would
distribute anything linked in, as for rbxport. Phase 5 does it in two steps, so
that no read-only command writes:

- **`selecta enrich` proposes** ([G12](#g12)). It identifies each track and
  writes one report row per track: what its tags say now, what the sources
  propose, and where each value came from. Tracks are identified by their tags
  through the matcher, then by their file name, then by fingerprint
  ([G17](#g17)). Rekordbox's own analysis is a source too, for BPM and key
  ([G18](#g18)).
- **`selecta tag` writes** ([G13](#g13)). It applies a report the user has
  reviewed, by hand or on the page ([W33](#w33)), to the files it names, and
  nothing else.

Neither runs in the browser build at first: the sources would add origins to
`connect-src`, and whether they allow CORS is unchecked, as for `dig`
([R15](#r15)).

The tickets that call a source need [S5](#s5)'s cache and [G0](#g0)'s source
table: G11 and G17, and G12 through G11. G10 needs G0, which says which sources
need keys, and S5 is an *after* for it. G9 moves code and calls no source, so
for it both are an *after*, and G18 reads only local files. G13 writes, so it
needs [H5d](#h5d)'s writer fixtures, the one need between the two tracks of
[Sequence and dependencies](#sequence-and-dependencies).

<a id="g9"></a>
#### G9 · Move the matcher · xs

- **Change:** `playlist_diff/matching.py` moves to `core`, as rule 1 requires.
- **Done when:** `playlist-diff`'s output stays byte-identical on the 3,628-row
  self-playlist.
- **Needs:** nothing. **After:** S5, G0.

<a id="g10"></a>
#### G10 · One adapter interface in `core` · s

- **Change:** each source reads its key from an environment variable, and the
  command falls back to whichever sources have keys.
- **Done when:** the interface is in `core`, and a command with no keys set runs
  on the sources that need none instead of failing.
- **Needs:** [G0](#g0). **After:** G9, S5.

<a id="g11"></a>
#### G11 · Add the sources in order · l

- **Change:** MusicBrainz first, for IDs (no key, 1 request per second, a
  User-Agent header required). Then Discogs styles (a token, about 60 requests
  per minute). Then Last.fm tags (an API key).
- **Done when:** each source is an adapter behind G10's interface, keeps to its
  rate limit, and fails on its own without breaking the command.
- **Needs:** [G10](#g10), [S5](#s5), [G0](#g0).

<a id="g12"></a>
#### G12 · The report · m

- **Change:** a new feature, `selecta enrich <path>`, writes one CSV row per
  track: path, how the track was identified (its tags or its file name) and
  how sure the match is, MusicBrainz IDs, Discogs styles and Last.fm tags. For
  each field `selecta tag` can write, genre, label, catalogue number, year and
  ISRC, the row holds two columns: the value the file has now and the value
  proposed, with the source and match that gave it. A proposed value is
  empty where no source has one. The proposed column is what [G13](#g13)
  writes, so editing or clearing it is the review.
- **Done when:** the report is written for the reference clone with those
  columns, the [log](#log) records how many tracks each route identified and
  how many it did not, out of how many, and the command writes nothing else.
- **Needs:** [G9](#g9), [G11](#g11).

<a id="g17"></a>
#### G17 · Identify a track by its fingerprint: AcoustID · m

- **Change:** a track the matcher cannot identify from its tags or its file
  name is looked up at AcoustID by its Chromaprint fingerprint, which returns
  MusicBrainz recording IDs, and G11's MusicBrainz adapter takes it from there.
  AcoustID wants the compressed fingerprint, so the lookup runs `fpcalc -json`
  without `-raw`, which compresses it itself. pyacoustid stays out, as
  CLAUDE.md's note on `fingerprint.py` requires, and `duplicates`' raw
  fingerprints are unchanged. AcoustID is an adapter behind G10's interface:
  its key, an application key, comes from an environment variable, its answers
  go to S5's cache, and it keeps the rate limit G0 records. Without the key,
  the route is skipped and the report says so.
- **Done when:** the report's identification column says `fingerprint` for the
  tracks found that way. On the reference clone, every track the tags and file
  names leave unidentified is tried, and the [log](#log) records how many
  AcoustID identified, out of how many. A run with no key set completes on the
  other routes and names the skipped one.
- **Needs:** [G12](#g12), [G10](#g10), [S5](#s5), [G0](#g0).

<a id="g18"></a>
#### G18 · BPM and key from Rekordbox's analysis · s

- **Change:** files rarely carry a BPM tag, and only Rekordbox's analysis has
  one ([SET18](#set18) measured 1,850 of the reference USB's 3,664 tracks
  without one). A local source behind G10's interface reads BPM and key from
  `master.db` or a USB's `export.pdb`, through the readers [SET3](#set3) moved
  to `core`, matched by path, then by the matcher. It needs no key and calls
  no network. The report gains `bpm` and `key` to its writable fields, the key
  in the notation Rekordbox shows, such as `F#m`, which is what ID3's `TKEY`
  holds. SET18 does the same for the page's library, in TypeScript. This is
  the Python side, for the files' tags.
- **Done when:** the reference clone's report, read with the USB's
  `export.pdb`, proposes a BPM and a key for every track the `export.pdb` has
  one for, and the [log](#log) records the counts.
- **Needs:** [G12](#g12).

<a id="g13"></a>
#### G13 · Writing tags back · l

- **Change:** a writer command, `selecta tag <report>`, applies a G12 report to
  the files it names. A cleared proposed value writes nothing. It writes
  through mutagen, already a dependency: ID3 for MP3, WAV and AIFF, Vorbis
  comments for FLAC, and MP4 atoms for M4A. `--dry-run` prints what each file
  would get and writes nothing. It is the first command that modifies an audio
  file, so it adds two guards to the rule every writer keeps:
  - **The audio is untouched:** it hashes each file's audio stream before and
    after writing, and restores the file if the hash moved. How it hashes is
    this ticket's choice.
  - **A run can be undone:** before writing a file, it records the file's tags
    as they were in the state root ([S5](#s5)), and `selecta tag --undo <run>`
    restores them.
- **Done when:** on H5d's 12 tracks, with one file of each format it writes
  added to the fixtures if the 12 lack it, a report writes the fields it names
  and no other, every copy's audio-stream hash is unchanged, and `--undo`
  restores every copy's tags as mutagen reads them back. The same command
  pointed at an original fails before it writes, as H5d's helper checks.
- **Needs:** [G12](#g12), [H5d](#h5d), [S5](#s5), and the three decisions below.
  **After:** [G17](#g17), [G18](#g18).

##### needs: three decisions

1. **What the writer writes to.** Its files only, or its files and
   `master.db`? proposed: its files only, and Rekordbox takes the change
   through its own *Reload Tag*, as [D2](#open-decisions)'s "hand off first"
   decided for playlists. A write to `master.db` waits for [L5](#l5).

   why: Rekordbox keeps each track's metadata in `master.db` and does not read
   a file's tags again after the import. A writer of the files alone leaves the
   two disagreeing until the tags are reloaded, and a writer of both is a
   database writer too, with every guard that brings.

   open
2. **Which ID3 version it writes.** proposed: the version each file already
   has, and ID3v2.3 for a file without one, as [C4](#c4) writes, because every
   player reads it.

   why: mutagen saves ID3v2.4 unless told otherwise, so saving a v2.3 file
   would change its version silently, and a reader of v2.3 alone can then miss
   the frames it wrote.

   open
3. **What a proposed value replaces.** Only an empty field, or any value?
   proposed: only an empty field by default. Replacing a value takes naming the
   field, `--replace genre`, and the dry run lists each value it would replace.

   why: a value already in a file may be the user's own choice, and the sources
   are often less specific than it is. A default that replaces would lose those
   values across the whole library in one run, and only the undo would get them
   back.

   open

### Phase 6 — `dig`

Only the score, [R14](#r14), needs [G12](#g12), the genres of the owned tracks.
The others need Phase 5's shared code instead: [R11](#r11) needs the matcher
([G9](#g9)) and the Discogs adapter ([G11](#g11)), which brings the cache
([S5](#s5)) and [G0](#g0) with it, and the rest need R11. Enrichment still
comes first, as an *after*.

<a id="r11"></a>
#### R11 · Discogs and the local cross-reference first · l

- **Change:** seeded by label: "what am I missing from this label". This needs
  one free token, and it is the half no website can do.
- **Done when:** `dig`, seeded by a label, lists that label's releases that the
  library does not own.
- **Needs:** [G9](#g9), [G11](#g11). **After:** G12.

<a id="r12"></a>
#### R12 · Exclusions · s

- **Change:** exclude anything already owned (by name, and by fingerprint where
  one exists) and anything rejected before. A file of rejections goes under the
  state root.
- **Done when:** owned and rejected records never appear in `dig`'s results, and
  the rejections persist between runs under the state root.
- **Needs:** [R11](#r11), [S5](#s5).

<a id="r13"></a>
#### R13 · Every result carries why it was returned · s

- **Change:** each result shows the hops from its seed.
- **Done when:** every row of `dig`'s report lists the hops from its seed.
- **Needs:** [R11](#r11).

<a id="r14"></a>
#### R14 · The underground score · tbd

- **Change:** comes last. It is a composite percentile within the seed's genre,
  with each input shown in the report.
- **Done when:** every result carries the score and each input to it.
- **Needs:** [G12](#g12). **After:** R11–R13.

<a id="r15"></a>
#### R15 · `dig` in the browser build · tbd · parked

- **Change:** not at first. `dig` would add at least three origins to
  `connect-src`, and whether those APIs allow CORS is unchecked.
- **Done when:** each source `dig` uses in a tab is checked for CORS, and the
  origins it adds are recorded in this plan as the CSP rule asks.
- **Needs:** [R11](#r11), the `dig` it would run in a tab. **After:** R12–R14.
  [D4](#open-decisions) is decided: later, so it stays parked until then.

## Phase 7 — Serato and Traktor export

Export to Traktor before Serato, because Traktor's export writes no audio file.
Traktor keeps the whole collection in one XML file, `collection.nml`. Serato
stores its analysis in `GEOB` frames inside each audio file. Nothing in selecta
modifies an audio file today, so writing those frames is new ground and comes
second. rbxport does not help here, since none of its crates targets either
format.

- **Shape:** a one-way export, as its own command, written to a destination USB
  and never to the source library. Every run ends with a report of what did not
  carry over. Phrase structure never does.
- **Inputs:** selecta's readers (`core/anlz.py` for beat grids, the database
  for BPM and key). The library manager's playlists, if Phase 4 has built them
  by then ([L13](#l13)). That is an input, not a need.
- **Check:** load the result in Traktor and in Serato. A file that parses
  correctly does not prove a player accepts it, as rbxport's own README warns.

Every ticket in this phase needs [H5d](#h5d).

<a id="x11"></a>
### X11 · Export to Traktor · l

- **Change:** the export above, writing `collection.nml` to the destination.
- **Done when:** the result loads in Traktor, and the run's report lists what
  did not carry over.
- **Needs:** [H5d](#h5d).

<a id="x2"></a>
### X2 · Export to Serato · xl

- **Change:** it copies files to the destination before writing `GEOB` frames,
  and never touches the originals. Its own regression check confirms each
  copy's audio stream is byte-identical apart from the tags.
- **Done when:** the result loads in Serato, the regression check passes, and
  the originals are unchanged.
- **Needs:** [H5d](#h5d). **After:** X11.

## Outside the phases

These need none of the phases, so any of them can land at any time: W15–W18, W24 and
W34, small changes to the page, W25, a snapshot of the page's work, W26, the page's redesign, W30 and
W31, the reports the tab keeps, opens and downloads, the C lane, a new command that makes MP3s from
lossless files, the SET lane, setcraft, and the QA lane, a unit suite run on every pull request.

<a id="w15"></a>
### W15 · A button back to eigenomar.com · xs · *done*

- **Change:** selecta has no footer, so the button goes at the foot of the
  sidebar, in the browser branch of `.sidebar-foot` in `frontend/src/App.tsx`.
  Make it a link to `https://eigenomar.com`, labelled `eigenomar.com`, with the
  `.button` styles. Open it in a new tab (`target="_blank" rel="noreferrer"`, as
  the app's other outside links do), because reports live in the tab and leaving
  would lose them. A link adds no origin, so the browser CSP stays closed.
- **Done when:** the button shows on selecta.eigenomar.com, works by keyboard,
  and opens eigenomar.com in a new tab while jobs and reports stay in place.
- **Needs:** nothing.
- **Result:** the browser branch of `.sidebar-foot` holds the link above its
  note, with the `.button` styles, `.home-link` giving back the button's shape
  that `.sidebar a` would take. On a phone the sidebar is a row and its foot was
  hidden, so there the note stays hidden and the button ends the row. `selecta
  web`'s foot is unchanged. `npm run build` and `python build_browser.py
  --no-install` pass. Checked with Playwright's Chromium on `dist/` served with
  its own `_headers`, at 1280 and 375 px wide, light and dark: the button shows,
  Tab reaches it, Enter opens eigenomar.com (stubbed) in a new tab, the app's
  tab stays where it was, and the console has no errors. `_headers` didn't
  change, so the CSP is the same.

<a id="w16"></a>
### W16 · Explain the quality report's issues on the page · s

- **Change:** the quality view, `frontend/src/views/QualityView.tsx`, names
  each issue by its kind, such as `transcode?` or `rekordbox bitrate`, in the
  filter chips, in each row's Issues column and in an open row's list of
  sentences. Nothing on the page says what a kind means or what raises it. The
  README's issue table is the only explanation, and it groups the claim kinds
  as `header …` and `rekordbox …`. Write one explanation for each of the
  sixteen kinds `quality/compare.py` raises. Each says what the issue means,
  the threshold behind it, from `compare.py`'s named constants (the cutoff
  floors, a 0.1% clip rate, 3 decode errors, the 15% bitrate tolerance, 1 s
  and 2 s for lengths), and what to do next, such as playing the file before
  replacing it. Keep them in one map beside `AUDIO_PROBLEMS`, kept in step
  with `compare.py` and the README the same way. Show them in two places:
  - **On the issue itself:** a chip or a row's issue badge shows its
    explanation in a small box on hover and on keyboard focus. Chips already
    filter on click, and the box must not change that. Badges become
    focusable so that keyboard users can open the box.
  - **In a table on the page:** a collapsible "What the issues mean" table
    under the "evidence, not a verdict" note lists every kind with its
    explanation, coloured red or amber like the chips. It works on a touch
    screen, which has no hover, and it also lists kinds this report did not
    raise.

  A separate info page was considered and not chosen, because it takes the
  reader away from the report. A kind the map does not know, from an older or
  newer report, shows as it does today, with no box.
- **Done when:** on selecta.eigenomar.com and in `selecta web`, with a quality
  report open, the table explains every kind `compare.py` can raise. Hovering
  over or tabbing to any chip or issue badge shows that kind's explanation, and
  moving away or pressing Escape closes it. Clicking a chip still filters. The
  table opens and closes by keyboard. `npm run build` in `frontend/` passes,
  and the browser CSP is unchanged.
- **Needs:** nothing.

<a id="w17"></a>
### W17 · Copy a playlist export as a list of tracks · s · *done*

- **Change:** a `playlist-export` CSV opens in the page's generic table view
  today (`viewFor` in `frontend/src/pages/ReportPage.tsx`), with no way to
  take its tracks anywhere but as a file. Give a CSV in a `playlist-export`
  folder a view of its own: the same table, under a bar with a *Copy as list*
  button and a switch between *Artist - Track* and *Track - Artist*. The
  button copies one line per row, in the CSV's order, written
  `<Artist Name(s)> - <Track Name>` or the other way round, with the two
  joined by a plain hyphen between spaces and the artists as the CSV writes
  them, joined by commas. It uses `CopyButton`, so it says *Copied* the way the other copy
  buttons do. `store` keeps the switch's position, so the page remembers it.
  Nothing changes in Python: the CSV is already in the page, and a link or
  a clipboard write adds no origin, so the browser CSP stays closed.
- **Done when:** in `selecta web` and on selecta.eigenomar.com, with a
  `playlist-export` report open, the button copies as many lines as the
  table has rows, in the same order and the order the switch shows. A title
  that already holds a spaced hyphen, such as `Track - Original Mix`, and a track with
  two artists are copied unchanged. The switch keeps its position after a
  reload, and both work by keyboard. Any other CSV still opens in the plain
  table. `npm run build` in `frontend/` passes, and the browser CSP is
  unchanged.
- **Needs:** nothing.
- **Result:** `viewFor` sends any CSV in a `playlist-export` folder to
  `PlaylistExportView`: `TableView` under a bar with the switch and *Copy as
  list*, and no Table tab, since the view is the table. The copy is the whole
  CSV in its own order, whatever the table is filtered or sorted by. A track
  with no artist is copied as its title alone, as `PlaylistDiffView`'s list
  does. A CSV without `Track Name` and `Artist Name(s)` gets the table alone.
  The line format is `views/trackList.ts`, plain functions for SET12 to share.
  `npm run build`, `npm test` and `python build_browser.py --no-install` pass.
  Checked in `selecta web` with headless Edge on a 130-track fixture export,
  past the table's 100-row page: 130 lines in both orders, `Track - Original
  Mix`, two artists, a Korean title and a missing artist as expected, both
  controls by keyboard, the switch kept after a reload, two other CSVs in the
  plain table, and no console errors, in light, dark and at phone width.
  Checked by hand on selecta.eigenomar.com after the deploy, on a real
  export. `_headers` didn't change, and the live CSP is the same.

<a id="w18"></a>
### W18 · The ecosystem's tab icon · xs · *done*

- **Change:** every app under eigenomar.com shows the same tab icon:
  eigenomar.com's lambda with its two colors swapped, a light-blue tile and
  a near-black lambda (shared decision SD5). Replace
  `frontend/public/favicon.svg`, the record, with it. `index.html` already
  links that file, and both `selecta web` and `build_browser.py` serve it
  from the page's build, so nothing else changes.
- **Done when:** the tab shows the icon on selecta.eigenomar.com and in
  `selecta web`, in a light and a dark browser theme. `npm run build` in
  `frontend/` passes, and the browser CSP is unchanged.
- **Needs:** nothing.
- **Result:** `frontend/public/favicon.svg` is shared decision SD5's icon, byte
  for byte, and nothing else changed. `npm run build` passes, and both builds
  carry the same bytes: `src/selecta/web/static/favicon.svg` and, from
  `python build_browser.py --no-install`, `dist/favicon.svg`. In headless
  Chrome, `selecta web` and `dist/` served with its own `_headers` each link
  one `image/svg+xml` icon, which loads under the unchanged CSP. The icon is a
  filled tile with no `prefers-color-scheme` rule, so it is the same in a light
  and a dark theme.

<a id="w24"></a>
### W24 · `playlist-diff` both ways: the folder's tracks the playlist lacks · s

- **Change:** `playlist-diff` reports only the playlist's side: the tracks
  the folder is missing, and the ones it has. Add a flag, `--both-ways`, that
  also lists the other side: the audio files in the folder that no track of
  the playlist matched. The page builds its forms from the argparse tree
  (`web/schema.py`), so the flag is a checkbox, off by default, in
  `selecta web` and on selecta.eigenomar.com without a change to the form.
  - **What counts:** every audio file `iter_audio_files` finds that no track
    matched as `owned`. A file that was the closest candidate of a `maybe` or
    `mismatch` track is listed with that status and the track's name, so it
    doesn't read as plainly extra. Every other one is `extra`.
  - **The report:** `extra_<playlist>.csv` beside the other two, with `#`,
    `status`, `artist` and `title` from the file's tags, `local_file`,
    `playlist_track` and `note`. The tags are the ones `LocalIndex` already
    read, so the flag reads no file a second time. A file's length isn't in
    it, since `inspect` would then run on every file, and runs only on
    candidates today.
  - **The console:** the summary line adds how many files are in the folder
    and not in the playlist, and those files are printed after the missing
    tracks, as those are.
  - **The page:** `PlaylistDiffView.tsx` gets a fifth tab, *not in the
    playlist*, when the report has an `extra_` file, and `ReportPage.tsx`
    pairs it with the other two by its name. A report without one shows four
    tabs, as now.
  - Without the flag, nothing changes: the same two reports, byte for byte,
    and the same console output.
- **Done when:**
  - without `--both-ways`, `playlist-diff` against the fixture playlist CSVs
    writes reports byte-identical to `main`'s, as in the quick check.
  - with it, on the reference clone's 3,664 audio files and a fixture
    playlist, the files `matched_` names plus the rows of `extra_` come to
    every audio file in the folder, each once, and a file that is a `maybe`'s
    closest candidate has that status in `extra_`.
  - the checkbox shows on the `playlist-diff` form in `selecta web` and on
    selecta.eigenomar.com, works by keyboard, and its run's report opens with
    the fifth tab, whose count matches `extra_`'s rows.
  - `selecta --help` and `selecta playlist-diff --help` work with no extras
    installed, `npm run build` in `frontend/` and
    `python build_browser.py --no-install` pass, and the browser CSP is
    unchanged.
- **Needs:** nothing.

<a id="w25"></a>
### W25 · Save the page's work as one snapshot, and open it again · l

The developer's request (2026-11-30): everything loaded into the page saved
as one file on the device, and loaded again later. In the browser build,
closing the tab loses every report, and setcraft keeps its session only until
the tab closes ([D6](#open-decisions)). A snapshot keeps both, on request.
Nothing is kept without asking: D6 stands.

- **Change:** *Save snapshot* and *Open snapshot…* at the foot of the
  sidebar, in both builds, one click from any page.
  - **What a snapshot holds:** setcraft's session, the library and every set
    as the tab holds them, artwork and export choices included, and every
    report under the output root: the tab's reports in the browser build, the
    files under `out/` in `selecta web`. Not the jobs and their logs, nor the
    form values, which the browser keeps already. **Never the Spotify login**,
    a credential, which stays out of every file. Picked folders cannot be
    kept, since no browser lets a page keep a folder in a file.
  - **The file:** `<name>.selecta`, gzip through the browser's
    `CompressionStream`, so no dependency: a JSON manifest, `{ "format":
    "selecta-snapshot", "version": 1, "saved": …, "setcraft": …, "reports":
    [{ path, mtime, size }] }`, with setcraft in its own format and its
    library included, then each report's bytes. Versioned as setcraft's
    format is (SET5): an older version is upgraded, a newer one refused with a
    message, and a damaged one refused, each leaving the page as it was.
  - **Saving:** a small dialog says what the snapshot holds (sets, the
    library's tracks, reports) and about how large it is, with a name ready,
    `selecta <date> <time>`, so Enter saves. A report over 50 MB, such as a
    full `--export-beats`, is listed with a choice to leave it out. The save
    streams each report through the compressor rather than holding it twice.
  - **Opening:** from the file picker, or a `.selecta` file dropped anywhere
    on the page. It shows what the snapshot holds and when it was saved. On a
    page with no work it loads at once. On one with work it asks once:
    *Replace* everything, or *Add* the snapshot's work beside it. Adding gives
    a set whose id is taken a new one and matches its tracks to the open
    library as an import does (SET5), keeps the open library, or takes the
    snapshot's when none is open, and names each report at a path already
    open, which the snapshot's then replaces.
  - **Afterwards:** a notice says what was loaded, links to **Sets** and
    **Reports**, and, where a report or the library points into a folder
    picked in a tab, says to pick that folder again for playback and for the
    commands that read it.
  - **In the browser build:** loaded reports join the tab's as if a run had
    written them, the worker's copy included, so a command that reads a
    report, such as `playlist-diff` on an exported CSV, finds it.
  - **In `selecta web`** ([D7](#open-decisions)): the server takes a loaded
    report through one new call, `POST /api/reports/put`, behind the token
    cookie, the `Host` check and the same-site check every call has, writing
    under the output root only, refusing `..` and absolute paths, and
    replacing a file only when the page says the user confirmed it. Nothing
    else in `selecta web` writes, and the README's "read-only" line says so.
  - **By keyboard:** every step, and Escape closes each dialog.
- **Done when:** in both builds, a page with the developer's collection XML,
  two sets with artwork and export choices, and the harness's quick-tier
  reports is saved, then opened in a fresh tab of the other build: every set
  exports byte-identical to before, the library has the same tracks, and
  every report is byte-identical and opens in its view. *Replace* and *Add*
  each do as above on a page with other work, a report about to be replaced
  is named first, and a newer version and a truncated file are refused with
  the page unchanged. A snapshot of the reference clone's full set of reports
  is saved and opened, with its size and times recorded. In `selecta web`, a
  put outside the output root, with `..`, or without the session cookie is
  refused. Tests cover the container's round trip, an upgrade, and the
  refusal of a newer and a damaged file. `npm run build`, `npm test` and
  `python build_browser.py --no-install` pass, and the browser CSP is
  unchanged.
- **Needs:** [SET5](#set5), whose format it holds, and [D7](#open-decisions),
  decided.

<a id="w26"></a>
### W26 · Redesign the page: how it looks and how it is laid out · tbd

The developer's request (2026-12-04): a redesign of the page, its looks and
its structure. The page grew a part at a time: the commands' forms and report
views first, then Jobs and Reports, then setcraft, then the guide. Its sidebar
lists the commands by name, under *Commands*, *Setcraft*, *Results* and *Help*.
Each form is drawn from the command's flags, and every page shares one
stylesheet, `styles.css`, of about 1,500 lines, with the system's fonts and
light and dark from the system's setting.

- **Change:** in two stages, the first approved before the second starts.
  - **A design, approved by the developer.** A short document,
    `docs/design.md`, with a mock of each kind of page, made as plain HTML
    beside it. It covers:
    - **the look:** type, spacing, colour in light and dark, and the parts
      every page uses: buttons, fields, tables, notices, tabs and empty states;
    - **the structure:** the sidebar grouped by what the user wants to do, as
      the guide's index is, not by command, with every command still one step
      away; setcraft inside the group for curating music, not a group of its
      own; where Jobs, Reports and the guide sit; the home page; and how a
      command's form, its run and its report lead from one to the next;
    - **each kind of page:** a command's form, a run, each report view, the
      report list, setcraft's sets, a set and its library, and the guide;
    - **what stays:** the eigenomar tab icon (shared decision SD5), the routes
      the guide and bookmarks link, and the page's own text in lowercase, by
      the one rule in `styles.css` that does it today, with what selecta read
      from a source, errors and progress keeping their case.

    The developer settled the sidebar's grouping, setcraft's place and the
    lowercase text on 2026-12-09. It becomes the design document `project.yaml` names, which [DOC2](#doc2)
    then counts. The ticket's size is set when it is approved.
  - **The page rebuilt to it,** every kind of page, in both builds alike.
  - **What it keeps:** no new dependency, the page has React alone, so no
    framework and no component library; no font or file from another origin,
    so the browser CSP stays closed; everything by keyboard, at a phone's width
    and in light and dark. A route that moves keeps its old address working.
  - **The guide stays true:** each how-to that names a label, a button or a
    sidebar entry the redesign changes is updated in the same change, as
    `CLAUDE.md`'s conventions require.
- **Done when:** the developer has approved `docs/design.md`, and `project.yaml`
  names it. Every kind of page follows it in `selecta web` and in the browser
  build, read at a phone's width without sideways scrolling, in light and dark,
  and by keyboard alone, with no console error. Every how-to is followed again
  as written in both builds and on selecta.eigenomar.com, with what it says
  matching what the page shows. `npm run build`, `npm test` and `python
  build_browser.py --no-install` pass, and the browser CSP is unchanged.
- **Needs:** nothing. [W16](#w16), [W24](#w24), [W25](#w25), [W34](#w34) and
  setcraft's open tickets add to the page: one done before W26 is rebuilt with it, and
  one done after is built in the new design.

<a id="w30"></a>
### W30 · The tab keeps each command's last five reports, and the ones pinned · m

The developer's idea (2026-12-04): "up to 5 reports per feature should be kept
until the (web) session ends, however, there should be a button that toggles
per report and keeps the report till the session ends regardless of how many
others were generated." In the browser build, every report a run writes stays
in the tab until it closes, held twice, as the page's copy and the worker's,
so a long session grows without bound. In `selecta web` a report is a file
under `out/`, which the server never deletes, so this ticket leaves it alone.

- **Change:** in the browser build.
  - **One report** is the files one run wrote, so `playlist-diff`'s pair is kept
    or dropped together. Reports are counted per command, by the folder under
    the output root they were written to.
  - **The queue:** when a run's report is kept and its command already holds
    five unpinned reports, the oldest unpinned one is dropped, from the page
    and the worker alike, and the run's log names its files. A run that
    writes a file at a path already held replaces that file, as today, and
    drops nothing else for it.
  - **Pinning:** a *Keep* toggle on each report, in the report list and on the
    report's page, by mouse and by keyboard. A pinned report stays until the
    tab closes and does not count towards the five. Unpinning puts it back in
    the queue by its age, and when that drops the oldest at once, the page
    says which before it does.
  - **What a drop leaves alone:** setcraft's session, which keeps its own copy
    of the library it opened, so dropping a `library_` report changes no set.
    A report open on the page when it is dropped says so, with a link to the
    list.
  - **The list:** each report shows its pin, each command how many of its five
    it holds, and the page the size the tab holds, both copies counted.
  - **The numbers:** five unpinned reports per command, and no limit on pinned
    ones, are the developer's first figures, confirmed or changed with the
    first measurement: the tab's memory, from the browser's task manager, and
    the size held, after five runs of each of the reference clone's commands,
    and again with ten reports pinned. When pinned reports can grow the tab past
    what it handles, the page warns at a size that measurement sets.
  - **The queue is a plain module with tests,** and `npm test`'s pattern gains
    its folder.
  - **With [W25](#w25) and [W31](#w31):** a snapshot holds every report the tab
    holds, pinned or not, and a report a snapshot or W31 opens joins its
    command's queue as a run's does.
- **Done when:** in the browser build under `wrangler dev`, six `quality
  --limit 5` runs leave five reports: the first is gone from the list and from
  the worker, and the sixth run's log names it. A pinned report outlives six
  more runs, and unpinning it returns it to the queue, saying what it drops.
  `playlist-diff`'s pair goes together. A set built from a `library_` report's
  library is unchanged after that report is dropped. The measurement above is
  recorded in the result, with the figures it kept or changed. Tests cover
  counting per command, a run's files kept together, a replaced path, and
  pinning and unpinning. Every control works by keyboard, at a phone's width
  without sideways scrolling, in light and dark, with no console error. `npm
  run build`, `npm test` and `python build_browser.py --no-install` pass, and
  the browser CSP is unchanged.
- **Needs:** nothing.

<a id="w31"></a>
### W31 · Open a saved report in its view, and download any report · m

The developer's idea (2026-12-04): a report viewer, where the reports selecta
exports, from any of its commands, such as `duplicates`, can be viewed on the
page, kept as [W30](#w30) keeps them, and downloaded, in "the most efficient
format for downloading the reports". Today a report opens in its view only in
the session whose run wrote it, and in the browser build that ends with the
tab. The only way a report leaves the page is *Open raw*, which shows the file
in a new tab.

- **Change:**
  - **Download,** in both builds: a *Download* button on each report's page
    and on each row of the report list saves the file the command wrote, byte
    for byte, under its own name. A run that wrote several files, such as
    `playlist-diff`, offers each. That is the format: a report is already the
    CSV, JSON or text the views read, written with no dependency, and the file
    *Open report…* reads back. Converting it would make it larger or need a
    library, and the browser has no zip writer.
  - **Open report…,** in the browser build, on the report list: a file picker
    that takes one file or several, and a file dropped on the list. Each is
    placed where its command writes it, `<command>/<name>` under the output
    root. The command comes from the file's name where the name says it, such
    as `quality_*.csv`, `playlist-diff`'s `missing_`, `matched_` and `extra_`,
    and `library_*.json`, and is otherwise chosen from the commands' list. The
    file then joins the tab's reports as a run's would, the worker's copy
    included, so its view opens, a command that reads a report finds it, and
    W30 counts it. A path already held is named first, and replaced only when
    the user confirms. A file no view reads opens raw, as today.
  - **In `selecta web`,** a report is a file under `out/`, which the list
    already shows, so a saved report opens once it is copied there, and the
    page says so where the browser build has *Open report…*. Opening one from
    the page needs [W25](#w25)'s `POST /api/reports/put`, and comes with it.
  - **By keyboard:** every step, and Escape closes the dialog.
- **Done when:** in both builds, each kind of report the harness's quick tier
  writes downloads byte-identical to the file its run wrote. In the browser
  build, the same files opened in a fresh tab each open in the view they had,
  `playlist-diff`'s pair opens as one report, a `library_` report opens in
  setcraft, a file whose name does not say its command asks for it, and a path
  already held is named before it is replaced. Every control works by
  keyboard, at a phone's width without sideways scrolling, in light and dark,
  with no console error. Tests cover telling the command from a file's name.
  `npm run build`, `npm test` and `python build_browser.py --no-install` pass,
  and the browser CSP is unchanged.
- **Needs:** nothing. W30 counts what it opens once W30 is done, and either
  can come first.

<a id="w33"></a>
### W33 · Review an enrichment report on the page, row by row · m

The page's half of the request behind [Phase 5](#phase-5--genre-enrichment-and-tagging)'s
tagging (2026-12-08), as OneTagger's manual tagging screen is to its
auto-tagger: a report from [G12](#g12) is long, and reviewing it in a
spreadsheet is the step most likely to be skipped.

- **Change:** `enrich`'s report opens in a view of its own, one row per track,
  each proposed value beside the file's current one, with its source and how
  sure the match is. A value can be accepted, changed or cleared, row by row or
  for every row a filter shows, such as one source or one match strength. The
  reviewed report downloads through [W31](#w31)'s *Download*, and
  `selecta tag` takes it. The page writes nothing itself, so `selecta web`
  keeps [D7](#open-decisions)'s rule that it writes only snapshots.
- **Done when:** in both builds, a report of the reference clone opens; a value
  accepted, one changed and one cleared come out so in the downloaded report;
  and `selecta tag --dry-run` on it lists exactly those changes. Every control
  works by keyboard, at a phone's width without sideways scrolling, in light
  and dark, with no console error. `npm run build`, `npm test` and `python
  build_browser.py --no-install` pass, and the browser CSP is unchanged.
- **Needs:** [G12](#g12), [G13](#g13), [W31](#w31).

<a id="w34"></a>
### W34 · Sort every report view by any of its columns · m

The developer's request (2026-12-10): "allow sorting by each of the parameters
in the reports". The plain table already does it: `TableView.tsx` sorts on the
server by any column a header names, a click again reversing it, numbers by
value. The three views that read a whole report themselves do not. `quality`'s
view has a menu of seven fixed sorts, with no way to reverse one and none by
track, format, bitrate or rate and depth. The duplicates view sorts its groups
by id, size or spread, but not the tracks inside a group. The playlist diff
view does not sort at all.

- **Change:** each of the three sorts by every column it shows, in the page,
  as the plain table does: a header is a control that sorts by its column, and
  a click again reverses it, with the sorted column and its direction marked.
  Numbers sort by value and text without regard to case, and blank cells come
  last either way, as `web/reports.py`'s `_sort_key` orders them. The view's
  filter and paging keep working on the sorted rows.
  - **Audio quality:** every column header sorts, and the *Sort* menu goes.
    Its seven sorts become columns: *loud* and *quiet* are the loudness column
    either way, and *issues* is the issues column, by how many a track has.
    The track column sorts by artist, then title.
  - **Duplicates:** the groups keep their menu, id, size or spread. Each
    group's track table sorts by its columns, and one choice sorts every
    group's table.
  - **Playlist diff:** every tab's table sorts by its columns, and `#` puts
    the playlist's own order back. [W24](#w24)'s fifth tab sorts too: whichever
    of the two lands second builds it so.
  - **Unchanged:** the plain table and the playlist export view, which is the
    plain table under a bar; a report over `reports.py`'s `MEMORY_LIMIT`,
    which is streamed, paged only; and every report file, since the page sorts
    what it shows and writes nothing.
- **Done when:**
  - in `selecta web` and in the browser build, every column of the three
    views sorts both ways, by mouse and by keyboard alone, on the reference
    clone's reports, the 3,664-row `quality` report among them, with the
    filter and paging still working and no console error.
  - a unit test covers the order: numbers by value, text without regard to
    case, blanks last in both directions.
  - `npm test`, `npm run build` in `frontend/` and `python build_browser.py
    --no-install` pass, the browser CSP is unchanged, and the harness's quick
    tier passes with no baseline changed.
- **Needs:** nothing. [W26](#w26) rebuilds these tables: done before it, W34
  is rebuilt with it, and done after, it is built in the new design.

### The C lane: `convert`

`selecta convert` makes a 320 kbps MP3 of each lossless file in a folder,
into a second folder that mirrors the first. It is a writer, so it is a
command of its own, but it writes no library data and never opens a source
file for writing: *nothing in selecta modifies an audio file* stays true. That
is why it needs neither the harness ([H5](#h5)) nor a backup, which guard
the writers that change `master.db`. Only lossless sources are read. A lossy
file converted again is the transcode `quality` exists to catch, so MP3, AAC,
OGG and Opus inputs are never offered.

<a id="c4"></a>
### C4 · `selecta convert`: FLAC to 320 kbps MP3 · m

- **Change:** a new feature, `features/convert/`, registered in `cli.FEATURES`:
  `selecta convert <directory> <destination>`. It takes the `.flac` files
  from `core.track.iter_audio_files`, the one directory walk, and counts
  every other file without reading it. Each FLAC is
  encoded by native ffmpeg, run through `core.tools`, with
  `-c:a libmp3lame -b:a 320k`, its tags written as ID3v2.3, which every
  Rekordbox version reads (`-map_metadata 0 -id3v2_version 3`), and its
  embedded cover, if any, kept as the front cover. MP3 stops at 48 kHz, so
  88.2 and 176.4 kHz become 44.1 kHz, and 96 and 192 kHz become 48 kHz.
  - **Where it writes:** `destination/<the file's path under directory>.mp3`,
    creating the folders. It refuses a `destination` inside `directory`, or
    the other way round, so the library never fills up with MP3s and a run
    never reads its own output.
  - **What it never does:** overwrite. An MP3 already at the path is skipped,
    so a second run converts only what is new. It writes to a temporary
    name beside the target and renames it only once ffmpeg succeeds, so a
    cancelled or crashed run leaves no half-written MP3 to be skipped next
    time.
  - **Before it starts:** it checks once that the ffmpeg it found has the
    `libmp3lame` encoder, and if not, exits saying so and how to get one,
    before writing anything.
  - **Its report:** `out/convert/convert_<folder>.csv` through
    `resolve_output`, one row per FLAC: source, output, `converted`,
    `skipped: exists` or `failed:` with ffmpeg's last line, the sample rate
    in and out, and the time taken. The summary counts each. Any failure
    exits 1, as `catalog`'s failed audit does (D3).
  - **`--jobs`,** as `quality` has it, runs that many ffmpegs at once, and
    cancelling kills those in flight, as `quality`'s are.
  - **Front ends:** `selecta web` offers it from the parser, as it does every
    command. `web/schema.py` gives `destination` a folder hint in
    `PATH_HINTS`. The browser build leaves it out: its ffmpeg is built
    without an encoder, and a tab cannot write a folder, so it stays out of
    `selecta.browser`'s `ONLINE_COMMANDS`, and no feature checks where it
    runs.
  - **Documents:** the README's command table gets `convert` and its
    output, and `CLAUDE.md` its layout row and a `convert` section with the
    measured baseline, as the other features have.
- **Done when:** a measured run on the reference clone's FLAC files, with the
  count stated, writes one MP3 for each at its mirrored path, and a name with
  Cyrillic or Korean letters converts like any other. ffprobe reads each as
  MP3, constant 320 kbps, at 44.1 or 48 kHz. `core.tags`'s readers find the same
  title, artist, album, track number, date and genre from the MP3 as from
  its FLAC, wherever the FLAC has them, and a FLAC with a cover gives an MP3
  with one. `selecta quality` on `destination` flags no `transcode?` on any
  of them. A second run converts nothing and reports every file skipped. A
  run cancelled in `selecta web` part-way leaves no MP3 that ffmpeg did not
  finish. A hash of every file under `directory` is the same before and
  after. A `destination` inside `directory` and an ffmpeg without
  `libmp3lame` each exit with their message and write nothing. The browser
  build doesn't list `convert`. `selecta --help` works with no extras
  installed, and the README and `CLAUDE.md` say what it does.
- **Needs:** nothing.

<a id="c5"></a>
### C5 · `convert` reads WAV, AIFF and ALAC · s

- **Change:** the rest of the lossless formats `AUDIO_EXTS` holds, `.wav`,
  `.aiff`/`.aif` and ALAC in `.m4a`, go through C4's encoder. An `.m4a` is
  converted only when ffprobe says its codec is ALAC, since AAC shares the
  extension, and an AAC is counted as lossy and left alone. AIFF's and
  ALAC's tags are kept as FLAC's are. A WAV usually has none, so its MP3
  gets a title from the filename only when the WAV has no title of its own,
  and the report says which files it did that for.
- **Done when:** a measured run on the reference clone's WAV, AIFF and M4A
  files meets C4's checks for each format it converts, and its report counts
  each AAC as skipped, lossy.
- **Needs:** [C4](#c4).

### The SET lane: setcraft

Setcraft composes, checks and documents DJ sets. It imports a library, builds
any number of sets from it, shows how each one flows, and exports them. It
supports decisions and never makes them: it does not mix, analyse audio, or
change a file or a tag. It is a part of the page, at `#/sets`, in `selecta web`
and on selecta.eigenomar.com alike, and its logic is TypeScript in
`frontend/src/setcraft/` ([D5](#open-decisions)). It is the first part of the
page that is not a view of a command's report. Python reads only the libraries
the page cannot: `master.db`, `export.pdb` and a folder's tags, through a
command of their own ([SET4](#set4)), whose report setcraft opens.

What every ticket in the lane keeps:

- **Nothing outlives the tab unless it is exported.** A session is saved to
  the tab's sessionStorage, so a reload or a crash keeps it and closing the tab
  ends it ([D6](#open-decisions)). What must last is exported in setcraft's own
  format and imported again. Setcraft uses neither localStorage nor the state
  root.
- **The library is read-only, and its text stays as written.** Titles, artists
  and keys are shown and exported with their own spelling and capitalisation.
  What the user adds, a playing BPM or length, a key for an untagged track, a
  note, belongs to the set, never the library, and shows as the user's.
- **Warnings advise.** Every check can be tuned or switched off, every warning
  can be dismissed on its own, and none stops an edit.
- **The browser CSP stays closed.** Libraries, artwork and exports stay in the
  tab, and no origin is added.
- **No new dependency.** The page has React alone. Drag and drop, the timeline
  and XML parsing use what the browser has, and everything that can be dragged
  can also be moved by keyboard.
- **Logic stays apart from the page.** Key parsing, compatibility, length
  estimates, warnings, suggestions, and every format's reader and writer are
  plain modules with tests ([SET1](#set1)).

**Order.** The first version is SET1–SET6 and SET12: a library from a
Rekordbox XML, `master.db`, `export.pdb` or a folder, a sequenced set that
survives in a file, and a playlist Rekordbox imports. The rest follow in any
order their needs allow.

**Hidden until the first version** (decided 2026-11-29). Every push to `main`
deploys, so each ticket ships as it is done, but the sidebar has no entry for
setcraft until the first version is complete: the area is reached by typing
`#/sets`. The last of SET1–SET6 and SET12 to be done adds the entry, and its
*done when* includes it. SET12 added it on 2026-11-30.

**Later, and not tickets:** generating a set automatically, optimising its
order, harmonic strategies beyond the eight named moves (SET14 added four to
Camelot's conventional ones, off by default, on 2026-12-13), objectives to
optimise for, comparing a set's versions, and analysis of a set's musical
progression beyond key and BPM. Uploading recordings or linking them, folders
and archives of sets, and public share links are not planned at all.

<a id="set1"></a>
### SET1 · The setcraft area, its model and a set's properties · *done*

- **Change:** a `#/sets` route in both builds, with no sidebar entry until the
  first version is complete (see *Hidden until the first version* above). The
  model, `frontend/src/setcraft/model.ts`, is plain data. A session holds one
  library and any number of sets. A set holds its properties, its pool, its
  slots (each with candidate tracks, at most one of them chosen, and a note),
  its phases, its versions, its dismissed warnings and its settings. A set
  refers to a track by its library id and keeps a copy of the track's metadata
  from when it was added, so it still reads the same against another library.
  A set can be created with no tracks and no properties, renamed, duplicated and
  deleted. Every property is optional: a name (the time it was created, when
  none is given), a target length, styles and genres (several free-text entries
  each), the medium of play (club, event, radio show, stream or free text),
  artwork (an image the user picks, held as a data URL), the performance date
  and time, the recording status (not planned, planned, recorded) and date, a
  description, the creative intention, and notes.
  - **Tests:** an `npm test` script in `frontend/` runs `node --test` over
    `src/setcraft/**/*.test.ts`. Node 24 strips the types itself, so this adds
    no dependency. `tsconfig.json` gains `allowImportingTsExtensions` and
    `erasableSyntaxOnly`, so the modules import each other the way Node needs.
    The page uses no syntax that option refuses.
  - **Documents:** `CLAUDE.md` gets a setcraft section, saying that it is a
    part of the page with logic of its own and not a view of a report, with
    the lane's rules, and its layout gets `frontend/src/setcraft/`.
- **Done when:** in `selecta web` and on selecta.eigenomar.com, `#/sets` opens
  the area while the sidebar has no entry for it, two sets exist side by side,
  and every property can be set and cleared. A set with no
  name shows the time it was created, a duplicate changes without changing its
  source, and the artwork shows on its set. `npm test` and `npm run build` pass,
  and the browser CSP is unchanged.
- **Needs:** nothing. [D5](#open-decisions) is decided.
- **Result:** `frontend/src/setcraft/`: `model.ts`, `duration.ts` for the
  target length (h:mm, h:mm:ss, or minutes), `artwork.ts`, `store.ts` and the
  pages, at `#/sets` with no sidebar entry. `npm test` runs 14 tests. Two
  findings. The browser CSP's `img-src 'self'` blocks artwork held as a data
  URL in an `<img>`, so it is decoded with `createImageBitmap` and drawn on a
  canvas, and the CSP is unchanged. And the page did use syntax
  `erasableSyntaxOnly` refuses: `ApiError` and the worker's `CallError` had
  constructor parameter properties, now declared fields. Checked with Chrome in
  `selecta web` and in the browser build under `wrangler dev`, which serves the
  deployed headers: every point above holds, with no CSP violation or console
  error, in light and dark and at a phone's width ([log](#log)).

<a id="set2"></a>
### SET2 · A library from a Rekordbox XML · *done*

- **Change:** a Rekordbox collection XML (*File › Export Collection in xml
  format*) becomes the session's library, read in the page with `DOMParser`.
  Each `TRACK` in `COLLECTION` gives its id (`TrackID`), artist, title, BPM
  (`AverageBpm`), key (`Tonality`), length (`TotalTime`), and the file's path,
  decoded from `Location`'s `file://localhost/` URL. `keys.ts` reads Camelot
  (`8A`), Open Key (`1m`) and musical names (`Am`, `A minor`, `Dbm`, `C#m`)
  into one form for the checks, and the original text is what shows. A track
  with no artist, title, BPM, key or length, or with a key nothing reads, is
  flagged with the reason. The library view searches, sorts and filters on
  every field and on the flags. Loading a library again replaces the old one
  and keeps every set: tracks are matched again by id, then by path, and a
  track the new library lacks stays in its set, shown from its copy and
  flagged.
- **Done when:** the developer's collection XML loads, and the page states how
  many tracks it read and how many it flagged, by reason. The track count
  equals the number of `TRACK` elements in its `COLLECTION`. `keys.ts`'s tests
  read every key in all three notations, and refuse a key that is none of them.
  Titles and artists show exactly as the XML writes them, accents and
  capitalisation included. After loading the library again without one of a
  set's tracks, the set still shows that track, flagged.
- **Needs:** [SET1](#set1).
- **Result:** `frontend/src/setcraft/`: `keys.ts`, `rekordboxXml.ts`,
  `library.ts` and `LibraryPage.tsx`, at `#/sets/library`, with the library's
  summary and a file picker on `#/sets`. `npm test` runs 34 tests, 20 of them
  new. The developer's collection XML, 3,795 `TRACK`s in its `COLLECTION`,
  loads in about 0.3 s and reads as 3,795 tracks, 15 flagged: 5 with no artist
  and 10 with no BPM. Every key reads, all in musical names. The 8 tracks the
  frozen `master.db` has beyond it (3,803) are Spotify streaming entries, whose
  `FolderPath` is a `spotify:track:` URI and whose title and artist the
  database holds encrypted; Rekordbox leaves them out of the XML, and the other
  3,795 match one for one on title, BPM and length. Three findings. Rekordbox
  leaves `#` and `+` unescaped in a `Location` (10 paths hold a `#`), so the path
  is decoded by hand, since a URL parser cuts it at the `#`. Node has no
  `DOMParser`, so the page parses and the walk over the elements is a plain
  function the tests drive with objects. And the *done when* needs a set holding
  a track before [SET6](#set6), so selected library tracks can be added to a
  set's pool, and removed from it; SET6 still places them in the set's order.
  Checked with Chrome in `selecta web` and in the browser build under `wrangler
  dev`, which serves the deployed headers: the counts above, by reason, 23
  titles with accents or capitals shown as written, the key, flag, BPM and sort
  controls against counts taken from the XML (8A: 375), and a set whose track
  the library loaded again without it still shows it, flagged, and unflags it
  when the full library is loaded once more. No CSP violation or console error,
  in light and dark and at a phone's width ([log](#log)).

<a id="set3"></a>
### SET3 · `rekordbox`'s track readers move to `core` · *done*

- **Change:** [SET4](#set4) needs the readers `rekordbox` has, and a feature
  cannot import a sibling. `features/rekordbox/reader.py`'s source resolution,
  the four tiers that turn a `master.db`, a USB's `export.pdb` or tags into
  `Track`s, moves to `core`, beside `rekordbox_db.py`, and `rekordbox` imports
  it from there. Nothing it reads changes. The library manager
  ([Phase 4](#phase-4--library-manager-with-rbxport-as-the-oracle)) needs the
  same move.
- **Done when:** the harness's quick tier and its slow tier's `rekordbox`
  check pass after the move, unchanged. They cover `rekordbox --export-csv`
  and `--duplicates-by-name` on the frozen `master.db` (3,795 tracks since
  [F10](#f10), 4 groups by name) and on the reference clone's own `export.pdb`
  (3,664 tracks, 137 groups by name), and the fingerprint duplicate report on the frozen
  `master.db` (16 groups). `selecta --help` works with no extras installed.
  `CLAUDE.md`'s `core` and `rekordbox` sections say where the readers are.
- **Needs:** nothing. [F10](#f10), which moved the `master.db` counts above,
  is done.
- **Result:** `features/rekordbox/reader.py` is `core/rekordbox_tracks.py`,
  moved with its history, and `rekordbox` imports `load_tracks` and
  `resolve_db_path` from there and `Track` from `core.track`. What it reads is
  unchanged. Its prints became a `log` callable, as `core` reports progress, and
  `rekordbox` passes `print`, so the command's output is too. The quick tier
  passes 10 of 10 and the slow tier's fingerprint report 1 of 1, every count
  and hash unchanged: 3,795 tracks and 4 groups by name on the frozen
  `master.db`, 3,664 and 137 on the clone's `export.pdb`, and 16 groups by
  fingerprint. In a fresh environment with no extras, `selecta --help` and
  `selecta rekordbox --help` work, and the USB's `export.pdb` still loads its
  3,664 tracks ([log](#log)).

<a id="set4"></a>
### SET4 · `selecta library`: a library from `master.db`, `export.pdb` or a folder · *done*

- **Change:** a new read-only feature, `features/library/`, registered in
  `cli.FEATURES`: `selecta library [source]`. The source is a `master.db`, an
  `export.pdb`, a USB or a folder, and with none it is the local `master.db`.
  It reads through [SET3](#set3)'s readers. A folder is read from its tags
  through `core.tags`, with a variant of `tracks_from_files` that keeps a file
  whose length it cannot read and leaves the length blank, since a library
  must list every file. It writes `out/library/library_<name>.json`: its
  format's name and version, the source, and one entry per track with
  `Track`'s fields. In the browser build it is online, with a picked
  `master.db` or folder. Setcraft opens a library from the `library_*.json`
  reports the page's API lists, or from a file picked from disk, so a library
  made by the CLI opens too. Its tracks go through SET2's key reading and
  flags. A `master.db` read alone leaves many artists blank (CLAUDE.md,
  `rekordbox`), and those are flagged like any missing field.
- **Done when:** runs on the local library, on the reference USB and on a
  folder of the reference clone each state their track count and write a
  library that setcraft opens. Its counts equal `rekordbox --export-csv`'s on
  the same source. Paths are absolute on the machine natively and under
  `/music/<folder>` in a tab, and the two runs give the same library once
  paths are mapped. `selecta --help` works with no extras installed. The
  README's command table and `CLAUDE.md` describe the command, with its
  measured baseline.
- **Needs:** [SET3](#set3), and [SET2](#set2) for setcraft to open its file.
- **Result:** `features/library/`, through `core/rekordbox_tracks.py`'s new
  `load_master_db` and `load_export_pdb`, its first and third tiers alone, so
  a source never quietly becomes another library, and `core.tags`'
  `library_tracks_from_files`. `SOURCE` takes a folder or a USB in the forms,
  and a file on the command line; `--db-path` takes a `master.db` or an
  `export.pdb`, which a tab picks. Setcraft's loader lists the
  `library_*.json` reports and opens one, or a file picked from disk
  (`selectaLibrary.ts`). Measured natively: the local `master.db` 3,795
  tracks, the reference USB 3,664 and its `Contents` folder 3,664, each equal
  to `rekordbox --export-csv`'s count on the same `master.db` or `export.pdb`,
  and to its rows except that the USB's 15 tracks read from tags with no
  artist are blank, not "Unknown". Picked in the browser build, the same three
  give reports byte-identical to native once paths are mapped. Every key reads,
  and the `master.db` library flags 5 tracks without an artist and 10 without
  a BPM, as SET2's XML does. Two findings. Tracks read from tags beside
  `export.pdb`'s rows had sequential ids that repeat the rows' (64 ids on the
  reference USB are used twice), so the library names such a track by its path,
  and `rekordbox` keeps its ids, which its reports and the harness hash. And
  `master.db`'s ids are the collection XML's `TrackID`s, all 3,795, so a set
  built from the XML finds its tracks in a `master.db` library by id. The
  harness's quick and slow tiers pass unchanged, `selecta --help` works with
  no extras installed, and 62 tests pass in `npm test`. Done on 2026-11-30 in
  `4665c50` ([log](#log)).

<a id="set5"></a>
### SET5 · Setcraft's own format, and the tab's autosave · *done*

- **Change:** a set exported as `<name>.setcraft.json` keeps everything that
  can be edited: its properties and artwork (as base64), each track's
  reference and copy of its metadata, the pool, slots, candidates and chosen
  tracks, phases, playing BPMs and lengths, overlaps, notes, dismissed
  warnings, settings, versions, and notes made after the performance. The file
  names its format and version. A later ticket that adds a field adds it as an
  optional field, so the format stays at version 1 until a change cannot be
  optional. An older version is upgraded on import, and a newer one is refused
  with a message saying so. Exporting several sets at once writes one file
  holding them all. An import matches tracks against the library by id, then
  by path, then by artist, title and length, and lists the tracks it could not
  match ([SET13](#set13) resolves them). The session is also saved in this
  format to sessionStorage after each change, at most once a second, and
  restored on load. When it does not fit, about 5 MB, the autosave leaves the
  artwork out first and the page says so.
- **Done when:** a set that uses every field exports, imports into a fresh tab
  against the same library, and exports again byte-identical. A reload in the
  middle of an edit keeps every set, and closing the tab and opening the site
  again starts empty. A file with a newer format version is refused with its
  message. Tests cover the round trip, the upgrade and the matching order.
- **Needs:** [SET1](#set1). [D6](#open-decisions) is decided.
- **Result:** `frontend/src/setcraft/`: `setcraftFile.ts` (the format, its
  upgrades and the import), `autosave.ts` with `store.ts` (the tab's save),
  `download.ts`, `SaveNotice.tsx`, and `library.ts`'s matching made one
  `matchRefs`, with artist, title and length as an import's third step (case
  and spacing ignored, lengths within a second). A set is written as the model
  holds it, so a field a later ticket adds is kept unnamed. The autosave keeps
  the library too, so a reload keeps it, and when the session is too large it
  leaves out the artwork, then the library, and the page says which. Two
  choices the ticket left open: "several sets at once" is *export all*, one
  `<n> sets.setcraft.json`, beside each set's own export, and a track that
  matches more than one library track by artist, title and length is listed,
  not guessed. `npm test` runs 47 tests, 13 of them new: the round trip with a
  set that fills every field the model has (slots, candidates, phases,
  versions and settings included, which no page edits yet), the upgrade, the
  refusals, the matching order and the autosave's fallbacks. Checked with
  Chrome in `selecta web` and in the browser build under `wrangler dev`: a set
  with every property the page has and three tracks exports, imports into a
  fresh tab against the collection XML (3 of 3 by id) and exports again
  byte-identical (12,277 bytes); a reload right after an edit keeps everything;
  a new tab starts empty; a version 2 file is refused; an import against a
  library lacking one track lists it; and a 6.75 MB artwork makes the save
  leave it out, which the page says. No console error, and the CSP is unchanged
  ([log](#log)).

<a id="set6"></a>
### SET6 · The sequence and the pool · *done*

- **Change:** a set's order of tracks, and its pool of tracks not yet placed.
  Tracks are added from the library one at a time or as a selection, to the
  end, at a position or to the pool. They are removed, and reordered by drag
  and drop and by keyboard (up, down, to a position). Tracks move from the pool
  into the order the same ways. Each track in a set can have a note, a playing
  BPM and a playing length, all optional, shown beside its own values, which
  never change. A track can appear more than once, and each repeat is
  flagged. Without slots ([SET7](#set7)), each track is a slot of its own:
  this is the free-form way to build a set.
- **Done when:** in both builds, a set of 30 tracks can be built, reordered by
  mouse and by keyboard alone, and filled from its pool. The library's values
  show beside the set's, and a repeated track is flagged. Tests cover inserting
  and reordering.
- **Needs:** [SET2](#set2).
- **Result:** `frontend/src/setcraft/sequence.ts` (the operations, with
  `addToPool` and `removeFromPool` moved there from `library.ts`) and
  `Sequence.tsx` (the order and the pool on the set's page, above its
  properties). The order is the set's slots, each a slot of its own with its
  one track chosen, so SET7's slots extend the same list. A track's note,
  playing BPM and playing length are optional fields on its `TrackRef`, so
  SET5's format stays at version 1, and a playing length is typed as m:ss, a
  new `parseTrackLength`. The library's selection goes to the end of the
  order, to a position or to the pool, in the order it was selected. `npm
  test` runs 55 tests, 8 of them new. Checked with Chrome in `selecta web` and
  in the browser build under `wrangler dev`: a 30-track set built from the
  collection XML and filled from its pool, reordered by dragging and by
  keyboard alone (↑, Home, End, ↓ and a typed position, the focus following
  the track), the track's own BPM and length shown beside the playing ones,
  and a repeat flagged "repeat of #5" and only it, all kept through a reload
  and in the export. No console error, and the CSP is unchanged ([log](#log)).

<a id="set7"></a>
### SET7 · Slots and candidates · m · *done*

- **Change:** building by slots, the default for a set with a target length.
  Slots come from the target length divided by an average playing length, or
  from a count the user gives. They can be added at the end, inserted, removed
  and reordered, and a slot can stay empty. A slot holds a note saying its
  purpose, and any number of candidate tracks, one of which can be chosen. A
  slot with candidates and none chosen is incomplete. Switching a set to
  free-form keeps its chosen tracks and, after asking, drops the slots with
  none.
- **Done when:** a 2-hour target at a 4-minute average gives 30 slots. Slots
  can be filled, emptied, given candidates and have one chosen, by mouse and
  by keyboard alone, and the empty and incomplete slots are counted. Tests
  cover generating slots and switching modes.
- **Needs:** [SET6](#set6).
- **Result:** `slots.ts`, and the order in `Sequence.tsx` built either way,
  with *Build by* and *Make slots* above it. Choices the ticket left open:
  the way a set is built is kept in its settings, and a set that has not
  chosen is built by slots when it has a target length; the count is the
  target over the average, rounded to the nearest whole and at least one,
  and making slots only adds empty ones at the end; the average, 4:00 by
  default, is the set's own setting, for SET8 to use; candidates are added
  unchosen, since setcraft supports a choice and does not make it, so a
  slot given candidates is incomplete until one is chosen; and nothing
  placed is lost: removing or emptying a slot sends its tracks to the pool,
  and free-form sends the unchosen candidates there too. Candidates come
  from the library's selection bar (*a slot's candidates*), a pool row's
  typed slot, a pool track dropped on a slot, and SET14's suggestions (*+
  candidate*), and are chosen by radios under the slot's row. Built by
  slots, SET14's *swap in* keeps the replaced track as a candidate. An
  unchosen candidate is badged "a candidate", and one the library lacks is
  listed to resolve. 189 tests in `npm test`, 14 of them new. Checked with
  Chrome through `playwright-core` in both builds on the developer's XML,
  the order's counts equal to `slotCounts` in Node after every step
  ([log](#log)).

<a id="set8"></a>
### SET8 · The set's estimated length · s

- **Change:** a set's length is the sum of each chosen track's playing length,
  minus each transition's overlap. A track's playing length is the one the
  user set or, failing that, its own length scaled by its BPM over its playing
  BPM. Overlaps are counted in bars, a set-wide default of 16 with an override
  per transition, and turned into seconds at the outgoing track's playing BPM.
  Where that track has no BPM, the set's overlap in seconds is used instead,
  30 s by default. An empty or incomplete slot counts as the set's average
  playing length. The estimate shows beside the target with the difference,
  and a set over or under its target is flagged. A track whose playing length
  is under a threshold, 1:30 by default, is flagged as short.
- **Done when:** tests check the estimate on worked examples: a playing BPM
  without a playing length, a per-transition overlap, an empty slot, an
  outgoing track with no BPM, and a short track. The page shows the same
  figures as the tests for a fixture set.
- **Needs:** [SET7](#set7).

<a id="set9"></a>
### SET9 · Transition checks and warnings · m · *done*

- **Change:** each pair of neighbouring chosen tracks is checked, and an empty
  slot between two tracks means they are not a pair.
  - **Key:** Camelot's conventional moves, the same key, one step around the
    wheel and the relative major or minor, are compatible by default, and the
    set's settings switch each move on or off. With key lock off for the set
    (it is on by default), a playing BPM moves the key by 12·log2(playing ÷
    own) semitones, rounded, before the check.
  - **BPM:** two playing BPMs are compatible within a threshold, 10% by
    default, at 1:1, 1:2, 2:1, 3:4 or 4:3, and each ratio can be switched off.
  - **Warnings:** these, SET2's metadata flags, SET6's repeats, SET8's lengths
    and the tracks an import could not match go in one list per set and
    follow every edit. Each can be acknowledged or dismissed on its own, and
    the set keeps that for that warning and those tracks: when the pair
    changes, the warning is new. Each check can be switched off.
- **Done when:** tests cover every move in all three key notations, key lock on
  and off, each ratio at the edges of its threshold, and a pair broken by an
  empty slot. In both builds, a dismissed warning stays dismissed through an
  export and an import, and an edit that removes its cause removes it.
- **Needs:** [SET6](#set6).
- **Result:** `transitions.ts`, the rules alone, which SET14 and SET20 are to
  call; `warnings.ts` and `warningIds.ts`, the set's one list; and a
  *Warnings* section under the pool (`Warnings.tsx`), with the checks under
  it, kept in the set's `settings.checks`. A failing pair also flags the
  row it leads into. A warning's id names its kind and its tracks, never
  their positions, so a pair moved elsewhere keeps its state and another
  pair's warning is new. Dismissed ids stay in `dismissedWarnings`, and
  acknowledged ones go in a new optional `acknowledgedWarnings`, so SET5's
  format stays at version 1. Both outlive their cause, and follow a track
  that an import or a library relinks under another id. The list is about
  the order; the pool keeps its flags in its rows. A failing BPM warning
  gives the plain change, +14.8%, not the closest ratio's, which reads
  oddly. SET8's lengths join the list when SET8 is built. `npm test` runs
  153 tests, 25 of them new. Checked with Chrome through `playwright-core`,
  in `selecta web` and in the browser build under `wrangler dev`, on a
  4-track set from the developer's XML (3,795 tracks): a key warning (9A →
  3A) and a BPM warning (+11.4%), each on its pair and its row; the first
  dismissed and the second marked seen, both kept through a reload, an
  export and an import into a fresh tab; a playing BPM that mixes removing
  the BPM warning, a track moved to the pool removing its dismissed
  warning, and the pair that left getting a new one; the key check switched
  off and on; a phone's width in light and dark without sideways scrolling.
  No console error, and the CSP is unchanged ([log](#log)).

<a id="set10"></a>
### SET10 · The set's views: list, table and overview · m

- **Change:** three views of the same set. The **list** shows each chosen
  track as artist and title and nothing else. The **table** shows the columns
  the user chooses, the library's BPM and length beside the playing ones, and
  each row's warnings, and the set keeps the choice. The **overview** shows the
  artwork, target length, estimate and difference, the number of tracks and of
  different tracks, slots in all, filled and empty, candidates, the pool's
  size and the warnings.
- **Done when:** in both builds, the three views show the same set, the list
  and the overview fit a phone's width without scrolling sideways, and tests
  check the overview's counts against a fixture set.
- **Needs:** [SET8](#set8), [SET9](#set9).

<a id="set11"></a>
### SET11 · The timeline and phases · m

- **Change:** an SVG timeline the page draws itself. Each chosen track is a
  block as long as its playing length, overlapping its neighbours by the
  transition's overlap. An empty slot is a gap as long as the average playing
  length. BPM is drawn as a line and key as a band coloured by its place on the
  Camelot wheel. Phases are named ranges of slots that the user makes, names
  and resizes. Introduction, build-up, peak, transition and closing are offered
  as names, and nothing is imposed. A phase's ends are slots, so it moves with
  them when slots move.
- **Done when:** the timeline's end agrees with SET8's estimate on a fixture
  set. Phases can be added, renamed, resized and removed by keyboard alone, and
  the timeline reads in light and dark themes.
- **Needs:** [SET8](#set8).

<a id="set12"></a>
### SET12 · Export: plain text, `.m3u8` and HTML · m · *done*

- **Change:** three exports of the set's chosen tracks, in its order, with the
  library's text as written. None writes to the library. Empty slots are left
  out, unless the user asks for placeholders in the text or HTML export.
  - **Plain text:** one line per track, *Artist - Title* or *Title - Artist*,
    numbered or not, copied or downloaded. It uses [W17](#w17)'s formatter,
    moved to where both can use it.
  - **`.m3u8`:** UTF-8 and `#EXTM3U`, then for each track
    `#EXTINF:<seconds>,<artist> - <title>` and the file's absolute path.
    Where a path is a tab's, `/music/<folder>/…`, the export asks where that
    folder is on the machine and writes that instead.
  - **HTML:** one self-contained document holding a table of the columns the
    user chooses, and optionally the properties, artwork, notes and
    statistics, copied as HTML or downloaded.
- **Done when:** checked by hand in Rekordbox, the `.m3u8` of a 20-track set
  built from the developer's XML imports as a playlist in the right order and
  adds no track to the collection. One made from a folder in a tab, after
  saying where the folder is, does the same. Tests check the text export in
  both orders, numbered and not, with accents and with a title that holds a
  spaced hyphen. The HTML opens offline and shows the artwork. The browser CSP
  is unchanged.
- **Needs:** [SET6](#set6). After [W17](#w17).
- **Result:** `setExports.ts`, with its tests, and an *Export* section under a
  set's order (`SetExport.tsx`), whose choices are kept in the set's
  `settings.export`. W17's formatter moved to `frontend/src/trackList.ts`, and
  `npm test` now runs every `src/**/*.test.ts`: 82 tests. A placeholder is
  `(empty slot)` and the slot's note. The `.m3u8` is LF with no BOM, `-1` for
  an unknown length, and downloads nothing until every tab folder is given. The
  HTML loads nothing, takes the artwork only as a base64 PNG, JPEG, WebP or GIF,
  and is not previewed in the page, whose CSP refuses a `data:` image. Checked
  with headless Edge in `selecta web` and in the browser build under `wrangler
  dev`, on a 20-track set from the developer's XML (3,795 tracks): each export
  copied and downloaded as shown, the folder question, the choices through a
  reload, the HTML offline with its artwork, a phone's width, and no console
  error or CSP violation. The developer imported both `.m3u8`s into Rekordbox,
  the XML's and one from a folder in a tab: each became a playlist in the
  set's order and added no track. The sidebar's **Sets** came with it, which
  completed the first version. `_headers` didn't change.

<a id="set13"></a>
### SET13 · Import sets from text, `.m3u8` and Rekordbox playlists · m · *done*

- **Change:** an existing set imported, however it was made, with its order
  kept. **Text:** one line per track; leading numbers and timestamps are
  ignored, the user says which side holds the artist, and lines are matched by
  artist and title, ignoring case and spacing. **`.m3u8`:** matched by path,
  then by its `#EXTINF` line. **Rekordbox XML:** the playlists under
  `PLAYLISTS` in the XML SET2 loaded, each imported as a set, matched by
  `TrackID`. **Rekordbox's playlist `.txt`:** the file Rekordbox writes when
  a playlist is exported to a file, told from plain text by its header row.
  It is UTF-16 with a byte-order mark and CRLF lines, or UTF-8, and
  tab-separated, with the columns Rekordbox's browser was showing, such as
  `#`, `Artwork`, `Track Title`, `Artist`, `Genre`, `BPM`, `Time`, `Key` and
  `Comments`, so each column is found by its name, and one it does not know is
  ignored. A `Location` column is matched by path first; without one, a row is
  matched by artist, title and length (`Time`, m:ss), with BPM and key only
  settling a near-tie. The set keeps the file's order and takes its name. Lines
  that match no track, or more than one, are listed. The user
  picks the library track or keeps the line as a placeholder, which is
  flagged, and a placeholder from a Rekordbox `.txt` keeps the row's own
  title, artist, BPM, key and length. SET5's imports use the same list.
- **Done when:** fixture sets in each format import with their order kept, and
  their unmatched and ambiguous lines can be resolved by hand. A set exported
  by SET12 as text and as `.m3u8` imports back to the same tracks. The
  developer's 15-track Rekordbox `.txt` export imports in its order against
  the collection XML. Tests cover the text parser, the Rekordbox `.txt`
  reader, with a UTF-16 file and one whose columns are in another order, and
  each matching step.
- **Needs:** [SET2](#set2), [SET6](#set6).
- **Result:** `importFormats.ts` (decoding, telling the five formats apart,
  and the text, `.m3u8` and Rekordbox `.txt` readers), `rekordboxXml.ts`'s
  `readPlaylists`, `importMatch.ts` (one matcher for every format, the set
  from a file, and the list's resolving) and `ImportSets.tsx`, whose one
  *Import…* replaced SET5's. Choices the ticket left open: an XML's
  playlists are imported from the XML picked again, its `TrackID`s resolved
  through its own `COLLECTION`, so a playlist matches any library; a
  `TrackID` is looked up only in an XML or `master.db` library; the path's
  tail comes between the path and the metadata, for a tab's `/music/`
  library; and the list is worked out from the set, so it is on the set's
  page too, through a reload and against a library loaded later. A kept
  placeholder is remembered in the set's settings. SET12's `(empty slot)`
  lines are counted and left out, since a set without slots has nowhere to
  keep one. `npm test` runs 109 tests, 18 of them new. On real files: the
  developer's seven Rekordbox `.txt` exports, the 15-track one among 146 rows,
  import against the collection XML (3,795 tracks) every row by artist,
  title and length, each set equal in order to the XML's own playlist of that
  name; the XML's 192 playlists, 49,814 entries, import every entry by
  `TrackID` against the XML, and against the developer's music folder read
  by `selecta library` (3,822 tracks) 49,710 by path and 104 matching
  nothing, entries of 8 tracks in a folder that was not read. Checked with
  headless Chrome in `selecta web` and in the browser build under `wrangler
  dev`, identical in both: the 15-track `.txt` and the XML's playlist of
  that name give the same 15 tracks in order; a tracklist with timestamps gives 2 matched, 2
  ambiguous (two releases of different lengths, and two files alike in
  everything) and 1 unmatched, resolved by a candidate, kept as a
  placeholder that the set flags, and found by a search; a setcraft file's
  track that SET5's matching misses is offered by the list and resolved;
  that set's text and `.m3u8` exports import back to its 15 tracks;
  and an `.m3u8` of 10 of the reference USB's `Contents` tracks imports by
  path natively and by the path's tail against the same folder read in the
  tab. A phone's width without sideways scrolling, in light and dark, and no
  console error. `_headers` didn't change.

<a id="set14"></a>
### SET14 · Suggestions by key and BPM · m · *done*

- **Change:** for a position or a slot, the library's tracks ranked by how well
  they fit the chosen tracks before and after it, under SET9's rules and the
  set's settings: by harmonic move first, then by BPM distance, so the same
  set always gives the same ranking. Suggestions are offered for an empty
  slot, as alternatives to either track of a flagged transition, and from the
  pool alone when the user asks. Tracks already in the set are marked. Each
  suggestion says why, such as `8A → 9A, +2.1%`. Key and BPM are the only
  grounds.
  - **The moves by name** (added 2026-12-13, the developer's request, from
    a harmonic-mixing chart): every move is named as DJs name it, in the
    suggestions, the *Mixes with* filter and the warnings: *perfect mix*,
    *-1 mix*, *+1 mix* and *scale change* for SET9's moves, such as
    `8A → 9A (+1 mix), +2.1%`. Four more moves join SET9's rules as checks a
    set can switch on, off by default so nothing changes until it does:
    *energy boost* (1A → 3A), *diagonal mix* (1A → 12B, 1B → 2A), *jaw's
    mix* (1A → 8A) and *mood shifter* (1A → 4B, 1B → 10A). Switched on,
    they rank after the conventional moves.
- **Done when:** tests check the ranking and its reasons on a fixture library.
  On the developer's library, suggestions for a slot are measured to appear in
  under 100 ms. Tests check every move of the chart, from every key, by its
  name, off by default and mixing when switched on.
- **Needs:** [SET9](#set9).
- **Result:** `suggestions.ts`, and a *Suggestions* section on a set's page
  under its warnings (`Suggestions.tsx`). The place is the end of the order
  or a typed position, an empty slot from its row's *suggest*, or either
  track of a transition that does not mix, from the warning's *instead of
  #n*. Each side of the place is judged by the judge SET20's filter uses,
  now `mixes.ts`'s `judge`, so suggestions, the filter and the warnings
  never disagree. With two neighbours the ranking is the worse side's move,
  then the better's, then the larger BPM change, then the smaller, then the
  library's order; each side's reason shows in its own column. The pool
  alone is a switch, its tracks at their playing BPMs. A suggestion is
  placed in one click: into the gap, chosen in the slot, or swapped in, the
  replaced track going to the pool. Every move is named, and the four
  further moves are switched on in the set's *Checks*, under the
  conventional ones; a warning on a switched-off one names it, `energy
  boost, which this set's checks switch off`, and one no move makes says
  `none of the eight moves`. Checked against the developer's chart, all 24
  keys by its eight columns, 192 pairs, each named as the chart names it,
  and against a reference of Camelot's conventional mixes, all 576 pairs of
  keys. 175 tests in `npm test`, 14 of them new.
  **Measured** on the developer's XML (3,795 tracks): for an empty slot of a
  12-track set, about 7 ms in Node, and 44 ms from the click to the rows
  drawn in `selecta web` and in the browser build, the first time 55 and
  54 ms. Checked with Chrome through `playwright-core` in both builds, each
  list equal to `suggest` in Node on the session the tab saved
  ([log](#log)).

<a id="set15"></a>
### SET15 · Versions, and the set as played · s

- **Change:** a version is a snapshot of a set's content, with a label, the
  time it was taken, and whether it is planned or played. A set lists its
  versions, and any version can be opened, restored as the current set, or
  duplicated as a new set. A played version takes notes made after the
  performance. Versions go through [SET5](#set5)'s format.
- **Done when:** a set with a planned and a played version that differ
  round-trips through SET5 with both intact, and restoring a version changes
  the current set and leaves every version as it was.
- **Needs:** [SET5](#set5).

<a id="set16"></a>
### SET16 · Previews · s

- **Change:** a play button on the rows of the library and of a set, through
  `player.tsx`. In `selecta web`, a path absolute on the machine plays, as a
  report's does. In a tab, a track plays when its file is in a picked folder:
  tracks from an XML or a `master.db` are matched to picked files by the end
  of their path, the file name and as many folders above it as agree, and the
  library says how many it matched. A tail that two picked files share matches
  neither.
- **Done when:** in both builds, a track from the developer's XML plays and
  seeks, in a tab after picking its folder. Tests cover the path matching, with
  accented names and a tail two files share.
- **Needs:** [SET2](#set2).

<a id="set17"></a>
### SET17 · The library inside a set, and setcraft on the home page · m · *done*

The developer's comments on the first version, after SET12 (2026-11-30):
building a set means going back and forth between it and the library, with
no way back to the set, and setcraft is not on the home page.

- **Change:** a set is built without leaving it.
  - **The library in the set:** a *Library* section on the set's page, beside
    or under its order and pool, showing the session's library with
    everything `#/sets/library` has: search, the BPM, length, key and flag
    filters, sorting and paging. Its selection adds to this set only, at the
    end of the order, before a position, or to the pool, so there is no set to
    choose. It is `LibraryPage.tsx`'s table, shared rather than copied, and
    the filters stay as they were when tracks are added, so the next search
    starts from the last. Without a library, it offers the same loader as the
    sets page.
  - **One way from the library page back:** `#/sets/library`, opened from a
    set's *Library* section, links back to that set. Opened from elsewhere, it
    is as it is now, choosing the set in its selection bar.
  - **The home page:** a setcraft card beside the commands, in both builds,
    leading to **Sets**.
- **Done when:** in both builds, a set with tracks takes tracks from its own
  *Library* section, filtered by text, BPM and key, into its order, at a
  position and into its pool, by mouse and by keyboard alone, without leaving
  the page, and the order and pool show them at once. The library page still
  adds to a chosen set. The home page's card opens **Sets**. The set page
  reads at a phone's width without sideways scrolling, in light and dark.
  `npm run build` and `npm test` pass, and the browser CSP is unchanged.
- **Needs:** [SET12](#set12).
- **Result:** done on 2026-11-30, `edd485f`. A set's page has a *Library*
  section, `LibraryTable` with a `target`: the selection bar adds to that set
  alone, the filters are the table's own state and stay after each addition,
  and each track the set holds is badged "in the order" or "in the pool".
  Without a library the section is the loader. Its link opens
  `#/sets/library?set=<id>`, with crumbs, a *Back to* button and that set
  first in the bar. The home page's first card is setcraft's. Checked with
  headless Edge in `selecta web` and in the browser build under `wrangler dev`
  (23 checks each), and on selecta.eigenomar.com: the developer's XML,
  filtered by text, BPM and key (8A, 375 of 3,795), tracks added at the end,
  at a position and to the pool by keyboard and by mouse, the order and pool
  updated at once, the filters kept, the library page's default set from a set
  and from elsewhere, light and dark, and a phone's width. 82 tests. The
  developer tried it on the live site. Found on the live site: Cloudflare
  injects an inline script (its JavaScript detections, `/cdn-cgi/challenge-platform/`)
  into the served `index.html`, which the CSP blocks, so each load logs one
  console error. A setting of the zone, not selecta's; the CSP is unchanged.

<a id="set18"></a>
### SET18 · BPM and key from Rekordbox for a library read from tags · m · *done*

The developer's comment after SET12 (2026-11-30): a library read from a folder
lacks a BPM on about half its tracks, as measured on the reference USB's
`Contents` folder (1,850 of 3,664 without a BPM, 8 without a key), because
files rarely carry a BPM tag and only Rekordbox's analysis has one. The
collection XML lacks a BPM on 10 of 3,795.

- **Change:** setcraft fills a library's missing BPMs and keys from a
  Rekordbox source loaded beside it: the collection XML, or a `selecta
  library` report of a `master.db` or an `export.pdb`.
  - **Matching:** by path (one kind of slash, no case on a drive path), then,
    for a library read in a tab, whose paths are `/music/<folder>/…`, by the
    path's tail, the file name and as many folders above it as agree, then by
    artist, title and length as `matchRefs` matches. A track that matches more
    than one source track is left alone and counted. The tail matching is one
    helper, which [SET16](#set16) uses too.
  - **Only gaps are filled:** a value the library read stays. A filled value
    says where it came from, an optional `bpmFrom` or `keyFrom` on the track,
    kept in a set's copy, and its row says so. A track already in a set keeps
    its copy, as every copy does, so the loader says to fill before building.
  - **The explanation:** when a library lacks a BPM or a key on many tracks,
    the loader says why, that tags rarely carry a BPM and Rekordbox's analysis
    does, and offers the fill, then [SET19](#set19)'s estimate for what
    Rekordbox has not analysed. After a fill it says how many values it took
    and how many tracks still lack one.
- **Done when:** in both builds, the reference USB's `Contents` folder, filled
  from the USB's `export.pdb` report and, separately, the developer's
  collection XML, lacks a BPM or a key only where its source does, with the
  counts on the page. A library read from the developer's music folder in a
  tab fills the same through the tail. Tests cover each matching step, a tail
  two source tracks share, and a tag's value kept. The browser CSP is
  unchanged.
- **Needs:** [SET4](#set4).
- **Result:** done on 2026-12-01, `e5ff1ca`, with a fix the check found: the
  fill box stays mounted when another library is loaded, and kept the last
  fill's notice, counts and all, under the new library's; its notice and error
  are now held with the library they are about. Checked with headless Chrome
  in `selecta web` and in the browser build under `wrangler dev`, every
  library read by `selecta library` from the page's form, typed natively and
  picked in the tab, and every gap left classed against its source with
  `fill.ts`'s matcher. The reference USB's `Contents` (3,664 tracks, 1,850
  without a BPM, 8 without a key), filled from the USB's `export.pdb` report:
  1,803 BPMs and 8 keys, all 1,850 by path natively and by the tail in the
  tab, and the 47 left are the ones the `export.pdb` has no BPM for. From the
  developer's collection XML: 1,792 BPMs and 8 keys, 1,516 by the tail and 286
  by artist, title and length, 58 left: 10 the XML has not analysed, 45 it
  lacks, and 3 it has under that artist and title at another length. The
  developer's music folder (3,822 tracks, 2,019 without a BPM, 17 without a
  key), from the XML: 1,980 BPMs, 1,985 by path natively and the same 1,985 by
  the tail in the tab, 5 by artist, title and length; 39 left without a BPM,
  10 unanalysed and 29 not in the XML, and the 17 without a key are not in it
  either. The two builds' counts are identical, and no gap is left that the
  source could fill. A library read from a folder is refused as a source with
  its message; the box reads at a phone's width without sideways scrolling,
  in light and dark; no console error. 91 tests. `_headers` is unchanged since
  before the ticket.

<a id="set19"></a>
### SET19 · BPM and key estimated from the audio · l

The developer's request after SET12 (2026-11-30): where Rekordbox has no
analysis for a track, for any reason, selecta can make one.

Changed at the developer's word (2026-12-04): a library read from a folder and
filled from the developer's collection XML still lacked a BPM on 39 tracks,
10 Rekordbox never analysed and 29 not in the XML ([SET18](#set18)), and the
estimate is what fills them. As first written, it estimated only the tracks
with neither value, and it ran before setcraft's fill, which fills gaps only,
so an estimate would have kept Rekordbox's value out, and the command would
have decoded about half of a folder's tracks for the few dozen Rekordbox
cannot fill.

- **Change:** `selecta library --estimate` estimates, from the audio, the
  value a track lacks, its BPM, its key or both, and writes it to the report
  as an estimate (`bpm_from` or `key_from` of `"selecta"`), which setcraft
  shows as such and never mistakes for Rekordbox's. Opt-in, because it decodes
  every such track.
  - **Only what Rekordbox cannot fill is decoded:** `--known-from <file>`,
    the collection XML or a `selecta library` report of a `master.db` or an
    `export.pdb`, names Rekordbox's analysis, and a track that source holds
    the missing value for, matched by path natively and by the path's tail in
    a tab, as SET18 matches, is left for setcraft's fill and not decoded. The
    XML is read with the standard library, in `core`, so `rekordbox` can use
    it later. Matching by artist, title and length stays setcraft's, so a
    track only that step would fill is still estimated, and the fill replaces
    the estimate.
  - **Rekordbox's value wins:** SET18's fill replaces a value whose source is
    `"selecta"` with Rekordbox's, and still never a value read from the tags,
    so the fill and the estimate give the same library whichever comes first.
    The fill's notice counts the estimates it replaced.
  - **In the command, not the page:** setcraft still never analyses audio, as
    the lane keeps. The command decodes through ffmpeg, as `quality` does, and
    in a tab through the browser build's ffmpeg, and measures with numpy: the
    BPM from the onset strength's autocorrelation between 70 and 180, the key
    from a chroma profile against major and minor key profiles, written in
    Camelot. No new dependency: numpy is already an extra, imported in the
    handler (rule 2).
  - **The lane's text changes with it:** setcraft does not analyse audio, and
    `selecta library` may, when asked.
- **Done when:** on the developer's tracks that Rekordbox analysed, the
  estimates agree with Rekordbox's BPM within 1, or at exactly half or double,
  counted apart, on at least 90%, and with its key, or its relative major or
  minor, counted apart, on at least 70%, measured and recorded. These targets
  are the plan's first guess and are confirmed or changed with the first
  measurement. The time per track is measured natively and in a tab. The
  developer's music folder, read with `--estimate --known-from` the collection
  XML and then filled from the XML in setcraft, in both builds, decodes only
  the tracks the XML holds no value for by path or tail, counted, and lacks a
  BPM or a key only on a track that cannot be decoded, each value saying
  whether it is Rekordbox's, the tags' or selecta's. Tests on synthetic audio,
  clicks at a known BPM and chords in a known key, pass, and so do tests of a
  track lacking only its BPM or only its key, of `--known-from` with each kind
  of source, and of the fill replacing an estimate and keeping a tag's value.
  `selecta --help` works with no extra installed.
- **Needs:** [SET18](#set18).

<a id="set20"></a>
### SET20 · Only the tracks that mix with a chosen one · s · *done*

The developer's request (2026-12-04): Camelot matching as a filter of the
library, with the BPM within 10%, by the same rules as the transition checks.
[SET9](#set9) checks a pair already in a set, and [SET14](#set14) ranks
suggestions for one slot; neither narrows the library while browsing it.

- **Change:** a *Mixes with* filter in the library's table, on
  `#/sets/library` and in a set's *Library* section alike, beside the text,
  BPM and key filters and combined with them.
  - **The track it matches:** in a set, the last track of the order by default,
    or the track before the position tracks are being added at; any row of the
    library or of the set can be chosen instead, by a button on it and by
    keyboard. The filter names the track and can be cleared in one step.
  - **The rules are SET9's,** its one module, not a copy: a key the chosen
    track's key reaches by a move the set's settings allow, and a BPM within
    their threshold at a ratio they allow, 10% at 1:1, 1:2, 2:1, 3:4 and 4:3 by
    default. Playing BPMs and key lock count as they do in SET9's check. In a
    set the set's settings apply; on `#/sets/library`, those of the set chosen
    in its selection bar, or SET9's defaults when there is none.
  - **Each row says why it passed,** as SET14's suggestions do, such as
    `8A → 9A, +2.1%`, and the table can sort by it.
  - **A track without a BPM or a key** cannot be judged, so the filter leaves
    it out and says how many it left out, with a switch to show them apart.
    [SET19](#set19)'s estimates make them fewer.
  - **The chosen track and the switch are the table's own state,** kept after
    tracks are added, as SET17 keeps the other filters.
- **Done when:** tests check the filter on a fixture library: every key move
  on and off, each ratio at the edges of its threshold, a playing BPM with key
  lock on and off, and tracks without a BPM or a key counted. In both builds,
  with the developer's collection XML: the filter around a set's last track,
  around a chosen row, and with the text and key filters, shows the same
  tracks as the tests' rules give, by mouse and by keyboard alone, at a phone's
  width without sideways scrolling, in light and dark, with no console error.
  Filtering the whole library is measured to take under 100 ms. The how-to on
  building a set says how to use it. `npm run build` and `npm test` pass, and
  the browser CSP is unchanged.
- **Needs:** [SET9](#set9).
- **Result:** `mixes.ts`, which asks SET9's `checkPair` of the chosen track,
  as the outgoing one, and every library track, and a *Mixes with* control
  in `LibraryTable`, with a *Mix* column that sorts by the move, then the
  BPM's distance, and a **⇄** on every row of the library, the order and the
  pool. In a set, the track by default is the one before where the
  selection bar adds, else the order's last, so the bar's set and position
  became the table's state. A check the settings switch off does not
  narrow, nor does one the chosen track has no value for, which the status
  says. The chosen track itself is left out of the list. `npm test` runs 161
  tests, 8 of them new. Checked with Chrome through `playwright-core`, in
  `selecta web` and in the browser build under `wrangler dev`, with the
  developer's XML (3,795 tracks), every count compared with `mixFilter`'s
  and `queryLibrary`'s in Node on the same XML: around a set's last track
  (557, and 10 left out, shown apart), the track before position 2 (792), an
  order row chosen by keyboard alone (792), the same with the set's relative
  move switched off (737), a library row (529), that with "original" and 3A
  (45), and a row on `#/sets/library` (706); the first rows sorted by the mix
  as `sortByMix` gives; a phone's width in light and dark without sideways
  scrolling. No console error, and the CSP is unchanged. Filtering and
  sorting the 3,795 tracks takes about 5 ms in Node; in the page, from a
  click on **⇄** to the table redrawn, a median of 75 ms in `selecta web`
  and 73 ms in the browser build, the worst of 16 runs 108 ms and 93 ms,
  most of it React redrawing the set's page ([log](#log)).

<a id="set21"></a>
### SET21 · Browse the library by the sets that hold its tracks · m

The developer's idea (2026-12-04), refined with them on 2026-12-05: when
adding tracks to a set or its pool, the library filtered by "the playlists to
look through or not look through", and sorted by key, BPM, title, artist,
album and the playlists a track is in. The playlists are setcraft's sets, and
only they: every set in the session, however it got there, and a track's sets
are found automatically. A Rekordbox playlist becomes one by being imported
([SET13](#set13)), so no library source's own playlists are read.

- **Change:**
  - **A track's sets:** each set whose order or pool holds that library
    track, worked out from the session and kept current as sets change. Every
    set counts alike: one made in setcraft, one opened from setcraft's own
    file ([SET5](#set5)), and one imported from a collection XML's playlists,
    Rekordbox's playlist `.txt`, an `.m3u8` or a tracklist (SET13). A set
    refers to its tracks by library id, matched as SET5 and SET13 match them,
    so a placeholder, which no library track answers, puts no track in a set.
  - **A *Sets* filter** in the library's table, on `#/sets/library` and in a
    set's *Library* section alike, beside the text, BPM, key, flag and
    *Mixes with* ([SET20](#set20)) filters and combined with them. It lists
    the session's sets, searchable, since a collection XML's playlists can
    make a hundred or more; the tracks shown are those in at least one ticked
    set. A switch turns it to *not in*: the tracks in none of them, such as
    every track no set uses yet. With nothing ticked, it filters nothing.
  - **A *Sets* column** names the sets each track is in. The table sorts by
    it, as it sorts by key, BPM, title and artist already, a track in no set
    last.
  - **The album:** the library gains each track's album, shown in a column,
    searched by the text filter and sorted by. It comes from the collection
    XML's `Album`, and from `selecta library`'s report, which gains an
    optional `album` from `master.db`, `export.pdb` and a folder's tags, so its
    format's version stays. A library opened before has no album, and shows
    none. A set's copy of a track keeps the album as an optional field, so
    SET5's format stays at version 1.
  - **The ticked sets and the switch are the table's own state,** kept after
    tracks are added, as SET17 keeps the other filters.
- **Done when:** tests check a track's sets from orders and pools, a
  placeholder counted in none, *in* and *not in*, and the filter combined
  with the text and key filters. In both builds, with the developer's
  collection XML as the library, its playlists imported as sets beside a set
  made in setcraft, one opened from a `.setcraft.json` and one imported from a
  Rekordbox `.txt`: the filter, in each mode, shows the tracks the tests' rules
  give, the column names each track's sets and sorts by them, and the album
  shows and sorts, from the XML, a `master.db` library and a folder library.
  Filtering the whole library is measured to take under 100 ms. Everything by
  mouse and by keyboard alone, at a phone's width without sideways scrolling,
  in light and dark, with no console error. The harness's quick tier passes,
  a `library` report moving only by the new field, recorded with `--update`.
  `selecta --help` works with no extras installed. The how-to on building a
  set says how to use the filter. `npm run build`, `npm test` and `python
  build_browser.py --no-install` pass, and the browser CSP is unchanged.
- **Needs:** nothing.

<a id="set22"></a>
### SET22 · A new set from the library's tracks, through a wizard · m

The second half of the developer's idea: tracks that are in no set, or not in
the ones they want, can become a set of their own, if the user wants, through
a wizard, so [SET21](#set21)'s filter can find them by it.

- **Change:**
  - **Where it is offered:** *New set from these…* in the library table's
    selection bar, on `#/sets/library` and in a set's *Library* section alike,
    and in SET21's *Sets* filter when the session has no set yet.
  - **Its steps:**
    1. **the tracks:** the selection, in the order it was selected, or every
       track the filters show, in the table's order, with how many.
    2. **the set:** its name, the time it was created when none is given, as
       [SET1](#set1) names a set, and, optionally, its target length, styles
       and genres, and medium. Every other property is set on the set's page
       afterwards.
    3. **where they go:** the set's order, or its pool.
    4. **a summary:** the name, the count and where they go, then *Create*,
       which opens the new set, or *Back*.
  - **The tracks are added as [SET6](#set6) adds them,** each with its copy of
    the library's metadata. The new set is a set like any other, so SET21's
    filter lists it at once.
  - **By keyboard:** every step, Enter moves on, and Escape cancels with no set
    created. Adding tracks to a set that already exists stays the selection
    bar's ([SET17](#set17)).
- **Done when:** tests cover a set built from a selection and from a filtered
  list, each in its order, into the order and into the pool. In both builds:
  a set made from 30 filtered tracks into its order, and one from a selection
  into its pool, by mouse and by keyboard alone, each opened when created and
  listed by SET21's filter; cancelling at any step creates nothing; the
  wizard reads at a phone's width without sideways scrolling, in light and
  dark, with no console error. The how-to on building a set says how to use
  it. `npm run build`, `npm test` and `python build_browser.py --no-install`
  pass, and the browser CSP is unchanged.
- **Needs:** SET21, whose filter offers it and lists what it makes.

<a id="set23"></a>
### SET23 · Export the pool, with the order or alone · s

A set's playlist exports ([SET12](#set12)), text, `.m3u8` and HTML, hold the
order's chosen tracks and nothing else. The pool leaves the tab only inside
setcraft's own file ([SET5](#set5)), which no player reads. The developer's
request (2026-12-10): one export with the pool and the order, and another
with the set alone.

- **Change:** a choice of tracks in the set's *Export* section, beside the
  format, for all three formats alike.
  - **The order,** as today, and the default.
  - **The order, then the pool:** the pool's tracks after the order's, in the
    pool's own order. In text and HTML they come under a heading of their
    own, unnumbered, since a pool track has no position; HTML gives them a
    table of their own, with the same columns. An `.m3u8` has no sections, so
    a comment line, `# pool`, which players skip, comes between the two, and
    Rekordbox reads one playlist with the order first.
  - **The pool alone,** to take the tracks being considered into Rekordbox as
    a playlist before they are ordered.
  - **Placeholders** for empty slots stay the order's alone. A pool track is
    exported from its copy, as the order's are, and one without a file is left
    out of the `.m3u8` and listed, as the order's are. The folders the
    `.m3u8` asks for, for a library read in the tab, include the pool's.
  - **The file name says which:** `<name>.m3u8`, `<name> (with pool).m3u8`
    and `<name> (pool).m3u8`, and the same for `.txt` and `.html`.
  - **The choice is kept with the set,** in `settings.export`, read
    defensively as its other choices are, so it survives a reload and travels
    in the set's file, and SET5's format stays at version 1. With an empty
    pool, the two choices that include it say so and export nothing more.
- **Done when:** tests cover each choice in each format: the heading and the
  comment line, the pool unnumbered, placeholders with and without the pool,
  an empty pool, a pool track without a file, and the folders asked for when
  only the pool has a track read in the tab. In both builds, the choice
  survives a reload and an export and import of the set's file, by mouse and
  by keyboard alone, at a phone's width without sideways scrolling, in light
  and dark, with no console error. Rekordbox imports the order-then-pool and
  the pool-alone `.m3u8` as playlists with every track, checked by the
  developer. The how-to on building a set says how to use it. `npm run
  build` and `npm test` pass, and the browser CSP is unchanged.
- **Needs:** nothing.

### The user guide

The README is a reference: it says what every command and flag does, in the
commands' order. Someone who opens selecta.eigenomar.com with a goal, such as
finding their duplicates or building a set, has no page that starts from that
goal. The guide does, and it is for users, not for working on selecta, which
[DOC2](#doc2)'s documents are.

<a id="doc11"></a>
### DOC11 · A user guide: how-tos by what you want to do · l · *done*

The developer's request (2026-12-02): a deep guide to using the tools, moving
around them and getting the most out of them, that is friendly and never
overwhelming, as a list of how-tos per use case.

- **Change:** a **Guide** entry in the sidebar, at `#/guide`, in `selecta web`
  and the browser build alike, holding short how-tos, each one task.
  - **The index answers "what do you want to do?"** A handful of groups, each
    a few task titles, written as the user's goal and not as a command's name:
    *Get started*, *Tidy the library*, *Check Rekordbox and a USB*, *Spotify
    playlists*, *Build a set* and *Keep your work*. The first set of how-tos:
    - choose where to run selecta, the site, `selecta web` or the command
      line, and open a music folder in it;
    - list the tracks missing a title or an artist, and make a spreadsheet of
      the whole library (`catalog`);
    - find duplicate tracks, and decide which copy to keep (`duplicates`);
    - check a Rekordbox collection or a USB, and find its duplicates by name
      (`rekordbox`);
    - see a USB's beat grids and phrases (`analyze`);
    - find files that are not the quality they claim, such as transcodes
      (`quality`);
    - find which tracks of a Spotify playlist the folder lacks, and save a
      playlist as a list (`playlist-diff`, `playlist-export`, with the
      one-time Spotify setup);
    - build a set in setcraft: load the library, order the tracks, read the
      warnings, and take the set into Rekordbox;
    - bring an existing playlist or tracklist into setcraft;
    - keep the work: where reports go, and what survives closing the tab.

    Plus *When something goes wrong*: a folder that will not open, a slow run,
    a Spotify playlist that cannot be read, and Safari.
  - **Every how-to has one shape,** readable in about two minutes: what it is
    for, in a line; what you need; numbered steps, five or so, naming each
    button and field as the page labels it; what you get, and how to read it;
    one *Get more out of it* box with the options worth knowing; and a link or
    two to what usually comes next. Steps are for the page first. The command
    line's version follows, folded, so it is there for those who want it and
    out of the way for those who don't.
  - **Plain words.** A term that cannot be avoided, such as a transcode, a
    fingerprint, a phrase or a Camelot key, is explained where it first
    appears and in a short glossary at the guide's end. No screenshots, so a
    restyle never leaves one stale. Every option of every command stays in
    the README, which the guide links for "every option" instead of copying.
  - **Help where it is needed.** Each command's form, the **Sets** page and
    each report's view link their how-to, so help is one click away rather
    than read up front.
  - **One source, two readers.** The how-tos are Markdown files in
    `docs/guide/`, readable on GitHub by those who use the command line, and
    the page shows them through a small renderer of the Markdown the guide
    uses: headings, paragraphs, lists, links, code and the folded and boxed
    parts. No new dependency, since the page has React alone, and the browser
    CSP stays closed.
  - **It stays true.** `CLAUDE.md`'s conventions gain a line: a change to a
    command or to the page that a how-to describes updates that how-to in the
    same change.
  - Nothing in it is confidential, since this repository is public: its
    examples use made-up folders and tracks.
- **Done when:**
  - every how-to listed above exists in `docs/guide/`, in the shape above,
    and each is followed step by step, as written, on selecta.eigenomar.com,
    in `selecta web` and on the command line, on a fixture folder, with what
    it says matching what each front end shows. Where a step and a front end
    disagree, the guide is fixed.
  - **Guide** shows in the sidebar of both builds, its index and every
    how-to open and render, every link inside the guide and to the README
    resolves, each command's form, **Sets** and each report view link their
    how-to, and all of it works by keyboard.
  - the renderer's tests cover every piece of Markdown the guide uses, and a
    test fails when a how-to links a guide page or anchor that does not
    exist.
  - `npm run build`, `npm test` and `python build_browser.py --no-install`
    pass, and the browser CSP is unchanged.
  - the new line is in `CLAUDE.md`'s conventions, and the README's opening
    links the guide.
- **Needs:** nothing. It describes what exists when it is written, and later
  tickets, such as [W25](#w25)'s snapshot, add to it under the new rule.
- **Result:** done on 2026-12-04, `fc646fb`. Fifteen files in `docs/guide/`:
  the index, twelve how-tos in the shape above, *When something goes wrong*
  and the glossary. The page shows them at `#/guide` through
  `frontend/src/guide/`: a parser of the Markdown the guide uses, which
  reports anything GitHub would show differently, such as a table or HTML in
  text, and React elements made from it, never HTML. Headings take GitHub's
  anchors, so a link written for GitHub, `duplicates.md#steps`, opens the
  page's own route, a link to a repository file opens it on GitHub, and a
  link to selecta.eigenomar.com opens the page's route. Choices the ticket
  left open: *What you need*, *Steps*, *What you get* and *Next* are the
  shape's sections, with the folded command line under *Steps* and the box
  under *What you get*; a library spreadsheet, `catalog`'s file list, is a
  how-to of its own; and the index ends with *Words*, the glossary. Help
  where it is needed: each command's form, each report view by the command's
  folder it is in, **Sets**, a set and the library page link their how-to,
  and the home page has a guide card. `npm test` runs 128 tests, 19 of them new: the
  renderer's, and a check of every guide page for its shape, its one title,
  no problem, and every link, to a guide page and anchor, a repository file
  and its anchor, a route or a Spotify setup section, resolving. Each how-to
  was followed as written on a fixture folder, the reference clone and the
  developer's collection XML: its page steps with headless Chrome in
  `selecta web` and in the browser build under `wrangler dev`, then on
  selecta.eigenomar.com (102 checks), and every command-line fold on the same
  inputs. The guide's own checks, the sidebar, every page, every link landing
  on its heading, each form's and view's link, by keyboard, at a phone's
  width and in dark mode, passed in both builds and on the live site (132).
  Following them found one step the command refused: `rekordbox --export-csv`
  needs `--db-path` or `--usb-path`, so the how-to names the local
  `master.db`. The developer checked by hand what no script can: the Spotify
  login on the live site, and a setcraft `.m3u8` imported into Rekordbox
  through **File › Import › Import Playlist**. `npm run build` and
  `build_browser.py --no-install` pass, and `_headers` is unchanged. The live
  site's one console error is Cloudflare's injected script, as before.

### The QA lane: tests on every pull request

Added on 2026-12-06 at the developer's request: `main` accepts outside changes
only through a pull request, and a pull request is safe to merge only once its
checks have run the tests. QA's numbers are shared across the ecosystem, so
the lane starts at QA3. It needs none of the phases, and the harness stays
the check of real runs ([H5](#h5)).

<a id="qa3"></a>
### QA3 · A unit suite for the Python package, run on every pull request · m

- **Change:** the Python package has no unit tests. Changes are checked by
  running the tools on real inputs and by `harness/regress.py`, which needs the
  reference clone and real music. A pull request from outside can't run either
  of these, so its CI could check only `frontend/`'s `npm test`. Add a pytest
  suite that needs no music library, no Rekordbox database and no network:
  - **`core`:** `text`, `paths`, `grouping`, `tags`, `track`, `report` and
    `playlist`, on small inputs written in the tests. `pdb` and `anlz` parse
    made-up fixtures. `duplicates` groups made-up tracks.
  - **`features`:** `playlist_diff`'s matching and checks, `quality`'s
    `compare` and `claims`, with every issue kind `compare.py` raises, and
    `catalog`'s exporter, on fixture tracks.
  - **The CLI:** each command's `--help`, and each command's refusal of a
    missing input with exit 2.
  - Generated audio fixtures where a test needs a file, such as a few seconds
    of silence or a sine wave written by the test. No real track is committed.
  - `.github/workflows/ci.yml` runs pytest and `frontend/`'s `npm test` and
    build on every push and on every pull request to `main`, on
    `ubuntu-latest`, with its job summary. Its jobs are required checks of
    `main`'s ruleset. `harness/regress.py` stays local, since it reads the
    reference clone.
- **Needs:** nothing.
- **Done when:** the suite passes on Windows and on Linux in under a minute,
  with no music, database or network. A pull request to `main` runs the
  workflow and passes, and the ruleset lists its jobs as required. CLAUDE.md's
  "There is no unit test suite, linter config or CI" line is replaced with the
  test command and what CI runs, and `project.yaml`'s `delivery.ci` says so.

### The MI lane: music intelligence

The developer's idea (2026-12-16): group the tracks of a library by how they
sound and feel, by the vibe a DJ would play them for, beyond BPM, key, genre,
artist, label, year and tags. "the goal / idea in a very elaborate and abstract
wording is to be able to group tracks in a library based on how they feel
like, i.e., what vibe to dj them for." The questions it should one day answer
are of this kind: which tracks feel like this one; which share its groove at
a different energy; which belong together across genres; which identities
the collection holds without anyone having named them; which playlist a new
track fits; which tracks bridge two styles.

The lane is research first. Audio analysis, embeddings, similarity search,
clustering and language models are the means it explores, and nothing is
built until [MI1](#mi1) has placed the lane in what selecta already has and
its tickets are planned. It needs none of the phases to start. What it keeps:

- **Sound over labels.** A track's sonic identity comes before its genre.
  Similarity has many dimensions, not one score, a track may belong to several
  groups at once, and no group is final.
- **Measured, inferred and meant are kept apart.** What is measured in the
  audio, what a model infers, what a language model interprets, what a source
  supplies and what the user says each keep their provenance, and nothing
  inferred is shown as fact.
- **Similar is not mixable.** Sounding alike is a different question from
  mixing by key and BPM, which [SET9](#set9), [SET14](#set14) and
  [SET20](#set20) answer, and two tracks that sound alike do not make a set.
- **The user's library, the user's sense.** The lane learns from how the
  user already organises the library, such as their playlists and tags, and
  every grouping or suggestion says why it was made.
- **Local, and read-only.** Analysis runs on the user's machine, needs no
  hosted AI service, never changes an audio file, a tag or another program's
  library unless the user asks, and is incremental: a track already analysed
  is not decoded again until its analysis is out of date.
- **Complexity is earned.** A heavier model or a new dependency comes in only
  when it measurably beats a simpler one on the developer's library. New
  dependencies stay extras, behind the handler (rule 2), and the licence of
  every library and of every model's weights is checked against selecta's and
  against the browser build that serves it.

**Not in the lane:** replacing library management or Rekordbox's BPM and key
analysis, a universal genre taxonomy of selecta's own, generating music,
changing audio files on its own, required cloud processing or paid AI
services, publishing music, training a foundation model, or restructuring the
code without a measured need.

<a id="mi1"></a>
### MI1 · Assess music intelligence and plan its lane · l

The lane's first step, the idea's "discovery and integration": what selecta
already has, what the lane would add, and in what order, written into this
plan before any of it is built.

- **Change:** an assessment, written into this section and the lane's
  introduction:
  - **What exists and is planned:** each capability area below, mapped to the
    code and the tickets that already cover it, in part or in full, and what is
    extended rather than added. Among them: `analyze`'s beat grid and phrase
    structure, [SET19](#set19)'s BPM and key from the audio, the fingerprints of
    `duplicates` and [G17](#g17), the genres, styles and tags of [G11](#g11),
    Spotify's audio features as [G0](#g0) finds them, `playlist-diff`'s
    matcher, setcraft's matching by key and BPM and its "analysis of a set's
    musical progression beyond key and BPM", the page's report views, and the
    state root ([S5](#s5)) as the place an incremental analysis keeps its
    results.
  - **The capability areas,** as the idea lists them: the analysis of a
    track's dimensions (tempo, rhythm, groove, percussion, bass, harmony,
    energy, timbre, texture, vocals, structure, atmosphere and production),
    saying which can be measured from the audio, which only a model's
    representation captures and which only the user can say; representations
    of a whole track and of its segments, for long tracks whose intro,
    breakdown and outro differ from their core; similarity by dimension, from
    one or several reference tracks and away from negative ones, with its
    reasons; groups found in the collection, overlapping, with representative
    tracks, outliers, and the user able to rename, merge, split or reject them;
    search in words; a profile per track with each value's provenance and
    confidence; learning the user's sense of a word such as *hypnotic* from
    their playlists, tags and feedback; suggestions for tags and playlists,
    applied only when the user asks; a map of the library; sets that hold an
    atmosphere or move from one identity to another, with setcraft; and
    keeping all of it current as the library changes.
  - **The candidates:** the toolkits and models the idea names
    (Discogs-EffNet, MuQ and MuQ-MuLan, CLAP, MERT, Essentia, librosa,
    musicnn) and any newer alternative, compared by the licence of the code
    and of the weights and their training data, by whether they run natively,
    in a tab or neither, by their size, their hardware needs and their upkeep;
    and the storage and retrieval candidates (SQLite, numpy, FAISS, ONNX
    Runtime, PyTorch) against what `core` and the state root already give.
  - **How a result is judged:** the evaluation the research tickets use. A
    reference set of 100 to 300 of the developer's tracks, holding tracks that
    feel alike, tracks of one genre that feel different and of different genres
    that feel alike, tracks with the same BPM and key and different identities,
    long arrangements and ambiguous tracks; the dimensions judged, such as
    sonic, groove and atmosphere relevance, independence from genre, the
    groups' coherence and clarity, robustness, speed and use in a real DJ
    workflow; the measures, such as precision@k, nDCG, pairwise agreement with
    the developer's judgements and the groups' stability, beside listening; and
    the baselines every approach must beat: metadata, BPM and key, genres and
    tags, and plain audio features.
  - **The lane's plan:** a research backlog, from the idea's families
    (embedding models, the dimensions, segments, similarity and retrieval,
    clustering, search in words, personalisation, the place of language
    models, processing and where it runs, licences, the evaluation and its
    reference set, and compatibility in a set), and the feature tickets they
    lead to, in the idea's order: an experimental foundation, then reusable
    representations and similarity, then discovery, then personalisation, then
    the other features using it. Each proposed with its size and its needs on
    these tickets and the existing ones, and the questions below written as
    decisions in the shape of [G13](#g13)'s, on the tickets they block.
- **The questions it starts from:** whether music intelligence is a product
  area of its own or a capability other features use; which characteristics
  are represented explicitly; one model or several; whole tracks or
  representative segments; how measurements and the user's interpretation
  meet; how generic and how personal the understanding is; whether groups are
  kept or computed as views; how a track in several groups is shown; how
  confidence and reasons are shown; what stays local; whether a language model
  is needed at all; how the user controls the processing and its cost; how
  analyses are invalidated when a model changes; how it meets setcraft's sets
  and the playlists; which licences rule a candidate out; and what a first
  useful version is.
- **Not in it:** any code, any new dependency, any model in the tree, and
  building the reference set, which is the first research ticket's. Its
  research and feature tickets are opened only once the developer approves
  them.
- **Done when:** this section holds the mapping of every capability area
  above to the code and tickets it extends, the candidates' table with each
  one's licences and where it runs, the evaluation with its reference set's
  make-up, measures and baselines, and the decisions; the tickets the
  developer approved have their sections and issues, with their needs; and the
  [log](#log) records what the assessment found.
- **Needs:** nothing.

## Ecosystem standards

The ecosystem's contract, in `meta-eigenomar`, is adding two standards that
every repository adopts: the documents each one keeps, and how each one
manages its source and delivers it. DOC2 and SCM2 adopt them here, each once
its standard is designed, and until then their issues stay in the backlog.
Like W15, they are outside both tracks. SCM11, added on 2026-12-05, asks
whether the audio tools' Linux-or-WSL build stays as it is, and needs nothing.

A third standard, `meta-eigenomar` ST3, makes GitHub's issues the home of
every repository's backlog, and its decisions were made on 2026-11-27. MIG2
moves this plan's tickets there, once ST3 is built.

<a id="doc2"></a>
### DOC2 · The product's documents · tbd

- **Change:** write or gather selecta's product vision, architecture, design,
  testing strategy, and verification and validation (V&V) documents, in the
  shape the ecosystem's document standard sets. Where a file or section
  already covers one, name it rather than copy it. Today the README says what
  each command does, `CLAUDE.md` how it works, with its two architectural
  rules and its layout, and `docs/rekordbox.md` and `docs/analyze.md` the two
  formats it reads. [Rules every phase keeps](#rules-every-phase-keeps) and
  this plan's opening are the nearest thing to a vision. Phase 0's checks and
  [H5](#h5)'s harness are the verification and the testing strategy as they
  are planned, so the documents name them rather than restate them.
- **Done when:** each of the five documents exists, or names the file or
  section that holds it, and follows the standard's outline. `project.yaml`
  names them under the standard's keys, and the ecosystem's validator passes.
  Nothing in them is confidential, since this repository is public.
- **Needs:** the ecosystem's document standard (`meta-eigenomar` ST1).

<a id="scm2"></a>
### SCM2 · The ecosystem's SCM strategy · tbd

- **Change:** adopt the ecosystem's SCM strategy through its adoption
  checklist: CI, branching, protection of `main`, versioning and releases, the
  health report and dependency updates. Today selecta has no CI, and this plan
  accepts the gap ([Linux and other portability notes](#linux-and-other-portability-notes)):
  CI could install and build, but [H5](#h5) needs the reference library, which
  CI cannot have. Cloudflare's build deploys every push to `main`, there are
  no releases, and the audio tools are built on Linux or WSL and committed with
  their `stamp.json`.
- **Done when:** every item on the checklist is applied here, or recorded here
  as an exception the strategy allows, with its reason. `project.yaml`'s
  `delivery` and `CLAUDE.md` say what runs, any workflow passes on `main`, and
  the ecosystem's validator passes.
- **Needs:** the ecosystem's SCM strategy (`meta-eigenomar` ST2).

<a id="scm11"></a>
### SCM11 · Revisit the audio tools' WSL build · s

- **Change:** decide whether `wasm/build.sh` stays a Linux-or-WSL build run by
  hand, with its output committed in `wasm/prebuilt/`, or moves to something
  cleaner: a CI job that builds the modules or checks the committed ones, a
  pinned container image, or another way. Weigh the setup and running cost
  against how rarely `wasm/` changes, and keep Cloudflare's build from running
  Emscripten.
- **Done when:** the outcome is recorded here: the build stays as it is, with
  the reason, or another solution is chosen and a ticket for it is added.
  Staying as it is counts as done.
- **Needs:** nothing. **After:** [SCM2](#scm2), if CI is the answer.

<a id="mig2"></a>
### MIG2 · The backlog moves into GitHub issues · m

- **Change:** move this plan's planning to GitHub all at once, following the
  cutover steps of the ecosystem's standard `meta-eigenomar` ST3. Each open
  ticket's content moves into its issue's body, keeping its id and its issue's
  `<id>: <title>`. Ideas not yet tickets become draft items in the Project with
  status `idea`, hard needs are blocked-by links, and size, status and
  priority live only in the Project. A phase becomes a milestone or a parent
  issue, as ST3 says. Done, dropped and moved tickets stay here as a frozen
  archive, and each open ticket's anchor stays, linking its issue.
  [Rules every phase keeps](#rules-every-phase-keeps) and the decisions stay
  as files, or move into the documents DOC2 writes.
- **Done when:** every open ticket's content is in its issue, and this file
  holds only the archive, the anchors and what stays a file. `project.yaml`'s
  `documents.plan` is `null` and `planning.source` names GitHub, the
  ecosystem's validator passes, nothing confidential is in any issue, since
  this repository is public, and the owner approved the cutover. Bringing
  tickets up to the ecosystem's ticket standard (`meta-eigenomar` ST4) isn't
  part of it: each ticket follows it when it is picked up.
- **Needs:** GitHub as the home of the backlog (`meta-eigenomar` ST3), which
  includes the ecosystem's own cutover first and the backlog's backup. DOC2 is
  a planning need: the plan's direction moves into the vision before this plan
  retires.

## Sequence and dependencies

The harness gates the writers, and the state root gates the network features.
An arrow runs from a prerequisite to the phase that needs it. The two
foundations are drawn thicker.

```mermaid
flowchart LR
  subgraph writers["the writers"]
    direction LR
    P1["Phase 1 · known debt<br/>F5–F13"] -->|"baselines after fixes"| P2["Phase 2 · harness<br/>H5a–H5d"]
    P2 -->|"fixtures for writers"| P4["Phase 4 · library manager<br/>L11–L14 and L5"]
    P2 --> P7["Phase 7 · Traktor, Serato<br/>X11, X2"]
    P4 -.->|"playlists, if built"| P7
  end
  subgraph network["the network features"]
    direction LR
    P0["Phase 0 · verify<br/>V1, V3–V9, V12"] -->|"V1: real login checked"| P3["Phase 3 · state root<br/>S5"]
    P3 -->|"cache"| P5["Phase 5 · enrichment and tagging<br/>G0, G9–G13, G17, G18"]
    P5 -->|"genres for scoring"| P6["Phase 6 · dig<br/>R11–R15"]
  end
  P2 -.->|"fixtures for G13"| P5
  classDef foundation stroke-width:3px
  class P2,P3 foundation
```

The top row leads to the writers and the bottom row to the network features.
The two tracks are independent, so they can be worked in parallel. The one
arrow between them is a need of one ticket: G13, the tag writer, needs H5d's
writer fixtures. No phase has a date yet. The gates in the decisions
table below sit inside the phases, not between the boxes. W15–W18, W24–W26, W30, W31, W33, W34, C4, C5, the
SET lane, DOC2, DOC11, SCM2, SCM11, MIG2, QA3 and the MI lane are outside both tracks. An arrow is a hard need only for the tickets of its phase
that use what it carries ([How this plan works](#how-this-plan-works)).

## Open decisions

These are yours to make. Each one blocks only the tickets in its row. When one
is made, its outcome and date go in its row, and the [log](#log) records it.
D1–D4 were made on 2026-11-13, D5–D6 on 2026-11-24 and D7 on 2026-11-30, so none in the table is open today.
A decision added since 2026-12-08 is written in its ticket's section instead, under a heading
starting `needs:`, in the shape the ecosystem's decision register reads: [G13](#g13)'s three,
G13.d1–G13.d3, are open.

| Id | Decision | Options | Recommendation | Blocks | Outcome |
| --- | --- | --- | --- | --- | --- |
| D1 | Where persistent state lives | The per-user folder, or `./state` in the project | The per-user folder, which `SELECTA_STATE_DIR` can override | [S5](#s5), and through it Phases 5 and 6 | The per-user folder, 2026-11-13: `%LOCALAPPDATA%\selecta` on Windows, `$XDG_STATE_HOME/selecta` (by default `~/.local/state/selecta`) on Linux, and `--state-dir` or `SELECTA_STATE_DIR` over either |
| D2 | Who writes playlists | selecta writes `master.db` itself, or hands off through Rekordbox XML or rbxport | Hand off first | [L5](#l5) | Hand off first, 2026-11-13. L5 records whether a writer of selecta's own is needed |
| D3 | `catalog`'s exit code for a failed audit | Any non-zero code | One that is not 2, since `--missing-metadata` already uses 2 for a path that is not a directory | F2, done | 1, 2026-11-13 |
| D4 | `dig` in the browser build | Never, or later | Later, and only once the sources are known to allow CORS | [R15](#r15) | Later, 2026-11-13. R15 stays parked until `dig` exists and its sources are checked for CORS |
| D5 | Where setcraft's logic lives | The page, in TypeScript, in both builds; or a Python feature run through Pyodide | The page: every edit would otherwise go through the worker, which handles one message at a time and is busy while a command runs | [SET1](#set1), and the lane through it | The page, 2026-11-24: `frontend/src/setcraft/`, in `selecta web` and the browser build alike. Python only reads the libraries the page cannot ([SET3](#set3), [SET4](#set4)) |
| D6 | What a reload keeps | Nothing; the tab's sessionStorage; or settings alone in localStorage | The tab's sessionStorage | [SET5](#set5) | The tab's sessionStorage, 2026-11-24: a reload or a crash keeps the session, closing the tab ends it, and what must outlive the tab is exported |
| D7 | Where `selecta web` puts a snapshot's reports | Write them under `out/` through a narrow server call; load only setcraft there; or hold them in the page | Write them under `out/`: the page needs no second table engine, and the reports land where their commands would have written them | [W25](#w25) | Write them under `out/`, 2026-11-30: one `POST`, behind every check the API has, under the output root only, replacing a file only when the user confirms. `selecta web` writes nothing else |

### Risks

- **The third-party APIs change.** Spotify, Discogs and Last.fm have each
  changed their access rules before. Each adapter must fail on its own, without
  breaking the command ([G11](#g11)).
- **A bug in a writer loses library data.** Four things guard against it: each
  writer is its own command, it backs up first, it refuses to run while
  Rekordbox has the file open, and its tests run on fixtures only ([H5d](#h5d)).
  The tag writer, [G13](#g13), is the first to modify audio files, and adds two
  more: it checks that each file's audio stream is unchanged after writing, and
  keeps the tags it replaced so that a run can be undone.
- **A long browser run stalled once, for no known cause.** One whole-library
  `duplicates` run stalled on 2026-10-24, and the three runs since have
  finished ([V6](#v6)).
- **There is no CI.** The harness catches only what someone remembers to run.

## How selecta is built and delivered

What the tickets above work within, and what none of them changes on its own:

- **Build:** `pip install -e ".[all]"`, the page with npm in `frontend/`, the
  browser build with `build_browser.py`, and the audio tools with
  `wasm/build.sh`.
- **Tests:** no unit tests. Changes are verified by measured runs on the
  reference clone (CLAUDE.md), and by [H5](#h5)'s harness: its quick, slow,
  full and browser tiers, and the writer fixtures the writers' tests run on.
- **CI:** none (see *Linux* below). **Branching:** work lands on `main`.
  **Releases:** none. The version is in `pyproject.toml`.
- **Deployment:** Cloudflare's build of this repository deploys
  selecta.eigenomar.com on every push to `main` (README, *Build and deploy*). It
  serves `dist/`, which the build makes, so a file added to the repository is
  not served unless the build copies it.
- **Documents:** the README, CLAUDE.md, `docs/rekordbox.md`, `docs/analyze.md`,
  and this plan.
- **License:** MIT ([LICENSE](../LICENSE)).

### Linux and other portability notes

**Linux.** selecta has no CI, and this plan accepts the gap. Two things run on
Linux today. Cloudflare's build runs `build_browser.py` on every deploy, which
covers `npm ci`, the page's type check and build, and the wheels. The browser
build runs every command's Python in Pyodide, on POSIX paths. [V8](#v8) adds one
native POSIX run. Otherwise native commands, and `selecta web`'s jobs and their
signals, are unchecked on Linux. CI could only install and build here, because
[H5](#h5) needs the reference library, which CI cannot have.

**Other notes.**

- **The audio tools build only on Linux or in WSL.** `wasm/build.sh` needs a
  POSIX shell for FFmpeg's `configure`, which the ecosystem's portability
  conventions allow for a third-party build whose outputs are committed with a
  record of what they were built from. `wasm/prebuilt/` is committed,
  `stamp.json` records its sources, `build_browser.py` refuses to ship the
  modules once one of them has changed, and the README says how to run
  `build.sh`. The gap is accepted under that rule.
- **The drive letter's case.** There are no tests to start from `c:\`.
  `selecta web` compares paths through `os.path.normcase`, so the case does not
  matter there. `catalog`'s audit makes its directory absolute first.
- **[S5](#s5)'s default.** `%LOCALAPPDATA%\selecta` on Windows and
  `$XDG_STATE_HOME/selecta`, by default `~/.local/state/selecta`, on Linux
  ([D1](#open-decisions)).
- **Line endings:** every text file is LF, in the index and on checkout
  (`.gitattributes`).

## Log

- **2026-12-17 · MI1** · Added: the MI lane, music intelligence, and its
  first ticket, the assessment that places it in what selecta has before
  anything is built, from the developer's idea of 2026-12-16 to group the
  library's tracks "based on how they feel like, i.e., what vibe to dj them
  for". Its capability areas, candidates, evaluation and open questions
  are the idea's. P3, ready. Its issue,
  [#85](https://github.com/eigenomarksamy/selecta/issues/85).
- **2026-12-16 · H5d** · Done: the writer fixtures, the frozen `master.db`
  and 12 tracks of the clone in six duplicate pairs, handed to a writer's test
  as fresh copies by `harness/writer_fixtures.py`, with the originals checked
  before every write, read-only while it runs and hashed after. Its test
  writes to every copy and passes, and the same writes on the originals fail
  before the first. L12 and X11 can start, the writers' first tickets that
  need nothing else. Its issue,
  [#61](https://github.com/eigenomarksamy/selecta/issues/61), closes.
- **2026-12-16 · H5c** · Done: the browser tier, the committed
  `puppeteer-core` driver run by the harness against `wrangler dev`, with
  `catalog` and `analyze` matching native once paths are mapped and failing
  when the tab's listing order is reversed. Its times were taken beside the
  slow and full tiers' runs, at the developer's choice, so they read slow. Its
  issue, [#60](https://github.com/eigenomarksamy/selecta/issues/60), closes.
- **2026-12-16 · H5b** · Done: the slow tier, about 13 minutes, and the full
  tier, 37m48s, each passing twice with identical hashes, and the slow tier
  failing on a raised fingerprint bar. The frozen `master.db`'s fingerprint
  report fell from 16 groups to 1, as 29 files it names left the music folder.
  The developer decided to record that and to add the same report on the
  clone's `export.pdb`, 131 groups, whose inputs never move. The first attempt,
  on 2026-12-05, was discarded unfinished. Its issue,
  [#10](https://github.com/eigenomarksamy/selecta/issues/10), closes.
- **2026-12-13 · SET7** · Done: building a set by slots, the default with a
  target length, 30 from 2:00 at 4:00, each with a purpose and candidates,
  one chosen by mouse or keyboard alone, the filled, incomplete and empty
  slots counted, and free-form after a question, checked in both builds
  against the same counts in Node on the developer's XML. SET8 can start.
  Its issue, [#47](https://github.com/eigenomarksamy/selecta/issues/47),
  closes.
- **2026-12-13 · SET14** · Done: suggestions by key and BPM for a place in
  a set, an empty slot, a gap or a track of a flagged transition, ranked by
  the move and then the BPM, from the library or the pool alone, every move
  named as DJs name it, with four more moves a set can switch on (the
  developer's request, which revises the lane's line on strategies beyond
  Camelot's conventional moves), checked in
  both builds against the same ranking run in Node on the developer's XML,
  and appearing in about 44 ms. Its issue,
  [#54](https://github.com/eigenomarksamy/selecta/issues/54), closes.
- **2026-12-10 · SET20** · Done: the library's *Mixes with* filter, by SET9's
  rules, around a set's track or any row, checked in both builds against
  the same rules run in Node on the developer's XML. Its issue,
  [#70](https://github.com/eigenomarksamy/selecta/issues/70), closes.
- **2026-12-10 · SET9** · Done: transition checks by key and BPM, and one
  list of warnings per set, each acknowledged or dismissed on its own,
  checked in both builds on a set from the developer's XML. Its issue,
  [#49](https://github.com/eigenomarksamy/selecta/issues/49), closes.
- **2026-12-10 · SET23** · Added from the developer's question, "a way to
  export the pool + order and another to export set only": the playlist
  exports hold the order alone, and the pool leaves the tab only in
  setcraft's own file. SET23 adds the order then the pool, and the pool
  alone, to all three formats, and needs nothing. It is P3, as most of the
  lane. Its issue is
  [#84](https://github.com/eigenomarksamy/selecta/issues/84), `ready`,
  `feature` and `s`.
- **2026-12-10 · W34** · Added from the developer's idea, "allow sorting by
  each of the parameters in the reports of selecta": the plain table sorts by
  any column already, so W34 brings the quality, duplicates and playlist diff
  views up to it, with no report file changed. Its issue is
  [#83](https://github.com/eigenomarksamy/selecta/issues/83), `ready`, P2,
  `feature` and `m`.
- **2026-12-09 · W26** · Three of its design questions settled by the
  developer: the sidebar is grouped by what the user wants to do, not by
  command; setcraft sits inside the group for curating music rather than as a
  group of its own; and the page's own text stays lowercase, as today.
- **2026-12-08 · G13, G17, G18, W33** · Added at the developer's request, for
  automatic tagging as OneTagger does it: Phase 5 becomes enrichment and
  tagging. G12's report, now `selecta enrich`, proposes a value for each field
  the writer can write, beside the file's current one, and grows from s to m.
  G17 identifies by AcoustID fingerprint the tracks the tags and file names
  leave unidentified, and G0 adds AcoustID to the source table. G18 proposes
  BPM and key from Rekordbox's analysis. G13 is no longer parked: it is
  `selecta tag`, which applies a reviewed report, sized l, with three decisions
  open, G13.d1–G13.d3, the first decisions written in the shape the ecosystem's
  decision register reads. W33 reviews the report on the page. All are P3, as
  their phase and C5 are. G13's need of H5d is the one arrow between the two
  tracks. The new issues are G17's
  [#80](https://github.com/eigenomarksamy/selecta/issues/80), G18's
  [#81](https://github.com/eigenomarksamy/selecta/issues/81) and W33's
  [#82](https://github.com/eigenomarksamy/selecta/issues/82), `blocked`,
  `feature`, and `m`, `s` and `m`. G12's
  [#21](https://github.com/eigenomarksamy/selecta/issues/21) is sized `m`, and
  G13's [#22](https://github.com/eigenomarksamy/selecta/issues/22) `l`, now
  blocked by S5's [#11](https://github.com/eigenomarksamy/selecta/issues/11)
  too.

- **2026-12-06 · plan** · The priorities follow the Project, where the
  developer raised W26 to P1 and SET19 to P2, and F12 to P1, which its
  phase already gave it. The paragraph also says what the Project already
  held: V12 is P2, though in Phase 0, and QA3, in a lane outside the phases,
  is P2.
- **2026-12-06 · QA3** · Added at the developer's request, from a session in
  `meta-eigenomar`, in a new lane outside the phases: a unit suite for the
  Python package that needs no music, database or network, run in CI with
  `frontend/`'s tests on every pull request, now that `main` accepts outside
  changes only through a pull request. It needs nothing. Its issue is
  [#79](https://github.com/eigenomarksamy/selecta/issues/79), `ready`, `infra` and `m`.

- **2026-12-05 · F12** · Done: The Checkpoint, You & Me and Slyd are `owned`
  on that playlist's folder. `...Baby One More Time` was left out by Chrome's
  folder picker, which skips a name starting with two dots, so the guide now
  says so and what to do. The self-playlist's 3,621 `owned` and 6 `maybe` are
  recorded with `--update`, and the synthetic playlist is unchanged. Its issue
  [#75](https://github.com/eigenomarksamy/selecta/issues/75) closes.

- **2026-12-05 · SCM11** · Added at the developer's request: revisit the
  audio tools' Linux-or-WSL build, committed in `wasm/prebuilt/`, and keep it
  or choose another way. It needs nothing, and comes after SCM2 if CI is the
  answer. P2, as SCM2 is. Its issue is
  [#77](https://github.com/eigenomarksamy/selecta/issues/77), `ready`, `infra`
  and `s`.

- **2026-12-05 · F13** · Added at the developer's request, from what H5b's
  slow tier found: `rekordbox` trusts the paths a library holds and names no
  track whose file is gone, so six files moved or renamed on purpose showed
  only as a fingerprint count, and one duplicate group of 16 dropped out. F13
  makes `rekordbox` name them, read-only. P2, as F12 is, though Phase 1 is P1.
  Its issue is [#76](https://github.com/eigenomarksamy/selecta/issues/76),
  `ready`, `maintenance` and `s`.

- **2026-12-05 · F12** · Added, from a playlist run in the browser build
  with three tracks the folder has reported `missing` and Slyd by `!!!` as a
  `maybe`. The three matching bugs are fixed in the working tree. Old and new
  matching compared on the reference clone, 3,664 files: the self-playlist
  moves from 3,619 to 3,621 `owned` and from 8 to 6 `maybe`, Slyd by `!!!` and
  Utopia by `☺`, both artists made only of symbols. The synthetic playlist is
  unchanged at 48 of 48. Still open: the harness's `--update`, and why the
  browser build misses `...Baby One More Time.mp3`. Its issue is
  [#75](https://github.com/eigenomarksamy/selecta/issues/75), `ready`, `bug`
  and `s`.

- **2026-12-05 · SET21, SET22** · Added, from the developer's idea of
  filtering the library by "the playlists to look through or not look
  through" when adding tracks to a set or its pool, and sorting by album and
  by those playlists. Refined with the developer: the playlists are setcraft's
  sets alone, every set in the session, made in setcraft or imported from
  setcraft's file, a collection XML, Rekordbox's `.txt`, an `.m3u8` or a
  tracklist, with a track's sets found automatically; and tracks can become a
  new set through a wizard, if the user wants. SET21 is the filter, its column
  and the album, and needs nothing; SET22 is the wizard, and needs SET21. Both
  are P3, as the rest of the lane. Their issues are
  [#73](https://github.com/eigenomarksamy/selecta/issues/73) (SET21), `ready`,
  and [#74](https://github.com/eigenomarksamy/selecta/issues/74) (SET22),
  blocked by #73, both `feature` and `m`.

- **2026-12-05 · W30, W31** · Added, from the developer's idea of report
  caches and a report viewer: "up to 5 reports per feature should be kept
  until the (web) session ends", with a toggle that keeps one regardless, and
  reports "viewed on the tool" and downloaded. W30 keeps each command's last
  five reports in the browser build's tab, and the ones pinned, with the
  figures confirmed by measuring the tab's memory. W31 downloads any report as
  the file its command wrote, and opens a saved one in its view in the browser
  build. Both need nothing, and are P2, as the W lane is. Their issues are
  [#71](https://github.com/eigenomarksamy/selecta/issues/71) (W30) and
  [#72](https://github.com/eigenomarksamy/selecta/issues/72) (W31), `ready`,
  `feature` and `m`.

- **2026-12-04 · DOC11** · Done: a user guide of how-tos by what the user
  wants to do, in `docs/guide/` and at `#/guide` in both builds, linked from
  each command's form, report view and setcraft. Each how-to was followed as
  written in both builds and on the live site, which found a `rekordbox` step
  the command refused, fixed in the guide; the developer checked the Spotify
  login and the Rekordbox import by hand.

- **2026-12-04 · SET19, SET20** · SET19 changed at the developer's word: it
  estimates whichever value a track lacks, decodes only what `--known-from`'s
  Rekordbox source cannot fill, and SET18's fill replaces an estimate with
  Rekordbox's value. SET20 added, from the developer's request: a *Mixes
  with* filter in the library's table, keeping the tracks a chosen one can
  mix into by SET9's key and BPM rules. It needs SET9, and is P3, as the
  rest of the lane.

- **2026-12-04 · W26** · Added, from the developer's request: the page
  redesigned, its looks and its structure, from a design document the
  developer approves first, in both builds, keeping React alone and the CSP
  closed. The W lane is now changes to the page, not only small ones.

- **2026-12-02 · F11** · Added and done, from the developer's report of a
  playlist whose tracks in the folder all came out `missing`: three parsing
  bugs fixed (a part sharing a bracket with a version, artists joined by
  "and", a filename's last " - "), and a near title or a near artist is now a
  `maybe` naming the file, never `owned`. The quick tier moved only in the
  self-playlist's one `missing` row, now a near-title `maybe`.

- **2026-12-02 · DOC11** · Added, from the developer's request: a user guide
  in the page and in `docs/guide/`, short how-tos grouped by what the user
  wants to do, each linked from the form or view it explains.

- **2026-12-01 · SET13** · Done: setcraft imports a set in its order from a
  tracklist, an `.m3u8`, Rekordbox's playlist `.txt` or a collection XML's
  playlists, and lists what it could not match, with its candidates, to
  resolve by hand, on the import and on the set's page. The developer's seven
  `.txt` exports equal the XML's playlists. Checked in both builds.

- **2026-12-01 · SET18** · Done: a library read from tags fills its missing
  BPMs and keys from the USB's `export.pdb` report or the collection XML, by
  path in `selecta web` and by the path's tail in a tab, and is left lacking
  a value only where its source does. Checked in both builds; the check found
  the fill box's notice outliving its library, fixed.

- **2026-11-30 · SET17** · Done: a set's page holds the library, so a set is
  built without leaving it, and the home page leads to setcraft. Checked in
  both builds and on the live site. Found that Cloudflare injects its
  JavaScript detections into the live page, which the CSP blocks.

- **2026-11-30 · SET13** · Changed at the developer's request: it also
  imports Rekordbox's playlist `.txt` export, and it is P2.

- **2026-11-30 · W25, D7** · Added, from the developer's request: the page's
  work, setcraft and the reports, saved as one `.selecta` snapshot and opened
  again, in both builds. D7 decided at once by the developer: `selecta web`
  writes a snapshot's reports under `out/` through one narrow call.

- **2026-11-30 · SET12** · Done: a set's order exports as plain text, `.m3u8`
  and one self-contained HTML document, and setcraft has its sidebar entry,
  which completes its first version. Both `.m3u8`s, from the developer's XML
  and from a folder in a tab, imported into Rekordbox as playlists in order
  with no track added. The CSP is unchanged.
- **2026-11-30 · SET17** · Added: the developer's comments on the first
  version, a way between a set and the library both ways, and setcraft on the
  home page. Changed the same day at the developer's word: the library is
  shown inside the set, so building one never leaves it, and the size is `m`.
- **2026-11-30 · SET18, SET19** · Added, from the developer's comment that a
  library read from a folder lacks half its BPMs: the gaps filled from
  Rekordbox's analysis, with the loader explaining them, and an estimate from
  the audio in `selecta library` where Rekordbox has none.

- **2026-11-30 · W17** · Done: a `playlist-export` CSV opens under a bar that
  copies its tracks as `Artist - Track` or `Track - Artist` lines, in the
  CSV's order, with the order remembered. Checked in `selecta web` on a
  130-track fixture and by hand on selecta.eigenomar.com. The CSP is unchanged.
- **2026-11-30 · SET4** · Done: `selecta library` reads one source, the local
  or a given `master.db`, a USB's `export.pdb` or a folder's tags, into
  `out/library/library_<name>.json`, and setcraft opens it from the report
  list or from disk, in both builds. 3,795, 3,664 and 3,664 tracks, each equal
  to `rekordbox --export-csv`'s on the same source, and byte-identical in a tab
  once paths are mapped. Found that `rekordbox`'s tracks read from tags beside
  `export.pdb`'s rows reuse the rows' ids, 64 of them on the reference USB;
  the library names such tracks by path, and `rekordbox` is unchanged. 62
  tests in `npm test`; the harness's quick and slow tiers pass unchanged.
- **2026-11-30 · SET6** · Done: a set's order, as its slots, each track a slot
  of its own until SET7, and its pool, filled from the library to the end, a
  position or the pool, and reordered by dragging and by keyboard alone. A
  track's playing BPM, playing length and note sit beside its own values, and
  a repeat is flagged. 55 tests in `npm test`. Checked in both builds with
  Chrome, the browser build under the deployed headers.
- **2026-11-30 · SET5** · Done: setcraft's own format, `<name>.setcraft.json`,
  version 1, with export, import, upgrade and refusal of a newer version, and
  the tab's autosave in the same format, so a reload keeps the session and
  closing the tab ends it. An import matches by id, path, then artist, title
  and length, and lists what it cannot. 47 tests in `npm test`. Checked in both
  builds with Chrome, the browser build under the deployed headers.
- **2026-11-30 · SET3** · Done. `rekordbox`'s four-tier source resolution is
  `core/rekordbox_tracks.py`, so SET4's `selecta library` can read through it
  without importing a sibling, and it reports through a `log` callable that
  `rekordbox` passes `print`. The harness's quick tier and slow tier pass
  unchanged, and `selecta --help` works with no extras installed.
- **2026-11-30 · F10** · Done. One test in `core.rekordbox_db` for a row that
  names a file, which `quality`'s loop and `rekordbox`'s two ask, skips the
  frozen `master.db`'s 8 Spotify streaming entries, so `rekordbox` loads 3,795
  tracks, the collection XML's 3,795. The harness moved only in its three
  frozen `master.db` checks, every duplicate group unchanged, and the new
  counts were recorded with `--update`. SET3's *done when* quotes them.
- **2026-11-30 · plan** · F10 added as a bug, at the developer's request:
  SET2's check found that the frozen `master.db`'s 3,803 tracks hold 8 Spotify
  streaming entries, read as tracks with encrypted titles, because the loaders
  take only an empty `FolderPath` for a streaming entry. P1, like the rest of
  Phase 1, and SET3 comes after it.
- **2026-11-30 · SET2** · Done: a Rekordbox collection XML is setcraft's
  library, read in the tab, with keys read in Camelot, Open Key and musical
  names, every track's missing fields flagged, and a library view that
  searches, sorts and filters. The developer's XML reads as 3,795 tracks, 15
  flagged; the frozen `master.db`'s 8 more are Spotify streaming entries the XML
  leaves out. Loading a library again keeps every set, matching by id, then by
  path, and flags what it lacks. Tracks can be added to a set's pool ahead of
  SET6. 34 tests in `npm test`. Checked in both builds with Chrome, the browser
  build under the deployed headers.
- **2026-11-29 · SET1** · Done: setcraft's area at `#/sets`, with no sidebar
  entry yet, its model as plain data, a set's properties, and `npm test`,
  selecta's first unit tests (14). The artwork is drawn on a canvas, because the
  browser CSP blocks a data URL in an `<img>`, and the CSP is unchanged. Two
  classes lost their constructor parameter properties for
  `erasableSyntaxOnly`. Checked in both builds with Chrome, the browser build
  under the deployed headers.
- **2026-11-29 · SET lane** · Prepared for focused work at the developer's
  request. The harness now covers what SET3 must keep byte-identical: three
  `rekordbox` checks added to the quick tier, on the frozen `master.db` and on
  the reference clone's own `export.pdb`, and the fingerprint duplicate report
  as the slow tier's first check. All pass, twice with identical hashes. On the
  frozen copy's 3,803 tracks that report finds 16 groups, where the 3,514-track
  library of SET3's old *done when* had 6, so SET3 now checks against the
  harness. Setcraft stays out of the sidebar until its first version is
  complete, so its tickets can ship as they are done.
- **2026-11-29 · H5 split** · At the developer's request, H5 split into H5a,
  the quick tier, done, and three open parts: H5b, the slow and full tiers,
  which takes H5's issue; H5c, the browser tier; and H5d, the writer fixtures.
  L12, L14, G13, X11 and X2 now need H5d, the part their tests use, instead of
  all of H5.
- **2026-11-29 · H5a** · The quick tier is built: `harness/regress.py` runs
  seven checks on the reference clone and compares their exit codes, counts and
  report hashes, with the clone's root taken out, against
  `harness/baseline.json`. It passes in about 2.5 minutes, twice with identical
  hashes, and fails when `CLIP_RATE_PCT` moves. The quick tier gained a
  `quality --limit 40` sample, since its *done when* needs a `quality` check.
  Two findings: the local library has grown to 3,803 tracks from the 3,514 its
  baseline was measured on, so the harness reads a frozen copy; and a
  synthetic playlist, built from the clone with each row's answer, catches a
  bug in matching's shared normalization that the self-playlist cannot, since
  that bug lands on both of its sides alike.
- **2026-11-29 · V9, V12** · V9 done. WebKit on Windows fails about half
  the reads of a picked file whose modification time is an exact whole
  second, as every file copied from a FAT USB has, because it compares each
  read's time with the pick's through a conversion that can land a second
  early. The worker now retries a read that fails with `NotFoundError`, up to
  64 times, and `catalog` over the whole clone exits 0 in WebKit 27.2 with
  3,840 tracks. The measurements are in V9's result. V12 added at the
  developer's request, to time that run once V9 is deployed.
- **2026-11-27 · W15** · Done: a button back to eigenomar.com at the foot of
  the browser build's sidebar, opening a new tab, and at the end of the
  sidebar's row on a phone. The CSP is unchanged.
- **2026-11-27 · W18** · Done: the tab icon is the ecosystem's, the lambda on
  a light-blue tile (shared decision SD5), in place of the record. Checked in
  `selecta web` and in the browser build under its CSP, which is unchanged.
- **2026-11-27 · plan** · MIG2 added at the owner's request: this
  repository's cutover to GitHub as the home of its backlog, the ecosystem's
  standard `meta-eigenomar` ST3, whose decisions were made that day. It needs
  ST3, so its issue waits as `blocked`.
- **2026-11-26 · plan** · W24 added at the developer's request: an option in
  `playlist-diff`, a checkbox on the page, that also lists the folder's tracks
  that aren't in the playlist, in `extra_<playlist>.csv` and a fifth tab. Its
  issue is [#58](https://github.com/eigenomarksamy/selecta/issues/58), `ready`,
  P2, `feature` and `s`.
- **2026-11-26 · plan** · Renamed, since the ecosystem's lanes are numbered
  across its repositories: C4 from `C1`, C5 from `C2`, DOC2 from `DOC1`, G9 from
  `G1`, G10 from `G2`, G11 from `G3`, G12 from `G4`, G13 from `G5`, H5 from
  `H1`, L11 from `L1`, L12 from `L2`, L13 from `L3`, L14 from `L4`, R11 from
  `R1`, R12 from `R2`, R13 from `R3`, R14 from `R4`, R15 from `R5`, S5 from
  `S1`, SCM2 from `SCM1`, W15 from `W1`, W16 from `W2`, W17 from `W3`, W18 from
  `W4`, X11 from `X1`. Their anchors, headings, references and issues changed
  with them.
- **2026-11-24 · V3, V9** · V3 done, by a session against
  selecta.eigenomar.com, headless, with Playwright 1.64.1's Firefox 157.0 and
  WebKit 27.2 on Windows. Both are cross-origin isolated, have
  SharedArrayBuffer and no `showDirectoryPicker`, so **Choose folder…** opens
  the `webkitdirectory` input. **Firefox:** picked the reference clone (3,856
  audio files, 10,996 analysis files) in 13–20 s. `catalog` over it exited 0
  in 14–17 s, with 3,840 tracks written, and its CSV and cross-validation were
  identical to a native run once paths were mapped and line endings ignored.
  A `catalog` over the clone, cancelled 4 s in, stopped 0.93 s after the click:
  cancelled, exit code 130, through the interrupt, not a restart. The earlier
  report was kept, and a rerun succeeded. Eight more small runs all passed.
  **WebKit:** picked the clone in 9 s, booted Python in its module worker in
  about 4 s, and ran `catalog` on a 1,001-file folder 6 of 6 times in 9–12 s.
  Three cancels 2.5 s into that run stopped in 0.33–0.36 s, exit code 130,
  through the interrupt, with the earlier report kept. But every run over the
  clone itself failed at its first read with Pyodide's fatal
  `NotFoundError`, which became V9 with what was ruled out. **Picked counts:**
  every browser counts the clone's 192 hidden `._` stubs: Chromium 156 picked
  3,856 audio files too, and wrote native's 3,840 tracks. **Console:**
  Cloudflare injects an inline script into every page the site serves, its
  challenge platform's JavaScript detections, which the page's CSP blocks, so
  every browser logs one CSP error that isn't selecta's. Firefox also logs a
  Report-Only CSP that the site's headers don't carry, which blocks nothing.
  The developer chose to log both for now.
- **2026-11-24 · V8** · Done. **Windows**, with Claude Code's
  `PYTHONIOENCODING` removed: `quality --no-rekordbox` on a folder `V8 강남 Я`
  holding `Я не хочу знать.mp3` and `橄欖樹.mp3` from the clone and a broken
  `깨진.mp3`, redirected with PowerShell's `>` and cmd's `>`. Both exited 0
  with byte-identical reports, two files measured and the third flagged
  `undecodable`. The folder and the broken file's path printed as `\uXXXX`.
  `playlist-export`, redirected with PowerShell's `>`, read the playlist
  `강남스타일 셋 Я`, with an owner named in Hangul and Greek, from a fake Spotify set through
  `core.spotify`'s two hooks. It exited 0, printed the name, owner and output
  path as `\uXXXX`, and wrote the CSV under its own name with the real titles.
  **POSIX**, in WSL's Ubuntu 22.04 with Python 3.10.12, installed from
  `git archive` of 32d3264: `playlist-export` as above and `catalog` on the same
  folder, redirected, under `C.UTF-8`, `LC_ALL=C` and `PYTHONIOENCODING=ascii`.
  All six exited 0 with reports identical across the three, and the playlist
  CSV was byte-identical to the Windows one. Names printed as themselves under
  UTF-8 and as `\uXXXX` under ASCII. `quality` wasn't run on POSIX: WSL has no
  ffprobe, and installing one needs `sudo`.
- **2026-11-24 · V3** · Decided: Playwright's WebKit on Windows stands in for
  Safari. It's the same engine but not Safari itself, so the README will say
  real Safari is untested. That lets a session close V3 without an Apple
  device. Firefox is checked through Playwright's Firefox.
- **2026-11-24 · V5, V7** · Done, by hand on selecta.eigenomar.com, following
  [system tests](system-tests.md) 5.1–5.2 and 7.1–7.3. The developer
  confirmed that every scenario passed and nothing failed, so the README
  records no new limit. Their figures weren't noted, so this entry holds no
  measurement. 5.1's pass means it matched native's 446 candidate pairs and
  131 groups over 3,664 tracks, and 5.2's pass means the long mix's row matched
  native's. 7.3 was checked as a run held up by its first install, and the
  exact case of a run queued behind another call stays with H1. Phase 0 has
  V3 and V8 left.
- **2026-11-24 · SET1–SET16, D5, D6** · Added, from the developer's idea:
  setcraft, a part of the page that composes, checks and documents DJ sets
  from a library, and exports them. It never mixes, analyses audio or changes
  a file or a tag. D5 puts its logic in the page, in both builds, and D6 keeps
  a session in the tab's sessionStorage, so a reload keeps it and closing the
  tab ends it. The first version reads a Rekordbox XML in the page (SET2), and
  `master.db`, `export.pdb` and folders through a new read-only command,
  `selecta library` (SET4), once `rekordbox`'s readers move to `core` (SET3).
  The idea's later extensions, automatic generation and ordering among them,
  are listed in the lane and are not tickets.
- **2026-11-21 · V4** · Done, by hand on selecta.eigenomar.com, following
  [system tests](system-tests.md#v4--real-pickers) 4.1–4.5. 4.1:
  **Choose folder…** on a small folder, then `catalog`. 4.2 and 4.3: `D:\`
  through **Choose folder…** and through *use the other picker*, then
  `rekordbox --export-csv`. 4.4 and 4.5: the real `master.db`, picked through
  the Windows file dialog by typing `%APPDATA%\Pioneer\rekordbox`, then
  `quality --limit 20` on `D:\`, with Rekordbox closed and then open. Every pick
  mounted, every run passed, and nothing failed. The only thing noted is the
  browser's own *upload* wording for the other picker. The README already
  explains it, and the developer chose not to change the page's help text for
  it. The same day, `docs/system-tests.md` was added for V4, V5 and V7, with
  native baselines for V5 from the reference clone.
- **2026-11-20 · V6** · Done. `duplicates` over the reference USB's 3,664
  tracks in headless Edge 158.0.4370.33 through `puppeteer-core`, against
  `wrangler dev` with the CSP and isolation enforced, the USB picked through
  *use the other picker*, a fresh profile per run. Both runs finished, in
  21.4 and 24.4 min, against 30.5 min in Edge 155. Each read 3,664 tracks,
  found 64,157 candidate pairs, confirmed 178 and reported 158 groups, with 9
  of 3,622 tracks unfingerprintable, as native. Zero console errors. The
  renderer used 1,282 and 1,450 CPU-seconds, about one core throughout. The
  driver sampled every Edge process's CPU every 10 s and would have captured
  the worker's call stack after 4 minutes with no progress and almost no CPU.
  It never did. The first stall, on 2026-10-24: the developer suspected the
  VS Code session driving it, which did restart for an update between 18:06
  and 18:18, and the machine did not sleep during the run. But at one core,
  the stalled renderer's 1,627 CPU-seconds put the stall near 17:55, before
  the restart, so its cause stays unknown. The driver is not in the tree
  ([H1](#h5)'s browser tier will commit one).
- **2026-11-20 · W3, W4, C1, C2** · Added, from the developer's ideas. W3
  copies a `playlist-export` report as a list of `artist - track` lines, on
  the page only. W4 takes the ecosystem's tab icon (shared decision SD5),
  which replaces the record. The C lane is new: `convert` writes 320 kbps MP3s
  of lossless files into a mirrored folder that must be named, FLAC first
  (C1), then WAV, AIFF and ALAC (C2). It is left out of the browser build,
  whose ffmpeg has no encoder.
- **2026-11-20 · F9** · Done. `browser.boot`'s mount rules gain
  `export_pdb`, from `core.pdb.EXPORT_PDB`, and `keepForMount` keeps that file,
  whichever folder above it is picked. The reference USB now mounts 14,852 of
  its 29,593 files, one more than before. Checked in headless Edge through
  `puppeteer-core` against `wrangler dev`, with the CSP and isolation
  enforced, the USB picked through *use the other picker* and no `master.db`
  picked. `rekordbox --usb-path --export-csv`: 5 s, "3586 USB track(s) with
  exported analysis, 78 via ID3 only", as native, and its `tracks.csv` is
  byte-identical to native's from the same export (189,143 bytes).
  `quality --limit 100`: 7m15s, 100 of 100 matched by path. Against native's
  run on the same export, with paths mapped, every `rb_` column and every
  issue is identical, and only `clipped_samples` moves, by 1–4 in 11 rows,
  the MP3 decoding difference already recorded for the browser build. Zero
  console errors. The driver is not in the tree, as for the earlier checks
  ([H1](#h5)'s browser tier will commit one).
- **2026-11-20 · F8** · Done. The `rekordbox` and `analyze` extras are
  bounded `pyrekordbox>=0.4.0,<0.5`, the same line as the browser build's 0.4.4
  pin. A fresh venv's `pip install -e ".[all]"` installs pyrekordbox 0.4.4 and
  sqlcipher3. In it, `rekordbox --db-path <the local master.db> --export-csv`
  loads 3,514 tracks, with BPM on 3,504 and key on all, in 3 s, and two runs
  are byte-identical. `quality --limit 100` on the reference clone reads the
  local library's 3,514 files and matches 86 of the 100 by name and size. Its
  report differs from F6's run of the USB's export only in the `rb_` columns,
  the 14 files the local library does not match, and two rekordbox bitrate
  flags the export's claims raise. With 0.5.0 installed, `open_database` raises
  `UnsupportedPyrekordbox`: `quality` says "pyrekordbox 0.5.0 is installed, but
  selecta reads master.db with pyrekordbox 0.4" and falls back to the USB's
  export, and `rekordbox` says the same for each tier. Before, both said
  `pyrekordbox.db6 is not installed`. A pyrekordbox that is missing entirely
  is still reported as not installed. The browser build is unchanged.
- **2026-11-20 · plan** · F8 and F9 added as bugs, at the owner's request:
  two gaps F6's work found. pyrekordbox 0.5.0, which the extras allow, cannot
  open `master.db`, and the browser build does not mount `export.pdb`.
- **2026-11-20 · F6** · Done. `export.pdb` is plain DeviceSQL, not encrypted
  as the README said, so `core/pdb.py` reads it with the stdlib, from Deep
  Symmetry's published layout. The oracle is rbxport at `d0ff75b` (1.10.0,
  2026-11-07), cloned and built in WSL outside the tree with its pinned Rust
  1.99.0: a small crate over `rbl-pdb` prints every row as JSON. On the
  reference USB the two readers agree on 3,587 tracks, 141 genres, 3,393
  artists, 3,081 albums, 1,432 labels and 24 keys, 91,469 cells in file order,
  including 85 titles in UTF-16. The one disagreement was a name:
  `rbl-pdb`'s `date_added` is string slot 15, Deep Symmetry's analysis date,
  later than slot 10 on the 144 tracks analysed again, and both are kept. A
  file that is not a PDB, a truncated one, a looping or foreign page chain and
  an out-of-range string each raise `PdbError`. `quality` on the clone alone,
  with no local library readable: 54m46s, 3,663 of 3,664 measured (the same
  undecodable AIFF), **3,586 matched by path** (it matched 0 before); the 78
  others have no row in the export. Flagged 533: rekordbox bitrate 120 (94 of
  them claimed at 32 kbps, the VBR pattern the local library shows), and the
  other kinds exactly the baseline's. On 100 files the report differs from
  `HEAD` only in the `rb_` columns and in two rekordbox bitrate flags. The
  local library stays the first source, so its baseline cannot move.
  `rekordbox --usb-path` on the clone alone now has BPM on 3,617 of 3,664
  tracks, against 1,814 from tags, and the same `tracks.csv` through
  `--db-path export.pdb`. Not done here: the browser build does not mount
  `export.pdb`, and `exportLibrary.db` is not read.
- **2026-11-20 · plan** · W2 added, at the owner's request: the quality view
  names its issues but never explains them. The explanations go on each issue,
  shown on hover and on focus, and in a table on the page. An info page of
  their own was the third option, and it was not chosen.
- **2026-11-19 · F5** · Done. The name reaches fpcalc intact: a Python child
  given the same argv reads it whole and finds the file. fpcalc 1.6.1 opens
  Cyrillic and Korean names, so it converts its wide argv to UTF-8 for FFmpeg,
  and a lone surrogate has no UTF-8 form, so it was replaced and FFmpeg
  reported "No such file". `compute` now copies such a file into a
  `paths.scratch` under `tmp/`, fingerprints the copy, and deletes it once
  fpcalc exits. This happens only on Windows: on POSIX the
  escaped bytes reach fpcalc unchanged, and the browser build is POSIX. It is a
  copy rather than a hard link, because a link needs `tmp/` on the library's
  volume, and FAT and exFAT have none. Fixtures: two tracks, each saved as
  `high \ud800 surrogate.mp3` or `low \udc00 surrogate.mp3` and under a plain
  name. Each fingerprints, with all 948 integers and the duration identical to
  its copy's, and `tmp/` is empty afterwards. `duplicates` on the four files
  went from 2 unfingerprintable and 0 groups to 0 and 2 groups. A file that
  vanishes before the copy fingerprints as None, and a missing fpcalc still
  raises. On a local folder of 646 files with no such name (2,084 candidate
  pairs, 265 groups, 1m40s), the CSV, the JSON and the log are byte-identical
  before and after. The reference clone has no such name, so its baseline
  cannot move, and it was not rerun.
- **2026-11-19 · V1** · Done, checked by hand by the owner with their own
  Spotify app and client ID: `playlist-export` and `playlist-diff` each read a
  real playlist from the CLI, from `selecta web` and from the browser build at
  selecta.eigenomar.com, and an account that is not on the app's user list got
  the `/me` 403 message. Nothing failed. S1, which needed V1, can start.
- **2026-11-19 · F7** · Done: the ffmpeg tool is `selecta_ffmpeg`, in
  `wasm/selecta_ffmpeg.c`, its error messages, `build.sh`, `build_browser.py`'s
  `TOOL_FILES` and `TOOL_SOURCES`, `tools.ts`'s `TOOL_FILES`, and the README's
  and CLAUDE.md's lines. `build.sh`'s cache folder is `selecta-ffmpeg-wasm` and
  its comment names `selecta.core.tools`. The rebuild in WSL took 2m38s, with
  the old cache's Emscripten and tarballs copied in, so FFmpeg was configured
  afresh: ffprobe embeds its configure line, which named the old cache folder.
  `fpcalc.wasm` and every `.mjs` but the renamed one came out byte-identical,
  and `build_browser.py --no-install` accepts the new stamp. `git grep -i` for
  the old prefix finds only this plan. Checked on 23 local files (10 MP3, 4 WAV,
  2 M4A, 4 FLAC, 3 AIFF), with each tool run in Node through the same glue and
  calls as `tools.ts`: fpcalc's and ffprobe's output and the ffmpeg tool's
  samples are byte-identical to the old modules', and its stderr differs only
  in heap addresses, each 0x10 higher. `quality --no-rekordbox --jobs 1` on the
  23 files, with `core.tools.runner` set to the WebAssembly tools as
  `selecta.browser` sets it, writes a byte-identical report on the old and new
  modules. Under `wrangler dev` the page serves `tools/<hash>/selecta_ffmpeg`
  with its COOP, COEP and immutable caching, and the old name is a 404. Not
  done: a `quality` run through the page's own form.
- **2026-11-19 · V1** · The Spotify app lists `https://selecta.eigenomar.com/`
  among its redirect URIs, and the owner logged in from the live site. V1's
  check, both commands from all three front ends and the `/me` 403, is still
  to run.
- **2026-11-18 · plan** · F7 added, at the owner's request: the ffmpeg tool,
  its build's cache folder and a comment still carry the old prefix, and
  renaming them means rebuilding `wasm/prebuilt/`.
- **2026-11-18 · plan** · This plan starts in this repository with its open
  tickets, each keeping its id, anchor and issue, the decisions D1–D4 as they
  were made, and the entries below that the open tickets need. The state root's
  folder and variable take the package's name: `selecta` and
  `SELECTA_STATE_DIR` (D1). The repository is MIT-licensed.
- **2026-11-18 · F4** · Done: the dead ANLZ parser in `features/rekordbox/` is
  deleted. `core/anlz.py` is the only ANLZ reader. On the local library (3,514
  tracks), `rekordbox --export-csv`, `--duplicates-by-name`'s CSV and JSON and
  both `--help` outputs were byte-identical before and after.
- **2026-11-18 · DOC1, SCM1** · Added, in two new lanes, at the owner's
  request: the adoption of the ecosystem's document standard and SCM strategy,
  which are designed in `meta-eigenomar`. Each needs its standard, so its issue
  waits in the backlog.
- **2026-11-14 · F3** · Done: `rekordbox` borrows fpcalc when none is
  installed, and pre-flights it, through the pre-flight `duplicates` used, now
  `core.duplicates.fingerprint_preflight`, which tries only tracks whose file
  exists. It also gained `--no-fetch-fpcalc`. On the local library (3,514
  tracks, 290 candidate pairs, 492 fingerprinted, 6 groups), the report with a
  borrowed fpcalc is byte-identical to the one with fpcalc 1.6.1 on PATH.
- **2026-11-14 · F2** · Done: a failed `catalog` audit exits 1, as D3 decided,
  so a script can gate on it and both front ends show the job as failed.
  `--missing-metadata` still exits 0, and 2 for a path that is not a directory.
- **2026-11-14 · F1** · Done: `catalog` makes its directory absolute before the
  export, so any path style passes the audit: forward slashes, backslashes, a
  trailing slash and relative paths give byte-identical CSVs and sidecars. The
  sidecar always holds absolute paths, and the backslash run is byte-identical
  to the one before the fix, so H1's quick tier can take it as its baseline.
- **2026-11-13 · plan** · D1–D4 decided: the state root is per-user on both
  platforms, playlists are handed off first, a failed audit exits 1, and `dig`
  comes to the browser later. The needs follow the ecosystem's rule for needs
  between phases: a phase's need is a hard need only for the tickets that use
  what the other phase delivers. So L1, L3, G1, G2, R1, R2, R3 and R5 have a
  phase-level *after* rather than a need, R1 needs the matcher and the Discogs
  adapter, and R5 needs R1. The audio tools' Linux-or-WSL build is accepted under
  the ecosystem's rule for third-party builds that need a POSIX shell.
- **2026-11-09 · V2** · Done: a real Cloudflare deploy of the browser build
  answered 200 with COOP `same-origin`, COEP `require-corp` and the CSP intact,
  its page bundle had the Spotify login, and its worker named `fpcalc`,
  `ffprobe` and `sdm_ffmpeg`. The deploy succeeded, so the 31 files fit
  Cloudflare's limits. No command was run on the live site.
