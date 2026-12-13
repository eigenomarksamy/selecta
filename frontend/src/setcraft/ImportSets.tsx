// Importing sets (SET13), and the list that resolves what an import could not
// match, on the sets page and on a set's own page.
//
// One *Import…* takes every format a set comes in: setcraft's own file (SET5),
// a collection XML's playlists, an `.m3u8`, Rekordbox's playlist `.txt`, or a
// plain tracklist. The file says which it is (importFormats.ts' `detect`). A
// tracklist first asks which side holds the artist, and an XML which of its
// playlists to import; the rest import at once. Each becomes a set in the
// file's order, matched as importMatch.ts matches, and a line that matched
// nothing, or several tracks, stays in its place as a placeholder for the list
// below to resolve. The library is never changed.
import { useMemo, useState } from "react";
import { ErrorBox } from "../components";
import { plural } from "../format";
import { href } from "../router";
import { TRACK_ORDER_LABEL, TRACK_ORDERS, type TrackOrder } from "../trackList";
import { decodeText, detect, readM3u8, readRekordboxTxt, readTextList, type ImportLine } from "./importFormats.ts";
import {
  keepPlaceholder,
  nameFromFile,
  resolveRef,
  setFromLines,
  unresolved,
  type LinesImported,
  type MatchedBy,
  type Unresolved,
} from "./importMatch.ts";
import { queryLibrary } from "./library.ts";
import { addSet, displayName, updateSet, type Library, type LibraryTrack, type Session, type SetcraftSet, type TrackCopy } from "./model.ts";
import { importSets, parse, type Imported } from "./setcraftFile.ts";
import { bpmText, trackClock } from "./setExports.ts";
import { parseRekordboxPlaylists, playlistLines, type XmlPlaylist } from "./rekordboxXml.ts";
import { updateSession } from "./store.ts";

/** What the last import did, for its notice: the sets it added and how their tracks were found. */
type Done =
  | { kind: "setcraft"; name: string; imported: Imported }
  | { kind: "lines"; name: string; what: string; setIds: string[]; matched: Record<MatchedBy, number>; ambiguous: number; unmatched: number; emptySlots: number };

/** A file that needs a choice before it imports. */
type Pending =
  | { kind: "text"; name: string; text: string }
  | { kind: "xml"; name: string; collection: LibraryTrack[]; playlists: XmlPlaylist[] };

const WHAT: Record<string, string> = { m3u8: "a playlist", "rekordbox-txt": "a Rekordbox playlist export", text: "a tracklist", xml: "a collection XML" };

/** Sets made from lines, added to the session, and the notice's counts. */
function addFromLines(made: { name: string; lines: ImportLine[] }[], library: Library | null): Omit<Extract<Done, { kind: "lines" }>, "kind" | "name" | "what" | "emptySlots"> {
  const results: LinesImported[] = made.map((m) => setFromLines(m.name, m.lines, library));
  updateSession((s) => results.reduce((acc, r) => addSet(acc, r.set), s));
  const matched: Record<MatchedBy, number> = { id: 0, path: 0, tail: 0, meta: 0 };
  for (const r of results) for (const k of Object.keys(matched) as MatchedBy[]) matched[k] += r.matched[k];
  return {
    setIds: results.map((r) => r.set.id),
    matched,
    ambiguous: results.reduce((n, r) => n + r.ambiguous, 0),
    unmatched: results.reduce((n, r) => n + r.unmatched, 0),
  };
}

