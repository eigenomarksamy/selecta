// A set's order and its pool on the set's page (SET6), built free-form or by
// slots (SET7): free-form, each track is a slot of its own; by slots, each
// slot is a place with a purpose and candidates, one of them chosen, and the
// order counts its filled, incomplete and empty slots.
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
import { Fragment, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Empty } from "../components";
import { clock, plural } from "../format";
import { formatLength, parseTrackLength } from "./duration.ts";
import { Flags, MixButton, type MixAnchor } from "./LibraryPage.tsx";
import { inLibrary, trackFlags, type Lookup } from "./library.ts";
import { displayName, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";
import {
  addSlot,
  averageSeconds,
  building,
  chooseCandidate,
  emptySlot,
  freeFormCost,
  makeSlots,
  poolToSlot,
  removeCandidate,
  removeSlot,
  setBuilding,
  setSlotNote,
  slotCounts,
  slotsFor,
  slotState,
  withAverageSeconds,
  type Building,
} from "./slots.ts";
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
  const bySlots = building(set) === "slots";
  const counts = slotCounts(set);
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
    // Built by slots, a pool track dropped on a slot becomes one of its candidates; at the end, a slot of its own.
    else if (bySlots && to < set.slots.length) change((s) => poolToSlot(s, from.index, to));
    else change((s) => poolToOrder(s, from.index, to));
  };
  const onHandleKey = (e: KeyboardEvent, i: number) => {
    const last = set.slots.length - 1;
    const to = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    if (to >= 0 && to <= last && to !== i) move(i, to);
  };
  const columns = bySlots ? 10 : 9;
  const word = bySlots ? "slot" : "track";

  return (
    <section className="sequence">
      <h2>
        Order{" "}
        <span className="muted small">
          {bySlots
            ? `${plural(counts.slots, "slot")}: ${counts.filled} filled, ${counts.incomplete} incomplete, ${counts.empty} empty`
            : plural(set.slots.length, "track")}
        </span>
      </h2>
      <BuildBy set={set} change={change} />
      {bySlots && <MakeSlots set={set} change={change} />}
      <p className="help">
        {bySlots
          ? "Each slot is a place in the set: give it a purpose, add candidates from the pool or the library, and choose one. A slot with candidates and none chosen is incomplete. Drag a slot by its handle, or focus the handle and move it with ↑ ↓, Home and End."
          : "Drag a track by its handle, or focus the handle and move it with ↑ ↓, Home and End. Each track is a slot of its own; build by slots to plan places to fill first."}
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
            {bySlots
              ? "No slots yet. Make them from the target length or a count above, or add one below."
              : "No tracks in the order yet. Add them from the pool or from the library, both below."}
          </Empty>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="table sequence-table">
            <thead>
              <tr>
                <th aria-label="Handle" />
                <th className="num">#</th>
                {bySlots && <th>Purpose</th>}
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
                const state = slotState(slot);
                const showCandidates = bySlots && (slot.candidates.length > 1 || state === "incomplete");
                return (
                  <Fragment key={slot.id}>
                    <tr
                      className={[over === i && "drop-over", ref && !inLibrary(ref, found) && "missing", bySlots && `slot-${state}`, showCandidates && "has-candidates"]
                        .filter(Boolean)
                        .join(" ")}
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
                          aria-label={`Move ${bySlots ? "slot" : (ref?.copy.title ?? "track")}, number ${i + 1} of ${set.slots.length}`}
                          title="Drag, or focus and use ↑ ↓ Home End"
                        >
                          ⠿
                        </button>
                      </td>
                      <td className="num">{i + 1}</td>
                      {bySlots && (
                        <td>
                          <SlotNote value={slot.note ?? ""} position={i + 1} onCommit={(note) => change((s) => setSlotNote(s, i, note))} />
                        </td>
                      )}
                      {ref ? (
                        <TrackCells ref_={ref} where={where} change={change} flags={[...refFlags(ref, found, repeated.get(i)), ...(transitions.get(i) ?? [])]} />
                      ) : (
                        <td colSpan={6} className="muted">
                          {state === "incomplete" ? `${plural(slot.candidates.length, "candidate")}, none chosen` : "An empty slot"}
                        </td>
                      )}
                      <td className="nowrap">
                        {ref && onMixWith && (
                          <MixButton title={ref.copy.title ?? ref.libraryId} onClick={() => onMixWith({ from: "order", slotId: slot.id })} />
                        )}
                        {!ref && onSuggest && (
                          <button
                            className="ghost small"
                            aria-label={`Suggest a track for the ${state === "empty" ? "empty" : "incomplete"} slot, number ${i + 1}`}
                            title="The tracks that fit this slot by key and BPM"
                            onClick={() => onSuggest({ at: "slot", index: i })}
                          >
                            suggest
                          </button>
                        )}
                        <PositionField count={set.slots.length} label={`Move ${word} to position`} onGo={(n) => move(i, n - 1)} />
                        {bySlots ? (
                          <>
                            <button
                              className="ghost small"
                              aria-label={`Insert an empty slot before slot ${i + 1}`}
                              title="Insert an empty slot before this one"
                              onClick={() => change((s) => addSlot(s, i))}
                            >
                              + slot
                            </button>
                            {slot.candidates.length > 0 && (
                              <button
                                className="ghost small"
                                aria-label={`Empty slot ${i + 1}: its tracks to the pool`}
                                title="Empty the slot: its tracks go to the pool"
                                onClick={() => change((s) => emptySlot(s, i))}
                              >
                                empty
                              </button>
                            )}
                            <button
                              className="ghost small"
                              aria-label={`Remove slot ${i + 1}: its tracks to the pool`}
                              title="Remove the slot: its tracks go to the pool"
                              onClick={() => change((s) => removeSlot(s, i))}
                            >
                              ✕
                            </button>
                          </>
                        ) : (
                          <>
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
                          </>
                        )}
                      </td>
                    </tr>
                    {showCandidates && (
                      <tr className="candidates-row">
                        <td />
                        <td />
                        <td colSpan={columns - 2}>
                          <Candidates slot={slot} index={i} found={found} change={change} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
                <td colSpan={columns} className="muted small">
                  {bySlots ? "Drop a pool track on a slot to make it a candidate, or here for a slot of its own at the end" : "Drop here for the end of the order"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {bySlots && (
        <div className="toolbar">
          <button className="ghost" onClick={() => change((s) => addSlot(s))}>
            + Add a slot at the end
          </button>
        </div>
      )}
    </section>
  );
}

/** How the set is built, by slots or free-form. Free-form drops the slots with nothing chosen, so it asks first. */
function BuildBy({ set, change }: { set: SetcraftSet; change: Change }) {
  const current = building(set);
  const to = (next: Building) => {
    if (next === current) return;
    if (next === "free") {
      const cost = freeFormCost(set);
      if (cost.dropped || cost.toPool) {
        const parts = [
          cost.dropped && `drops the ${plural(cost.dropped, "slot")} with no track chosen${cost.droppedNotes ? ` (${cost.droppedNotes} with a purpose)` : ""}`,
          cost.toPool && `moves ${plural(cost.toPool, "candidate")} not chosen to the pool`,
        ].filter(Boolean);
        if (!window.confirm(`Build “${displayName(set)}” free-form? It ${parts.join(", and ")}. Every chosen track stays in its place.`)) return;
      }
    }
    change((s) => setBuilding(s, next));
  };
  const id = `build-${set.id}`;
  return (
    <div className="toolbar build-by" role="radiogroup" aria-label="Build the set">
      <span>Build by</span>
      {(["slots", "free"] as const).map((b) => (
        <label key={b} className="inline" htmlFor={`${id}-${b}`}>
          <input id={`${id}-${b}`} type="radio" name={id} checked={current === b} onChange={() => to(b)} />
          {b === "slots" ? "slots" : "free-form"}
        </label>
      ))}
    </div>
  );
}

/** Empty slots made at the end, up to a count: from the target length at the average playing length, or one the user types. */
function MakeSlots({ set, change }: { set: SetcraftSet; change: Change }) {
  const target = set.properties.targetSeconds;
  const average = averageSeconds(set);
  const fromTarget = target ? slotsFor(target, average) : 0;
  const [typed, setTyped] = useState("");
  const [averageText, setAverageText] = useState(clock(average));
  const [badAverage, setBadAverage] = useState(false);
  useEffect(() => setAverageText(clock(average)), [average]);
  const make = (count: number) => change((s) => makeSlots(s, count));
  const have = set.slots.length;
  const count = Number(typed);
  const countOk = Number.isInteger(count) && count > have && count <= 500;
  const commitAverage = () => {
    const n = parseTrackLength(averageText);
    setBadAverage(n === null || !(n > 0));
    if (n !== null && n > 0 && n !== average) change((s) => withAverageSeconds(s, n));
  };
  const id = `make-slots-${set.id}`;
  return (
    <div className="toolbar make-slots">
      {target ? (
        <span>
          From the target length, {formatLength(target)}, at an average of{" "}
          <input
            id={`${id}-average`}
            className="playing-input"
            type="text"
            inputMode="numeric"
            aria-label="Average playing length of a track, m:ss"
            aria-invalid={badAverage}
            title={badAverage ? "Not read: a length as m:ss, such as 4:00" : "Average playing length of a track, m:ss"}
            value={averageText}
            onChange={(e) => setAverageText(e.target.value)}
            onBlur={commitAverage}
            onKeyDown={(e) => e.key === "Enter" && commitAverage()}
          />{" "}
          a track: {plural(fromTarget, "slot")}.{" "}
          <button onClick={() => make(fromTarget)} disabled={fromTarget <= have}>
            Make {fromTarget} slots
          </button>
          {fromTarget <= have && <span className="muted small"> The order has {have} already.</span>}
        </span>
      ) : (
        <span className="muted">Give the set a target length to make its slots from it, or a count:</span>
      )}
      <span>
        <label htmlFor={`${id}-count`}>{target ? "Or a count" : "Count"}</label>{" "}
        <input
          id={`${id}-count`}
          className="position-input"
          type="number"
          min={have + 1}
          max={500}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && countOk) {
              make(count);
              setTyped("");
            }
          }}
        />{" "}
        <button
          className="ghost"
          disabled={!countOk}
          onClick={() => {
            make(count);
            setTyped("");
          }}
        >
          Make
        </button>
      </span>
    </div>
  );
}

