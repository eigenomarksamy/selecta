// Setcraft's library: `#/sets/library`. One library per session, loaded from
// a Rekordbox collection XML (SET2) or a `selecta library` report (SET4),
// searched, sorted and filtered on every field and on its flags, and the
// place tracks are added to a set from. Its table is also a set's own
// *Library* section (SET17, SetsPage.tsx), where it adds to that set alone, so
// a set is built without leaving it. Opened from that section, the page knows
// the set (`#/sets/library?set=<id>`), adds to it by default, and leads back.
//
// The XML is read in the tab and stays there, and a report is one the page
// already lists: nothing is uploaded, and the browser build's CSP is
// unchanged. What the library holds is the source's text as written, so every
// cell of it is `.as-is`.
import { useEffect, useMemo, useState } from "react";
import { api, type ReportFile } from "../api";
import { Empty, ErrorBox } from "../components";
import { clock, plural } from "../format";
import { HowToLink } from "../guide/GuidePage.tsx";
import { HOWTO_BUILD_A_SET } from "../guide/links.ts";
import { href } from "../router";
import { CAMELOT_KEYS, camelot, readKey } from "./keys.ts";
import {
  FLAG_REASONS,
  loadLibrary,
  queryLibrary,
  summarize,
  trackFlags,
  type LibraryQuery,
  type Relinked,
  type SortField,
} from "./library.ts";
import { displayName, findSet, updateSet, type Library, type LibraryTrack, type Session, type SetcraftSet } from "./model.ts";
import { fillFrom, readFromTags, type FillResult } from "./fill.ts";
import { isLibraryReport, parseLibraryFile, readSelectaLibrary } from "./selectaLibrary.ts";
import { addToOrder, addToPool, chosenRef } from "./sequence.ts";
import { SaveNotice } from "./SaveNotice.tsx";
import { updateSession, useSession } from "./store.ts";

const PAGE = 100;

export function LibraryPage({ fromSet }: { fromSet?: string }) {
  const session = useSession();
  const [loaded, setLoaded] = useState<Relinked | null>(null);
  const library = session.library;
  // The set whose *Library* section opened this page, while the tab still has it.
  const from = fromSet === undefined ? undefined : findSet(session, fromSet);

  return (
    <div className="page library-page">
      <div className="crumbs">
        <a href={href("/sets")}>sets</a>
        {from && (
          <>
            {" / "}
            <a className="as-is" href={href(`/sets/${from.id}`)}>
              {displayName(from)}
            </a>
          </>
        )}
      </div>
      {from && (
        <div className="toolbar">
          <a className="button" href={href(`/sets/${from.id}`)}>
            ← Back to <span className="as-is">{displayName(from)}</span>
          </a>
        </div>
      )}
      <header className="page-head">
        <h1>
          Library {library && <span className="muted as-is small">{library.name}</span>}
        </h1>
        <p>
          The tracks your sets are built from: a Rekordbox collection XML, read in this tab, or a library the{" "}
          <a href={href("/run/library")}>library</a> command read from a master.db, a USB or a folder. Nothing is
          uploaded and nothing in the file or the library changes.
        </p>
        <p>
          <HowToLink howTo={HOWTO_BUILD_A_SET} />
        </p>
      </header>
      <SaveNotice />
      <LoadLibrary session={session} onLoaded={setLoaded} />
      {loaded && <LoadedNotice result={loaded} />}
      {library && <FillGaps session={session} />}
      {library ? (
        <LibraryTable key={library.name + library.tracks.length} library={library} session={session} preferred={from?.id} />
      ) : (
        <Empty>
          No library yet. In Rekordbox, File › Export Collection in xml format, then load the file here. Or run{" "}
          <a href={href("/run/library")}>library</a> on a master.db, a USB or a folder, and open what it read.
        </Empty>
      )}
    </div>
  );
}

/**
 * The file picker and the list of `selecta library` reports, here and on the
 * sets page. Loading again replaces the library and keeps every set.
 */
