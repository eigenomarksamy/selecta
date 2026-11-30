import assert from "node:assert/strict";
import { test } from "node:test";
import { newSet, type Env, type LibraryTrack, type SetcraftSet } from "./model.ts";
import {
  addToOrder,
  addToPool,
  chosenRef,
  moveInOrder,
  orderToPool,
  poolToOrder,
  removeFromOrder,
  removeFromPool,
  repeats,
  setTrackField,
} from "./sequence.ts";
import { exportSets, parse } from "./setcraftFile.ts";

function env(): Env {
  let n = 0;
  return { id: () => `s${n++}`, now: () => new Date(Date.UTC(2026, 10, 30, 12, 0)) };
}

const track = (id: string): LibraryTrack => ({ id, artist: `Artist ${id}`, title: `Title ${id}`, bpm: 120, key: "8A", seconds: 300 });
const [a, b, c, d] = ["a", "b", "c", "d"].map(track);
const order = (set: SetcraftSet) => set.slots.map((s) => chosenRef(s)?.libraryId);

test("tracks go into the order at the end, or before a position, each a slot of its own with it chosen", () => {
  const e = env();
  let set = addToOrder(newSet(e), [a, b], undefined, e);
  assert.deepEqual(order(set), ["a", "b"]);
  assert.deepEqual(set.slots[0], { id: "s1", candidates: [{ libraryId: "a", copy: { artist: "Artist a", title: "Title a", bpm: 120, key: "8A", seconds: 300 } }], chosen: "a" });
  set = addToOrder(set, [c], 1, e);
  assert.deepEqual(order(set), ["a", "c", "b"]);
  set = addToOrder(set, [d], 0, e);
  assert.deepEqual(order(set), ["d", "a", "c", "b"]);
  set = addToOrder(set, [a], 99, e);
  assert.deepEqual(order(set), ["d", "a", "c", "b", "a"], "a position past the end is the end");
  assert.equal(new Set(set.slots.map((s) => s.id)).size, 5, "every slot has its own id");
});

test("a track moves up, down, to a position, or to the end", () => {
  const e = env();
  let set = addToOrder(newSet(e), [a, b, c, d], undefined, e);
  set = moveInOrder(set, 0, 1);
  assert.deepEqual(order(set), ["b", "a", "c", "d"], "down one");
  set = moveInOrder(set, 3, 2);
  assert.deepEqual(order(set), ["b", "a", "d", "c"], "up one");
  set = moveInOrder(set, 3, 0);
  assert.deepEqual(order(set), ["c", "b", "a", "d"], "to the top");
  set = moveInOrder(set, 0, 99);
  assert.deepEqual(order(set), ["b", "a", "d", "c"], "past the end is the end");
  assert.equal(moveInOrder(set, 7, 0), set, "a position with no track changes nothing");
  const ids = set.slots.map((s) => s.id);
  assert.deepEqual(moveInOrder(moveInOrder(set, 1, 3), 3, 1).slots.map((s) => s.id), ids, "a move and its reverse are no change");
});

test("a track is removed from the order or the pool", () => {
  const e = env();
  let set = addToPool(addToOrder(newSet(e), [a, b, c], undefined, e), [d]);
  set = removeFromOrder(set, 1);
  assert.deepEqual(order(set), ["a", "c"]);
  set = removeFromPool(set, 0);
  assert.deepEqual(set.pool, []);
});

test("the pool fills the order the same ways, and a track goes back to the pool", () => {
  const e = env();
  let set = addToPool(addToOrder(newSet(e), [a, b], undefined, e), [c, d]);
  set = setTrackField(set, { in: "pool", index: 0 }, "note", "the peak");
  set = poolToOrder(set, 0, 1, e);
  assert.deepEqual(order(set), ["a", "c", "b"]);
  assert.equal(chosenRef(set.slots[1])?.note, "the peak", "a note travels with its track");
  assert.deepEqual(set.pool.map((r) => r.libraryId), ["d"]);
  set = poolToOrder(set, 0, undefined, e);
  assert.deepEqual(order(set), ["a", "c", "b", "d"]);
  assert.deepEqual(set.pool, []);
  set = orderToPool(set, 0);
  assert.deepEqual(order(set), ["c", "b", "d"]);
  assert.deepEqual(set.pool.map((r) => r.libraryId), ["a"]);
  assert.equal(poolToOrder(set, 5), set);
});

test("a track's note, playing BPM and playing length are the user's, beside its own values, and absent when cleared", () => {
  const e = env();
  let set = addToOrder(newSet(e), [a], undefined, e);
  const where = { in: "order" as const, index: 0 };
  set = setTrackField(set, where, "playingBpm", 124);
  set = setTrackField(set, where, "playingSeconds", 270);
  set = setTrackField(set, where, "note", "  Mix out early  ");
  const ref = chosenRef(set.slots[0])!;
  assert.deepEqual([ref.playingBpm, ref.playingSeconds, ref.note], [124, 270, "  Mix out early  "]);
  assert.deepEqual([ref.copy.bpm, ref.copy.seconds], [120, 300], "its own values never change");
  set = setTrackField(set, where, "playingBpm", undefined);
  set = setTrackField(set, where, "playingSeconds", Number.NaN);
  set = setTrackField(set, where, "note", " ");
  assert.deepEqual(Object.keys(chosenRef(set.slots[0])!), ["libraryId", "copy"]);
});

test("each repeat in the order is flagged with where the track first plays; the first time is not a repeat", () => {
  const e = env();
  const set = addToOrder(newSet(e), [a, b, a, c, b, a], undefined, e);
  assert.deepEqual([...repeats(set)], [[2, 0], [4, 1], [5, 0]]);
  assert.equal(repeats(addToOrder(newSet(e), [a, b], undefined, e)).size, 0);
});

test("a 30-track set with its order, pool and the user's values goes through the format unchanged", () => {
  const e = env();
  const tracks = Array.from({ length: 32 }, (_, i) => track(String(i)));
  let set = addToPool(addToOrder(newSet(e), tracks.slice(0, 28), undefined, e), tracks.slice(28));
  set = poolToOrder(set, 0, 5, e);
  set = poolToOrder(set, 0, undefined, e);
  set = moveInOrder(set, 29, 0);
  set = setTrackField(set, { in: "order", index: 3 }, "playingBpm", 122.5);
  assert.equal(set.slots.length, 30);
  const text = exportSets([set]);
  assert.equal(exportSets(parse(text).sets), text);
});
