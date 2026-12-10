// A session's library: what each track lacks, the view's search, sort and
// filters, and what loading a library again does to the sets.
//
// The library is read-only and holds the text its source wrote. A flag is
// worked out from a track whenever it is wanted, never stored, so a library
// is exactly what was read and a set's copy is exactly what was added.
import { camelot, keyRank, readKey } from "./keys.ts";
import type { Library, LibraryTrack, Session, SetcraftSet, TrackCopy, TrackRef } from "./model.ts";
import { renameTracksInAll } from "./warningIds.ts";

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
  /** Tracks by artist and title as `textKey` folds them, for an import's last resort. */
  byText: Map<string, LibraryTrack[]>;
}

/** Artist and title as an import compares them: Unicode's composed form, no case, one space. */
export function textKey(artist: string, title: string): string {
  const one = (t: string) => t.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
  return `${one(artist)}\u0000${one(title)}`;
}

export function lookup(library: Library | null): Lookup {
  const byId = new Map<string, LibraryTrack>();
  const byPath = new Map<string, LibraryTrack>();
  const byText = new Map<string, LibraryTrack[]>();
  for (const track of library?.tracks ?? []) {
    if (!byId.has(track.id)) byId.set(track.id, track);
    if (track.path !== undefined && !byPath.has(samePathKey(track.path))) byPath.set(samePathKey(track.path), track);
    if (track.artist !== undefined && track.title !== undefined) {
      const key = textKey(track.artist, track.title);
      byText.set(key, [...(byText.get(key) ?? []), track]);
    }
  }
  return { byId, byPath, byText };
}

/** Whether a set's track is in the library: what a set shows a flag for when it is not. */
export function inLibrary(ref: TrackRef, found: Lookup): boolean {
  return found.byId.has(ref.libraryId);
}

/** How far apart two lengths may be and still be one track's: Rekordbox keeps whole seconds, other sources fractions. */
export const LENGTH_TOLERANCE_SECONDS = 1;

export interface RelinkCounts {
  /** Set tracks found by id. */
  byId: number;
  /** Set tracks whose id the library lacks, found by their path and now under its id. */
  byPath: number;
  /** Set tracks found by artist, title and length (an import only), and now under the track's id. */
  byMeta: number;
  /** Set tracks the library lacks: kept, shown from their copy, and flagged. */
  missing: number;
}

/** A set track nothing matched, as an import lists it. */
export interface Unmatched {
  setId: string;
  /** The id the track keeps in its set, by which the list resolves it (SET13). */
  libraryId: string;
  copy: TrackCopy;
  reason: "no library" | "not in the library" | "more than one match";
}

/**
 * Sets with each track matched against a library: by id, then by path, then,
 * with `byMeta`, by artist, title and length. A matched track takes the
 * library's id; its copy is never refreshed, since it is what the track was
 * when it was added. One that matches nothing, or more than one track by
 * artist, title and length, keeps its id and is listed, not guessed. A slot's
 * chosen track follows its candidate.
 */
export function matchRefs(
  sets: SetcraftSet[],
  found: Lookup,
  { byMeta = false, hasLibrary = true }: { byMeta?: boolean; hasLibrary?: boolean } = {},
): RelinkCounts & { sets: SetcraftSet[]; unmatched: Unmatched[] } {
  const counts: RelinkCounts = { byId: 0, byPath: 0, byMeta: 0, missing: 0 };
  const unmatched: Unmatched[] = [];

  const relink = (setId: string, ref: TrackRef, renamed: Map<string, string>): TrackRef => {
    if (found.byId.has(ref.libraryId)) {
      counts.byId++;
      return ref;
    }
    const byPath = ref.copy.path === undefined ? undefined : found.byPath.get(samePathKey(ref.copy.path));
    if (byPath) {
      counts.byPath++;
      renamed.set(ref.libraryId, byPath.id);
      return { ...ref, libraryId: byPath.id };
    }
    let reason: Unmatched["reason"] = hasLibrary ? "not in the library" : "no library";
    const { artist, title, seconds } = ref.copy;
    if (byMeta && artist !== undefined && title !== undefined && seconds !== undefined) {
      const same = (found.byText.get(textKey(artist, title)) ?? []).filter(
        (t) => t.seconds !== undefined && Math.abs(t.seconds - seconds) <= LENGTH_TOLERANCE_SECONDS,
      );
      if (same.length === 1) {
        counts.byMeta++;
        renamed.set(ref.libraryId, same[0].id);
        return { ...ref, libraryId: same[0].id };
      }
      if (same.length > 1) reason = "more than one match";
    }
    counts.missing++;
    unmatched.push({ setId, libraryId: ref.libraryId, copy: ref.copy, reason });
    return ref;
  };

  const out = sets.map((set): SetcraftSet => {
    // A track found under another id takes its warnings' states with it (SET9).
    const renamed = new Map<string, string>();
    const next: SetcraftSet = {
      ...set,
      pool: set.pool.map((ref) => relink(set.id, ref, renamed)),
      slots: set.slots.map((slot) => {
        const candidates = slot.candidates.map((c) => ({ before: c.libraryId, after: relink(set.id, c, renamed) }));
        const chosen = candidates.find((c) => c.before === slot.chosen)?.after.libraryId ?? slot.chosen;
        const next = { ...slot, candidates: candidates.map((c) => c.after) };
        if (chosen !== undefined) next.chosen = chosen;
        return next;
      }),
    };
    if (renamed.size) {
      next.dismissedWarnings = renameTracksInAll(set.dismissedWarnings, renamed);
      if (Array.isArray(set.acknowledgedWarnings)) next.acknowledgedWarnings = renameTracksInAll(set.acknowledgedWarnings, renamed);
    }
    return next;
  });
  return { sets: out, unmatched, ...counts };
}

export interface Relinked extends RelinkCounts {
  session: Session;
}

/**
 * A library in place of the session's, keeping every set. Each set's tracks
 * are matched again by id, then by path. One the new library lacks stays in
 * its set as it was, flagged.
 */
export function loadLibrary(session: Session, library: Library): Relinked {
  const { sets, unmatched: _unmatched, ...counts } = matchRefs(session.sets, lookup(library));
  return { session: { ...session, library, sets }, ...counts };
}
