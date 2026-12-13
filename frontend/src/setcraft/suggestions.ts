// Suggestions by key and BPM (SET14): for a place in a set's order, the
// tracks that fit the chosen tracks before and after it, ranked.
//
// The rules are SET9's, through the same judge SET20's *Mixes with* filter
// uses (mixes.ts), so a suggestion, the filter and a set's warnings never
// disagree. A track fits a place when it mixes in from the track before it,
// as the incoming track, and out into the track after it, as the outgoing
// one, on every check the set's settings switch on. A side with no track,
// at either end of the order or beside an empty slot, is not a pair, so it
// neither narrows nor ranks, as it is in SET9's checks.
//
// The ranking is by the harmonic move first, then by the BPM's distance: the
// worse of the two sides' moves, then the better, then the larger of the two
// BPM changes, then the smaller, and a tie keeps the candidates' own order.
// So the same set and the same library always give the same ranking. Key and
// BPM are the only grounds.
//
// Suggestions come from the library, or from the set's pool alone when the
// user asks. A pool track counts with its own playing BPM, as it would in the
// order. The tracks around the place are never suggested for it, nor is the
// track being replaced; any other track already in the set is suggested and
// marked.
import { refOf, replaceChosen, chooseInSlot, chosenRef, poolToOrder, slotOf } from "./sequence.ts";
import { addCandidates, building, poolToSlot } from "./slots.ts";
import { applies, judge, type Unjudged } from "./mixes.ts";
import { defaultEnv, type Env, type LibraryTrack, type SetcraftSet, type TrackRef } from "./model.ts";
import { checkPair, type CheckSettings } from "./transitions.ts";

/**
 * The place suggestions are for, by 0-based positions in the order: a gap
 * before the slot at `position` (the order's length is its end), a slot with
 * nothing chosen, or the track a slot plays, for alternatives to it.
 */
export type Target = { at: "gap"; position: number } | { at: "slot"; index: number } | { at: "replace"; index: number };

export type Source = "library" | "pool";

/** A track around the place, with the checks it cannot take part in. */
export interface Neighbour {
  ref: TrackRef;
  position: number;
  lacks: Unjudged[];
}

export interface Suggestion {
  ref: TrackRef;
  /** The library's track, for a suggestion from the library. */
  track?: LibraryTrack;
  /** Its place in the pool, for a suggestion from the pool. */
  poolIndex?: number;
  /** Why it mixes in from the track before, such as "8A → 9A, +2.1%". Absent with no track before. */
  from?: string;
  /** Why it mixes out into the track after. Absent with no track after. */
  into?: string;
  /** The worse move, the better move, the larger BPM change, the smaller: lower is closer. */
  rank: [number, number, number, number];
  /** Where the set already holds it: the order, then a slot's candidates (SET7), then the pool. */
  inSet?: InSet;
}

export interface Suggestions {
  before?: Neighbour;
  after?: Neighbour;
  /** Closest first. Empty when there is no track around the place to fit. */
  ranked: Suggestion[];
  /** The candidates left out because they lack a key or a BPM a check needs. */
  unjudged: number;
}

/** Whether `target` names a place the set has: a gap in range, an empty slot, or a slot that plays a track. */
export function validTarget(set: SetcraftSet, target: Target): boolean {
  if (target.at === "gap") return Number.isInteger(target.position) && target.position >= 0 && target.position <= set.slots.length;
  const slot = set.slots[target.index];
  if (!slot) return false;
  return target.at === "slot" ? chosenRef(slot) === undefined : chosenRef(slot) !== undefined;
}

/** The chosen tracks just before and just after the place, if there are any. An empty slot beside it is none. */
export function neighbours(set: SetcraftSet, target: Target, settings: CheckSettings): { before?: Neighbour; after?: Neighbour } {
  const [b, a] = target.at === "gap" ? [target.position - 1, target.position] : [target.index - 1, target.index + 1];
  const at = (position: number): Neighbour | undefined => {
    const slot = set.slots[position];
    const ref = slot && chosenRef(slot);
    return ref ? { ref, position, lacks: applies(ref, settings).lacks } : undefined;
  };
  const out: { before?: Neighbour; after?: Neighbour } = {};
  const before = at(b);
  const after = at(a);
  if (before) out.before = before;
  if (after) out.after = after;
  return out;
}

/** Where a track is in a set: chosen in the order, a candidate of a slot but not chosen (SET7), or in the pool. */
export type InSet = "order" | "candidate" | "pool";

/** The badge that says so. */
export const IN_SET_WORDS: Record<InSet, string> = { order: "in the order", candidate: "a candidate", pool: "in the pool" };

/** Where each track is in the set, the order winning over a candidate, and a candidate over the pool. */
export function whereInSet(set: SetcraftSet): Map<string, InSet> {
  const where = new Map<string, InSet>();
  for (const ref of set.pool) where.set(ref.libraryId, "pool");
  for (const slot of set.slots) for (const c of slot.candidates) where.set(c.libraryId, "candidate");
  for (const slot of set.slots) {
    const ref = chosenRef(slot);
    if (ref) where.set(ref.libraryId, "order");
  }
  return where;
}