/** The `selecta library` reports the page lists. A list that cannot be had is no error: it is a shortcut beside the picker. */
function useLibraryReports(): ReportFile[] {
  const [reports, setReports] = useState<ReportFile[]>([]);
  useEffect(() => {
    let live = true;
    api
      .reports()
      .then(({ files }) => live && setReports(files.filter(isLibraryReport)))
      .catch(() => live && setReports([]));
    return () => {
      live = false;
    };
  }, []);
  return reports;
}

export function LoadLibrary({ session, onLoaded }: { session: Session; onLoaded?: (r: Relinked) => void }) {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const reports = useLibraryReports();
  const [chosen, setChosen] = useState("");

  const load = async (read: () => Promise<Library>) => {
    setBusy(true);
    try {
      const library = await read();
      let result: Relinked | undefined;
      updateSession((s) => (result = loadLibrary(s, library)).session);
      setError(null);
      if (result) onLoaded?.(result);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  const report = reports.find((r) => r.rel === chosen) ?? reports[0];

  return (
    <div className="field load-library">
      <label htmlFor="library-file">{session.library ? "Load another library" : "Load a library"}</label>
      <input
        id="library-file"
        type="file"
        accept=".xml,.json,application/xml,text/xml,application/json"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void load(async () => parseLibraryFile(await file.text(), file.name));
        }}
      />
      {report && (
        <div className="toolbar library-reports">
          <label className="inline">
            or a library selecta read
            <select className="as-is" value={report.rel} disabled={busy} onChange={(e) => setChosen(e.target.value)}>
              {reports.map((r) => (
                <option key={r.rel} value={r.rel}>
                  {r.name} · {new Date(r.mtime * 1000).toLocaleString()}
                </option>
              ))}
            </select>
          </label>
          <button disabled={busy} onClick={() => void load(async () => readSelectaLibrary(await api.raw<unknown>(report.rel), report.name))}>
            Open
          </button>
        </div>
      )}
      <p className="help">
        A Rekordbox collection XML, or a library the <a href={href("/run/library")}>library</a> command read from a
        master.db, a USB or a folder. {session.library && "Your sets keep their tracks: each is found again by its id, then by its path."}
      </p>
      <ErrorBox error={error} />
    </div>
  );
}

/**
 * The library's missing BPMs and keys (SET18): why they are missing, and a
 * fill from a Rekordbox library, the collection XML or a `selecta library`
 * report of a master.db or a USB, matched as `fill.ts` matches. Open at once
 * for a library read from tags, or one with many gaps; folded otherwise.
 */
