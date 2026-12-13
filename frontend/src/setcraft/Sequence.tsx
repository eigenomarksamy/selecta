// A set's order and its pool on the set's page (SET6).
//
// Every move works by mouse and by keyboard alone (the lane's rule): a track is
// dragged by its handle, or the handle is focused and moved with the arrow
// keys, Home and End, or a position is typed. A pool track goes into the order
// the same ways. The track's own values, from its copy, show as text, and the
// user's playing BPM and length sit beside them as fields, empty until set, so
// the two are never confused and the own value never changes.
//
// A row's flags add the transition into it when it does not mix (SET9), from
// the set's warnings, which the set's page works out once for both.
//
// Drag and drop is the browser's own (no dependency), and it carries only
// "which list, which position" in a module variable: the drop needs nothing
// more, and the data never leaves the page.
import { useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Empty } from "../components";
import { clock, plural } from "../format";
import { parseTrackLength } from "./duration.ts";
import { Flags, MixButton, type MixAnchor } from "./LibraryPage.tsx";
import { inLibrary, trackFlags, type Lookup } from "./library.ts";
import type { SetcraftSet, TrackRef } from "./model.ts";
import type { Target } from "./suggestions.ts";
import {
  chosenRef,
  moveInOrder,
  orderToPool,
  poolToOrder,
  removeFromOrder,
  removeFromPool,
  repeats,
  setTrackField,
  type TrackField,
  type Where,
} from "./sequence.ts";

type Change = (edit: (set: SetcraftSet) => SetcraftSet) => void;

/** What is being dragged. One drag at a time, so one variable. */
let dragging: Where | null = null;

function startDrag(e: DragEvent, where: Where) {
  dragging = where;
  e.dataTransfer.effectAllowed = "move";
  // Firefox starts no drag without data; the data itself is not used.
  e.dataTransfer.setData("text/plain", "");
}

function allowDrop(e: DragEvent) {
  if (!dragging) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
}

export function Sequence({
  set,
  found,
  transitions,
  change,
  onMixWith,
  onSuggest,
}: {
  set: SetcraftSet;
  found: Lookup;
  /** The transitions into each position that do not mix and are not dismissed (SET9), in a few words. */
  transitions: Map<number, string[]>;
  change: Change;
  /** Make a track of the order or the pool the one the library's *Mixes with* filter matches (SET20). */
  onMixWith?: (anchor: MixAnchor) => void;
  /** Show SET14's suggestions for a place in the order: here, an empty slot. */
  onSuggest?: (target: Target) => void;
}) {
  return (
    <>
      <Order set={set} found={found} transitions={transitions} change={change} onMixWith={onMixWith} onSuggest={onSuggest} />
      <Pool set={set} found={found} change={change} onMixWith={onMixWith} />
    </>
  );
}

/** A track's flags in a set: missing from the library, a repeat, and what its copy lacks. */
function refFlags(ref: TrackRef, found: Lookup, repeatOf?: number): string[] {
  return [
    ...(inLibrary(ref, found) ? [] : ["not in the library"]),
    ...(repeatOf !== undefined ? [`repeat of #${repeatOf + 1}`] : []),
    ...trackFlags(ref.copy),
  ];
}