export function ImportSets({ session }: { session: Session }) {
  const [done, setDone] = useState<Done | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<unknown>(null);
  const library = session.library;

  const read = async (file: File) => {
    setDone(null);
    setPending(null);
    try {
      const text = decodeText(new Uint8Array(await file.arrayBuffer()));
      const kind = detect(text, file.name);
      if (kind === "setcraft") {
        const parsed = parse(text, file.name);
        let imported: Imported | undefined;
        updateSession((s) => (imported = importSets(s, parsed)).session);
        if (imported) setDone({ kind: "setcraft", name: file.name, imported });
      } else if (kind === "m3u8" || kind === "rekordbox-txt") {
        const lines = kind === "m3u8" ? readM3u8(text) : readRekordboxTxt(text);
        if (!lines.length) throw new Error(`${file.name} holds no tracks.`);
        setDone({ kind: "lines", name: file.name, what: WHAT[kind], emptySlots: 0, ...addFromLines([{ name: nameFromFile(file.name), lines }], library) });
      } else if (kind === "xml") {
        const { collection, playlists } = parseRekordboxPlaylists(text, file.name);
        if (!playlists.some((p) => p.keys.length)) throw new Error(`${file.name} has no playlist with tracks in it.`);
        setPending({ kind: "xml", name: file.name, collection, playlists });
      } else {
        setPending({ kind: "text", name: file.name, text });
      }
      setError(null);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      <label className="button file-button">
        Import…
        <input
          type="file"
          accept=".json,.xml,.m3u8,.m3u,.txt,application/json,application/xml,text/xml,text/plain,audio/x-mpegurl"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void read(file);
          }}
        />
      </label>
      {(done || pending || error !== null) && (
        <div className="import-result">
          <ErrorBox error={error} />
          {pending?.kind === "text" && (
            <TextChoice
              pending={pending}
              onCancel={() => setPending(null)}
              onImport={(order) => {
                const { lines, emptySlots } = readTextList(pending.text, order);
                setPending(null);
                if (!lines.length) {
                  setError(new Error(`${pending.name} holds no tracks.`));
                  return;
                }
                setDone({ kind: "lines", name: pending.name, what: WHAT.text, emptySlots, ...addFromLines([{ name: nameFromFile(pending.name), lines }], library) });
              }}
            />
          )}
          {pending?.kind === "xml" && (
            <PlaylistChoice
              pending={pending}
              onCancel={() => setPending(null)}
              onImport={(chosen) => {
                setPending(null);
                const made = chosen.map((p) => ({ name: p.name, lines: playlistLines(p, pending.collection) }));
                setDone({ kind: "lines", name: pending.name, what: WHAT.xml, emptySlots: 0, ...addFromLines(made, library) });
              }}
            />
          )}
          {done && <ImportNotice done={done} session={session} />}
        </div>
      )}
      {!library && !done && !pending && (
        <p className="help import-help">
          A set from setcraft, a collection XML's playlists, an .m3u8, a Rekordbox playlist export (.txt) or a tracklist.
          Load the library first, so its tracks are found.
        </p>
      )}
    </>
  );
}

