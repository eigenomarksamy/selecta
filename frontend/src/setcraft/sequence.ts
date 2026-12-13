// A set's order and its pool (SET6): the tracks it plays, in order, and the
// tracks it holds but has not placed.
//
// The order is the set's slots. Without slots (SET7), each track is a slot of
// its own, one candidate and that one chosen: the free-form way to build a
// set, and the only one so far. So every operation here works on slots, and
// SET7 builds slots with several candidates, or none, on the same list.
//
// A track in a set keeps its copy of the library's values, which never
// change, and may add the user's own: a note, a playing BPM and a playing
// length, all optional, and absent when cleared. Positions are 0-based here;
// the page counts from 1.
import { copyOf } from "./library.ts";
import { defaultEnv, type Env, type LibraryTrack, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";

/** A library track as a set holds it: its id and a copy of its values. */
export function refOf(track: LibraryTrack): TrackRef {
  return { libraryId: track.id, copy: copyOf(track) };
}

/** A free-form slot: one track, chosen. */
export function slotOf(ref: TrackRef, env: Env = defaultEnv): Slot {
  return { id: env.id(), candidates: [ref], chosen: ref.libraryId };
}

/** The track a slot plays, if one is chosen. */
export function chosenRef(slot: Slot): TrackRef | undefined {
  return slot.chosen === undefined ? undefined : slot.candidates.find((c) => c.libraryId === slot.chosen);
}

function clamp(position: number | undefined, length: number): number {
  if (position === undefined || !Number.isFinite(position)) return length;
  return Math.min(Math.max(Math.trunc(position), 0), length);
}

function insert<T>(list: T[], items: T[], position?: number): T[] {
  const at = clamp(position, list.length);
  return [...list.slice(0, at), ...items, ...list.slice(at)];
}

/** Library tracks into the order, at `position` (before the track there), or at the end. */
export function addToOrder(set: SetcraftSet, tracks: LibraryTrack[], position?: number, env: Env = defaultEnv): SetcraftSet {
  return { ...set, slots: insert(set.slots, tracks.map((t) => slotOf(refOf(t), env)), position) };
}

/** Library tracks into the pool, each with its copy. */
export function addToPool(set: SetcraftSet, tracks: LibraryTrack[]): SetcraftSet {
  return { ...set, pool: [...set.pool, ...tracks.map(refOf)] };
}

export function removeFromPool(set: SetcraftSet, index: number): SetcraftSet {
  return { ...set, pool: set.pool.filter((_, i) => i !== index) };
}

export function removeFromOrder(set: SetcraftSet, index: number): SetcraftSet {
  return { ...set, slots: set.slots.filter((_, i) => i !== index) };
}

/**
 * The track at `from` moved so it ends up at `to`. Out-of-range positions are
 * clamped, so "to position 99" is "to the end".
 */
export function moveInOrder(set: SetcraftSet, from: number, to: number): SetcraftSet {
  if (from < 0 || from >= set.slots.length) return set;
  const slots = [...set.slots];
  const [moved] = slots.splice(from, 1);
  slots.splice(clamp(to, slots.length), 0, moved);
  return { ...set, slots };
}

/** A pool track into the order, at `position` or the end, keeping its note and playing values. */
export function poolToOrder(set: SetcraftSet, poolIndex: number, position?: number, env: Env = defaultEnv): SetcraftSet {
  const ref = set.pool[poolIndex];
  if (!ref) return set;
  return {
    ...set,
    pool: set.pool.filter((_, i) => i !== poolIndex),
    slots: insert(set.slots, [slotOf(ref, env)], position),
  };
}

/** A track in the order back to the end of the pool. A slot with nothing chosen leaves nothing behind. */
export function orderToPool(set: SetcraftSet, index: number): SetcraftSet {
  const slot = set.slots[index];
  if (!slot) return set;
  const ref = chosenRef(slot);
  return { ...removeFromOrder(set, index), pool: ref ? [...set.pool, ref] : set.pool };
}

/**
 * A track chosen in the slot at `index`, as one of its candidates: added to
 * them if it is not one already. For a slot with nothing chosen (SET14).
 */
export function chooseInSlot(set: SetcraftSet, index: number, ref: TrackRef): SetcraftSet {
  const slot = set.slots[index];
  if (!slot) return set;
  const has = slot.candidates.some((c) => c.libraryId === ref.libraryId);
  const next: Slot = { ...slot, candidates: has ? slot.candidates : [...slot.candidates, ref], chosen: ref.libraryId };
  return { ...set, slots: set.slots.map((s, i) => (i === index ? next : s)) };
}

/**
 * The track chosen in the slot at `index` swapped for another (SET14), and
 * the one it replaces to the end of the pool, with its note and playing
 * values, so nothing the user wrote is lost. The slot keeps its id and note.
 */
export function replaceChosen(set: SetcraftSet, index: number, ref: TrackRef): SetcraftSet {
  const slot = set.slots[index];
  const old = slot && chosenRef(slot);
  if (!slot || !old) return set;
  const next: Slot = { ...slot, candidates: [...slot.candidates.filter((c) => c !== old), ref], chosen: ref.libraryId };
  return { ...set, slots: set.slots.map((s, i) => (i === index ? next : s)), pool: [...set.pool, old] };
}

export type TrackField = "note" | "playingBpm" | "playingSeconds";
export type Where = { in: "order" | "pool"; index: number };

/** Set or clear one of the user's own values on a track in the order or the pool. A cleared value is absent. */
export function setTrackField<K extends TrackField>(set: SetcraftSet, where: Where, field: K, value: TrackRef[K] | undefined): SetcraftSet {
  const cleared =
    value === undefined || (typeof value === "string" && value.trim() === "") || (typeof value === "number" && !(value > 0));
  const edit = (ref: TrackRef): TrackRef => {
    const next = { ...ref };
    if (cleared) delete next[field];
    else next[field] = value as TrackRef[K];
    return next;
  };
  if (where.in === "pool") {
    if (!set.pool[where.index]) return set;
    return { ...set, pool: set.pool.map((r, i) => (i === where.index ? edit(r) : r)) };
  }
  const slot = set.slots[where.index];
  if (!slot || slot.chosen === undefined) return set;
  return {
    ...set,
    slots: set.slots.map((s, i) =>
      i === where.index ? { ...s, candidates: s.candidates.map((c) => (c.libraryId === s.chosen ? edit(c) : c)) } : s,
    ),
  };
}

/**
 * Each repeat in the order: a slot whose chosen track an earlier slot already
 * plays, mapped to the earlier one's position. The first time a track plays is
 * not a repeat.
 */
export function repeats(set: SetcraftSet): Map<number, number> {
  const first = new Map<string, number>();
  const found = new Map<number, number>();
  set.slots.forEach((slot, i) => {
    const id = chosenRef(slot)?.libraryId;
    if (id === undefined) return;
    const earlier = first.get(id);
    if (earlier === undefined) first.set(id, i);
    else found.set(i, earlier);
  });
  return found;
}
