import assert from "node:assert/strict";
import { test } from "node:test";
import { camelot, openKey, readKey, type Key } from "./keys.ts";
import { newSet, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";
import {
  checkBpm,
  checkKey,
  checkPair,
  checkSettings,
  DEFAULT_CHECKS,
  heard,
  KEY_MOVES,
  keyMove,
  moveName,
  pairs,
  percent,
  pitchShift,
  RATIOS,
  reason,
  shiftKey,
  withCheckSettings,
  type CheckSettings,
  type KeyMove,
  type Ratio,
} from "./transitions.ts";

// The musical name of each Camelot position, Rekordbox's spelling, written out
// so the tests do not lean on keys.ts's arithmetic: 1A to 12A, then 1B to 12B.
const MINOR = ["Abm", "Ebm", "Bbm", "Fm", "Cm", "Gm", "Dm", "Am", "Em", "Bm", "F#m", "Dbm"];
const MAJOR = ["B", "F#", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E"];
const musical = (k: Key) => (k.mode === "minor" ? MINOR : MAJOR)[k.number - 1];

/** One key in each of the three notations. */
const notations = (k: Key) => [camelot(k), openKey(k), musical(k)];

const ALL_KEYS: Key[] = Array.from({ length: 24 }, (_, i) => ({ number: (i % 12) + 1, mode: i < 12 ? "minor" : "major" }));
const around = (n: number) => ((n - 1 + 12) % 12) + 1;

/** Every key the conventional moves reach from `k`, by move. */
function reached(k: Key): [KeyMove, Key][] {
  return [
    ["same", k],
    ["step", { number: around(k.number + 1), mode: k.mode }],
    ["step", { number: around(k.number - 1), mode: k.mode }],
    ["relative", { number: k.number, mode: k.mode === "minor" ? "major" : "minor" }],
  ];
}

const settings = (change: Partial<CheckSettings> = {}): CheckSettings => ({ ...structuredClone(DEFAULT_CHECKS), ...change });

const at = (key: string, bpm = 120, playingBpm?: number): TrackRef => {
  const ref: TrackRef = { libraryId: `${key}@${bpm}`, copy: { key, bpm } };
  if (playingBpm !== undefined) ref.playingBpm = playingBpm;
  return ref;
};

test("every conventional move mixes, from every key, in all three notations", () => {
  const s = settings();
  for (const from of ALL_KEYS) {
    for (const [move, to] of reached(from)) {
      for (const a of notations(from)) {
        for (const b of notations(to)) {
          const result = checkPair(at(a), at(b), s).key;
          assert.ok(result, `${a} → ${b} reads`);
          assert.equal(result.move, move, `${a} → ${b} is ${move}`);
          assert.equal(result.ok, true, `${a} → ${b} mixes`);
        }
      }
    }
  }
});

/**
 * The four moves beyond the conventional ones, from `k`, written out as the
 * chart has them: two steps up, seven steps up, and from a minor key one
 * step down into major (1A → 12B) or three up (1A → 4B), from a major key one
 * step up into minor (1B → 2A) or three down (1B → 10A).
 */
function reachedFurther(k: Key): [KeyMove, Key][] {
  const minor = k.mode === "minor";
  const other = minor ? "major" : "minor";
  return [
    ["boost", { number: around(k.number + 2), mode: k.mode }],
    ["jaws", { number: around(k.number + 7), mode: k.mode }],
    ["diagonal", { number: around(k.number + (minor ? -1 : 1)), mode: other }],
    ["mood", { number: around(k.number + (minor ? 3 : -3)), mode: other }],
  ];
}

const allMoves = (): CheckSettings => settings({ moves: Object.fromEntries(KEY_MOVES.map((m) => [m, true])) as Record<KeyMove, boolean> });

test("the four further moves are named from every key, in all three notations, off by default and mixing when switched on", () => {
  for (const from of ALL_KEYS) {
    for (const [move, to] of reachedFurther(from)) {
      for (const [a, b] of notations(from).map((n, i) => [n, notations(to)[i]])) {
        const off = checkPair(at(a), at(b), settings()).key!;
        assert.equal(off.move, move, `${a} → ${b} is ${move}`);
        assert.equal(off.ok, false, `${a} → ${b}: ${move} is off by default`);
        assert.equal(checkPair(at(a), at(b), allMoves()).key!.ok, true, `${a} → ${b} mixes with ${move} on`);
      }
    }
  }
  // The chart's own rows.
  const chart: [string, string, KeyMove][] = [["1A", "3A", "boost"], ["1A", "12B", "diagonal"], ["1B", "2A", "diagonal"], ["1A", "8A", "jaws"], ["1A", "4B", "mood"], ["1B", "10A", "mood"], ["12B", "2B", "boost"]];
  for (const [a, b, move] of chart) assert.equal(keyMove(readKey(a)!, readKey(b)!), move, `${a} → ${b}`);
});

test("an energy boost and a jaw's mix go up only; a diagonal mix and a mood shifter read the same either way", () => {
  for (const [a, b] of [["3A", "1A"], ["8A", "1A"], ["3B", "1B"], ["8B", "1B"]]) {
    assert.equal(keyMove(readKey(a)!, readKey(b)!), null, `${a} → ${b}`);
  }
  // Back from major to minor, as the chart's B rows have them.
  assert.equal(keyMove(readKey("12B")!, readKey("1A")!), "diagonal");
  assert.equal(keyMove(readKey("4B")!, readKey("1A")!), "mood");
});

test("every other pair of keys is none of the moves, in all three notations", () => {
  const s = allMoves();
  let checked = 0;
  for (const from of ALL_KEYS) {
    const near = new Set([...reached(from), ...reachedFurther(from)].map(([, k]) => camelot(k)));
    for (const to of ALL_KEYS) {
      if (near.has(camelot(to))) continue;
      for (const [a, b] of notations(from).map((n, i) => [n, notations(to)[i]])) {
        const result = checkPair(at(a), at(b), s).key!;
        assert.equal(result.move, null, `${a} → ${b}`);
        assert.equal(result.ok, false, `${a} → ${b}`);
        checked++;
      }
    }
  }
  // 24 keys, 16 others each that no move reaches, in 3 notations.
  assert.equal(checked, 24 * 16 * 3);
  assert.equal(keyMove(readKey("8A")!, readKey("9B")!), null, "a step up and a change of mode from minor is not a move");
});

test("each move has its name: a step says which way", () => {
  const named = (a: string, b: string) => moveName(checkKey(heard({ key: a }, undefined, allMoves()), heard({ key: b }, undefined, allMoves()), allMoves())!);
  assert.deepEqual(
    [["8A", "8A"], ["8A", "7A"], ["8A", "9A"], ["8A", "10A"], ["8A", "8B"], ["8A", "7B"], ["8A", "3A"], ["8A", "11B"], ["8A", "2A"]].map(([a, b]) => named(a, b)),
    ["perfect mix", "-1 mix", "+1 mix", "energy boost", "scale change", "diagonal mix", "jaw's mix", "mood shifter", null],
  );
  assert.equal(named("12A", "1A"), "+1 mix", "round the wheel");
  assert.equal(named("1B", "12B"), "-1 mix");
});

test("each move is switched off on its own, and the others still mix", () => {
  for (const off of KEY_MOVES) {
    const s = settings({ moves: { ...allMoves().moves, [off]: false } });
    for (const [move, to] of [...reached({ number: 8, mode: "minor" }), ...reachedFurther({ number: 8, mode: "minor" })]) {
      const result = checkPair(at("Am"), at(camelot(to)), s).key!;
      assert.equal(result.ok, move !== off, `${off} off: 8A → ${camelot(to)}`);
    }
  }
});

test("a semitone is seven steps round the wheel, and the mode stays", () => {
  assert.equal(camelot(shiftKey(readKey("8A")!, 1)), "3A", "A minor up one is B♭ minor");
  assert.equal(camelot(shiftKey(readKey("8A")!, -1)), "1A", "A minor down one is A♭ minor");
  assert.equal(camelot(shiftKey(readKey("C")!, 2)), "10B", "C up two is D");
  assert.equal(camelot(shiftKey(readKey("8B")!, 12)), "8B", "an octave is the same key");
  for (const k of ALL_KEYS) assert.deepEqual(shiftKey(shiftKey(k, 5), -5), k);
});

test("a playing BPM moves the key by 12·log2(playing ÷ own) semitones, rounded", () => {
  assert.equal(pitchShift(120, 120), 0);
  assert.equal(pitchShift(120, 120 * 2 ** (1 / 12)), 1, "one semitone up");
  assert.equal(pitchShift(120, 120 * 2 ** (-2 / 12)), -2, "two down");
  assert.equal(pitchShift(120, 123), 0, "+2.5% is 0.43 of a semitone, which rounds to none");
  assert.equal(pitchShift(120, 124), 1, "+3.3% is 0.57, which rounds to one");
  assert.equal(pitchShift(120, 116.5), -1, "-2.9% is -0.51, which rounds to minus one");
  assert.equal(pitchShift(undefined, 124), 0, "no own BPM, no shift");
  assert.equal(pitchShift(120, undefined), 0, "no playing BPM, no shift");
});

test("with key lock on a playing BPM keeps the key; off, it pitches the track before the check", () => {
  // Am at 120, played at 127.1: a semitone up, so B♭ minor, 3A.
  const pitched = at("Am", 120, 127.14);
  const next = at("Bbm", 127);
  const locked = checkPair(pitched, next, settings({ keyLock: true }));
  assert.equal(locked.from.semitones, 0);
  assert.equal(locked.key!.ok, false, "8A → 3A does not mix");
  const free = checkPair(pitched, next, settings({ keyLock: false }));
  assert.equal(free.from.semitones, 1);
  assert.equal(camelot(free.key!.from), "3A");
  assert.equal(free.key!.move, "same");
  assert.equal(free.key!.ok, true, "3A → 3A mixes");
  // The incoming track is pitched too.
  const down = checkPair(at("8A"), at("Am", 120, 113.27), settings({ keyLock: false })).key!;
  assert.equal(camelot(down.to), "1A", "A minor a semitone down is 1A");
  assert.equal(down.move, null);
  // Off, with no own BPM to measure from, the key stays as written.
  assert.equal(heard({ key: "8A" }, 130, settings({ keyLock: false })).semitones, 0);
  // The default is on.
  assert.equal(checkSettings(newSet()).keyLock, true);
});

test("the BPM check uses the playing BPM where there is one", () => {
  const result = checkPair(at("8A", 120, 126), at("8A", 128), settings()).bpm!;
  assert.equal(result.from, 126);
  assert.equal(result.to, 128);
  assert.equal(result.ok, true);
});

/** The incoming BPMs at a ratio's nominal value, at -10% and +10% of it, and just outside, from 120. */
const EDGES: Record<Ratio, [number, number, number, number, number]> = {
  "1:1": [120, 108, 132, 107.9, 132.1],
  "1:2": [240, 216, 264, 215.9, 264.1],
  "2:1": [60, 54, 66, 53.9, 66.1],
  "3:4": [160, 144, 176, 143.9, 176.1],
  "4:3": [90, 81, 99, 80.9, 99.1],
};

test("each ratio mixes within 10% either side, the edges included, and not past them", () => {
  for (const ratio of RATIOS) {
    // Only this ratio on, so the next closest one cannot answer for it.
    const s = settings({ ratios: Object.fromEntries(RATIOS.map((r) => [r, r === ratio])) as Record<Ratio, boolean> });
    const [nominal, low, high, under, over] = EDGES[ratio];
    for (const bpm of [nominal, low, high]) {
      const result = checkBpm(120, bpm, s);
      assert.equal(result.ratio, ratio, `${ratio} at ${bpm}`);
      assert.equal(result.ok, true, `${ratio}: 120 → ${bpm} mixes`);
    }
    for (const bpm of [under, over]) assert.equal(checkBpm(120, bpm, s).ok, false, `${ratio}: 120 → ${bpm} does not mix`);
    assert.equal(checkBpm(120, nominal, s).deviation, 0);
  }
});

test("each ratio is switched off on its own, and the closest allowed one answers", () => {
  const all = settings();
  assert.equal(checkBpm(120, 240, all).ratio, "1:2");
  assert.equal(checkBpm(120, 240, all).ok, true);
  for (const off of RATIOS) {
    const s = settings({ ratios: { ...DEFAULT_CHECKS.ratios, [off]: false } });
    const [nominal] = EDGES[off];
    const result = checkBpm(120, nominal, s);
    assert.notEqual(result.ratio, off, `${off} off`);
    assert.equal(result.ok, false, `${off} off: 120 → ${nominal} matches no other ratio within 10%`);
  }
  const none = checkBpm(120, 120, settings({ ratios: Object.fromEntries(RATIOS.map((r) => [r, false])) as Record<Ratio, boolean> }));
  assert.deepEqual([none.ratio, none.ok], [null, false], "with every ratio off, nothing mixes");
});

test("the threshold is the set's", () => {
  const s = settings({ bpmPercent: 5 });
  assert.equal(checkBpm(120, 126, s).ok, true, "+5% at 5%");
  assert.equal(checkBpm(120, 126.1, s).ok, false);
  assert.equal(checkBpm(120, 120, settings({ bpmPercent: 0 })).ok, true, "at 0%, only the same BPM");
  assert.equal(checkBpm(120, 120.1, settings({ bpmPercent: 0 })).ok, false);
});

test("a pair is two neighbouring chosen tracks, and an empty slot between two breaks it", () => {
  const slot = (id: string, ref?: TrackRef): Slot => (ref ? { id, candidates: [ref], chosen: ref.libraryId } : { id, candidates: [] });
  const set: SetcraftSet = {
    ...newSet(),
    slots: [slot("1", at("8A")), slot("2", at("9A")), slot("3"), slot("4", at("3A")), slot("5", at("3A", 124))],
  };
  assert.deepEqual(
    pairs(set).map((p) => [p.from, p.to]),
    [
      [0, 1],
      [3, 4],
    ],
    "8A and 3A, either side of the empty slot, are not a pair",
  );
  // A slot with candidates and none chosen (SET7) breaks it the same way.
  const undecided: SetcraftSet = { ...set, slots: [slot("1", at("8A")), { id: "2", candidates: [at("1A")] }, slot("3", at("3A"))] };
  assert.deepEqual(pairs(undecided), []);
});

test("what cannot be judged is left out, not failed", () => {
  const s = settings();
  const noKey = checkPair({ libraryId: "x", copy: { bpm: 120 } }, at("8A"), s);
  assert.equal(noKey.key, null);
  assert.equal(noKey.bpm!.ok, true);
  const unread = checkPair({ libraryId: "x", copy: { key: "AM", bpm: 120 } }, at("8A"), s);
  assert.equal(unread.key, null, "a key that does not read");
  const noBpm = checkPair({ libraryId: "x", copy: { key: "8A" } }, at("9A"), s);
  assert.equal(noBpm.bpm, null);
  assert.equal(checkKey(heard({}, undefined, s), heard({ key: "8A" }, undefined, s), s), null);
});

test("a pair's reason reads as SET14's suggestions do: 8A → 9A (+1 mix), +2.1%", () => {
  const s = settings();
  assert.equal(reason(checkPair(at("8A", 120), at("9A", 122.5), s)), "8A → 9A (+1 mix), +2.1%");
  assert.equal(reason(checkPair(at("8A", 120), at("8B", 236), s)), "8A → 8B (scale change), 1:2, -1.7%");
  assert.equal(reason(checkPair({ libraryId: "x", copy: { bpm: 120 } }, at("8A", 120), s)), "+0.0%");
  assert.equal(percent(-0.0004), "+0.0%", "no minus on a rounded zero");
  assert.equal(percent(0.1), "+10.0%");
});

test("the settings are read defensively, and travel with the set", () => {
  assert.deepEqual(checkSettings(newSet()), DEFAULT_CHECKS);
  const odd = { ...newSet(), settings: { checks: { enabled: { key: "no", bpm: false }, keyLock: 1, bpmPercent: -3, ratios: [], moves: null } } };
  const read = checkSettings(odd);
  assert.equal(read.enabled.key, true, "not a boolean: the default");
  assert.equal(read.enabled.bpm, false);
  assert.equal(read.keyLock, true);
  assert.equal(read.bpmPercent, 10, "a negative threshold: the default");
  assert.deepEqual(read.ratios, DEFAULT_CHECKS.ratios);
  assert.deepEqual(read.moves, DEFAULT_CHECKS.moves);
  const changed = withCheckSettings(newSet(), settings({ bpmPercent: 6, keyLock: false }));
  assert.equal(checkSettings(changed).bpmPercent, 6);
  assert.equal(checkSettings(changed).keyLock, false);
});