function Order({
  set,
  found,
  transitions,
  change,
  onMixWith,
  onSuggest,
}: {
  set: SetcraftSet;
  found: Lookup;
  transitions: Map<number, string[]>;
  change: Change;
  onMixWith?: (anchor: MixAnchor) => void;
  onSuggest?: (target: Target) => void;
}) {
  const repeated = useMemo(() => repeats(set), [set]);
  // After a keyboard move, the moved track's handle keeps the focus.
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const [focusId, setFocusId] = useState<string | null>(null);
  useEffect(() => {
    if (focusId) handles.current.get(focusId)?.focus();
  }, [focusId, set.slots]);
  const [over, setOver] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    const id = set.slots[from]?.id;
    change((s) => moveInOrder(s, from, to));
    if (id) setFocusId(id);
  };
  const drop = (to: number) => {
    const from = dragging;
    dragging = null;
    setOver(null);
    if (!from) return;
    if (from.in === "order") change((s) => moveInOrder(s, from.index, to));
    else change((s) => poolToOrder(s, from.index, to));
  };
  const onHandleKey = (e: KeyboardEvent, i: number) => {
    const last = set.slots.length - 1;
    const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to >= 0 && to <= last && to !== i) move(i, to);
  };

  return (
    <section className="sequence">
      <h2>
        Order <span className="muted small">{plural(set.slots.length, "track")}</span>
      </h2>
      <p className="help">
        Drag a track by its handle, or focus the handle and move it with ↑ ↓, Home and End. Each track is a slot of its
        own until slots arrive.
      </p>
      {set.slots.length === 0 ? (
        <div
          className={`drop-end empty-order ${over === 0 ? "over" : ""}`}
          onDragOver={(e) => {
            allowDrop(e);
            setOver(0);
          }}
          onDragLeave={() => setOver(null)}
          onDrop={() => drop(0)}
        >
          <Empty>
            No tracks in the order yet. Add them from the pool or from the library, both below.
          </Empty>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="table sequence-table">
            <thead>
              <tr>
                <th aria-label="Handle" />
                <th className="num">#</th>
                <th>Track</th>
                <th>Key</th>
                <th className="num">BPM · playing</th>
                <th className="num">Length · playing</th>
                <th>Note</th>
                <th>Flags</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {set.slots.map((slot, i) => {
                const ref = chosenRef(slot);
                const where: Where = { in: "order", index: i };
                return (
                  <tr
                    key={slot.id}
                    className={[over === i && "drop-over", ref && !inLibrary(ref, found) && "missing"].filter(Boolean).join(" ")}
                    onDragOver={(e) => {
                      allowDrop(e);
                      setOver(i);
                    }}
                    onDragLeave={() => setOver((o) => (o === i ? null : o))}
                    onDrop={() => drop(i)}
                  >
                    <td>
                      <button
                        ref={(el) => {
                          if (el) handles.current.set(slot.id, el);
                          else handles.current.delete(slot.id);
                        }}
                        className="ghost small handle"
                        draggable
                        onDragStart={(e) => startDrag(e, where)}
                        onDragEnd={() => {
                          dragging = null;
                          setOver(null);
                        }}
                        onKeyDown={(e) => onHandleKey(e, i)}
                        aria-label={`Move ${ref?.copy.title ?? "track"}, number ${i + 1} of ${set.slots.length}`}
                        title="Drag, or focus and use ↑ ↓ Home End"
                      >
                        ⠿
                      </button>
                    </td>
                    <td className="num">{i + 1}</td>
                    {ref ? (
                      <TrackCells ref_={ref} where={where} change={change} flags={[...refFlags(ref, found, repeated.get(i)), ...(transitions.get(i) ?? [])]} />
                    ) : (
                      <td colSpan={6} className="muted">
                        An empty slot
                      </td>
                    )}
                    <td className="nowrap">
                      {ref && onMixWith && (
                        <MixButton title={ref.copy.title ?? ref.libraryId} onClick={() => onMixWith({ from: "order", slotId: slot.id })} />
                      )}
                      {!ref && onSuggest && (
                        <button
                          className="ghost small"
                          aria-label={`Suggest a track for the empty slot, number ${i + 1}`}
                          title="The tracks that fit this slot by key and BPM"
                          onClick={() => onSuggest({ at: "slot", index: i })}
                        >
                          suggest
                        </button>
                      )}
                      <PositionField count={set.slots.length} label="Move to position" onGo={(n) => move(i, n - 1)} />
                      <button className="ghost small" title="Back to the pool" onClick={() => change((s) => orderToPool(s, i))}>
                        to pool
                      </button>
                      <button
                        className="ghost small"
                        aria-label={`Remove ${ref?.copy.title ?? "track"} from the order`}
                        title="Remove from the set"
                        onClick={() => change((s) => removeFromOrder(s, i))}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
              <tr
                className={`drop-end ${over === set.slots.length ? "drop-over" : ""}`}
                onDragOver={(e) => {
                  allowDrop(e);
                  setOver(set.slots.length);
                }}
                onDragLeave={() => setOver(null)}
                onDrop={() => drop(set.slots.length)}
              >
                <td colSpan={9} className="muted small">
                  Drop here for the end of the order
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Pool({
  set,
  found,
  change,
  onMixWith,
}: {
  set: SetcraftSet;
  found: Lookup;
  change: Change;
  onMixWith?: (anchor: MixAnchor) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <section
      className={`pool ${over ? "drop-over" : ""}`}
      onDragOver={(e) => {
        if (dragging?.in !== "order") return;
        allowDrop(e);
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={() => {
        const from = dragging;
        dragging = null;
        setOver(false);
        if (from?.in === "order") change((s) => orderToPool(s, from.index));
      }}
    >
      <h2>
        Pool <span className="muted small">{plural(set.pool.length, "track")}</span>
      </h2>
      {set.pool.length === 0 ? (
        <p className="muted">
          Tracks held for this set but not yet placed. Add them from the library below, or drop a track from the order
          here.
        </p>
      ) : (
        <div className="table-scroll">
          <table className="table pool-table">
            <thead>
              <tr>
                <th aria-label="Handle" />
                <th>Track</th>
                <th>Key</th>
                <th className="num">BPM · playing</th>
                <th className="num">Length · playing</th>
                <th>Note</th>
                <th>Flags</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {set.pool.map((ref, i) => {
                const where: Where = { in: "pool", index: i };
                const missing = !inLibrary(ref, found);
                return (
                  <tr key={`${i}:${ref.libraryId}`} className={missing ? "missing" : ""}>
                    <td>
                      <span
                        className="handle"
                        draggable
                        onDragStart={(e) => startDrag(e, where)}
                        onDragEnd={() => (dragging = null)}
                        title="Drag into the order"
                        aria-hidden
                      >
                        ⠿
                      </span>
                    </td>
                    <TrackCells ref_={ref} where={where} change={change} flags={refFlags(ref, found)} />
                    <td className="nowrap">
                      {onMixWith && (
                        <MixButton title={ref.copy.title ?? ref.libraryId} onClick={() => onMixWith({ from: "pool", libraryId: ref.libraryId })} />
                      )}
                      <button className="ghost small" title="To the end of the order" onClick={() => change((s) => poolToOrder(s, i))}>
                        to order
                      </button>
                      <PositionField
                        count={set.slots.length + 1}
                        label="Into the order at position"
                        onGo={(n) => change((s) => poolToOrder(s, i, n - 1))}
                      />
                      <button
                        className="ghost small"
                        aria-label={`Remove ${ref.copy.title ?? ref.libraryId} from the pool`}
                        title="Remove from the pool"
                        onClick={() => change((s) => removeFromPool(s, i))}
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

/** A track's cells: artist and title, key, its own BPM and length beside the playing ones, its note, its flags. */
function TrackCells({ ref_: ref, where, change, flags }: { ref_: TrackRef; where: Where; change: Change; flags: string[] }) {
  const c = ref.copy;
  const set = <K extends TrackField>(field: K, value: TrackRef[K] | undefined) => change((s) => setTrackField(s, where, field, value));
  return (
    <>
      <td>
        <span className="track-title as-is">{c.title}</span>
        <span className="track-artist muted small as-is">{c.artist}</span>
      </td>
      <td className="as-is nowrap">{c.key}</td>
      <td className="num nowrap">
        <span className="own">{c.bpm?.toFixed(2)}</span>
        <PlayingField
          label={`Playing BPM of ${c.title ?? "the track"}`}
          value={ref.playingBpm?.toString() ?? ""}
          placeholder="—"
          read={(t) => {
            const n = Number(t.replace(",", "."));
            return Number.isFinite(n) && n > 0 ? n : null;
          }}
          onCommit={(v) => set("playingBpm", v ?? undefined)}
        />
      </td>
      <td className="num nowrap">
        <span className="own">{clock(c.seconds)}</span>
        <PlayingField
          label={`Playing length of ${c.title ?? "the track"}`}
          value={ref.playingSeconds ? clock(ref.playingSeconds) : ""}
          placeholder="—"
          read={parseTrackLength}
          onCommit={(v) => set("playingSeconds", v ?? undefined)}
        />
      </td>
      <td>
        <input
          className="note-input"
          type="text"
          aria-label={`Note on ${c.title ?? "the track"}`}
          value={ref.note ?? ""}
          placeholder="note"
          onChange={(e) => set("note", e.target.value)}
        />
      </td>
      <td>
        <Flags reasons={flags} />
      </td>
    </>
  );
}

/** A value typed and read when the field is left or Enter is pressed; empty clears it, and what does not read is marked. */
function PlayingField({
  label,
  value,
  placeholder,
  read,
  onCommit,
}: {
  label: string;
  value: string;
  placeholder: string;
  read: (text: string) => number | null;
  onCommit: (value: number | null) => void;
}) {
  const [typed, setTyped] = useState(value);
  const [bad, setBad] = useState(false);
  useEffect(() => setTyped(value), [value]);
  const commit = () => {
    if (typed.trim() === "") {
      setBad(false);
      if (value !== "") onCommit(null);
      return;
    }
    const n = read(typed);
    setBad(n === null);
    if (n !== null) onCommit(n);
  };
  return (
    <input
      className="playing-input"
      type="text"
      inputMode="decimal"
      aria-label={label}
      aria-invalid={bad}
      title={bad ? "Not read: a BPM as 124 or 124.5, a length as m:ss" : label}
      value={typed}
      placeholder={placeholder}
      onChange={(e) => setTyped(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    />
  );
}

/** A position typed and acted on with Enter: the keyboard's "to a position". */
function PositionField({ count, label, onGo }: { count: number; label: string; onGo: (position: number) => void }) {
  const [typed, setTyped] = useState("");
  return (
    <input
      className="position-input"
      type="number"
      min={1}
      max={count}
      aria-label={label}
      title={`${label}, then Enter`}
      placeholder="#"
      value={typed}
      onChange={(e) => setTyped(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        const n = Number(typed);
        if (Number.isInteger(n) && n >= 1) {
          onGo(Math.min(n, count));
          setTyped("");
        }
      }}
    />
  );
}