/** A slot's purpose, saved when the field is left or Enter is pressed. */
function SlotNote({ value, position, onCommit }: { value: string; position: number; onCommit: (note: string) => void }) {
  const [typed, setTyped] = useState(value);
  useEffect(() => setTyped(value), [value]);
  const commit = () => typed !== value && onCommit(typed);
  return (
    <input
      className="note-input slot-note"
      type="text"
      aria-label={`Purpose of slot ${position}`}
      value={typed}
      placeholder="purpose"
      onChange={(e) => setTyped(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    />
  );
}

/**
 * A slot's candidates, one chosen by its radio button, or none: radios are
 * chosen with the arrow keys, so it works by keyboard alone. Each can go back
 * to the pool or out of the set.
 */
function Candidates({ slot, index, found, change }: { slot: Slot; index: number; found: Lookup; change: Change }) {
  const name = `chosen-${slot.id}`;
  return (
    <fieldset className="candidates">
      <legend className="small muted">Candidates of slot {index + 1}</legend>
      <label className="candidate">
        <input type="radio" name={name} checked={slot.chosen === undefined} onChange={() => change((s) => chooseCandidate(s, index, undefined))} />
        <span className="muted">none chosen</span>
      </label>
      {slot.candidates.map((c) => (
        <span key={c.libraryId} className="candidate">
          <label>
            <input
              type="radio"
              name={name}
              checked={slot.chosen === c.libraryId}
              onChange={() => change((s) => chooseCandidate(s, index, c.libraryId))}
            />
            <span className="as-is">{c.copy.title ?? c.libraryId}</span> <span className="muted small as-is">{c.copy.artist}</span>{" "}
            <span className="muted small as-is">
              {[c.copy.key, c.copy.bpm?.toFixed(2)].filter(Boolean).join(" · ")}
            </span>
          </label>{" "}
          <Flags reasons={[...(inLibrary(c, found) ? [] : ["not in the library"]), ...trackFlags(c.copy)]} />
          <button
            className="ghost small"
            aria-label={`${c.copy.title ?? c.libraryId} back to the pool`}
            title="Back to the pool"
            onClick={() => change((s) => removeCandidate(s, index, c.libraryId, true))}
          >
            to pool
          </button>
          <button
            className="ghost small"
            aria-label={`Remove ${c.copy.title ?? c.libraryId} from the set`}
            title="Remove from the set"
            onClick={() => change((s) => removeCandidate(s, index, c.libraryId, false))}
          >
            ✕
          </button>
        </span>
      ))}
    </fieldset>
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
  const bySlots = building(set) === "slots";
  /** An order row to the pool: free-form, its slot goes too; by slots, only its chosen track, and the slot stays. */
  const toPool = (s: SetcraftSet, index: number): SetcraftSet => {
    if (!bySlots) return orderToPool(s, index);
    const chosen = s.slots[index]?.chosen;
    return chosen === undefined ? s : removeCandidate(s, index, chosen, true);
  };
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
        if (from?.in === "order") change((s) => toPool(s, from.index));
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
                      {bySlots && set.slots.length > 0 && (
                        <PositionField
                          count={set.slots.length}
                          label="A candidate of slot"
                          placeholder="slot"
                          onGo={(n) => change((s) => poolToSlot(s, i, n - 1))}
                        />
                      )}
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
function PositionField({
  count,
  label,
  placeholder = "#",
  onGo,
}: {
  count: number;
  label: string;
  placeholder?: string;
  onGo: (position: number) => void;
}) {
  const [typed, setTyped] = useState("");
  return (
    <input
      className="position-input"
      type="number"
      min={1}
      max={count}
      aria-label={label}
      title={`${label}, then Enter`}
      placeholder={placeholder}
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