const byRank = (a: { rank: number[]; index: number }, b: { rank: number[]; index: number }) => {
  for (let i = 0; i < a.rank.length; i++) if (a.rank[i] !== b.rank[i]) return a.rank[i] - b.rank[i];
  return a.index - b.index;
};

/**
 * The tracks that fit `target`, from the library's `tracks` or the set's
 * pool, ranked closest first, each with why, under `settings`.
 */
export function suggest(
  set: SetcraftSet,
  target: Target,
  settings: CheckSettings,
  source: Source,
  tracks: LibraryTrack[] = [],
): Suggestions {
  const { before, after } = neighbours(set, target, settings);
  const result: Suggestions = { ranked: [], unjudged: 0 };
  if (before) result.before = before;
  if (after) result.after = after;
  if (!before && !after) return result;

  const replaced = target.at === "replace" ? chosenRef(set.slots[target.index])?.libraryId : undefined;
  const skip = new Set([before?.ref.libraryId, after?.ref.libraryId, replaced].filter((id): id is string => id !== undefined));
  const inBefore = before && applies(before.ref, settings);
  const inAfter = after && applies(after.ref, settings);
  const where = whereInSet(set);

  const candidates: { ref: TrackRef; track?: LibraryTrack; poolIndex?: number }[] =
    source === "pool"
      ? set.pool.map((ref, poolIndex) => ({ ref, poolIndex }))
      : tracks.map((track) => ({ ref: { libraryId: track.id, copy: track }, track }));

  const found: (Suggestion & { index: number })[] = [];
  candidates.forEach((c, index) => {
    if (skip.has(c.ref.libraryId)) return;
    const from = before && judge(checkPair(before.ref, c.ref, settings), inBefore!);
    const into = after && judge(checkPair(c.ref, after.ref, settings), inAfter!);
    if ((from && "lacks" in from) || (into && "lacks" in into)) {
      result.unjudged++;
      return;
    }
    if ((from && "fails" in from) || (into && "fails" in into)) return;
    const fits = [from, into].filter((j) => j !== undefined).map((j) => (j as { fit: { move: number; off: number } }).fit);
    const moves = fits.map((f) => f.move);
    const offs = fits.map((f) => f.off);
    const s: Suggestion & { index: number } = {
      ref: c.ref,
      rank: [Math.max(...moves), Math.min(...moves), Math.max(...offs), Math.min(...offs)],
      index,
    };
    if (c.track) s.track = c.track;
    if (c.poolIndex !== undefined) s.poolIndex = c.poolIndex;
    if (from && "fit" in from) s.from = from.fit.why;
    if (into && "fit" in into) s.into = into.fit.why;
    const at = where.get(c.ref.libraryId);
    const inSet = source === "pool" && at === "pool" ? undefined : at;
    if (inSet) s.inSet = inSet;
    found.push(s);
  });
  result.ranked = found.sort(byRank).map(({ index: _index, ...s }) => s);
  return result;
}

/** "8A → 9A, +2.1%", or both sides': "from 8A → 9A, +2.1%; into 9A → 10A, -0.5%". */
export function why(s: Suggestion): string {
  if (s.from !== undefined && s.into !== undefined) return `from ${s.from}; into ${s.into}`;
  return s.from ?? s.into ?? "";
}

/**
 * A suggestion added to a slot's candidates without being chosen (SET7), for
 * a slot or a track's alternatives: the choice stays the user's. A track from
 * the pool leaves it. A gap has no slot, so nothing changes.
 */
export function offer(set: SetcraftSet, target: Target, s: Suggestion): SetcraftSet {
  if (!validTarget(set, target) || target.at === "gap") return set;
  const fromPool = s.poolIndex !== undefined && set.pool[s.poolIndex] === s.ref;
  if (fromPool) return poolToSlot(set, s.poolIndex!, target.index);
  return addCandidates(set, target.index, [s.track ? refOf(s.track) : s.ref]);
}

/**
 * A suggestion put in its place: into the gap, chosen in the empty slot, or
 * in place of the track it is an alternative to. Built free-form, that track
 * goes to the pool; built by slots (SET7), it stays in its slot as a
 * candidate, unchosen. A track from the pool leaves it, keeping its note and
 * playing values; one from the library comes with a fresh copy, as an
 * addition does.
 */
export function place(set: SetcraftSet, target: Target, s: Suggestion, env: Env = defaultEnv): SetcraftSet {
  if (!validTarget(set, target)) return set;
  const fromPool = s.poolIndex !== undefined && set.pool[s.poolIndex] === s.ref;
  const ref = fromPool ? s.ref : s.track ? refOf(s.track) : s.ref;
  if (target.at === "gap") {
    if (fromPool) return poolToOrder(set, s.poolIndex!, target.position, env);
    const slots = [...set.slots];
    slots.splice(target.position, 0, slotOf(ref, env));
    return { ...set, slots };
  }
  const rest = fromPool ? { ...set, pool: set.pool.filter((_, i) => i !== s.poolIndex) } : set;
  if (target.at === "slot") return chooseInSlot(rest, target.index, ref);
  return building(set) === "slots" ? chooseInSlot(rest, target.index, ref) : replaceChosen(rest, target.index, ref);
}
