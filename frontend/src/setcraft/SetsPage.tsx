// Setcraft's area: `#/sets`, the session's sets side by side, and
// `#/sets/<id>`, one set's properties.
//
// The first part of the page that is not a view of a command's report: it
// keeps its own data (store.ts), and its logic is in plain modules beside it
// (model.ts, duration.ts, artwork.ts) that `npm test` checks. It has no
// sidebar entry until setcraft's first version is complete (plan, the SET
// lane), so it is reached by typing `#/sets`.
//
// What the user typed is shown `.as-is`: the page's own text is lowercase,
// and a set's name, styles and notes are the user's, kept as written.
import { useEffect, useState, type ReactNode } from "react";
import { Empty, ErrorBox } from "../components";
import { href, navigate } from "../router";
import { Artwork } from "./Artwork.tsx";
import { readArtwork } from "./artwork.ts";
import { formatLength, parseLength } from "./duration.ts";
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
  type SetcraftSet,
  type SetProperties,
} from "./model.ts";
import { updateSession, useSession } from "./store.ts";

export function SetsPage({ setId }: { setId?: string }) {
  const session = useSession();
  if (setId === undefined) return <SetList sets={session.sets} />;
  const set = findSet(session, setId);
  if (!set) {
    return (
      <div className="page">
        <div className="crumbs">
          <a href={href("/sets")}>sets</a>
        </div>
        <Empty>
          This set is not in this tab. Sets last as long as the tab that made them.
        </Empty>
      </div>
    );
  }
  // Keyed, so moving to another set (a duplicate opens its copy) starts its fields afresh.
  return <SetEditor key={set.id} set={set} />;
}

function createSet() {
  const set = newSet();
  updateSession((s) => addSet(s, set));
  navigate(`/sets/${set.id}`);
}

function SetList({ sets }: { sets: SetcraftSet[] }) {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Sets</h1>
        <p>Compose, check and document DJ sets. Each set keeps its own properties; nothing here changes a file.</p>
        <p className="muted">Sets last as long as this tab.</p>
      </header>
      <div className="toolbar">
        <button className="primary" onClick={createSet}>
          New set
        </button>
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

function SetEditor({ set }: { set: SetcraftSet }) {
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
