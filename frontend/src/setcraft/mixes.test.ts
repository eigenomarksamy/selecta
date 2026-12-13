import assert from "node:assert/strict";
import { test } from "node:test";
import { newSet, type LibraryTrack, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";
import { defaultAnchor, mixFilter, sortByMix } from "./mixes.ts";
import { DEFAULT_CHECKS, KEY_MOVES, RATIOS, type CheckSettings, type Ratio } from "./transitions.ts";

const settings = (change: Partial<CheckSettings> = {}): CheckSettings => ({ ...structuredClone(DEFAULT_CHECKS), ...change });
const only = (ratio: Ratio) => Object.fromEntries(RATIOS.map((r) => [r, r === ratio])) as Record<Ratio, boolean>;

const t = (id: string, key: string | undefined, bpm: number | undefined): LibraryTrack => {
  const track: LibraryTrack = { id, artist: `Artist ${id}`, title: `Title ${id}` };
  if (key !== undefined) track.key = key;
  if (bpm !== undefined) track.bpm = bpm;
  return track;
};
const anchorOf = (key: string | undefined, bpm: number | undefined, playingBpm?: number): TrackRef => {
  const ref: TrackRef = { libraryId: "anchor", copy: t("anchor", key, bpm) };
  if (playingBpm !== undefined) ref.playingBpm = playingBpm;
  return ref;
};
const ids = (f: ReturnType<typeof mixFilter>) => [...f.passed.keys()].sort();

// From 8A at 120: each conventional move, each in another notation, an energy boost (off by default) and a key no move reaches.
const KEYS: LibraryTrack[] = [
  t("same", "Am", 120),
  t("up", "9A", 120),
  t("down", "12m", 120), // Open Key 12m is 7A
  t("relative", "C", 120), // 8B
  t("far", "10A", 120), // an energy boost, off by default
  t("cross", "9B", 120),
];
const MOVE_OF: Record<string, string> = { same: "same", up: "step", down: "step", relative: "relative" };

test("the tracks a move reaches pass, in any notation, and each move switched off leaves its tracks out", () => {
  const anchor = anchorOf("8A", 120);
  assert.deepEqual(ids(mixFilter(KEYS, anchor, settings())), ["down", "relative", "same", "up"]);
  for (const off of KEY_MOVES) {
    const f = mixFilter(KEYS, anchor, settings({ moves: { ...DEFAULT_CHECKS.moves, [off]: false } }));
    assert.deepEqual(
      ids(f),
      Object.keys(MOVE_OF).filter((id) => MOVE_OF[id] !== off).sort(),
      `${off} off`,
    );
  }
  assert.equal(mixFilter(KEYS, anchor, settings()).passed.get("up")!.why, "8A → 9A (+1 mix), +0.0%");
  assert.equal(mixFilter(KEYS, anchor, settings()).passed.get("down")!.why, "8A → 7A (-1 mix), +0.0%");
});

/** From 120 at each ratio: the BPMs at -10% and +10% of its nominal value, and just outside them. */
const EDGES: Record<Ratio, [number, number, number, number]> = {
  "1:1": [108, 132, 107.9, 132.1],
  "1:2": [216, 264, 215.9, 264.1],
  "2:1": [54, 66, 53.9, 66.1],
  "3:4": [144, 176, 143.9, 176.1],
  "4:3": [81, 99, 80.9, 99.1],
};

test("each ratio passes the edges of its threshold and not past them, and switched off passes nothing", () => {
  const anchor = anchorOf("8A", 120);
  for (const ratio of RATIOS) {
    const [low, high, under, over] = EDGES[ratio];
    const tracks = [t("low", "8A", low), t("high", "8A", high), t("under", "8A", under), t("over", "8A", over)];
    assert.deepEqual(ids(mixFilter(tracks, anchor, settings({ ratios: only(ratio) }))), ["high", "low"], ratio);
    const off = Object.fromEntries(RATIOS.map((r) => [r, r !== ratio])) as Record<Ratio, boolean>;
    assert.deepEqual(ids(mixFilter([t("nominal", "8A", high / 1.1)], anchor, settings({ ratios: off }))), [], `${ratio} off`);
  }
  const why = mixFilter([t("double", "8A", 236)], anchor, settings()).passed.get("double")!.why;
  assert.equal(why, "8A → 8A (perfect mix), 1:2, -1.7%");
});

test("the chosen track's playing BPM counts, and with key lock off it pitches the key", () => {
  // Am at 120, played at 127.14: a semitone up, so 3A, at 127.14.
  const anchor = anchorOf("Am", 120, 127.14);
  const tracks = [t("own key", "8A", 127), t("pitched key", "3A", 127), t("own bpm", "8A", 120 * 0.88)];
  assert.deepEqual(ids(mixFilter(tracks, anchor, settings({ keyLock: true }))), ["own key"], "key lock on: 8A, at 127.14");
  assert.deepEqual(ids(mixFilter(tracks, anchor, settings({ keyLock: false }))), ["pitched key"], "key lock off: 3A");
});

test("a track without a key or a BPM is left out and counted, unless that check is off", () => {
  const anchor = anchorOf("8A", 120);
  const tracks = [t("ok", "8A", 121), t("no key", undefined, 121), t("no bpm", "8A", undefined), t("neither", undefined, undefined), t("unread", "AM", 121)];
  const f = mixFilter(tracks, anchor, settings());
  assert.deepEqual(ids(f), ["ok"]);
  assert.deepEqual(
    f.unjudged.map((u) => [u.track.id, u.lacks]),
    [
      ["no key", ["no key"]],
      ["no bpm", ["no BPM"]],
      ["neither", ["no key", "no BPM"]],
      ["unread", ["no key"]],
    ],
  );
  const keysOff = mixFilter(tracks, anchor, settings({ enabled: { ...DEFAULT_CHECKS.enabled, key: false } }));
  assert.deepEqual(ids(keysOff), ["no key", "ok", "unread"], "with the key check off, a track without a key is judged on its BPM");
  assert.equal(keysOff.passed.get("no key")!.why, "+0.8%");
  assert.deepEqual(keysOff.unjudged.map((u) => u.track.id), ["no bpm", "neither"]);
});

test("a check the chosen track cannot take part in does not narrow, and says so", () => {
  const tracks = [t("near", "9A", 121), t("far bpm", "9A", 190), t("far key", "3A", 121)];
  const noBpm = mixFilter(tracks, anchorOf("8A", undefined), settings());
  assert.deepEqual(noBpm.anchorLacks, ["no BPM"]);
  assert.deepEqual(ids(noBpm), ["far bpm", "near"], "keys alone");
  assert.equal(noBpm.passed.get("near")!.why, "8A → 9A (+1 mix)");
  const noKey = mixFilter(tracks, anchorOf(undefined, 120), settings());
  assert.deepEqual(noKey.anchorLacks, ["no key"]);
  assert.deepEqual(ids(noKey), ["far key", "near"], "BPMs alone");
});

test("the chosen track is not listed as mixing with itself", () => {
  const anchor: TrackRef = { libraryId: "same", copy: KEYS[0] };
  assert.equal(mixFilter(KEYS, anchor, settings()).passed.has("same"), false);
});

test("sorting by the mix puts the closest move first, then the nearest BPM", () => {
  const anchor = anchorOf("8A", 120);
  const tracks = [t("relative", "8B", 120), t("step far", "9A", 126), t("same far", "8A", 129), t("step near", "7A", 121), t("same near", "8A", 119)];
  const f = mixFilter(tracks, anchor, settings());
  assert.deepEqual(sortByMix(tracks, f.passed).map((x) => x.id), ["same near", "same far", "step near", "step far", "relative"]);
  assert.deepEqual(sortByMix(tracks, f.passed, true).map((x) => x.id), ["relative", "step far", "step near", "same far", "same near"]);
});

test("in a set, the filter matches the track before the position being added at, or the last of the order", () => {
  const ref = (id: string): TrackRef => ({ libraryId: id, copy: t(id, "8A", 120) });
  const slot = (id: string, r?: TrackRef): Slot => (r ? { id, candidates: [r], chosen: r.libraryId } : { id, candidates: [] });
  const set: SetcraftSet = { ...newSet(), slots: [slot("1", ref("a")), slot("2", ref("b")), slot("3"), slot("4", ref("d"))] };
  assert.equal(defaultAnchor(set, { to: "end" })?.ref.libraryId, "d");
  assert.equal(defaultAnchor(set, { to: "pool" })?.ref.libraryId, "d");
  assert.equal(defaultAnchor(set, { to: "position", position: 2 })?.ref.libraryId, "a", "added at 2 follows 1");
  assert.equal(defaultAnchor(set, { to: "position", position: 3 })?.ref.libraryId, "b");
  assert.equal(defaultAnchor(set, { to: "position", position: 4 }), null, "after an empty slot, nothing plays into it");
  assert.equal(defaultAnchor(set, { to: "position", position: 1 }), null, "nothing comes before the first");
  assert.equal(defaultAnchor(set, { to: "position", position: 99 })?.ref.libraryId, "d", "past the end is the end");
  const trailing: SetcraftSet = { ...set, slots: [...set.slots, slot("5")] };
  assert.equal(defaultAnchor(trailing, { to: "end" })?.ref.libraryId, "d", "the last track, past an empty slot at the end");
  assert.equal(defaultAnchor(newSet(), { to: "end" }), null);
});
