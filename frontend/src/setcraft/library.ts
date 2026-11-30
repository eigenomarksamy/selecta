// A session's library: what each track lacks, the view's search, sort and
// filters, and what loading a library again does to the sets.
//
// The library is read-only and holds the text its source wrote. A flag is
// worked out from a track whenever it is wanted, never stored, so a library
// is exactly what was read and a set's copy is exactly what was added.
import { camelot, keyRank, readKey } from "./keys.ts";
import type { Library, LibraryTrack, Session, SetcraftSet, TrackCopy, TrackRef } from "./model.ts";

export const FLAG_REASONS = ["no artist", "no title", "no BPM", "no key", "key not read", "no length"] as const;
export type FlagReason = (typeof FLAG_REASONS)[number];

/** Why a track cannot take part in every check, in `FLAG_REASONS`' order. Empty for a complete track. */
export function trackFlags(track: TrackCopy): FlagReason[] {
  const flags: FlagReason[] = [];
  if (track.artist === undefined) flags.push("no artist");
  if (track.title === undefined) flags.push("no title");
  if (track.bpm === undefined) flags.push("no BPM");
  if (track.key === undefined) flags.push("no key");
  else if (readKey(track.key) === null) flags.push("key not read");
  if (track.seconds === undefined) flags.push("no length");
  return flags;
}

export interface LibrarySummary {
  tracks: number;
  /** Tracks with at least one flag. */
  flagged: number;
  /** Tracks per reason; a track with two reasons counts under each. */
  byReason: Record<FlagReason, number>;
}

export function summarize(library: Library): LibrarySummary {
  const byReason = Object.fromEntries(FLAG_REASONS.map((r) => [r, 0])) as Record<FlagReason, number>;
  let flagged = 0;
  for (const track of library.tracks) {
    const flags = trackFlags(track);
    if (flags.length) flagged++;
    for (const reason of flags) byReason[reason]++;
  }
  return { tracks: library.tracks.length, flagged, byReason };
}

// --- the library view -------------------------------------------------------

export const SORT_FIELDS = ["artist", "title", "bpm", "key", "seconds", "path", "flags"] as const;
export type SortField = (typeof SORT_FIELDS)[number];

export interface LibraryQuery {
  /** Matched against artist, title, key and path, ignoring case and accents. */
  text?: string;
  minBpm?: number;
  maxBpm?: number;
  /** A Camelot key, `8A`: tracks whose key reads as it, in whatever notation. */
  key?: string;
  minSeconds?: number;
  maxSeconds?: number;
  /** One reason, any flag, or none. */
  flag?: FlagReason | "any" | "none";
  sort?: SortField;
  desc?: boolean;
}

/** "Café" and "CAFE" alike. */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** The library's tracks that match the query, sorted. Missing values sort last in either direction. */
export function queryLibrary(tracks: LibraryTrack[], q: LibraryQuery): LibraryTrack[] {
  const words = fold(q.text ?? "").split(/\s+/).filter(Boolean);
  const within = (v: number | undefined, min?: number, max?: number) =>
    (min === undefined && max === undefined) ||
    (v !== undefined && (min === undefined || v >= min) && (max === undefined || v <= max));

  const matched = tracks.filter((t) => {
    if (words.length) {
      const hay = fold([t.artist, t.title, t.key, t.path].filter(Boolean).join(" "));
      if (!words.every((w) => hay.includes(w))) return false;
    }
    if (!within(t.bpm, q.minBpm, q.maxBpm)) return false;
    if (!within(t.seconds, q.minSeconds, q.maxSeconds)) return false;
    if (q.key) {
      const key = t.key === undefined ? null : readKey(t.key);
      if (!key || camelot(key) !== q.key) return false;
    }
    if (q.flag) {
      const flags = trackFlags(t);
      if (q.flag === "any" ? !flags.length : q.flag === "none" ? flags.length > 0 : !flags.includes(q.flag)) return false;
    }
    return true;
  });

  if (!q.sort) return matched;
  const value = sortValue(q.sort);
  const sign = q.desc ? -1 : 1;
  // Decorated once, so a key or a flag list is worked out per track, not per comparison.
  return matched
    .map((track, index) => ({ track, index, v: value(track) }))
    .sort((a, b) => {
      if (a.v === undefined || b.v === undefined) {
        if (a.v === b.v) return a.index - b.index;
        return a.v === undefined ? 1 : -1;
      }
      const order =
        typeof a.v === "number" && typeof b.v === "number"
          ? a.v - b.v
          : String(a.v).localeCompare(String(b.v), undefined, { sensitivity: "base", numeric: true });
      return order * sign || a.index - b.index;
    })
    .map((d) => d.track);
}

