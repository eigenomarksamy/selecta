import assert from "node:assert/strict";
import { test } from "node:test";
import { newSet, setProperty, type Env, type SetcraftSet, type Slot, type TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";
import {
  addCandidates,
  addSlot,
  averageSeconds,
  building,
  chooseCandidate,
  DEFAULT_AVERAGE_SECONDS,
  emptySlot,
  freeFormCost,
  makeSlots,
  poolToSlot,
  removeCandidate,
  removeSlot,
  setBuilding,
  setSlotNote,
  slotCounts,
  slotsFor,
  slotState,
  withAverageSeconds,
} from "./slots.ts";

let counter = 0;
const env: Env = { id: () => `slot-${++counter}`, now: () => new Date(0) };
const ref = (id: string, extra: Partial<TrackRef> = {}): TrackRef => ({ libraryId: id, copy: { artist: `Artist ${id}`, title: `Title ${id}` }, ...extra });
const filled = (id: string, ...others: string[]): Slot => ({ id: `s-${id}`, candidates: [ref(id), ...others.map((o) => ref(o))], chosen: id });
const incomplete = (sid: string, ...ids: string[]): Slot => ({ id: sid, candidates: ids.map((i) => ref(i)) });
const empty = (sid: string, note?: string): Slot => (note ? { id: sid, candidates: [], note } : { id: sid, candidates: [] });
const setOf = (slots: Slot[], pool: TrackRef[] = []): SetcraftSet => ({ ...newSet(env), slots, pool });
const chosenIds = (set: SetcraftSet) => set.slots.map((s) => chosenRef(s)?.libraryId ?? null);
const poolIds = (set: SetcraftSet) => set.pool.map((r) => r.libraryId);

test("a 2-hour target at a 4-minute average gives 30 slots", () => {
  assert.equal(slotsFor(2 * 3600, 240), 30);
  const set = setProperty(newSet(env), "targetSeconds", 7200);
  assert.equal(averageSeconds(set), DEFAULT_AVERAGE_SECONDS);
  const made = makeSlots(set, slotsFor(7200, averageSeconds(set)), env);
  assert.equal(made.slots.length, 30);
  assert.deepEqual(slotCounts(made), { slots: 30, filled: 0, incomplete: 0, empty: 30 });
  assert.equal(new Set(made.slots.map((s) => s.id)).size, 30, "each slot its own id");
});

test("slots from a target round to the nearest whole, and never fall below one", () => {
  assert.equal(slotsFor(7200, 300), 24);
  assert.equal(slotsFor(3600, 270), 13, "13.3 rounds down");
  assert.equal(slotsFor(3700, 270), 14, "13.7 rounds up");
  assert.equal(slotsFor(60, 240), 1);
  assert.equal(slotsFor(0, 240), 0);
  assert.equal(slotsFor(3600, 0), 0);
  const set = withAverageSeconds(newSet(env), 300);
  assert.equal(averageSeconds(set), 300);
  assert.equal(averageSeconds(withAverageSeconds(set, undefined)), DEFAULT_AVERAGE_SECONDS, "cleared, the default");
  assert.equal(averageSeconds({ ...newSet(env), settings: { averageSeconds: "4:00" } }), DEFAULT_AVERAGE_SECONDS, "read defensively");
});

test("making slots adds empty ones at the end up to the count, and never removes any", () => {
  const set = setOf([filled("a"), empty("e")]);
  const made = makeSlots(set, 5, env);
  assert.equal(made.slots.length, 5);
  assert.deepEqual(chosenIds(made), ["a", null, null, null, null]);
  assert.equal(made.slots[1].id, "e", "the slots it had stay first");
  assert.equal(makeSlots(made, 3, env), made, "a set with more is unchanged");
  assert.equal(makeSlots(made, 5, env), made);
});

test("a set is built by slots when it has a target length, unless it says otherwise", () => {
  const plain = newSet(env);
  assert.equal(building(plain), "free");
  const timed = setProperty(plain, "targetSeconds", 3600);
  assert.equal(building(timed), "slots");
  assert.equal(building(setBuilding(timed, "free")), "free");
  assert.equal(building(setBuilding(plain, "slots")), "slots");
  assert.equal(building({ ...timed, settings: { building: "sideways" } }), "slots", "read defensively");
});

test("slots are added at the end or inserted, removed, and emptied, their candidates going to the pool", () => {
  let set = setOf([filled("a"), filled("b", "b2")], [ref("p")]);
  set = addSlot(set, undefined, env);
  set = addSlot(set, 1, env);
  assert.deepEqual(chosenIds(set), ["a", null, "b", null]);

  // Emptied: the chosen one first, then the others, to the pool; the slot keeps its place and note.
  set = setSlotNote(set, 2, "the peak");
  set = emptySlot(set, 2);
  assert.deepEqual(chosenIds(set), ["a", null, null, null]);
  assert.equal(set.slots[2].note, "the peak");
  assert.equal(slotState(set.slots[2]), "empty");
  assert.deepEqual(poolIds(set), ["p", "b", "b2"]);

  // Removed: gone, and its track to the pool.
  set = removeSlot(set, 0);
  assert.deepEqual(chosenIds(set), [null, null, null]);
  assert.deepEqual(poolIds(set), ["p", "b", "b2", "a"]);
  assert.equal(removeSlot(set, 9), set, "a slot it does not have changes nothing");
});

test("a slot's note says its purpose, and a cleared note is absent", () => {
  let set = setOf([empty("e")]);
  set = setSlotNote(set, 0, "warm-up, deep");
  assert.equal(set.slots[0].note, "warm-up, deep");
  set = setSlotNote(set, 0, "  ");
  assert.equal("note" in set.slots[0], false);
});

test("candidates are added unchosen and once each, one is chosen or none, and the counts follow", () => {
  let set = setOf([empty("e"), filled("a")]);
  set = addCandidates(set, 0, [ref("x"), ref("y"), ref("x")]);
  assert.deepEqual(set.slots[0].candidates.map((c) => c.libraryId), ["x", "y"]);
  assert.equal(slotState(set.slots[0]), "incomplete", "candidates, none chosen");
  assert.deepEqual(slotCounts(set), { slots: 2, filled: 1, incomplete: 1, empty: 0 });

  set = chooseCandidate(set, 0, "y");
  assert.equal(chosenRef(set.slots[0])?.libraryId, "y");
  assert.deepEqual(slotCounts(set), { slots: 2, filled: 2, incomplete: 0, empty: 0 });
  set = addCandidates(set, 0, [ref("z")]);
  assert.equal(chosenRef(set.slots[0])?.libraryId, "y", "a new candidate leaves the choice alone");

  set = chooseCandidate(set, 0, undefined);
  assert.equal(slotState(set.slots[0]), "incomplete");
  assert.equal(chooseCandidate(set, 0, "nobody").slots[0].chosen, undefined, "only a candidate can be chosen");
});

test("a candidate leaves its slot for the pool or the set, and a chosen one leaves the slot with none chosen", () => {
  let set = setOf([filled("a", "b", "c")]);
  set = removeCandidate(set, 0, "b", true);
  assert.deepEqual(set.slots[0].candidates.map((c) => c.libraryId), ["a", "c"]);
  assert.equal(set.slots[0].chosen, "a");
  assert.deepEqual(poolIds(set), ["b"]);
  set = removeCandidate(set, 0, "a", false);
  assert.equal(set.slots[0].chosen, undefined);
  assert.deepEqual(poolIds(set), ["b"], "out of the set, not to the pool");
  assert.equal(slotState(set.slots[0]), "incomplete");
});

test("a pool track becomes a candidate, keeping its note and playing values", () => {
  let set = setOf([empty("e")], [ref("p", { note: "maybe", playingBpm: 124 }), ref("q")]);
  set = poolToSlot(set, 0, 0);
  assert.deepEqual(poolIds(set), ["q"]);
  assert.deepEqual(set.slots[0].candidates, [ref("p", { note: "maybe", playingBpm: 124 })]);
  assert.equal(slotState(set.slots[0]), "incomplete");
  // One the slot already has stays in the pool rather than vanish.
  const twice = poolToSlot({ ...set, pool: [ref("p")] }, 0, 0);
  assert.deepEqual(poolIds(twice), ["p"]);
});

test("switching to free-form keeps every chosen track, drops the slots with none, and sends the rest to the pool", () => {
  const set = setOf(
    [filled("a", "a2"), empty("e1", "an opener"), incomplete("i1", "x", "y"), filled("b"), empty("e2")],
    [ref("p")],
  );
  assert.deepEqual(freeFormCost(set), { dropped: 3, droppedNotes: 1, toPool: 3 });
  const free = setBuilding(set, "free");
  assert.equal(building(free), "free");
  assert.deepEqual(chosenIds(free), ["a", "b"]);
  assert.deepEqual(free.slots.map((s) => s.candidates.map((c) => c.libraryId)), [["a"], ["b"]], "a slot of its own each");
  assert.deepEqual(free.slots.map((s) => s.id), ["s-a", "s-b"], "the slots keep their ids, so warnings and the filter follow");
  assert.deepEqual(poolIds(free), ["p", "a2", "x", "y"]);

  // And back: nothing changes but the setting, since a free-form track is a filled slot.
  const back = setBuilding(free, "slots");
  assert.equal(building(back), "slots");
  assert.deepEqual(back.slots, free.slots);
  assert.deepEqual(back.pool, free.pool);
  assert.deepEqual(freeFormCost(back), { dropped: 0, droppedNotes: 0, toPool: 0 }, "nothing to ask about the second time");
});
