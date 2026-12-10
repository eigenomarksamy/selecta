// The transition checks (SET9): whether two neighbouring tracks of a set mix,
// by key and by BPM, under the set's own settings.
//
// This is the one place the rules live. SET14's suggestions and SET20's
// *Mixes with* filter judge a pair by these functions, never a copy of them,
// so a set's settings mean the same thing everywhere.
//
// - **Key:** Camelot's conventional moves, the same key, one step round the
//   wheel and the relative major or minor, each switched on or off. With key
//   lock off, a track played at another BPM is pitched, and its key moves by
//   12·log2(playing ÷ own) semitones, rounded, before the check.
// - **BPM:** two BPMs mix when the second is within a threshold of the first
//   at an allowed ratio, 1:1, 1:2, 2:1, 3:4 or 4:3 (outgoing to incoming). The
//   ratio that comes closest is the one reported.
//
// A track with no key or no BPM cannot be judged on it: the pair's result for
// that check is absent, and the track's own flag ("no key", "no BPM") says why.
import { camelot, readKey, type Key } from "./keys.ts";
import type { SetcraftSet, TrackCopy, TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";

export const KEY_MOVES = ["same", "step", "relative"] as const;
export type KeyMove = (typeof KEY_MOVES)[number];

export const KEY_MOVE_NAMES: Record<KeyMove, string> = {
  same: "the same key",
  step: "one step round the wheel",
  relative: "the relative major or minor",
};

/** Outgoing to incoming: 1:2 is a track at twice the BPM of the one before it. */
export const RATIOS = ["1:1", "1:2", "2:1", "3:4", "4:3"] as const;
export type Ratio = (typeof RATIOS)[number];

/** What the incoming BPM is expected to be, as a multiple of the outgoing one. */
const RATIO_FACTOR: Record<Ratio, number> = { "1:1": 1, "1:2": 2, "2:1": 1 / 2, "3:4": 4 / 3, "4:3": 3 / 4 };

/**
 * Every check a set's warnings run, each switched off on its own. The key and
 * BPM checks are this module's; the others are what the set already flags
 * (warnings.ts). SET8's lengths join them when it is built.
 */
export const CHECKS = ["key", "bpm", "flags", "repeats", "unmatched"] as const;
export type Check = (typeof CHECKS)[number];

export const CHECK_NAMES: Record<Check, string> = {
  key: "Keys that mix",
  bpm: "BPMs that mix",
  flags: "What a track lacks",
  repeats: "Tracks played twice",
  unmatched: "Tracks not in the library",
};

export interface CheckSettings {
  enabled: Record<Check, boolean>;
  moves: Record<KeyMove, boolean>;
  /** On: a playing BPM changes the tempo and not the key. Off: it pitches the track. */
  keyLock: boolean;
  /** How far, in percent, the incoming BPM may be from the outgoing one at a ratio. */
  bpmPercent: number;
  ratios: Record<Ratio, boolean>;
}

const all = <K extends string>(keys: readonly K[], value: boolean) => Object.fromEntries(keys.map((k) => [k, value])) as Record<K, boolean>;

export const DEFAULT_CHECKS: CheckSettings = {
  enabled: all(CHECKS, true),
  moves: all(KEY_MOVES, true),
  keyLock: true,
  bpmPercent: 10,
  ratios: all(RATIOS, true),
};

const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
const switches = <K extends string>(keys: readonly K[], saved: unknown, fallback: Record<K, boolean>) => {
  const r = record(saved);
  return Object.fromEntries(keys.map((k) => [k, bool(r[k], fallback[k])])) as Record<K, boolean>;
};

/**
 * The set's check settings, under `settings.checks`, so they travel with the
 * set: through a reload and in its file. Read defensively, since a file can
 * hold anything: what is not a setting falls back to its default.
 */
export function checkSettings(set: SetcraftSet): CheckSettings {
  const saved = record(set.settings.checks);
  const d = DEFAULT_CHECKS;
  const percent = saved.bpmPercent;
  return {
    enabled: switches(CHECKS, saved.enabled, d.enabled),
    moves: switches(KEY_MOVES, saved.moves, d.moves),
    keyLock: bool(saved.keyLock, d.keyLock),
    bpmPercent: typeof percent === "number" && Number.isFinite(percent) && percent >= 0 ? percent : d.bpmPercent,
    ratios: switches(RATIOS, saved.ratios, d.ratios),
  };
}

export function withCheckSettings(set: SetcraftSet, settings: CheckSettings): SetcraftSet {
  return { ...set, settings: { ...set.settings, checks: settings } };
}

// --- keys --------------------------------------------------------------------

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

/**
 * A key moved by a number of semitones. A semitone up is seven steps round
 * the wheel (8A, A minor, up one is 3A, B♭ minor), and the mode stays.
 */
export function shiftKey(key: Key, semitones: number): Key {
  return { number: mod12(key.number - 1 + 7 * semitones) + 1, mode: key.mode };
}

/** How many semitones a track moves when played at `playing` BPM with key lock off: 12·log2(playing ÷ own), rounded. */
export function pitchShift(own: number | undefined, playing: number | undefined): number {
  if (own === undefined || playing === undefined || !(own > 0) || !(playing > 0)) return 0;
  // `|| 0` turns a rounded -0 into 0, so "no shift" is always the same value.
  return Math.round(12 * Math.log2(playing / own)) || 0;
}

/** Which of Camelot's conventional moves takes `from` to `to`, or null for none of them. */
export function keyMove(from: Key, to: Key): KeyMove | null {
  if (from.number === to.number) return from.mode === to.mode ? "same" : "relative";
  if (from.mode !== to.mode) return null;
  const apart = mod12(to.number - from.number);
  return apart === 1 || apart === 11 ? "step" : null;
}

/** A track as the checks see it: the key it is heard in and the BPM it is played at. */
export interface Heard {
  /** The key read from the library's text, before any shift. Absent when there is none, or none reads. */
  own?: Key;
  /** The key it is heard in: `own`, moved by `semitones`. */
  key?: Key;
  /** Semitones the playing BPM moves it by; 0 with key lock on. */
  semitones: number;
  /** The playing BPM, or its own. */
  bpm?: number;
}

/** How a track sounds in a set: its playing BPM over its own, and with key lock off, the key that pitches it to. */
export function heard(copy: TrackCopy, playingBpm: number | undefined, settings: CheckSettings): Heard {
  const own = copy.key === undefined ? undefined : (readKey(copy.key) ?? undefined);
  const semitones = settings.keyLock ? 0 : pitchShift(copy.bpm, playingBpm);
  const out: Heard = { semitones };
  if (own) {
    out.own = own;
    out.key = shiftKey(own, semitones);
  }
  const bpm = playingBpm ?? copy.bpm;
  if (bpm !== undefined) out.bpm = bpm;
  return out;
}

export interface KeyResult {
  from: Key;
  to: Key;
  /** The move from one to the other, whether or not the set allows it. */
  move: KeyMove | null;
  ok: boolean;
}

/** The key check, or null when either track has no key that reads. */
export function checkKey(from: Heard, to: Heard, settings: CheckSettings): KeyResult | null {
  if (!from.key || !to.key) return null;
  const move = keyMove(from.key, to.key);
  return { from: from.key, to: to.key, move, ok: move !== null && settings.moves[move] };
}

// --- BPMs --------------------------------------------------------------------

export interface BpmResult {
  from: number;
  to: number;
  /** The allowed ratio that comes closest, or null when the set allows none. */
  ratio: Ratio | null;
  /** How far `to` is from `from` at that ratio, as a fraction: 0.021 is +2.1%. NaN with no ratio. */
  deviation: number;
  ok: boolean;
}

/**
 * Floating point puts 110 ÷ 100 a hair over 1.1, so a BPM exactly at the
 * threshold would fail. Far below any BPM's precision.
 */
const EDGE = 1e-9;

/** The BPM check: `to` within the threshold of `from` at the allowed ratio that comes closest. */
export function checkBpm(from: number, to: number, settings: CheckSettings): BpmResult {
  let best: { ratio: Ratio; deviation: number } | null = null;
  for (const ratio of RATIOS) {
    if (!settings.ratios[ratio]) continue;
    const deviation = to / (from * RATIO_FACTOR[ratio]) - 1;
    if (!best || Math.abs(deviation) < Math.abs(best.deviation)) best = { ratio, deviation };
  }
  if (!best) return { from, to, ratio: null, deviation: Number.NaN, ok: false };
  return { from, to, ...best, ok: Math.abs(best.deviation) <= settings.bpmPercent / 100 + EDGE };
}

// --- pairs -------------------------------------------------------------------

/** Two neighbouring chosen tracks, by their positions in the order (0-based). */
export interface Pair {
  from: number;
  to: number;
  a: TrackRef;
  b: TrackRef;
}

/** Each pair of neighbouring chosen tracks. An empty slot between two tracks means they are not a pair. */
export function pairs(set: SetcraftSet): Pair[] {
  const out: Pair[] = [];
  for (let i = 0; i + 1 < set.slots.length; i++) {
    const a = chosenRef(set.slots[i]);
    const b = chosenRef(set.slots[i + 1]);
    if (a && b) out.push({ from: i, to: i + 1, a, b });
  }
  return out;
}

export interface PairResult {
  from: Heard;
  to: Heard;
  /** Null when either track has no key that reads. */
  key: KeyResult | null;
  /** Null when either track has no BPM. */
  bpm: BpmResult | null;
}

/** Both checks on one pair, as the set's settings have them, whether or not each check is switched on. */
export function checkPair(a: TrackRef, b: TrackRef, settings: CheckSettings): PairResult {
  const from = heard(a.copy, a.playingBpm, settings);
  const to = heard(b.copy, b.playingBpm, settings);
  return {
    from,
    to,
    key: checkKey(from, to, settings),
    bpm: from.bpm === undefined || to.bpm === undefined ? null : checkBpm(from.bpm, to.bpm, settings),
  };
}

// --- words -------------------------------------------------------------------

/** "+2.1%", "-0.4%", "+0.0%". */
export function percent(fraction: number): string {
  const tenths = Math.round(fraction * 1000) / 10 || 0;
  return `${tenths < 0 ? "-" : "+"}${Math.abs(tenths).toFixed(1)}%`;
}

/** "8A → 9A". */
export function keyStep(result: KeyResult): string {
  return `${camelot(result.from)} → ${camelot(result.to)}`;
}

/** "+2.1%", or "1:2, +2.1%" at a ratio other than 1:1. */
export function bpmStep(result: BpmResult): string {
  if (result.ratio === null) return "no ratio allowed";
  return result.ratio === "1:1" ? percent(result.deviation) : `${result.ratio}, ${percent(result.deviation)}`;
}

/** Why a pair mixes, or why it does not, in one line: "8A → 9A, +2.1%". What cannot be judged is left out. */
export function reason(result: PairResult): string {
  return [result.key && keyStep(result.key), result.bpm && bpmStep(result.bpm)].filter(Boolean).join(", ");
}
