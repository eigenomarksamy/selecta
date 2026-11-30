// A library's missing BPMs and keys, filled from another library (SET18).
//
// A library read from a folder has only what the files' tags say, and tags
// rarely carry a BPM: on the reference USB's `Contents` folder, 1,850 of 3,664
// tracks have none. Rekordbox's analysis has them, in a collection XML or a
// `selecta library` report of a `master.db` or an `export.pdb`. So the page
// takes them from there, for the tracks it can match, and says where each
// came from.
//
// Only gaps are filled: a value the library read stays, and a source's value
// never replaces it. Matching goes from surest to loosest, and a track two
// source tracks fit equally well is left alone rather than guessed:
//
// 1. the same path;
// 2. the same end of the path, the file name and as many folders above it as
//    agree, which is how a library read in a tab (`/music/<folder>/…`) meets
//    the same files under their real path. A match on the file name alone
//    must also agree on length, since names like `Intro.mp3` repeat;
// 3. the same artist and title, ignoring case and spacing, and a length
//    within `FILL_LENGTH_TOLERANCE_SECONDS`.
//
// Pure: a new library comes back, and nothing here reads the page.
import { samePathKey, textKey } from "./library.ts";
import type { Library, LibraryTrack } from "./model.ts";

export type MatchedBy = "path" | "tail" | "meta";

export interface FillResult {
  library: Library;
  /** Values taken from the source. */
  bpm: number;
  key: number;
  /** Tracks with a gap matched to a source track, by how. */
  matched: Record<MatchedBy, number>;
  /** Tracks with a gap that two or more source tracks fit equally well: left alone. */
  ambiguous: number;
  /** Tracks with a gap that no source track fits. */
  unmatched: number;
  /** After the fill. */
  noBpm: number;
  noKey: number;
}

/** A path's parts as a tail compares them: one kind of slash, composed Unicode, no case. */
export function pathParts(path: string): string[] {
  return path.replaceAll("\\", "/").normalize("NFC").toLowerCase().split("/").filter(Boolean);
}

/** How many parts two paths share from their ends: 1 is the file name alone. */
export function sharedTail(a: string[], b: string[]): number {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
  return n;
}

/**
 * How far apart two lengths may be and still be one file's, here: wider than
 * an import's second, because a library read from tags measures a length
 * from the file and Rekordbox keeps its own whole seconds. Measured on the
 * reference USB's `Contents` against the developer's collection XML: one
 * track 402.04 s by its tags is 401 s to Rekordbox, while the files that
 * share a name with a different track are a minute or more apart.
 */
export const FILL_LENGTH_TOLERANCE_SECONDS = 2;

const closeLengths = (a?: number, b?: number) =>
  a === undefined || b === undefined || Math.abs(a - b) <= FILL_LENGTH_TOLERANCE_SECONDS;

export interface SourceIndex {
  byPath: Map<string, LibraryTrack[]>;
  byName: Map<string, { track: LibraryTrack; parts: string[] }[]>;
  byText: Map<string, LibraryTrack[]>;
}

export function indexSource(source: Library): SourceIndex {
  const byPath = new Map<string, LibraryTrack[]>();
  const byName = new Map<string, { track: LibraryTrack; parts: string[] }[]>();
  const byText = new Map<string, LibraryTrack[]>();
  const add = <K, V>(map: Map<K, V[]>, key: K, value: V) => map.set(key, [...(map.get(key) ?? []), value]);
  for (const track of source.tracks) {
    if (track.path !== undefined) {
      add(byPath, samePathKey(track.path), track);
      const parts = pathParts(track.path);
      if (parts.length) add(byName, parts[parts.length - 1], { track, parts });
    }
    if (track.artist !== undefined && track.title !== undefined) add(byText, textKey(track.artist, track.title), track);
  }
  return { byPath, byName, byText };
}

/** The one source track that fits `track`, how it fits, or why none does. */
export function matchTrack(
  track: LibraryTrack,
  index: SourceIndex,
): { track: LibraryTrack; by: MatchedBy } | { ambiguous: true } | null {
  let ambiguous = false;
  if (track.path !== undefined) {
    const same = index.byPath.get(samePathKey(track.path)) ?? [];
    if (same.length === 1) return { track: same[0], by: "path" };
    if (same.length > 1) ambiguous = true;

    const parts = pathParts(track.path);
    const candidates = parts.length ? (index.byName.get(parts[parts.length - 1]) ?? []) : [];
    if (candidates.length) {
      const scored = candidates.map((c) => ({ ...c, shared: sharedTail(parts, c.parts) }));
      const best = Math.max(...scored.map((c) => c.shared));
      const winners = scored.filter((c) => c.shared === best);
      if (winners.length > 1) ambiguous = true;
      else if (best > 1 || closeLengths(track.seconds, winners[0].track.seconds)) {
        return { track: winners[0].track, by: "tail" };
      }
    }
  }
  if (track.artist !== undefined && track.title !== undefined) {
    const same = (index.byText.get(textKey(track.artist, track.title)) ?? []).filter(
      (t) => track.seconds !== undefined && t.seconds !== undefined && closeLengths(track.seconds, t.seconds),
    );
    if (same.length === 1) return { track: same[0], by: "meta" };
    if (same.length > 1) ambiguous = true;
  }
  return ambiguous ? { ambiguous: true } : null;
}

/**
 * `library` with its missing BPMs and keys taken from `source`, each marked
 * with the source's name, and what the fill did. A track with no gap, or one
 * the source has no value for, is returned as it was.
 */
export function fillFrom(library: Library, source: Library): FillResult {
  const index = indexSource(source);
  const result: FillResult = {
    library,
    bpm: 0,
    key: 0,
    matched: { path: 0, tail: 0, meta: 0 },
    ambiguous: 0,
    unmatched: 0,
    noBpm: 0,
    noKey: 0,
  };
  const tracks = library.tracks.map((track) => {
    if (track.bpm !== undefined && track.key !== undefined) return track;
    const found = matchTrack(track, index);
    if (found === null) {
      result.unmatched++;
      return track;
    }
    if ("ambiguous" in found) {
      result.ambiguous++;
      return track;
    }
    result.matched[found.by]++;
    const next: LibraryTrack = { ...track };
    if (next.bpm === undefined && found.track.bpm !== undefined) {
      next.bpm = found.track.bpm;
      next.bpmFrom = source.name;
      result.bpm++;
    }
    if (next.key === undefined && found.track.key !== undefined) {
      next.key = found.track.key;
      next.keyFrom = source.name;
      result.key++;
    }
    return next;
  });
  for (const t of tracks) {
    if (t.bpm === undefined) result.noBpm++;
    if (t.key === undefined) result.noKey++;
  }
  result.library = { ...library, tracks };
  return result;
}

/**
 * Whether a library's gaps are its source's: a folder's library has only what
 * its tags say, which is where a missing BPM most often comes from.
 */
export function readFromTags(library: Library): boolean {
  return library.kind === "folder";
}
