// A set's warnings (SET9): one list per set, worked out from the set whenever
// it is wanted, so it follows every edit and an edit that removes a cause
// removes its warning.
//
// What it holds, each kind a check the set's settings switch off on its own
// (transitions.ts's `CHECKS`):
//
// - a transition whose keys or BPMs do not mix (transitions.ts),
// - what a track lacks, SET2's flags (library.ts's `trackFlags`),
// - a track played more than once, SET6's repeats,
// - a track the library lacks: what an import could not match, or what a
//   library loaded since does not have (SET13). Without a library there is
//   nothing to match against, so none.
//
// SET8's lengths join them when it is built. The list is about the order, the
// tracks the set plays: the pool's tracks keep their flags in their rows, and
// the resolve list (ImportSets.tsx) lists the pool's unmatched tracks too.
//
// Warnings advise (the lane's rule): none stops an edit. Each can be
// acknowledged, kept in the list as seen, or dismissed, left out of it. The set
// keeps either by the warning's id (warningIds.ts), which names the tracks and
// never their positions, so a warning moved with its pair keeps its state, and
// a warning on another pair is new. A dismissed id stays with the set after
// its cause is gone, so the same warning on the same tracks, back again,
// stays dismissed.
import { keptPlaceholders } from "./importMatch.ts";
import { camelot } from "./keys.ts";
import { FLAG_REASONS, inLibrary, lookup, trackFlags, type Lookup } from "./library.ts";
import type { Library, SetcraftSet, TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";
import { checkPair, checkSettings, KEY_MOVE_NAMES, keyStep, pairs, percent, type CheckSettings, type Heard } from "./transitions.ts";
import { warningId } from "./warningIds.ts";

export const WARNING_KINDS = ["unmatched", "repeat", "flag", "key", "bpm"] as const;
export type WarningKind = (typeof WARNING_KINDS)[number];

export type WarningState = "new" | "acknowledged" | "dismissed";

export interface Warning {
  id: string;
  kind: WarningKind;
  /** The order's positions it is about, 0-based, in order. A transition's are its two tracks. */
  positions: number[];
  /** The tracks it is about, each once, in the order they first play. */
  tracks: TrackRef[];
  /** What is wrong, without the tracks' names, which the page shows as written. */
  text: string;
  /** The same in a few words, for the row of the track it is about. */
  short: string;
  state: WarningState;
}

function ids(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

/** The warnings the user has seen and kept in the list. A later field, so read defensively. */
export function acknowledgedWarnings(set: SetcraftSet): string[] {
  return ids(set.acknowledgedWarnings);
}

/** "124", "124.5", "123.97". */
function bpmText(bpm: number): string {
  return String(Number(bpm.toFixed(2)));
}

function semitones(n: number): string {
  return `${n > 0 ? "+" : ""}${n} semitone${Math.abs(n) === 1 ? "" : "s"}`;
}

/** Where a key was pitched from, said once per track that was. */
function pitched(from: Heard, to: Heard, fromAt: number, toAt: number): string {
  const said = [
    [from, fromAt],
    [to, toAt],
  ]
    .filter(([h]) => (h as Heard).semitones !== 0 && (h as Heard).own)
    .map(([h, at]) => {
      const heard = h as Heard;
      return `#${(at as number) + 1} is pitched ${semitones(heard.semitones)} from ${camelot(heard.own!)} by its playing BPM`;
    });
  return said.length ? `; ${said.join(", ")}` : "";
}

function transitionWarnings(set: SetcraftSet, settings: CheckSettings): Omit<Warning, "state">[] {
  const out: Omit<Warning, "state">[] = [];
  for (const pair of pairs(set)) {
    const result = checkPair(pair.a, pair.b, settings);
    const about = { positions: [pair.from, pair.to], tracks: pair.a.libraryId === pair.b.libraryId ? [pair.a] : [pair.a, pair.b] };
    const trackIds = [pair.a.libraryId, pair.b.libraryId];
    if (settings.enabled.key && result.key && !result.key.ok) {
      const step = keyStep(result.key);
      const why =
        result.key.move === null
          ? "not one of Camelot's moves"
          : `${KEY_MOVE_NAMES[result.key.move]}, which this set's checks switch off`;
      out.push({
        id: warningId("key", "", trackIds),
        kind: "key",
        ...about,
        text: `key ${step}: ${why}${pitched(result.from, result.to, pair.from, pair.to)}`,
        short: `key ${step}`,
      });
    }
    if (settings.enabled.bpm && result.bpm && !result.bpm.ok) {
      // The plain change, not the closest ratio's: 122 → 140 is +14.8%, which
      // reads better in a warning than 3:4's -13.9%, which also fails.
      const b = result.bpm;
      const change = percent(b.to / b.from - 1);
      const why = b.ratio === null ? "every ratio is switched off for this set" : `no ratio this set allows is within ${settings.bpmPercent}%`;
      out.push({
        id: warningId("bpm", "", trackIds),
        kind: "bpm",
        ...about,
        text: `BPM ${bpmText(b.from)} → ${bpmText(b.to)}, ${change}: ${why}`,
        short: `BPM ${change}`,
      });
    }
  }
  return out;
}

/** Each track the order plays, once, with every position it plays at. */
function played(set: SetcraftSet): { ref: TrackRef; positions: number[] }[] {
  const byId = new Map<string, { ref: TrackRef; positions: number[] }>();
  set.slots.forEach((slot, i) => {
    const ref = chosenRef(slot);
    if (!ref) return;
    const entry = byId.get(ref.libraryId);
    if (entry) entry.positions.push(i);
    else byId.set(ref.libraryId, { ref, positions: [i] });
  });
  return [...byId.values()];
}

function trackWarnings(set: SetcraftSet, settings: CheckSettings, library: Library | null, found: Lookup): Omit<Warning, "state">[] {
  const out: Omit<Warning, "state">[] = [];
  const kept = new Set(keptPlaceholders(set));
  for (const { ref, positions } of played(set)) {
    const about = { positions, tracks: [ref] };
    if (settings.enabled.unmatched && library && !inLibrary(ref, found)) {
      out.push({
        id: warningId("unmatched", "", [ref.libraryId]),
        kind: "unmatched",
        ...about,
        text: kept.has(ref.libraryId) ? "not in the library, kept as a placeholder" : "not in the library",
        short: "not in the library",
      });
    }
    if (settings.enabled.repeats && positions.length > 1) {
      out.push({
        id: warningId("repeat", "", [ref.libraryId]),
        kind: "repeat",
        ...about,
        text: `plays ${positions.length} times`,
        short: "repeat",
      });
    }
    if (settings.enabled.flags) {
      for (const flag of trackFlags(ref.copy)) {
        out.push({ id: warningId("flag", flag, [ref.libraryId]), kind: "flag", ...about, text: flag, short: flag });
      }
    }
  }
  return out;
}

/** Where a warning sorts: a transition at its incoming track, anything else at the track's first play. */
function at(w: Omit<Warning, "state">): number {
  return w.kind === "key" || w.kind === "bpm" ? w.positions[1] : w.positions[0];
}

/**
 * Every warning the set has, with its state, dismissed ones included, in the
 * order's order: for each track, what is wrong with it, then with the
 * transition into it.
 */
export function setWarnings(set: SetcraftSet, library: Library | null, found: Lookup = lookup(library)): Warning[] {
  const settings = checkSettings(set);
  const dismissed = new Set(ids(set.dismissedWarnings));
  const acknowledged = new Set(acknowledgedWarnings(set));
  const flagRank = (w: Omit<Warning, "state">) => (w.kind === "flag" ? FLAG_REASONS.indexOf(w.text as never) : 0);
  return [...trackWarnings(set, settings, library, found), ...transitionWarnings(set, settings)]
    .map((w, index) => ({ w, index }))
    .sort(
      (x, y) =>
        at(x.w) - at(y.w) ||
        WARNING_KINDS.indexOf(x.w.kind) - WARNING_KINDS.indexOf(y.w.kind) ||
        flagRank(x.w) - flagRank(y.w) ||
        x.index - y.index,
    )
    .map(({ w }) => ({ ...w, state: dismissed.has(w.id) ? "dismissed" : acknowledged.has(w.id) ? "acknowledged" : "new" }));
}

/**
 * The set with one warning acknowledged, dismissed, or back to new. Only the
 * id is kept, so a warning whose cause is gone keeps its state for when it
 * comes back. An empty list of acknowledged ids is left out, as a cleared
 * field is.
 */
export function setWarningState(set: SetcraftSet, id: string, state: WarningState): SetcraftSet {
  const dismissed = ids(set.dismissedWarnings).filter((d) => d !== id);
  const acknowledged = acknowledgedWarnings(set).filter((a) => a !== id);
  if (state === "dismissed") dismissed.push(id);
  if (state === "acknowledged") acknowledged.push(id);
  const next: SetcraftSet = { ...set, dismissedWarnings: dismissed };
  if (acknowledged.length) next.acknowledgedWarnings = acknowledged;
  else delete next.acknowledgedWarnings;
  return next;
}

/** The transition warnings not dismissed, in a few words each, by the position of the track they lead into: for its row. */
export function transitionFlags(warnings: Warning[]): Map<number, string[]> {
  const out = new Map<number, string[]>();
  for (const w of warnings) {
    if ((w.kind !== "key" && w.kind !== "bpm") || w.state === "dismissed") continue;
    const to = w.positions[1];
    out.set(to, [...(out.get(to) ?? []), w.short]);
  }
  return out;
}