function sortValue(field: SortField): (t: LibraryTrack) => string | number | undefined {
  switch (field) {
    case "key":
      return (t) => {
        const key = t.key === undefined ? null : readKey(t.key);
        return key ? keyRank(key) : undefined;
      };
    case "flags":
      // Complete tracks first, then by how many reasons, then which.
      return (t) => {
        const flags = trackFlags(t);
        return flags.length * 100 + (flags.length ? FLAG_REASONS.indexOf(flags[0]) : 0);
      };
    default:
      return (t) => t[field];
  }
}

// --- the library and the sets -----------------------------------------------

/** What a set keeps of a track: its fields as the library has them now. */
export function copyOf(track: LibraryTrack): TrackCopy {
  const { id: _id, ...copy } = track;
  return copy;
}

/**
 * A path as it compares: one kind of slash, Unicode's composed form, and no
 * case on a Windows drive, since Windows does not care about it.
 */
export function samePathKey(path: string): string {
  const p = path.replaceAll("\\", "/").normalize("NFC");
  return /^[A-Za-z]:\//.test(p) ? p.toLowerCase() : p;
}

export interface Lookup {
  byId: Map<string, LibraryTrack>;
  byPath: Map<string, LibraryTrack>;
}

export function lookup(library: Library | null): Lookup {
  const byId = new Map<string, LibraryTrack>();
  const byPath = new Map<string, LibraryTrack>();
  for (const track of library?.tracks ?? []) {
    if (!byId.has(track.id)) byId.set(track.id, track);
    if (track.path !== undefined && !byPath.has(samePathKey(track.path))) byPath.set(samePathKey(track.path), track);
  }
  return { byId, byPath };
}

/** Whether a set's track is in the library: what a set shows a flag for when it is not. */
export function inLibrary(ref: TrackRef, found: Lookup): boolean {
  return found.byId.has(ref.libraryId);
}

export interface Relinked {
  session: Session;
  /** Set tracks found again by id. */
  byId: number;
  /** Set tracks whose id the new library lacks, found by their path and now under its id. */
  byPath: number;
  /** Set tracks the new library lacks: kept, shown from their copy, and flagged. */
  missing: number;
}

/**
 * A library in place of the session's, keeping every set. Each set's tracks
 * are matched again by id, then by path. One the new library lacks stays in
 * its set as it was. A copy is never refreshed from the new library: it is
 * what the track was when it was added.
 */
export function loadLibrary(session: Session, library: Library): Relinked {
  const found = lookup(library);
  const counts = { byId: 0, byPath: 0, missing: 0 };

  const relink = (ref: TrackRef): TrackRef => {
    if (found.byId.has(ref.libraryId)) {
      counts.byId++;
      return ref;
    }
    const match = ref.copy.path === undefined ? undefined : found.byPath.get(samePathKey(ref.copy.path));
    if (match) {
      counts.byPath++;
      return { ...ref, libraryId: match.id };
    }
    counts.missing++;
    return ref;
  };

  const sets = session.sets.map((set): SetcraftSet => ({
    ...set,
    pool: set.pool.map(relink),
    slots: set.slots.map((slot) => {
      const candidates = slot.candidates.map((c) => ({ before: c.libraryId, after: relink(c) }));
      const chosen = candidates.find((c) => c.before === slot.chosen)?.after.libraryId ?? slot.chosen;
      const next = { ...slot, candidates: candidates.map((c) => c.after) };
      if (chosen !== undefined) next.chosen = chosen;
      return next;
    }),
  }));
  return { session: { ...session, library, sets }, ...counts };
}

/** Library tracks added to a set's pool, each with its copy. SET6 places them in the set's order. */
export function addToPool(set: SetcraftSet, tracks: LibraryTrack[]): SetcraftSet {
  return { ...set, pool: [...set.pool, ...tracks.map((t) => ({ libraryId: t.id, copy: copyOf(t) }))] };
}

export function removeFromPool(set: SetcraftSet, index: number): SetcraftSet {
  return { ...set, pool: set.pool.filter((_, i) => i !== index) };
}
