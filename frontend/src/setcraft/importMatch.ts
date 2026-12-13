// An imported file's lines matched against the library, and made a set
// (SET13); and what is left unmatched, in any set, resolved by hand.
//
// One matcher for every format, surest first:
//
// 1. Rekordbox's `TrackID`, for an XML playlist's entry, and only against a
//    library whose ids are Rekordbox's: an XML or a `master.db` (SET4 found
//    the two share them). A folder's ids are paths and an `export.pdb`'s its
//    own row numbers, which a `TrackID` could equal by chance.
// 2. The same path.
// 3. The same end of the path (fill.ts's tail): a library read in a tab has
//    paths under `/music/<folder>/`, which a playlist written on the machine
//    never holds. A file name alone must agree on length, where both have one.
// 4. Artist and title, ignoring case and spacing, and the length where the
//    line has one. A line with no artist matches by its title. Where several
//    tracks still fit, a BPM and key that agree settle it, and nothing else.
//
// A line that matches nothing, or several tracks equally, is kept in the set
// as a placeholder: its own values, under an id no library has, so the set
// flags it "not in the library", and the list here offers the candidates.
// Nothing is guessed. Plain functions: `npm test` runs them as they are.
import { FILL_LENGTH_TOLERANCE_SECONDS, pathParts, sharedTail } from "./fill.ts";
import type { ImportLine } from "./importFormats.ts";
import { camelot, readKey } from "./keys.ts";
import { copyOf, lookup, samePathKey, textKey, type Lookup } from "./library.ts";
import { defaultEnv, newSet, type Env, type Library, type LibraryTrack, type SetcraftSet, type TrackCopy, type TrackRef } from "./model.ts";
import { chosenRef, slotOf } from "./sequence.ts";

export type MatchedBy = "id" | "path" | "tail" | "meta";

export type LineMatch = { track: LibraryTrack; by: MatchedBy } | { candidates: LibraryTrack[] } | null;

export interface ImportIndex {
  /** Whether a `TrackID` may be looked up: the library's ids are Rekordbox's. */
  ids: boolean;
  byId: Map<string, LibraryTrack>;
  byPath: Map<string, LibraryTrack[]>;
  byName: Map<string, { track: LibraryTrack; parts: string[] }[]>;
  /** By artist and title as `textKey` folds them, a missing artist as "". */
  byText: Map<string, LibraryTrack[]>;
  /** By title alone, for a line that names no artist. */
  byTitle: Map<string, LibraryTrack[]>;
}

const add = <K, V>(map: Map<K, V[]>, key: K, value: V) => map.set(key, [...(map.get(key) ?? []), value]);

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/** A track's title for matching: its file's name where it has none, as SET12's exports write it. */
function titleOf(copy: TrackCopy): string | undefined {
  return copy.title ?? (copy.path ? fileName(copy.path) : undefined);
}

export function importIndex(library: Library | null): ImportIndex {
  const index: ImportIndex = {
    ids: library?.kind === "xml" || library?.kind === "master.db",
    byId: new Map(),
    byPath: new Map(),
    byName: new Map(),
    byText: new Map(),
    byTitle: new Map(),
  };
  for (const track of library?.tracks ?? []) {
    if (!index.byId.has(track.id)) index.byId.set(track.id, track);
    if (track.path !== undefined) {
      add(index.byPath, samePathKey(track.path), track);
      const parts = pathParts(track.path);
      if (parts.length) add(index.byName, parts[parts.length - 1], { track, parts });
    }
    const title = titleOf(track);
    if (title !== undefined) {
      add(index.byText, textKey(track.artist ?? "", title), track);
      add(index.byTitle, textKey("", title), track);
    }
  }
  return index;
}

const closeLengths = (a?: number, b?: number) =>
  a === undefined || b === undefined || Math.abs(a - b) <= FILL_LENGTH_TOLERANCE_SECONDS;

/** Whether two BPMs are one track's, as Rekordbox rounds them: within half a beat a minute. */
const sameBpm = (a?: number, b?: number) => a !== undefined && b !== undefined && Math.abs(a - b) <= 0.5;

