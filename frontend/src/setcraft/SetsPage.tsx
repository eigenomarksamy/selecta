// Setcraft's area: `#/sets`, the session's library and its sets side by side,
// `#/sets/<id>`, one set's properties and pool, and `#/sets/library`, the
// library itself (LibraryPage.tsx).
//
// The first part of the page that is not a view of a command's report: it
// keeps its own data (store.ts), and its logic is in plain modules beside it
// (model.ts, duration.ts, artwork.ts, keys.ts, library.ts, rekordboxXml.ts)
// that `npm test` checks. It has no sidebar entry until setcraft's first
// version is complete (plan, the SET lane), so it is reached by typing `#/sets`.
//
// What the user typed and what the library read are shown `.as-is`: the
// page's own text is lowercase, and a set's name, styles and notes are the
// user's, and a track's title, artist and key the library's, kept as written.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Empty, ErrorBox } from "../components";
import { clock, plural } from "../format";
import { href, navigate } from "../router";
import { Artwork } from "./Artwork.tsx";
import { readArtwork } from "./artwork.ts";
import { formatLength, parseLength } from "./duration.ts";
import { downloadText } from "./download.ts";
import { Flags, LibraryPage, LoadedNotice, LoadLibrary } from "./LibraryPage.tsx";
import { FLAG_REASONS, inLibrary, lookup, removeFromPool, summarize, trackFlags, type Relinked } from "./library.ts";
import {
  addEntry,
  addSet,
  deleteSet,
  displayName,
  duplicateSet,
  findSet,
  MEDIA,
  newSet,
  RECORDING_STATUSES,
  removeEntry,
  setProperty,
  updateSet,
  type Library,
  type RecordingStatus,
  type Session,
  type SetcraftSet,
  type SetProperties,
} from "./model.ts";
import { exportName, exportSets, importSets, parse, type Imported } from "./setcraftFile.ts";
import { SaveNotice } from "./SaveNotice.tsx";
import { updateSession, useSession } from "./store.ts";

export function SetsPage({ setId }: { setId?: string }) {
  const session = useSession();
  if (setId === undefined) return <SetList session={session} />;
  // A set's id is a UUID, so it is never "library".
  if (setId === "library") return <LibraryPage />;
  const set = findSet(session, setId);
  if (!set) {
    return (
      <div className="page">
        <div className="crumbs">
          <a href={href("/sets")}>sets</a>
        </div>
        <Empty>
          This set is not in this tab. Sets are kept by the tab that made them, until it closes.
        </Empty>
      </div>
    );
  }
  // Keyed, so moving to another set (a duplicate opens its copy) starts its fields afresh.
  return <SetEditor key={set.id} set={set} library={session.library} />;
}

function createSet() {
  const set = newSet();
  updateSession((s) => addSet(s, set));
  navigate(`/sets/${set.id}`);
}