export function FillGaps({ session }: { session: Session }) {
  const library = session.library;
  const reports = useLibraryReports();
  const [chosen, setChosen] = useState("");
  const [busy, setBusy] = useState(false);
  // What the last fill did, or why it failed, held with the library it was
  // about: loading another library replaces the session's library, and the
  // box stays mounted, so a notice kept on its own would describe a library
  // no longer here. A fill's own library is the one it put in the session.
  const [failed, setFailed] = useState<{ error: unknown; library: Library } | null>(null);
  const [filled, setFilled] = useState<{ source: string; result: FillResult } | null>(null);
  const done = filled && filled.result.library === library ? filled : null;
  const error = failed && failed.library === library ? failed.error : null;
  if (!library) return null;
  const noBpm = library.tracks.filter((t) => t.bpm === undefined).length;
  const noKey = library.tracks.filter((t) => t.key === undefined).length;
  if (!done && noBpm + noKey === 0) return null;

  const tags = readFromTags(library);
  const many = noBpm + noKey > library.tracks.length * 0.05;
  const inSets = session.sets.some((set) => set.slots.length + set.pool.length > 0);
  const others = reports.filter((r) => r.name !== library.name);
  const report = others.find((r) => r.rel === chosen) ?? others[0];

  const fill = async (read: () => Promise<Library>) => {
    setBusy(true);
    try {
      const source = await read();
      if (readFromTags(source)) {
        throw new Error(
          `${source.name} was read from a folder's tags too, so it has no analysis to give. Pick a collection XML, or a library selecta read from a master.db or a USB.`,
        );
      }
      let result: FillResult | undefined;
      updateSession((s) => {
        if (!s.library) return s;
        result = fillFrom(s.library, source);
        return { ...s, library: result.library };
      });
      if (result) setFilled({ source: source.name, result });
      setFailed(null);
    } catch (err) {
      setFailed({ error: err, library });
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="fill-gaps" open={tags || many || done !== null}>
      <summary>
        {noBpm + noKey === 0
          ? "Every track has a BPM and a key"
          : `${plural(noBpm, "track")} without a BPM, ${noKey.toLocaleString()} without a key`}
      </summary>
      <p className="help">
        {tags
          ? "This library was read from the files' tags, and a file rarely carries a BPM: Rekordbox's analysis does. "
          : "Rekordbox has not analysed these, or the library did not say. "}
        Fill the gaps from a Rekordbox library: your collection XML (File › Export Collection in xml format), or a
        library the <a href={href("/run/library")}>library</a> command read from a master.db or a USB. Each track is
        matched by its path, then by the end of its path, then by artist, title and length. Only missing values are
        filled, and each says where it came from.
        {inSets && " Tracks already in a set keep the values they were added with, so fill before building."}
      </p>
      <div className="toolbar">
        <label className="button file-button">
          Fill from a file…
          <input
            type="file"
            accept=".xml,.json,application/xml,text/xml,application/json"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void fill(async () => parseLibraryFile(await file.text(), file.name));
            }}
          />
        </label>
        {report && (
          <>
            <label className="inline">
              or from
              <select className="as-is" value={report.rel} disabled={busy} onChange={(e) => setChosen(e.target.value)}>
                {others.map((r) => (
                  <option key={r.rel} value={r.rel}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={busy}
              onClick={() => void fill(async () => readSelectaLibrary(await api.raw<unknown>(report.rel), report.name))}
            >
              Fill
            </button>
          </>
        )}
      </div>
      {done && <FilledNotice source={done.source} result={done.result} />}
      <ErrorBox error={error} />
    </details>
  );
}

function FilledNotice({ source, result: r }: { source: string; result: FillResult }) {
  const how = [
    r.matched.path && `${r.matched.path.toLocaleString()} by path`,
    r.matched.tail && `${r.matched.tail.toLocaleString()} by the end of the path`,
    r.matched.meta && `${r.matched.meta.toLocaleString()} by artist, title and length`,
  ].filter(Boolean);
  return (
    <div className={r.bpm + r.key ? "notice" : "warn-box"}>
      Filled {plural(r.bpm, "BPM")} and {plural(r.key, "key")} from <span className="as-is">{source}</span>
      {how.length > 0 && <>, matching {how.join(", ")}</>}.
      {r.ambiguous > 0 && ` ${plural(r.ambiguous, "track")} fit more than one track there and were left alone.`}
      {r.unmatched > 0 && ` ${plural(r.unmatched, "track")} matched nothing there.`} Still without a BPM:{" "}
      {r.noBpm.toLocaleString()}; without a key: {r.noKey.toLocaleString()}.
    </div>
  );
}

/** What a load read, and what became of the sets' tracks. */
export function LoadedNotice({ result }: { result: Relinked }) {
  const library = result.session.library!;
  const inSets = result.byId + result.byPath + result.missing;
  return (
    <div className={result.missing ? "warn-box" : "notice"}>
      Read {plural(library.tracks.length, "track")} from <span className="as-is">{library.name}</span>.
      {inSets > 0 && (
        <>
          {" "}
          Of the {plural(inSets, "track")} in your sets, {result.byId.toLocaleString()} found by id
          {result.byPath > 0 && `, ${result.byPath.toLocaleString()} by path`}
          {result.missing > 0 && `, and ${result.missing.toLocaleString()} not in this library: they stay in their sets, flagged`}.
        </>
      )}
    </div>
  );
}

/** "120" as a number, "" as no bound. */
function bound(text: string, scale = 1): number | undefined {
  const n = Number(text.trim().replace(",", "."));
  return text.trim() === "" || !Number.isFinite(n) ? undefined : n * scale;
}

const COLUMNS: [SortField, string, string?][] = [
  ["artist", "Artist"],
  ["title", "Title"],
  ["bpm", "BPM", "num"],
  ["key", "Key"],
  ["seconds", "Length", "num"],
  ["flags", "Flags"],
  ["path", "Path"],
];

/**
 * The library's tracks, searched, filtered, sorted and paged, with a selection
 * that goes into a set. With `target`, a set's own *Library* section: the
 * selection goes into that set alone, and its tracks are marked. Otherwise the
 * library page, where the user picks the set, `preferred` first.
 */
export function LibraryTable({
  library,
  session,
  target,
  preferred,
}: {
  library: Library;
  session: Session;
  target?: SetcraftSet;
  preferred?: string;
}) {
  const summary = useMemo(() => summarize(library), [library]);
  const inSet = useMemo(() => (target ? idsIn(target) : null), [target]);
  const [typed, setTyped] = useState("");
  const [text, setText] = useState("");
  const [bpm, setBpm] = useState(["", ""]);
  const [minutes, setMinutes] = useState(["", ""]);
  const [key, setKey] = useState("");
  const [flag, setFlag] = useState<LibraryQuery["flag"]>(undefined);
  const [sort, setSort] = useState<SortField | undefined>(undefined);
  const [desc, setDesc] = useState(false);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const t = window.setTimeout(() => setText(typed), 200);
    return () => window.clearTimeout(t);
  }, [typed]);

  const query: LibraryQuery = {
    text,
    minBpm: bound(bpm[0]),
    maxBpm: bound(bpm[1]),
    minSeconds: bound(minutes[0], 60),
    maxSeconds: bound(minutes[1], 60),
    key: key || undefined,
    flag,
    sort,
    desc,
  };
  const rows = useMemo(
    () => queryLibrary(library.tracks, query),
    // The query's fields, not the object, which is new on every render.
    [library, text, bpm, minutes, key, flag, sort, desc],
  );
  useEffect(() => setOffset(0), [rows]);

  const page = rows.slice(offset, offset + PAGE);
  const end = offset + page.length;
  const filtered = rows.length !== library.tracks.length;
  const pick = (f: LibraryQuery["flag"]) => setFlag(flag === f ? undefined : f);
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOnPage = page.length > 0 && page.every((t) => selected.has(t.id));

  return (
    <>
      {!target && (
        <div className="stats">
          <div className="stat">
            <strong>{summary.tracks.toLocaleString()}</strong>
            <span>tracks read</span>
          </div>
          <div className="stat">
            <strong>{summary.flagged.toLocaleString()}</strong>
            <span>flagged</span>
          </div>
        </div>
      )}
      <div className="chips" aria-label="Flags">
        <button className={`chip ${flag === "any" ? "active" : ""}`} onClick={() => pick("any")}>
          any flag <span className="chip-count">{summary.flagged.toLocaleString()}</span>
        </button>
        {FLAG_REASONS.map((reason) => (
          <button
            key={reason}
            className={`chip warn ${flag === reason ? "active" : ""}`}
            disabled={summary.byReason[reason] === 0}
            onClick={() => pick(reason)}
          >
            {reason} <span className="chip-count">{summary.byReason[reason].toLocaleString()}</span>
          </button>
        ))}
        <button className={`chip ${flag === "none" ? "active" : ""}`} onClick={() => pick("none")}>
          no flag <span className="chip-count">{(summary.tracks - summary.flagged).toLocaleString()}</span>
        </button>
      </div>

      <div className="toolbar library-filters">
        <input
          type="search"
          aria-label="Search artist, title, key and path"
          placeholder="Search artist, title, key, path…"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        <Range label="BPM" value={bpm} onChange={setBpm} />
        <Range label="Minutes" value={minutes} onChange={setMinutes} />
        <label className="inline">
          Key
          <select value={key} onChange={(e) => setKey(e.target.value)}>
            <option value="">any</option>
            {CAMELOT_KEYS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
      </div>

      <SelectionBar
        library={library}
        session={session}
        target={target}
        preferred={preferred}
        selected={selected}
        onDone={() => setSelected(new Set())}
      />

      <div className="toolbar">
        <span className="muted">
          {rows.length
            ? `${(offset + 1).toLocaleString()}–${end.toLocaleString()} of ${plural(rows.length, "track")}`
            : "no tracks match"}
          {filtered && ` (of ${library.tracks.length.toLocaleString()})`}
        </span>
        <span className="spacer" />
        <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
          ← Prev
        </button>
        <button disabled={end >= rows.length} onClick={() => setOffset(offset + PAGE)}>
          Next →
        </button>
      </div>

      <div className="table-scroll">
        <table className="table library-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select this page's tracks"
                  checked={allOnPage}
                  onChange={() =>
                    setSelected((s) => {
                      const next = new Set(s);
                      for (const t of page) {
                        if (allOnPage) next.delete(t.id);
                        else next.add(t.id);
                      }
                      return next;
                    })
                  }
                />
              </th>
              {COLUMNS.map(([field, label, cls]) => (
                <th
                  key={field}
                  className={`sortable ${cls ?? ""}`}
                  aria-sort={sort === field ? (desc ? "descending" : "ascending") : "none"}
                  onClick={() => {
                    if (sort === field) setDesc(!desc);
                    else {
                      setSort(field);
                      setDesc(false);
                    }
                  }}
                >
                  {label}
                  {sort === field ? (desc ? " ↓" : " ↑") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.map((t, i) => (
              <TrackRow
                key={`${offset + i}:${t.id}`}
                track={t}
                checked={selected.has(t.id)}
                inSet={inSet?.get(t.id)}
                onToggle={() => toggle(t.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Range({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <span className="range">
      {label}
      <input
        type="text"
        inputMode="decimal"
        aria-label={`${label} from`}
        placeholder="from"
        value={value[0]}
        onChange={(e) => onChange([e.target.value, value[1]])}
      />
      <input
        type="text"
        inputMode="decimal"
        aria-label={`${label} to`}
        placeholder="to"
        value={value[1]}
        onChange={(e) => onChange([value[0], e.target.value])}
      />
    </span>
  );
}

/** Where each library track is in a set: "order" or "pool", the order winning when it is in both. */
function idsIn(set: SetcraftSet): Map<string, "order" | "pool"> {
  const where = new Map<string, "order" | "pool">();
  for (const ref of set.pool) where.set(ref.libraryId, "pool");
  for (const slot of set.slots) {
    const ref = chosenRef(slot);
    if (ref) where.set(ref.libraryId, "order");
  }
  return where;
}

function TrackRow({
  track: t,
  checked,
  inSet,
  onToggle,
}: {
  track: LibraryTrack;
  checked: boolean;
  inSet?: "order" | "pool";
  onToggle: () => void;
}) {
  const key = t.key === undefined ? null : readKey(t.key);
  return (
    <tr>
      <td>
        <input type="checkbox" aria-label={`Select ${t.title ?? t.id}`} checked={checked} onChange={onToggle} />
      </td>
      <td className="as-is">{t.artist}</td>
      <td className="as-is">{t.title}</td>
      <td className="num">{t.bpm?.toFixed(2)}</td>
      <td className="as-is nowrap" title={key ? camelot(key) : undefined}>
        {t.key}
      </td>
      <td className="num">{clock(t.seconds)}</td>
      <td>
        {inSet && <span className="badge in-set">in the {inSet}</span>}
        <FilledBadge track={t} />
        <Flags reasons={trackFlags(t)} />
      </td>
      <td className="as-is path-cell" title={t.path}>
        {t.path}
      </td>
    </tr>
  );
}

/** Which of a track's values were filled from another library (SET18), and from which. */
export function FilledBadge({ track }: { track: { bpmFrom?: string; keyFrom?: string } }) {
  const what = [track.bpmFrom && "BPM", track.keyFrom && "key"].filter(Boolean).join(" and ");
  if (!what) return null;
  const from = [...new Set([track.bpmFrom, track.keyFrom].filter(Boolean))].join(", ");
  return (
    <span className="badge filled" title={`${what} from ${from}`}>
      {what} filled
    </span>
  );
}

/** A track's flags as badges. Shared with the set page, whose tracks can also be missing from the library. */
export function Flags({ reasons }: { reasons: string[] }) {
  if (!reasons.length) return null;
  // What is wrong with the set (a track it lacks, a track played twice, a
  // transition that does not mix, SET9) is red; what the library lacks about
  // a track is amber.
  const bad = (r: string) => r === "not in the library" || r.startsWith("repeat") || /^key \d/.test(r) || r.startsWith("BPM ");
  return (
    <span className="issue-list">
      {reasons.map((r) => (
        <span key={r} className={`badge ${bad(r) ? "issue-bad" : "issue-warn"}`}>
          {r}
        </span>
      ))}
    </span>
  );
}

type Destination = "end" | "position" | "pool";

/**
 * The selected tracks, in the order they were selected, into a set: at the end
 * of its order, before a position in it, or into its pool. One track selected
 * is the "one at a time" way.
 */
function SelectionBar({
  library,
  session,
  target: fixed,
  preferred,
  selected,
  onDone,
}: {
  library: Library;
  session: Session;
  /** The one set this bar adds to, in a set's own *Library* section. */
  target?: SetcraftSet;
  preferred?: string;
  selected: Set<string>;
  onDone: () => void;
}) {
  const [target, setTarget] = useState(fixed?.id ?? preferred ?? "");
  const [where, setWhere] = useState<Destination>("end");
  const [position, setPosition] = useState("1");
  const [added, setAdded] = useState<string | null>(null);
  const setId = session.sets.some((s) => s.id === target) ? target : (session.sets[0]?.id ?? "");
  if (selected.size === 0) {
    return added ? <div className="notice">{added}</div> : null;
  }
  const byId = new Map(library.tracks.map((t) => [t.id, t]));
  const tracks = [...selected].map((id) => byId.get(id)).filter((t): t is LibraryTrack => t !== undefined);
  const at = Number(position);
  const positionOk = where !== "position" || (Number.isInteger(at) && at >= 1);
  return (
    <div className="toolbar selection-bar">
      <strong>{plural(selected.size, "track")} selected</strong>
      {!fixed && session.sets.length === 0 ? (
        <span className="muted">
          <a href={href("/sets")}>Make a set</a> to add them to.
        </span>
      ) : (
        <>
          {!fixed && (
            <label className="inline">
              add to
              <select className="as-is" value={setId} onChange={(e) => setTarget(e.target.value)}>
                {session.sets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {displayName(s)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="inline">
            {fixed ? "add to" : "at"}
            <select value={where} onChange={(e) => setWhere(e.target.value as Destination)}>
              <option value="end">the end of the order</option>
              <option value="position">a position in the order</option>
              <option value="pool">the pool</option>
            </select>
          </label>
          {where === "position" && (
            <input
              className="position-input"
              type="number"
              min={1}
              aria-label="Position in the order"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
            />
          )}
          <button
            className="primary"
            disabled={!positionOk}
            onClick={() => {
              const set = session.sets.find((s) => s.id === setId)!;
              updateSession((s) =>
                updateSet(s, setId, (x) =>
                  where === "pool" ? addToPool(x, tracks) : addToOrder(x, tracks, where === "position" ? at - 1 : undefined),
                ),
              );
              const place =
                where === "pool"
                  ? "the pool of"
                  : where === "position"
                    ? `position ${Math.min(at, set.slots.length + 1)} of the order of`
                    : "the end of the order of";
              setAdded(`Added ${plural(tracks.length, "track")} to ${place} “${displayName(set)}”.`);
              onDone();
            }}
          >
            Add
          </button>
        </>
      )}
      <button className="ghost" onClick={onDone}>
        Clear selection
      </button>
    </div>
  );
}
