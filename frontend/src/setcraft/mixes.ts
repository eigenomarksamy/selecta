// The library narrowed to the tracks that mix with one chosen track (SET20),
// by SET9's rules: transitions.ts judges every pair, and this module only asks
// it, so the filter and a set's warnings never disagree.
//
// The chosen track is the outgoing one, as it is in a set: a library track is
// judged as the track that would follow it. The chosen track's playing BPM,
// when it is a set's, counts as it does in SET9's check, key lock included.
//
// A check the settings switch off does not narrow, and neither does one the
// chosen track itself cannot take part in, such as BPMs for a track with no
// BPM: that is said, rather than leaving every track out. A library track
// that cannot be judged on a check that applies is left out and counted, so
// the page can say how many and show them apart.
//
// How one pair is judged, `applies` and `judge`, is SET14's too: its
// suggestions (suggestions.ts) judge each side of a place the same way.
import type { LibraryTrack, SetcraftSet, TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";
import { checkPair, heard, KEY_MOVES, reason, type CheckSettings, type PairResult } from "./transitions.ts";

export type Unjudged = "no key" | "no BPM";

/** The checks that apply around one track: those switched on that it has a value for, and those it lacks. */
export interface Applies {
  byKey: boolean;
  byBpm: boolean;
  /** The checks switched on that the track cannot take part in, so they do not narrow. */
  lacks: Unjudged[];
}

export function applies(ref: TrackRef, settings: CheckSettings): Applies {
  const h = heard(ref.copy, ref.playingBpm, settings);
  const lacks: Unjudged[] = [];
  if (settings.enabled.key && !h.key) lacks.push("no key");
  if (settings.enabled.bpm && h.bpm === undefined) lacks.push("no BPM");
  return { byKey: settings.enabled.key && !!h.key, byBpm: settings.enabled.bpm && h.bpm !== undefined, lacks };
}

/** How a pair that mixes fits: why, the move's place in `KEY_MOVES` (0 is the same key), and how far the BPM is, as a fraction. */
export interface Fit {
  why: string;
  move: number;
  off: number;
}

/** A pair judged on the checks that apply: it fits, it fails one, or the other track lacks a value one needs. */
export type Judged = { fit: Fit } | { fails: true } | { lacks: Unjudged[] };

/**
 * One pair judged as the filter and SET14's suggestions judge it, on the
 * checks `on` says apply around the track already placed: a check switched
 * off, or one that track has no value for, neither narrows nor ranks.
 */
export function judge(result: PairResult, on: Applies): Judged {
  const lacks: Unjudged[] = [];
  if (on.byKey && !result.key) lacks.push("no key");
  if (on.byBpm && !result.bpm) lacks.push("no BPM");
  if (lacks.length) return { lacks };
  if ((on.byKey && !result.key!.ok) || (on.byBpm && !result.bpm!.ok)) return { fails: true };
  const shown = { ...result, key: on.byKey ? result.key : null, bpm: on.byBpm ? result.bpm : null };
  return {
    fit: {
      why: reason(shown) || "every check is off",
      move: on.byKey ? KEY_MOVES.indexOf(result.key!.move!) : 0,
      off: on.byBpm ? Math.abs(result.bpm!.deviation) : 0,
    },
  };
}

/** Why a library track passed, and where it sorts. */
export interface Mix {
  /** "8A → 9A, +2.1%": the move and the BPM change, as SET14's suggestions say. */
  why: string;
  /** By the key move first, then by how far the BPM is: smaller is closer. */
  rank: number;
}

export interface MixFilter {
  /** The checks the chosen track cannot take part in, so they do not narrow. */
  anchorLacks: Unjudged[];
  /** The tracks that mix, by id, with why. */
  passed: Map<string, Mix>;
  /** The tracks left out because they cannot be judged, with what they lack. */
  unjudged: { track: LibraryTrack; lacks: Unjudged[] }[];
}

/**
 * The library's tracks that mix with `anchor` under `settings`. The anchor's
 * own library track is left out of both lists: a track always mixes with
 * itself, and it is the one being matched.
 */
export function mixFilter(tracks: LibraryTrack[], anchor: TrackRef, settings: CheckSettings): MixFilter {
  const on = applies(anchor, settings);
  const passed = new Map<string, Mix>();
  const unjudged: MixFilter["unjudged"] = [];
  for (const track of tracks) {
    if (track.id === anchor.libraryId) continue;
    const judged = judge(checkPair(anchor, { libraryId: track.id, copy: track }, settings), on);
    if ("lacks" in judged) unjudged.push({ track, lacks: judged.lacks });
    else if ("fit" in judged) {
      const { why, move, off } = judged.fit;
      passed.set(track.id, { why, rank: move * 10 + Math.min(off, 9.99) });
    }
  }
  return { anchorLacks: on.lacks, passed, unjudged };
}

/** Tracks in the order `mixFilter`'s ranks give, closest first, or last with `desc`; a tie keeps the order it came in. */
export function sortByMix(tracks: LibraryTrack[], passed: Map<string, Mix>, desc = false): LibraryTrack[] {
  const sign = desc ? -1 : 1;
  return tracks
    .map((track, index) => ({ track, index, rank: passed.get(track.id)?.rank ?? Infinity }))
    .sort((a, b) => (a.rank === b.rank ? a.index - b.index : a.rank === Infinity ? 1 : b.rank === Infinity ? -1 : (a.rank - b.rank) * sign))
    .map((d) => d.track);
}

/** Where a selection is being added: the end of the order, a 1-based position in it, or the pool. */
export type Destination = { to: "end" } | { to: "position"; position: number } | { to: "pool" };

/**
 * The track a set's filter matches by default: the one before the position
 * tracks are being added at, or else the last track of the order. Before a
 * position whose previous slot is empty there is none, since nothing would
 * play into the added track.
 */
export function defaultAnchor(set: SetcraftSet, where: Destination): { ref: TrackRef; position: number } | null {
  if (where.to === "position") {
    const before = Math.min(Math.max(Math.trunc(where.position), 1), set.slots.length + 1) - 2;
    const ref = before >= 0 ? chosenRef(set.slots[before]) : undefined;
    return ref ? { ref, position: before } : null;
  }
  for (let i = set.slots.length - 1; i >= 0; i--) {
    const ref = chosenRef(set.slots[i]);
    if (ref) return { ref, position: i };
  }
  return null;
}