/** A tracklist's one question, which side holds the artist, with its first lines read both ways. */
function TextChoice({ pending, onImport, onCancel }: { pending: Extract<Pending, { kind: "text" }>; onImport: (order: TrackOrder) => void; onCancel: () => void }) {
  const [order, setOrder] = useState<TrackOrder>("artist-track");
  const preview = useMemo(() => readTextList(pending.text, order).lines.slice(0, 3), [pending.text, order]);
  return (
    <div className="notice import-choice">
      <p>
        <span className="as-is">{pending.name}</span> is a tracklist. Which side of each line is the artist?
      </p>
      <div className="toolbar" role="radiogroup" aria-label="Each line is">
        {TRACK_ORDERS.map((o) => (
          <label key={o} className="inline">
            <input type="radio" name="import-order" checked={order === o} onChange={() => setOrder(o)} /> {TRACK_ORDER_LABEL[o]}
          </label>
        ))}
      </div>
      <ul className="plain-list small">
        {preview.map((l, i) => (
          <li key={i}>
            artist: <span className="as-is">{l.copy.artist ?? "(none)"}</span> · title: <span className="as-is">{l.copy.title ?? "(none)"}</span>
          </li>
        ))}
      </ul>
      <div className="toolbar">
        <button className="primary" onClick={() => onImport(order)}>
          Import
        </button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

/** A collection XML's playlists, each a set if ticked, in their folders. */
function PlaylistChoice({ pending, onImport, onCancel }: { pending: Extract<Pending, { kind: "xml" }>; onImport: (chosen: XmlPlaylist[]) => void; onCancel: () => void }) {
  const usable = pending.playlists.filter((p) => p.keys.length > 0);
  const [ticked, setTicked] = useState<Set<number>>(() => new Set());
  const toggle = (i: number) =>
    setTicked((t) => {
      const next = new Set(t);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  return (
    <div className="notice import-choice">
      <p>
        <span className="as-is">{pending.name}</span> has {plural(usable.length, "playlist")} with tracks. Each one ticked
        becomes a set.
      </p>
      <div className="toolbar">
        <button onClick={() => setTicked(new Set(usable.map((_, i) => i)))}>All</button>
        <button onClick={() => setTicked(new Set())}>None</button>
      </div>
      <ul className="plain-list playlist-choice">
        {usable.map((p, i) => (
          <li key={i}>
            <label className="inline">
              <input type="checkbox" checked={ticked.has(i)} onChange={() => toggle(i)} />{" "}
              {p.folders.length > 0 && <span className="muted as-is">{p.folders.join(" › ")} › </span>}
              <span className="as-is">{p.name}</span> <span className="muted">· {plural(p.keys.length, "track")}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="toolbar">
        <button className="primary" disabled={ticked.size === 0} onClick={() => onImport(usable.filter((_, i) => ticked.has(i)))}>
          Import {ticked.size > 0 ? plural(ticked.size, "playlist") : ""}
        </button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function ImportNotice({ done, session }: { done: Done; session: Session }) {
  const ids = done.kind === "setcraft" ? done.imported.sets.map((s) => s.id) : done.setIds;
  const sets = ids.map((id) => session.sets.find((s) => s.id === id)).filter((s): s is SetcraftSet => s !== undefined);
  const counts =
    done.kind === "setcraft"
      ? { found: done.imported.byId + done.imported.byPath + done.imported.byMeta, left: done.imported.missing }
      : { found: Object.values(done.matched).reduce((a, b) => a + b, 0), left: done.ambiguous + done.unmatched };
  const ways =
    done.kind === "setcraft"
      ? [
          done.imported.byId && `${done.imported.byId.toLocaleString()} by id`,
          done.imported.byPath && `${done.imported.byPath.toLocaleString()} by path`,
          done.imported.byMeta && `${done.imported.byMeta.toLocaleString()} by artist, title and length`,
        ]
      : [
          done.matched.id && `${done.matched.id.toLocaleString()} by Rekordbox's TrackID`,
          done.matched.path && `${done.matched.path.toLocaleString()} by path`,
          done.matched.tail && `${done.matched.tail.toLocaleString()} by the end of the path`,
          done.matched.meta && `${done.matched.meta.toLocaleString()} by artist, title and length`,
        ];
  const total = counts.found + counts.left;
  return (
    <div className={counts.left ? "warn-box" : "notice"}>
      <p>
        Imported {plural(ids.length, "set")} from <span className="as-is">{done.name}</span>
        {done.kind === "lines" && `, ${done.what}`}.
        {total > 0 && ` Of ${plural(total, "track")}, ${counts.found.toLocaleString()} matched the library`}
        {ways.filter(Boolean).length > 0 && ` (${ways.filter(Boolean).join(", ")})`}
        {total > 0 && "."}
        {done.kind === "setcraft" && done.imported.renamedIds > 0 &&
          ` ${plural(done.imported.renamedIds, "set was", "sets were")} already in this tab, so the imported copy has a new id.`}
        {done.kind === "lines" && done.ambiguous > 0 && ` ${plural(done.ambiguous, "line")} fit more than one track.`}
        {done.kind === "lines" && done.unmatched > 0 && ` ${plural(done.unmatched, "line")} matched nothing.`}
        {done.kind === "lines" && done.emptySlots > 0 && ` ${plural(done.emptySlots, "empty slot line")} left out.`}
        {counts.left > 0 && " Each stays in its place, flagged, until it is resolved below or on its set's page."}
      </p>
      {!session.library && counts.left > 0 && (
        <p>There is no library in this tab yet: load one, and each set's page lists what to resolve against it.</p>
      )}
      {sets.length > 0 && (
        <p>
          {sets.map((s, i) => (
            <span key={s.id}>
              {i > 0 && " · "}
              <a href={href(`/sets/${s.id}`)} className={s.properties.name ? "as-is" : ""}>
                {displayName(s)}
              </a>
            </span>
          ))}
        </p>
      )}
      <ResolveList sets={sets} library={session.library} />
    </div>
  );
}

/** A track's values on one line: what the file said, or what the library has. */
function describe(copy: TrackCopy): string {
  const name = [copy.artist, copy.title].filter(Boolean).join(" – ") || copy.path || "a track with no name";
  const facts = [copy.bpm !== undefined && `${bpmText(copy.bpm)} BPM`, copy.key, copy.seconds !== undefined && trackClock(copy.seconds)].filter(Boolean);
  return facts.length ? `${name} · ${facts.join(" · ")}` : name;
}

const SHOWN = 50;

/**
 * The sets' tracks the library lacks, each with the tracks it could be, a
 * search of the library, and *keep as placeholder*. Resolving swaps it for the
 * library's track in every place the set holds it, keeping the user's values.
 */
export function ResolveList({ sets, library }: { sets: SetcraftSet[]; library: Library | null }) {
  const [more, setMore] = useState(false);
  const rows = useMemo(() => sets.flatMap((set) => unresolved(set, library).map((u) => ({ set, u }))), [sets, library]);
  if (!library || rows.length === 0) return null;
  const shown = more ? rows : rows.slice(0, SHOWN);
  return (
    <div className="resolve-list">
      <p>
        {rows.length === 1 ? "1 track is" : `${rows.length.toLocaleString()} tracks are`} not in{" "}
        <span className="as-is">{library.name}</span>. Choose the library's track, or keep the line as the file has it.
      </p>
      <ol className="plain-list">
        {shown.map(({ set, u }) => (
          <ResolveRow key={`${set.id}:${u.libraryId}`} set={set} u={u} library={library} showSet={sets.length > 1} />
        ))}
      </ol>
      {rows.length > SHOWN && !more && <button onClick={() => setMore(true)}>Show all {rows.length.toLocaleString()}</button>}
    </div>
  );
}

function ResolveRow({ set, u, library, showSet }: { set: SetcraftSet; u: Unresolved; library: Library; showSet: boolean }) {
  const [search, setSearch] = useState("");
  const found = useMemo(() => (search.trim() ? queryLibrary(library.tracks, { text: search }).slice(0, 6) : []), [search, library]);
  const change = (edit: (s: SetcraftSet) => SetcraftSet) => updateSession((s) => updateSet(s, set.id, edit));
  const where = [
    u.positions.length > 0 && `#${u.positions.join(", #")}`,
    u.candidateIn.length > 0 && `a candidate in #${u.candidateIn.join(", #")}`,
    u.inPool && "the pool",
  ]
    .filter(Boolean)
    .join(" and ");
  const use = (track: LibraryTrack) => change((s) => resolveRef(s, u.libraryId, track));
  return (
    <li className="resolve-row">
      <div>
        {showSet && <span className="muted as-is">{displayName(set)} </span>}
        <span className="muted">{where}: </span>
        <span className="as-is">{describe(u.copy)}</span>{" "}
        <span className="muted small">
          ({u.candidates.length > 1 ? `fits ${u.candidates.length} tracks` : u.candidates.length === 1 ? "one track fits" : "matches nothing"})
        </span>
      </div>
      {u.candidates.length > 0 && (
        <ul className="plain-list small resolve-candidates">
          {u.candidates.map((t) => (
            <li key={t.id}>
              <button className="small" onClick={() => use(t)}>
                Use
              </button>{" "}
              <span className="as-is">{describe(t)}</span>
              {t.path && <span className="muted as-is"> · {t.path}</span>}
            </li>
          ))}
        </ul>
      )}
      <div className="toolbar">
        <input
          type="search"
          aria-label={`Find ${u.copy.title ?? "this track"} in the library`}
          placeholder="find it in the library…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button onClick={() => change((s) => keepPlaceholder(s, u.libraryId))}>Keep as placeholder</button>
      </div>
      {found.length > 0 && (
        <ul className="plain-list small resolve-candidates">
          {found.map((t) => (
            <li key={t.id}>
              <button className="small" onClick={() => use(t)}>
                Use
              </button>{" "}
              <span className="as-is">{describe(t)}</span>
              {t.path && <span className="muted as-is"> · {t.path}</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