function sameKey(a?: string, b?: string): boolean {
  const ka = a === undefined ? null : readKey(a);
  const kb = b === undefined ? null : readKey(b);
  return ka !== null && kb !== null && camelot(ka) === camelot(kb);
}

/** The one library track a line names, how it was found, the tracks it could equally be, or none. */
export function matchLine(copy: TrackCopy, index: ImportIndex, trackId?: string): LineMatch {
  if (index.ids && trackId !== undefined) {
    const track = index.byId.get(trackId);
    if (track) return { track, by: "id" };
  }
  let tied: LibraryTrack[] = [];
  if (copy.path !== undefined) {
    const same = index.byPath.get(samePathKey(copy.path)) ?? [];
    if (same.length === 1) return { track: same[0], by: "path" };
    if (same.length > 1) tied = same;
    const parts = pathParts(copy.path);
    const named = parts.length ? (index.byName.get(parts[parts.length - 1]) ?? []) : [];
    if (named.length) {
      const scored = named.map((c) => ({ ...c, shared: sharedTail(parts, c.parts) }));
      const best = Math.max(...scored.map((c) => c.shared));
      const winners = scored.filter((c) => c.shared === best && (best > 1 || closeLengths(copy.seconds, c.track.seconds)));
      if (winners.length === 1) return { track: winners[0].track, by: "tail" };
      if (winners.length > 1 && !tied.length) tied = winners.map((w) => w.track);
    }
  }
  const title = titleOf(copy);
  if (title !== undefined) {
    let same = index.byText.get(textKey(copy.artist ?? "", title)) ?? [];
    if (!same.length && copy.artist === undefined) same = index.byTitle.get(textKey("", title)) ?? [];
    same = same.filter((t) => closeLengths(copy.seconds, t.seconds));
    if (same.length > 1) {
      // A near-tie: the BPM and key the line has settle it, where exactly one track agrees on both it has.
      const agree = same.filter(
        (t) => (copy.bpm === undefined || sameBpm(copy.bpm, t.bpm)) && (copy.key === undefined || sameKey(copy.key, t.key)),
      );
      if ((copy.bpm !== undefined || copy.key !== undefined) && agree.length === 1) return { track: agree[0], by: "meta" };
    }
    if (same.length === 1) return { track: same[0], by: "meta" };
    if (same.length > 1) return { candidates: same };
  }
  return tied.length ? { candidates: tied } : null;
}

// --- a set from a file ----------------------------------------------------------

/** A line nothing in the library is, kept in the set as the file has it. Its id is no library's. */
export function placeholderRef(copy: TrackCopy, env: Env = defaultEnv): TrackRef {
  return { libraryId: `${PLACEHOLDER_PREFIX}${env.id()}`, copy };
}

export const PLACEHOLDER_PREFIX = "placeholder:";

export interface LinesImported {
  set: SetcraftSet;
  matched: Record<MatchedBy, number>;
  /** Lines several tracks fit equally. */
  ambiguous: number;
  /** Lines no track fits. */
  unmatched: number;
}

/**
 * A new set named `name`, its order the file's: each matched line as the
 * library's track, each other one as a placeholder in its place, so the order
 * holds every line and the list can resolve them.
 */
export function setFromLines(name: string, lines: ImportLine[], library: Library | null, env: Env = defaultEnv): LinesImported {
  const index = importIndex(library);
  const result: LinesImported = { set: newSet(env), matched: { id: 0, path: 0, tail: 0, meta: 0 }, ambiguous: 0, unmatched: 0 };
  const slots = lines.map((line) => {
    const found = matchLine(line.copy, index, line.trackId);
    if (found && "track" in found) {
      result.matched[found.by]++;
      return slotOf({ libraryId: found.track.id, copy: copyOf(found.track) }, env);
    }
    if (found) result.ambiguous++;
    else result.unmatched++;
    return slotOf(placeholderRef(line.copy, env), env);
  });
  const trimmed = name.trim();
  result.set = { ...result.set, slots, properties: trimmed ? { name: trimmed } : {} };
  return result;
}

