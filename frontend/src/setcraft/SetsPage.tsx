// Setcraft's area: `#/sets`, the session's library and its sets side by side,
// `#/sets/<id>`, one set's order, pool, library, exports and properties, and
// `#/sets/library`, the library itself (LibraryPage.tsx). A set's page holds
// the library's table, adding to that set alone (SET17), so a set is built
// without leaving it.
//
// The first part of the page that is not a view of a command's report: it
// keeps its own data (store.ts), and its logic is in plain modules beside it
// (model.ts, duration.ts, artwork.ts, keys.ts, library.ts, rekordboxXml.ts,
// setExports.ts, importFormats.ts, importMatch.ts, transitions.ts, warnings.ts)
// that `npm test` checks.
// Importing a set and resolving what it could not match is ImportSets.tsx's. Its sidebar entry came with SET12,
// which completed its first version (plan, the SET lane).
//
// What the user typed and what the library read are shown `.as-is`: the
// page's own text is lowercase, and a set's name, styles and notes are the
// user's, and a track's title, artist and key the library's, kept as written.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Empty, ErrorBox } from "../components";
import { plural } from "../format";
import { HowToLink } from "../guide/GuidePage.tsx";
import { HOWTO_BUILD_A_SET, HOWTO_IMPORT_A_SET } from "../guide/links.ts";
import { href, navigate } from "../router";
import { Artwork } from "./Artwork.tsx";
import { readArtwork } from "./artwork.ts";
import { formatLength, parseLength } from "./duration.ts";
import { downloadText } from "./download.ts";
import { FillGaps, LibraryPage, LibraryTable, LoadedNotice, LoadLibrary, MIX_OFF, type MixAnchor, type MixState } from "./LibraryPage.tsx";
import { FLAG_REASONS, lookup, summarize, type Relinked } from "./library.ts";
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
  type RecordingStatus,
  type Session,
  type SetcraftSet,
  type SetProperties,
} from "./model.ts";
import { ImportSets, ResolveList } from "./ImportSets.tsx";
import { exportName, exportSets } from "./setcraftFile.ts";
import { SaveNotice } from "./SaveNotice.tsx";
import { Sequence } from "./Sequence.tsx";
import { Suggestions } from "./Suggestions.tsx";
import type { Target } from "./suggestions.ts";
import { SetExport } from "./SetExport.tsx";
import { updateSession, useSession } from "./store.ts";
import { setWarnings, transitionFlags } from "./warnings.ts";
import { Warnings } from "./Warnings.tsx";

export function SetsPage({ setId, fromSet }: { setId?: string; fromSet?: string }) {
  const session = useSession();
  if (setId === undefined) return <SetList session={session} />;
  // A set's id is a UUID, so it is never "library".
  if (setId === "library") return <LibraryPage fromSet={fromSet} />;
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
  return <SetEditor key={set.id} set={set} session={session} />;
}

/**
 * The library inside a set's page (SET17): the library page's table, adding
 * to this set alone, so tracks go into the order or the pool without leaving
 * it, and its search and filters stay as they were after each addition.
 * Without a library, the loader the sets page has.
 */
function SetLibrary({ set, session, mix, onMix }: { set: SetcraftSet; session: Session; mix: MixState; onMix: (mix: MixState) => void }) {
  const library = session.library;
  const [loaded, setLoaded] = useState<Relinked | null>(null);
  return (
    <section className="set-library" id="set-library">
      <h2>
        Library {library && <span className="muted small as-is">{library.name}</span>}
      </h2>
      {library ? (
        <>
          <p className="help">
            Select tracks and add them to this set's order or pool. A track already in the set is marked.{" "}
            <a href={href("/sets/library", { set: set.id })}>Open the library on its own page</a>.
          </p>
          {loaded && <LoadedNotice result={loaded} />}
          <FillGaps session={session} />
          <LibraryTable key={library.name + library.tracks.length} library={library} session={session} target={set} mix={mix} onMix={onMix} />
        </>
      ) : (
        <>
          <p className="help">No library in this tab yet. Load one to add its tracks to this set.</p>
          <LoadLibrary session={session} onLoaded={setLoaded} />
        </>
      )}
    </section>
  );
}

