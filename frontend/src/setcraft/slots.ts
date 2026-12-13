// Building a set by slots (SET7): a set's order as places to fill, each with a
// note saying its purpose and any number of candidate tracks, one of which
// can be chosen.
//
// The order has always been slots (SET6, sequence.ts): free-form is a slot
// per track, its one candidate chosen. Building by slots uses the same list,
// so the checks, warnings, exports and suggestions read both alike, and a
// slot with nothing chosen breaks the order's pairs either way.
//
// - **Which way a set is built** is kept in `settings.building`. A set that
//   has not chosen is built by slots when it has a target length, and
//   free-form otherwise.
// - **How many slots** come from the target length divided by the average
//   playing length, `settings.averageSeconds`, 4:00 by default, rounded to
//   the nearest whole and at least one; or from a count the user gives.
//   Making slots only adds empty ones at the end, up to the count, and never
//   removes one: a set that has more keeps them.
// - **Candidates are added unchosen.** Choosing is the user's decision, which
//   setcraft supports and never makes, so a slot with candidates and none
//   chosen is incomplete until the user picks one.
// - **Nothing the user placed is lost:** removing or emptying a slot sends
//   its candidates to the pool, and switching to free-form keeps every chosen
//   track, drops the slots with none, after asking, and sends every candidate
//   not chosen to the pool.
//
// Positions are 0-based here; the page counts from 1.
import { defaultEnv, type Env, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";

export type Building = "slots" | "free";

/** The average playing length a slot stands for until the set says otherwise: 4:00. */
export const DEFAULT_AVERAGE_SECONDS = 240;

/** How the set is built: as it says, or by slots when it has a target length. */
export function building(set: SetcraftSet): Building {
  const saved = set.settings.building;
  if (saved === "slots" || saved === "free") return saved;
  return set.properties.targetSeconds ? "slots" : "free";
}

/** The average playing length a slot stands for, in seconds, read defensively. */
export function averageSeconds(set: SetcraftSet): number {
  const saved = set.settings.averageSeconds;
  return typeof saved === "number" && Number.isFinite(saved) && saved > 0 ? saved : DEFAULT_AVERAGE_SECONDS;
}

export function withAverageSeconds(set: SetcraftSet, seconds: number | undefined): SetcraftSet {
  const { averageSeconds: _old, ...settings } = set.settings;
  return { ...set, settings: seconds !== undefined && Number.isFinite(seconds) && seconds > 0 ? { ...settings, averageSeconds: seconds } : settings };
}

/** How many slots a target length makes at an average playing length: 2:00:00 at 4:00 is 30. */
export function slotsFor(targetSeconds: number, average: number): number {
  if (!(targetSeconds > 0) || !(average > 0)) return 0;
  return Math.max(1, Math.round(targetSeconds / average));
}

/** The set's slots made up to `count` with empty ones at the end. A set with as many or more is unchanged. */
export function makeSlots(set: SetcraftSet, count: number, env: Env = defaultEnv): SetcraftSet {
  const missing = Math.trunc(count) - set.slots.length;
  if (!(missing > 0)) return set;
  return { ...set, slots: [...set.slots, ...Array.from({ length: missing }, () => emptySlotOf(env))] };
}

function emptySlotOf(env: Env): Slot {
  return { id: env.id(), candidates: [] };
}

/** An empty slot, before `position` or at the end. */
export function addSlot(set: SetcraftSet, position?: number, env: Env = defaultEnv): SetcraftSet {
  const at = position === undefined || !Number.isFinite(position) ? set.slots.length : Math.min(Math.max(Math.trunc(position), 0), set.slots.length);
  const slots = [...set.slots];
  slots.splice(at, 0, emptySlotOf(env));
  return { ...set, slots };
}

/** A slot's candidates, the chosen one first, as they go to the pool. */
function toPoolOrder(slot: Slot): TrackRef[] {
  const chosen = chosenRef(slot);
  return chosen ? [chosen, ...slot.candidates.filter((c) => c !== chosen)] : slot.candidates;
}

/** The slot at `index` removed, its candidates to the end of the pool. */
export function removeSlot(set: SetcraftSet, index: number): SetcraftSet {
  const slot = set.slots[index];
  if (!slot) return set;
  return { ...set, slots: set.slots.filter((_, i) => i !== index), pool: [...set.pool, ...toPoolOrder(slot)] };
}

/** The slot at `index` emptied, its candidates to the end of the pool. It keeps its place and its note. */
export function emptySlot(set: SetcraftSet, index: number): SetcraftSet {
  const slot = set.slots[index];
  if (!slot || slot.candidates.length === 0) return set;
  const { chosen: _chosen, ...rest } = slot;
  return { ...set, slots: set.slots.map((s, i) => (i === index ? { ...rest, candidates: [] } : s)), pool: [...set.pool, ...toPoolOrder(slot)] };
}

function editSlot(set: SetcraftSet, index: number, edit: (slot: Slot) => Slot): SetcraftSet {
  if (!set.slots[index]) return set;
  return { ...set, slots: set.slots.map((s, i) => (i === index ? edit(s) : s)) };
}

/** A slot's note, saying its purpose. A cleared note is absent. */
export function setSlotNote(set: SetcraftSet, index: number, note: string | undefined): SetcraftSet {
  return editSlot(set, index, (slot) => {
    const { note: _old, ...rest } = slot;
    return note === undefined || note.trim() === "" ? rest : { ...rest, note };
  });
}

/** Tracks added to a slot's candidates, unchosen, each once: one the slot already has is not added again. */
export function addCandidates(set: SetcraftSet, index: number, refs: TrackRef[]): SetcraftSet {
  return editSlot(set, index, (slot) => {
    const have = new Set(slot.candidates.map((c) => c.libraryId));
    const fresh = refs.filter((r) => {
      if (have.has(r.libraryId)) return false;
      have.add(r.libraryId);
      return true;
    });
    return fresh.length ? { ...slot, candidates: [...slot.candidates, ...fresh] } : slot;
  });
}

/** A pool track made a candidate of a slot, leaving the pool with its note and playing values. */
export function poolToSlot(set: SetcraftSet, poolIndex: number, index: number): SetcraftSet {
  const ref = set.pool[poolIndex];
  if (!ref || !set.slots[index]) return set;
  const already = set.slots[index].candidates.some((c) => c.libraryId === ref.libraryId);
  return { ...addCandidates(set, index, [ref]), pool: already ? set.pool : set.pool.filter((_, i) => i !== poolIndex) };
}

/** One candidate chosen for the slot, or none, which leaves it incomplete. */
export function chooseCandidate(set: SetcraftSet, index: number, libraryId: string | undefined): SetcraftSet {
  return editSlot(set, index, (slot) => {
    const { chosen: _old, ...rest } = slot;
    if (libraryId === undefined || !slot.candidates.some((c) => c.libraryId === libraryId)) return rest;
    return { ...rest, chosen: libraryId };
  });
}

/** A candidate taken out of its slot, to the end of the pool or out of the set. A chosen one leaves the slot with none chosen. */
export function removeCandidate(set: SetcraftSet, index: number, libraryId: string, toPool: boolean): SetcraftSet {
  const slot = set.slots[index];
  const ref = slot?.candidates.find((c) => c.libraryId === libraryId);
  if (!slot || !ref) return set;
  const next = editSlot(set, index, (s) => {
    const { chosen, ...rest } = s;
    const candidates = s.candidates.filter((c) => c !== ref);
    return chosen === undefined || chosen === libraryId ? { ...rest, candidates } : { ...rest, candidates, chosen };
  });
  return toPool ? { ...next, pool: [...next.pool, ref] } : next;
}

export type SlotState = "filled" | "incomplete" | "empty";

/** Filled: a track chosen. Incomplete: candidates, none chosen. Empty: no candidates. */
export function slotState(slot: Slot): SlotState {
  if (chosenRef(slot)) return "filled";
  return slot.candidates.length ? "incomplete" : "empty";
}

export interface SlotCounts {
  slots: number;
  filled: number;
  incomplete: number;
  empty: number;
}

export function slotCounts(set: SetcraftSet): SlotCounts {
  const counts: SlotCounts = { slots: set.slots.length, filled: 0, incomplete: 0, empty: 0 };
  for (const slot of set.slots) counts[slotState(slot)]++;
  return counts;
}

/** What switching to free-form would change: the slots it drops, the notes they hold, and the candidates it sends to the pool. */
export interface FreeFormCost {
  dropped: number;
  droppedNotes: number;
  toPool: number;
}

export function freeFormCost(set: SetcraftSet): FreeFormCost {
  const cost: FreeFormCost = { dropped: 0, droppedNotes: 0, toPool: 0 };
  for (const slot of set.slots) {
    const chosen = chosenRef(slot);
    if (!chosen) {
      cost.dropped++;
      if (slot.note) cost.droppedNotes++;
    }
    cost.toPool += slot.candidates.filter((c) => c !== chosen).length;
  }
  return cost;
}

/**
 * The set built another way. To slots, nothing changes but the setting: every
 * free-form track is already a filled slot. To free-form, each chosen track
 * stays in its place as a slot of its own, the slots with none chosen go, and
 * every candidate not chosen goes to the end of the pool, in the order's
 * order. The page asks before a change that drops or moves anything
 * (`freeFormCost`).
 */
export function setBuilding(set: SetcraftSet, to: Building): SetcraftSet {
  const settings = { ...set.settings, building: to };
  if (to === "slots") return { ...set, settings };
  const toPool: TrackRef[] = [];
  const slots: Slot[] = [];
  for (const slot of set.slots) {
    const chosen = chosenRef(slot);
    toPool.push(...slot.candidates.filter((c) => c !== chosen));
    if (chosen) slots.push({ ...slot, candidates: [chosen] });
  }
  return { ...set, settings, slots, pool: [...set.pool, ...toPool] };
}