function SetList({ session }: { session: Session }) {
  const sets = session.sets;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Sets</h1>
        <p>Compose, check and document DJ sets. Each set keeps its own properties; nothing here changes a file.</p>
        <p className="muted">
          This tab keeps your sets, a reload included, and forgets them when it closes. Export them to keep them.
        </p>
      </header>
      <SaveNotice />
      <LibraryCard session={session} />
      <h2>Sets</h2>
      <div className="toolbar">
        <button className="primary" onClick={createSet}>
          New set
        </button>
        <button disabled={sets.length === 0} onClick={() => downloadText(exportSets(sets), exportName(sets))}>
          {sets.length > 1 ? `Export all ${sets.length} sets` : "Export"}
        </button>
        <ImportSets session={session} />
      </div>
      {sets.length === 0 ? (
        <Empty>No sets yet.</Empty>
      ) : (
        <div className="cards set-cards">
          {sets.map((set) => (
            <SetCard key={set.id} set={set} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Sets from a setcraft file, added beside the tab's, with what matched the library and what did not. */
function ImportSets({ session }: { session: Session }) {
  const [result, setResult] = useState<{ name: string; imported: Imported } | null>(null);
  const [error, setError] = useState<unknown>(null);
  return (
    <>
      <label className="button file-button">
        Import…
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const parsed = parse(await file.text(), file.name);
              let imported: Imported | undefined;
              updateSession((s) => (imported = importSets(s, parsed)).session);
              setResult(imported ? { name: file.name, imported } : null);
              setError(null);
            } catch (err) {
              setResult(null);
              setError(err);
            }
          }}
        />
      </label>
      {(result || error !== null) && (
        <div className="import-result">
          <ErrorBox error={error} />
          {result && <ImportNotice name={result.name} imported={result.imported} session={session} />}
        </div>
      )}
    </>
  );
}

function ImportNotice({ name, imported, session }: { name: string; imported: Imported; session: Session }) {
  const { byId, byPath, byMeta, missing, unmatched, renamedIds, sets } = imported;
  const total = byId + byPath + byMeta + missing;
  const setName = (id: string) => {
    const set = session.sets.find((s) => s.id === id) ?? sets.find((s) => s.id === id);
    return set ? displayName(set) : id;
  };
  const ways = [
    byId && `${byId.toLocaleString()} by id`,
    byPath && `${byPath.toLocaleString()} by path`,
    byMeta && `${byMeta.toLocaleString()} by artist, title and length`,
  ].filter(Boolean);
  return (
    <div className={missing ? "warn-box" : "notice"}>
      <p>
        Imported {plural(sets.length, "set")} from <span className="as-is">{name}</span>.
        {total > 0 && ` Of their ${plural(total, "track")}, ${(total - missing).toLocaleString()} matched the library`}
        {ways.length > 0 && ` (${ways.join(", ")})`}
        {total > 0 && "."}
        {renamedIds > 0 && ` ${plural(renamedIds, "set was", "sets were")} already in this tab, so the imported copy has a new id.`}
      </p>
      {unmatched.length > 0 && (
        <>
          <p>
            {unmatched.length === 1
              ? "1 track did not match, and stays in its set, shown as the file has it and flagged:"
              : `${unmatched.length.toLocaleString()} tracks did not match, and stay in their sets, shown as the file has them and flagged:`}
          </p>
          <ul className="plain-list small unmatched-list">
            {unmatched.map((u, i) => (
              <li key={i}>
                <span className="as-is">{setName(u.setId)}</span>:{" "}
                <span className="as-is">
                  {[u.copy.artist, u.copy.title].filter(Boolean).join(" – ") || u.copy.path || "a track with no title"}
                </span>{" "}
                <span className="muted">({u.reason})</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The session's library: what it read and flagged, or how to load one. */
function LibraryCard({ session }: { session: Session }) {
  const library = session.library;
  const summary = useMemo(() => (library ? summarize(library) : null), [library]);
  const [loaded, setLoaded] = useState<Relinked | null>(null);
  return (
    <section className="library-card">
      <h2>Library</h2>
      {library && summary ? (
        <div className="card library-summary">
          <span>
            <a href={href("/sets/library")} className="as-is">
              {library.name}
            </a>
          </span>
          <span>
            {plural(summary.tracks, "track")} read, {summary.flagged.toLocaleString()} flagged
            {summary.flagged > 0 && ":"}
          </span>
          {summary.flagged > 0 && (
            <ul className="plain-list small">
              {FLAG_REASONS.filter((r) => summary.byReason[r] > 0).map((r) => (
                <li key={r}>
                  {r}: {summary.byReason[r].toLocaleString()}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="muted">No library yet. Load a Rekordbox collection XML to build sets from its tracks.</p>
      )}
      {loaded && <LoadedNotice result={loaded} />}
      <LoadLibrary session={session} onLoaded={setLoaded} />
    </section>
  );
}

function SetCard({ set }: { set: SetcraftSet }) {
  const p = set.properties;
  // One line of text, so a wrapped line never starts with a separator. As
  // written: the medium may be the user's, and the rest has no case to lose.
  const facts = [
    p.medium,
    p.targetSeconds && formatLength(p.targetSeconds),
    p.performedAt?.replace("T", " "),
    p.recordingStatus,
  ].filter(Boolean);
  const tags = [...(p.styles ?? []), ...(p.genres ?? [])];
  return (
    <a className="card set-card" href={href(`/sets/${set.id}`)}>
      {p.artwork && <Artwork src={p.artwork} size={64} label={`artwork of ${displayName(set)}`} />}
      <div className="set-card-text">
        <span className={`set-name ${p.name ? "as-is" : ""}`}>{displayName(set)}</span>
        {facts.length > 0 && <span className="muted small as-is">{facts.join(" · ")}</span>}
        {tags.length > 0 && <span className="muted small as-is">{tags.join(" · ")}</span>}
      </div>
    </a>
  );
}

function SetEditor({ set, library }: { set: SetcraftSet; library: Library | null }) {
  const p = set.properties;
  const change = (edit: (s: SetcraftSet) => SetcraftSet) => updateSession((s) => updateSet(s, set.id, edit));
  const put = <K extends keyof SetProperties>(key: K, value: SetProperties[K] | undefined) =>
    change((s) => setProperty(s, key, value));
  const text = (key: "name" | "description" | "intention" | "notes") => (value: string) => put(key, value);

  return (
    <div className="page set-editor">
      <div className="crumbs">
        <a href={href("/sets")}>sets</a>
      </div>
      <SaveNotice />
      <header className="page-head set-head">
        {p.artwork && <Artwork src={p.artwork} size={96} label={`artwork of ${displayName(set)}`} />}
        <div>
          <h1 className={p.name ? "as-is" : ""}>{displayName(set)}</h1>
          <div className="toolbar">
            <button
              onClick={() => {
                let copyId: string | undefined;
                updateSession((s) => {
                  const result = duplicateSet(s, set.id);
                  copyId = result.copy?.id;
                  return result.session;
                });
                if (copyId) navigate(`/sets/${copyId}`);
              }}
            >
              Duplicate
            </button>
            <button onClick={() => downloadText(exportSets([set]), exportName([set]))}>Export</button>
            <button
              className="danger"
              onClick={() => {
                if (!window.confirm(`Delete “${displayName(set)}”? It cannot be undone.`)) return;
                updateSession((s) => deleteSet(s, set.id));
                navigate("/sets");
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </header>

      <div className="form set-form">
        <Field id="set-name" label="Name" help="Without one, the set is named by the time it was created.">
          <input
            id="set-name"
            type="text"
            value={p.name ?? ""}
            placeholder={displayName({ ...set, properties: {} })}
            onChange={(e) => text("name")(e.target.value)}
          />
        </Field>

        <div className="two-col">
          <TargetLength value={p.targetSeconds} onChange={(v) => put("targetSeconds", v)} />
          <Medium value={p.medium} onChange={(v) => put("medium", v)} />
        </div>

        <div className="two-col">
          <Entries
            id="set-styles"
            label="Styles"
            entries={p.styles ?? []}
            onAdd={(v) => change((s) => addEntry(s, "styles", v))}
            onRemove={(i) => change((s) => removeEntry(s, "styles", i))}
          />
          <Entries
            id="set-genres"
            label="Genres"
            entries={p.genres ?? []}
            onAdd={(v) => change((s) => addEntry(s, "genres", v))}
            onRemove={(i) => change((s) => removeEntry(s, "genres", i))}
          />
        </div>

        <ArtworkField set={set} onChange={(v) => put("artwork", v)} />

        <div className="two-col">
          <Field id="set-performed" label="Performance date and time">
            <input
              id="set-performed"
              type="datetime-local"
              value={p.performedAt ?? ""}
              onChange={(e) => put("performedAt", e.target.value)}
            />
          </Field>
          <div className="set-recording">
            <Field id="set-recording" label="Recording">
              <select
                id="set-recording"
                value={p.recordingStatus ?? ""}
                onChange={(e) => put("recordingStatus", (e.target.value || undefined) as RecordingStatus | undefined)}
              >
                <option value="">(not said)</option>
                {RECORDING_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="set-recorded-on" label="Recording date">
              <input
                id="set-recorded-on"
                type="date"
                value={p.recordedOn ?? ""}
                onChange={(e) => put("recordedOn", e.target.value)}
              />
            </Field>
          </div>
        </div>

        <TextArea id="set-description" label="Description" value={p.description} onChange={text("description")} />
        <TextArea id="set-intention" label="Creative intention" value={p.intention} onChange={text("intention")} />
        <TextArea id="set-notes" label="Notes" value={p.notes} onChange={text("notes")} />
      </div>

      <Pool set={set} library={library} onRemove={(i) => change((s) => removeFromPool(s, i))} />
    </div>
  );
}

/**
 * The set's pool: its tracks as it copied them, each flagged with what it
 * lacks and, when the library no longer has it, with that. Added from the
 * library; SET6 places them in the set's order.
 */
function Pool({ set, library, onRemove }: { set: SetcraftSet; library: Library | null; onRemove: (index: number) => void }) {
  const found = useMemo(() => lookup(library), [library]);
  return (
    <section className="pool">
      <h2>Pool</h2>
      {set.pool.length === 0 ? (
        <p className="muted">
          No tracks yet. Select them in the <a href={href("/sets/library")}>library</a> and add them to this set.
        </p>
      ) : (
        <div className="table-scroll">
          <table className="table pool-table">
            <thead>
              <tr>
                <th>Artist</th>
                <th>Title</th>
                <th className="num">BPM</th>
                <th>Key</th>
                <th className="num">Length</th>
                <th>Flags</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {set.pool.map((ref, i) => {
                const c = ref.copy;
                const missing = !inLibrary(ref, found);
                return (
                  <tr key={`${i}:${ref.libraryId}`} className={missing ? "missing" : ""}>
                    <td className="as-is">{c.artist}</td>
                    <td className="as-is">{c.title}</td>
                    <td className="num">{c.bpm?.toFixed(2)}</td>
                    <td className="as-is nowrap">{c.key}</td>
                    <td className="num">{clock(c.seconds)}</td>
                    <td>
                      <Flags reasons={[...(missing ? (["not in the library"] as const) : []), ...trackFlags(c)]} />
                    </td>
                    <td>
                      <button
                        className="ghost small"
                        aria-label={`Remove ${c.title ?? ref.libraryId} from the pool`}
                        title="Remove from the pool"
                        onClick={() => onRemove(i)}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Field({ id, label, help, children }: { id: string; label: string; help?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {help && <p className="help">{help}</p>}
    </div>
  );
}

function TextArea({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <Field id={id} label={label}>
      <textarea id={id} rows={3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

/** A length as text, read when the field is left or Enter is pressed, so typing "1:" is not refused halfway. */
function TargetLength({ value, onChange }: { value: number | undefined; onChange: (v: number | undefined) => void }) {
  const [typed, setTyped] = useState(value ? formatLength(value) : "");
  const [error, setError] = useState(false);
  useEffect(() => setTyped(value ? formatLength(value) : ""), [value]);

  const commit = () => {
    if (typed.trim() === "") {
      setError(false);
      onChange(undefined);
      return;
    }
    const seconds = parseLength(typed);
    setError(seconds === null);
    if (seconds !== null) {
      onChange(seconds);
      setTyped(formatLength(seconds));
    }
  };

  return (
    <Field
      id="set-target"
      label="Target length"
      help={
        error ? (
          <span className="error-text">Write it as 2:00, 1:30:00 or 90 (minutes).</span>
        ) : (
          "Hours and minutes, as 2:00, or minutes, as 90."
        )
      }
    >
      <input
        id="set-target"
        type="text"
        inputMode="numeric"
        value={typed}
        placeholder="2:00"
        aria-invalid={error}
        onChange={(e) => setTyped(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
    </Field>
  );
}

const OTHER = "\u0000other";

/** One of `MEDIA`, or the user's own: "other" opens a text box, whose text is kept as written. */
function Medium({ value, onChange }: { value: string | undefined; onChange: (v: string | undefined) => void }) {
  const preset = value !== undefined && (MEDIA as readonly string[]).includes(value);
  const [other, setOther] = useState(value !== undefined && !preset);
  const choice = preset ? value : other ? OTHER : "";

  return (
    <div className="field">
      <label htmlFor="set-medium">Medium</label>
      <div className="input-row">
        <select
          id="set-medium"
          value={choice}
          onChange={(e) => {
            const next = e.target.value;
            setOther(next === OTHER);
            onChange(next === OTHER || next === "" ? undefined : next);
          }}
        >
          <option value="">(not said)</option>
          {MEDIA.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
          <option value={OTHER}>other…</option>
        </select>
        {other && (
          <input
            type="text"
            aria-label="Medium, in your words"
            placeholder="in your words"
            value={preset ? "" : (value ?? "")}
            onChange={(e) => onChange(e.target.value)}
            autoFocus
          />
        )}
      </div>
    </div>
  );
}

/** Free-text entries: Enter or a comma adds one, leaving the box adds what is typed, ✕ removes one. */
function Entries({
  id,
  label,
  entries,
  onAdd,
  onRemove,
}: {
  id: string;
  label: string;
  entries: string[];
  onAdd: (entry: string) => void;
  onRemove: (index: number) => void;
}) {
  const [typed, setTyped] = useState("");
  const add = () => {
    if (typed.trim()) onAdd(typed);
    setTyped("");
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {entries.length > 0 && (
        <ul className="entries" aria-label={label}>
          {entries.map((entry, i) => (
            <li key={entry} className="entry">
              <span className="as-is">{entry}</span>
              <button className="ghost small" aria-label={`Remove ${entry}`} title="Remove" onClick={() => onRemove(i)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        type="text"
        value={typed}
        placeholder="type one, then enter"
        onChange={(e) => {
          const value = e.target.value;
          if (value.endsWith(",")) {
            if (value.slice(0, -1).trim()) onAdd(value.slice(0, -1));
            setTyped("");
          } else setTyped(value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
      />
    </div>
  );
}

function ArtworkField({ set, onChange }: { set: SetcraftSet; onChange: (v: string | undefined) => void }) {
  const [error, setError] = useState<unknown>(null);
  const artwork = set.properties.artwork;
  return (
    <div className="field">
      <label htmlFor="set-artwork">Artwork</label>
      <div className="input-row artwork-row">
        {artwork && <Artwork src={artwork} size={160} label={`artwork of ${displayName(set)}`} />}
        <input
          id="set-artwork"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              onChange(await readArtwork(file));
              setError(null);
            } catch (err) {
              setError(err);
            }
          }}
        />
        {artwork && (
          <button className="ghost" onClick={() => onChange(undefined)}>
            Remove artwork
          </button>
        )}
      </div>
      <p className="help">A PNG, JPEG, WebP or GIF. It stays in this tab.</p>
      <ErrorBox error={error} />
    </div>
  );
}