/**
 * What the set holds that the library lacks, to resolve (SET13): an import's
 * placeholders, or tracks a library loaded since no longer has.
 */
function SetResolve({ set, library }: { set: SetcraftSet; library: Session["library"] }) {
  return (
    <section className="set-resolve">
      <ResolveList sets={[set]} library={library} />
    </section>
  );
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
        <p className="howto-links">
          <HowToLink howTo={HOWTO_BUILD_A_SET} />
          <HowToLink howTo={HOWTO_IMPORT_A_SET} />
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
  const counts = [
    set.slots.length > 0 && plural(set.slots.length, "track"),
    set.pool.length > 0 && `${set.pool.length.toLocaleString()} in the pool`,
  ].filter(Boolean);
  return (
    <a className="card set-card" href={href(`/sets/${set.id}`)}>
      {p.artwork && <Artwork src={p.artwork} size={64} label={`artwork of ${displayName(set)}`} />}
      <div className="set-card-text">
        <span className={`set-name ${p.name ? "as-is" : ""}`}>{displayName(set)}</span>
        {facts.length > 0 && <span className="muted small as-is">{facts.join(" · ")}</span>}
        {tags.length > 0 && <span className="muted small as-is">{tags.join(" · ")}</span>}
        {counts.length > 0 && <span className="muted small">{counts.join(" · ")}</span>}
      </div>
    </a>
  );
}

function SetEditor({ set, session }: { set: SetcraftSet; session: Session }) {
  const library = session.library;
  const p = set.properties;
  const change = (edit: (s: SetcraftSet) => SetcraftSet) => updateSession((s) => updateSet(s, set.id, edit));
  const put = <K extends keyof SetProperties>(key: K, value: SetProperties[K] | undefined) =>
    change((s) => setProperty(s, key, value));
  const text = (key: "name" | "description" | "intention" | "notes") => (value: string) => put(key, value);
  // Worked out once per change, for the warnings' list and the order's rows (SET9).
  const found = useMemo(() => lookup(library), [library]);
  const warnings = useMemo(() => setWarnings(set, library, found), [set, library, found]);
  const transitions = useMemo(() => transitionFlags(warnings), [warnings]);
  // The library's *Mixes with* filter (SET20), held here so the order's and
  // the pool's rows can choose its track; it shows in the Library section.
  const [mix, setMix] = useState<MixState>(MIX_OFF);
  const mixWith = (anchor: MixAnchor) => {
    setMix({ on: true, anchor, apart: false });
    document.getElementById("set-library")?.scrollIntoView({ block: "start" });
  };
  // The place SET14's suggestions are for, held here so an empty slot's row
  // and a warning's buttons can choose it; null while the section is closed.
  const [suggestFor, setSuggestFor] = useState<Target | null>(null);
  const suggestAt = (target: Target) => {
    setSuggestFor(target);
    // After the section has drawn: its heading takes the focus, so the keyboard is where the suggestions are.
    requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>("#set-suggestions h2");
      heading?.scrollIntoView({ block: "start" });
      heading?.focus({ preventScroll: true });
    });
  };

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
            <HowToLink howTo={HOWTO_BUILD_A_SET} />
          </div>
        </div>
      </header>

      <SetResolve set={set} library={library} />

      <Sequence
        set={set}
        found={found}
        transitions={transitions}
        change={change}
        onMixWith={library ? mixWith : undefined}
        onSuggest={suggestAt}
      />

      <Warnings set={set} warnings={warnings} change={change} onSuggest={suggestAt} />

      <Suggestions set={set} library={library} target={suggestFor} onTarget={setSuggestFor} change={change} />

      <SetLibrary set={set} session={session} mix={mix} onMix={setMix} />

      <SetExport set={set} change={change} />

      <h2>Properties</h2>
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

    </div>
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
