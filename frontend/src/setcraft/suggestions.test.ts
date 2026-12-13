import assert from "node:assert/strict";
import { test } from "node:test";
import { newSet, type Env, type LibraryTrack, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";
import { neighbours, offer, place, suggest, validTarget, why, type Suggestion, type Target } from "./suggestions.ts";
import { DEFAULT_CHECKS, type CheckSettings } from "./transitions.ts";

const settings = (change: Partial<CheckSettings> = {}): CheckSettings => ({ ...structuredClone(DEFAULT_CHECKS), ...change });

const t = (id: string, key: string | undefined, bpm: number | undefined): LibraryTrack => {
  const track: LibraryTrack = { id, artist: `Artist ${id}`, title: `Title ${id}` };
  if (key !== undefined) track.key = key;
  if (bpm !== undefined) track.bpm = bpm;
  return track;
};
const refOf = (track: LibraryTrack, playingBpm?: number): TrackRef => {
  const { id, ...copy } = track;
  const ref: TrackRef = { libraryId: id, copy };
  if (playingBpm !== undefined) ref.playingBpm = playingBpm;
  return ref;
};
const slot = (id: string, track?: LibraryTrack): Slot =>
  track ? { id, candidates: [refOf(track)], chosen: track.id } : { id, candidates: [] };
const setOf = (slots: Slot[], pool: TrackRef[] = []): SetcraftSet => ({ ...newSet(), slots, pool });
const ids = (s: Suggestion[]) => s.map((x) => x.ref.libraryId);

let counter = 0;
const env: Env = { id: () => `new-${++counter}`, now: () => new Date(0) };

// Around a place: 8A at 120 before it, 9A at 124 after it. Under the default moves, only 8A and 9A
// are a move from the first and a move into the second.
const BEFORE = t("before", "8A", 120);
const AFTER = t("after", "9A", 124);
const LIBRARY: LibraryTrack[] = [
  BEFORE,
  AFTER,
  t("same-key", "Am", 120), //    8A: the same key in, one step out, +0.0% then +3.3%
  t("near", "9A", 122), //        one step in, the same key out, +1.7% then +1.6%
  t("nearer-bpm", "2m", 123), //  Open Key 2m is 9A: +2.5% then +0.8%
  t("cross", "9B", 121), //       no move from 8A
  t("far-bpm", "9A", 140), //     +16.7% in
  t("relative", "8B", 120), //    a move in, none out into 9A
  t("no-key", undefined, 121),
  t("no-bpm", "9A", undefined),
];

test("a gap between two tracks: the tracks that fit both sides, by the move, then the BPM, each saying why", () => {
  const set = setOf([slot("1", BEFORE), slot("2", AFTER)]);
  const s = suggest(set, { at: "gap", position: 1 }, settings(), "library", LIBRARY);
  assert.deepEqual(ids(s.ranked), ["near", "nearer-bpm", "same-key"]);
  const [near, nearer, same] = s.ranked;
  assert.equal(near.from, "8A → 9A (+1 mix), +1.7%");
  assert.equal(near.into, "9A → 9A (perfect mix), +1.6%");
  assert.equal(why(near), "from 8A → 9A (+1 mix), +1.7%; into 9A → 9A (perfect mix), +1.6%");
  assert.equal(nearer.from, "8A → 9A (+1 mix), +2.5%");
  assert.equal(nearer.into, "9A → 9A (perfect mix), +0.8%");
  assert.equal(same.from, "8A → 8A (perfect mix), +0.0%");
  assert.equal(same.into, "8A → 9A (+1 mix), +3.3%");
  // The tracks around the place are not suggested; those that cannot be judged are counted.
  assert.equal(s.unjudged, 2);
  assert.equal(s.before?.ref.libraryId, "before");
  assert.equal(s.after?.ref.libraryId, "after");
});

test("the move ranks before the BPM: the same key far off comes before a step at the same tempo", () => {
  const library = [t("step-exact", "9A", 120), t("same-far", "8A", 131), t("relative-exact", "8B", 120), t("same-exact", "8A", 120)];
  const set = setOf([slot("1", BEFORE)]);
  const s = suggest(set, { at: "gap", position: 1 }, settings(), "library", library);
  assert.deepEqual(ids(s.ranked), ["same-exact", "same-far", "step-exact", "relative-exact"]);
  assert.equal(why(s.ranked[1]), "8A → 8A (perfect mix), +9.2%");
  assert.equal(s.ranked[1].into, undefined);
});

test("the same set gives the same ranking, and a tie keeps the library's order", () => {
  const library = [t("x", "9A", 122), t("y", "9A", 122), t("w", "9A", 122)];
  const set = setOf([slot("1", BEFORE), slot("2", AFTER)]);
  const one = suggest(set, { at: "gap", position: 1 }, settings(), "library", library);
  const two = suggest(set, { at: "gap", position: 1 }, settings(), "library", library);
  assert.deepEqual(ids(one.ranked), ["x", "y", "w"]);
  assert.deepEqual(one, two);
});

test("an empty slot is fitted to both its neighbours, and an empty slot beside a place breaks that side", () => {
  const withEmpty = setOf([slot("1", BEFORE), slot("2"), slot("3", AFTER)]);
  assert.ok(validTarget(withEmpty, { at: "slot", index: 1 }));
  assert.ok(!validTarget(withEmpty, { at: "slot", index: 0 }), "a slot that plays a track is not empty");
  const s = suggest(withEmpty, { at: "slot", index: 1 }, settings(), "library", LIBRARY);
  assert.deepEqual(ids(s.ranked), ["near", "nearer-bpm", "same-key"]);

  // Before the empty slot: only the track before counts.
  const n = neighbours(withEmpty, { at: "gap", position: 1 }, settings());
  assert.equal(n.before?.ref.libraryId, "before");
  assert.equal(n.after, undefined);
  const gap = suggest(withEmpty, { at: "gap", position: 1 }, settings(), "library", LIBRARY);
  assert.ok(gap.ranked.every((x) => x.into === undefined));
  assert.ok(ids(gap.ranked).includes("relative"), "8B mixes in from 8A, and nothing follows it");
});

test("alternatives to a track of a flagged transition fit the tracks either side of it, never itself", () => {
  const off = t("off", "3A", 120);
  const set = setOf([slot("1", BEFORE), slot("2", off), slot("3", AFTER)]);
  const s = suggest(set, { at: "replace", index: 1 }, settings(), "library", [...LIBRARY, off, t("off-twin", "9A", 122)]);
  assert.deepEqual(ids(s.ranked), ["near", "off-twin", "nearer-bpm", "same-key"]);
  // The first track of the order has only the track after it.
  const first = suggest(set, { at: "replace", index: 0 }, settings(), "library", LIBRARY);
  assert.equal(first.before, undefined);
  assert.equal(first.after?.ref.libraryId, "off");
  assert.ok(first.ranked.every((x) => x.from === undefined && x.into !== undefined));
});

test("tracks already in the set are suggested and marked", () => {
  const near = LIBRARY.find((x) => x.id === "near")!;
  const same = LIBRARY.find((x) => x.id === "same-key")!;
  const set = setOf([slot("1", BEFORE), slot("2", AFTER), slot("3", same)], [refOf(near)]);
  const s = suggest(set, { at: "gap", position: 1 }, settings(), "library", LIBRARY);
  const marks = Object.fromEntries(s.ranked.map((x) => [x.ref.libraryId, x.inSet ?? null]));
  assert.deepEqual(marks, { near: "pool", "nearer-bpm": null, "same-key": "order" });
});

test("from the pool alone, each pool track counts at its playing BPM", () => {
  const fast = t("fast", "9A", 130); // +8.3% in from 120, but played at 122
  const set = setOf([slot("1", BEFORE), slot("2", AFTER)], [refOf(t("pool-far", "9A", 140)), refOf(fast, 122), refOf(t("pool-same", "8A", 120))]);
  const s = suggest(set, { at: "gap", position: 1 }, settings(), "pool");
  assert.deepEqual(ids(s.ranked), ["fast", "pool-same"]);
  assert.equal(s.ranked[0].poolIndex, 1);
  assert.equal(s.ranked[0].from, "8A → 9A (+1 mix), +1.7%");
  assert.equal(s.ranked[0].inSet, undefined, "every pool track is in the pool; only the order is marked");
});

test("the set's settings narrow the suggestions, and a side that cannot be judged does not", () => {
  const set = setOf([slot("1", BEFORE), slot("2", AFTER)]);
  const noStep = suggest(set, { at: "gap", position: 1 }, settings({ moves: { ...DEFAULT_CHECKS.moves, step: false } }), "library", LIBRARY);
  assert.deepEqual(ids(noStep.ranked), [], "8A to 9A is a step, which every track must make on one side");
  const keysOff = suggest(set, { at: "gap", position: 1 }, settings({ enabled: { ...DEFAULT_CHECKS.enabled, key: false } }), "library", LIBRARY);
  assert.ok(ids(keysOff.ranked).includes("cross"));
  assert.ok(ids(keysOff.ranked).includes("no-key"), "with keys off, a track without one is judged on its BPM");
  assert.equal(keysOff.ranked.find((x) => x.ref.libraryId === "cross")!.from, "+0.8%");

  const unkeyed = t("unkeyed", undefined, 120);
  const afterUnkeyed = suggest(setOf([slot("1", unkeyed)]), { at: "gap", position: 1 }, settings(), "library", LIBRARY);
  assert.deepEqual(afterUnkeyed.before?.lacks, ["no key"]);
  assert.ok(ids(afterUnkeyed.ranked).includes("cross"), "the key does not narrow from a track without one");
  assert.ok(!ids(afterUnkeyed.ranked).includes("far-bpm"));
});

test("with nothing around the place there is nothing to fit", () => {
  const s = suggest(setOf([]), { at: "gap", position: 0 }, settings(), "library", LIBRARY);
  assert.deepEqual(s.ranked, []);
  assert.equal(s.before, undefined);
  assert.equal(s.after, undefined);
});

test("a suggestion placed: into a gap, chosen in an empty slot, or in place of a track, which goes to the pool", () => {
  const near = LIBRARY.find((x) => x.id === "near")!;
  const at = (set: SetcraftSet, target: Target, source: "library" | "pool" = "library") =>
    suggest(set, target, settings(), source, LIBRARY).ranked.find((x) => x.ref.libraryId === "near")!;

  const gapSet = setOf([slot("1", BEFORE), slot("2", AFTER)]);
  const gapped = place(gapSet, { at: "gap", position: 1 }, at(gapSet, { at: "gap", position: 1 }), env);
  assert.deepEqual(gapped.slots.map((x) => chosenRef(x)?.libraryId), ["before", "near", "after"]);
  assert.deepEqual(chosenRef(gapped.slots[1])!.copy, refOf(near).copy, "a fresh copy, without the library's id");

  const slotSet = setOf([slot("1", BEFORE), slot("2"), slot("3", AFTER)]);
  const filled = place(slotSet, { at: "slot", index: 1 }, at(slotSet, { at: "slot", index: 1 }), env);
  assert.equal(filled.slots[1].id, "2", "the slot keeps its id");
  assert.equal(chosenRef(filled.slots[1])?.libraryId, "near");

  const off = t("off", "3A", 120);
  const offRef = { ...refOf(off), note: "kept" };
  const replaceSet = setOf([slot("1", BEFORE), { id: "2", candidates: [offRef], chosen: "off" }, slot("3", AFTER)]);
  const replaced = place(replaceSet, { at: "replace", index: 1 }, at(replaceSet, { at: "replace", index: 1 }), env);
  assert.deepEqual(replaced.slots.map((x) => chosenRef(x)?.libraryId), ["before", "near", "after"]);
  assert.deepEqual(replaced.pool, [offRef], "the replaced track, with its note, to the pool");

  const poolSet = setOf([slot("1", BEFORE), slot("2", AFTER)], [{ ...refOf(near), playingBpm: 121 }]);
  const fromPool = place(poolSet, { at: "gap", position: 1 }, at(poolSet, { at: "gap", position: 1 }, "pool"), env);
  assert.deepEqual(fromPool.pool, [], "a pool track leaves the pool");
  assert.equal(chosenRef(fromPool.slots[1])?.playingBpm, 121, "with its playing BPM");

  // A place that no longer exists changes nothing.
  assert.equal(place(gapSet, { at: "slot", index: 0 }, at(gapSet, { at: "gap", position: 1 }), env), gapSet);
});

test("with the further moves switched on they are suggested too, named, and after the conventional ones", () => {
  const all = settings({ moves: { same: true, step: true, relative: true, boost: true, diagonal: true, jaws: true, mood: true } });
  const library = [t("mood", "11B", 120), t("jaws", "3A", 120), t("boost", "10A", 120), t("diag", "7B", 120), t("rel", "8B", 121), t("up", "9A", 121), t("same", "8A", 121), t("none", "2A", 120)];
  const set = setOf([slot("1", BEFORE)]);
  const off = suggest(set, { at: "gap", position: 1 }, settings(), "library", library);
  assert.deepEqual(ids(off.ranked), ["same", "up", "rel"], "off by default");
  const on = suggest(set, { at: "gap", position: 1 }, all, "library", library);
  assert.deepEqual(ids(on.ranked), ["same", "up", "rel", "boost", "diag", "jaws", "mood"]);
  assert.deepEqual(
    on.ranked.map((s) => s.from),
    [
      "8A → 8A (perfect mix), +0.8%",
      "8A → 9A (+1 mix), +0.8%",
      "8A → 8B (scale change), +0.8%",
      "8A → 10A (energy boost), +0.0%",
      "8A → 7B (diagonal mix), +0.0%",
      "8A → 3A (jaw's mix), +0.0%",
      "8A → 11B (mood shifter), +0.0%",
    ],
  );
});

test("built by slots, a suggestion swapped in keeps the track it replaces as a candidate of its slot (SET7)", () => {
  const near = LIBRARY.find((x) => x.id === "near")!;
  const off = t("off", "3A", 120);
  const set = { ...setOf([slot("1", BEFORE), slot("2", off), slot("3", AFTER)]), settings: { building: "slots" } };
  const s = suggest(set, { at: "replace", index: 1 }, settings(), "library", LIBRARY).ranked.find((x) => x.ref.libraryId === "near")!;
  const swapped = place(set, { at: "replace", index: 1 }, s, env);
  assert.deepEqual(swapped.slots[1].candidates.map((c) => c.libraryId), ["off", "near"]);
  assert.equal(swapped.slots[1].chosen, "near");
  assert.deepEqual(swapped.pool, [], "nothing to the pool");
  assert.equal(chosenRef(swapped.slots[1])!.copy.title, near.title);
});

test("a slot's candidate not chosen is marked as a candidate, apart from the order and the pool (SET7)", () => {
  const near = LIBRARY.find((x) => x.id === "near")!;
  const same = LIBRARY.find((x) => x.id === "same-key")!;
  const set = setOf([slot("1", BEFORE), slot("2", AFTER), { id: "3", candidates: [refOf(near), refOf(same)] }]);
  const marks = Object.fromEntries(suggest(set, { at: "gap", position: 1 }, settings(), "library", LIBRARY).ranked.map((x) => [x.ref.libraryId, x.inSet ?? null]));
  assert.deepEqual(marks, { near: "candidate", "nearer-bpm": null, "same-key": "candidate" });
});

test("a suggestion offered to a slot joins its candidates unchosen, from the library or the pool (SET7)", () => {
  const near = LIBRARY.find((x) => x.id === "near")!;
  const base = setOf([slot("1", BEFORE), { id: "2", candidates: [] }, slot("3", AFTER)], [refOf(near, 121)]);
  const set = { ...base, settings: { building: "slots" } };
  const fromLibrary = suggest(set, { at: "slot", index: 1 }, settings(), "library", LIBRARY).ranked.find((x) => x.ref.libraryId === "near")!;
  const offered = offer(set, { at: "slot", index: 1 }, fromLibrary);
  assert.deepEqual(offered.slots[1].candidates.map((c) => c.libraryId), ["near"]);
  assert.equal(offered.slots[1].chosen, undefined, "the choice stays the user's");
  assert.equal(offered.pool.length, 1, "the library's copy leaves the pool alone");
  const fromPool = suggest(set, { at: "slot", index: 1 }, settings(), "pool").ranked[0];
  const moved = offer(set, { at: "slot", index: 1 }, fromPool);
  assert.deepEqual(moved.pool, []);
  assert.equal(moved.slots[1].candidates[0].playingBpm, 121);
  assert.equal(offer(set, { at: "gap", position: 1 }, fromLibrary), set, "a gap has no slot");
});