/** A file's name without its extension, as a set's name. */
export function nameFromFile(file: string): string {
  return file.replace(/\.[^.\\/]+$/, "") || file;
}

// --- what is left to resolve -------------------------------------------------------

/** A track a set holds that the library lacks, once however many times it appears. */
export interface Unresolved {
  libraryId: string;
  copy: TrackCopy;
  /** Its positions in the order, 1-based, and whether the pool holds it. */
  positions: number[];
  inPool: boolean;
  /** The slots it is a candidate of without being chosen (SET7), 1-based. */
  candidateIn: number[];
  /** Where the library has tracks it could be. */
  candidates: LibraryTrack[];
}

/** The placeholders the user chose to keep: listed no more, still flagged in the set. */
export function keptPlaceholders(set: SetcraftSet): string[] {
  const kept = set.settings.keptPlaceholders;
  return Array.isArray(kept) ? kept.filter((k): k is string => typeof k === "string") : [];
}

/**
 * A set's tracks the library lacks, in the order they first play, then the
 * pool's, each with the tracks it could be: those the matcher finds for it,
 * or none. Without a library there is nothing to resolve against, so none.
 */
export function unresolved(set: SetcraftSet, library: Library | null, found: Lookup = lookup(library), index = importIndex(library)): Unresolved[] {
  if (!library) return [];
  const kept = new Set(keptPlaceholders(set));
  const out = new Map<string, Unresolved>();
  const note = (ref: TrackRef, position?: number, candidate = false) => {
    if (found.byId.has(ref.libraryId) || kept.has(ref.libraryId)) return;
    let entry = out.get(ref.libraryId);
    if (!entry) {
      const match = matchLine(ref.copy, index);
      const candidates = match === null ? [] : "track" in match ? [match.track] : match.candidates;
      entry = { libraryId: ref.libraryId, copy: ref.copy, positions: [], inPool: false, candidateIn: [], candidates };
      out.set(ref.libraryId, entry);
    }
    if (position === undefined) entry.inPool = true;
    else if (candidate) entry.candidateIn.push(position);
    else entry.positions.push(position);
  };
  set.slots.forEach((slot, i) => {
    const ref = chosenRef(slot);
    if (ref) note(ref, i + 1);
  });
  set.slots.forEach((slot, i) => {
    for (const c of slot.candidates) if (c.libraryId !== slot.chosen) note(c, i + 1, true);
  });
  set.pool.forEach((ref) => note(ref));
  return [...out.values()];
}

/**
 * The set with every track under `libraryId` replaced by `track`: its copy is
 * the library's, and the user's note and playing values stay. A slot's chosen
 * track follows.
 */
export function resolveRef(set: SetcraftSet, libraryId: string, track: LibraryTrack): SetcraftSet {
  const swap = (ref: TrackRef): TrackRef => (ref.libraryId === libraryId ? { ...ref, libraryId: track.id, copy: copyOf(track) } : ref);
  return {
    ...set,
    pool: set.pool.map(swap),
    slots: set.slots.map((slot) => {
      if (!slot.candidates.some((c) => c.libraryId === libraryId)) return slot;
      const next = { ...slot, candidates: slot.candidates.map(swap) };
      if (slot.chosen === libraryId) next.chosen = track.id;
      return next;
    }),
    settings: withoutKept(set, libraryId),
  };
}

function withoutKept(set: SetcraftSet, libraryId: string): Record<string, unknown> {
  const kept = keptPlaceholders(set);
  if (!kept.includes(libraryId)) return set.settings;
  const rest = kept.filter((k) => k !== libraryId);
  const { keptPlaceholders: _kept, ...settings } = set.settings;
  return rest.length ? { ...settings, keptPlaceholders: rest } : settings;
}

/** The track kept as the file has it: flagged in the set, and no longer listed. */
export function keepPlaceholder(set: SetcraftSet, libraryId: string): SetcraftSet {
  const kept = keptPlaceholders(set);
  if (kept.includes(libraryId)) return set;
  return { ...set, settings: { ...set.settings, keptPlaceholders: [...kept, libraryId] } };
}
