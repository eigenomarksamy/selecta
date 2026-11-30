import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fold,
  inLibrary,
  loadLibrary,
  lookup,
  queryLibrary,
  summarize,
  trackFlags,
} from "./library.ts";
import { addToPool, removeFromPool } from "./sequence.ts";
import { addSet, emptySession, newSet, type Env, type Library, type LibraryTrack, type Session } from "./model.ts";

const complete: LibraryTrack = { id: "1", artist: "IULY.B", title: "Amazon Night", bpm: 127, key: "Am", seconds: 412, path: "C:\\Music\\Amazon Night.mp3" };

function env(): Env {
  let n = 0;
  return { id: () => `set${n++}`, now: () => new Date(2026, 10, 30, 12, 0) };
}

const tracks: LibraryTrack[] = [
  complete,
  { id: "2", artist: "Azymuth", title: "Manhã", bpm: 98.5, key: "8A", seconds: 300, path: "C:\\Music\\Azymuth - Manhã.mp3" },
  { id: "3", title: "Untitled", key: "Fm", seconds: 200 },
  { id: "4", artist: "café del mar", title: "Zürich", bpm: 140, key: "H minor", seconds: 361 },
  { id: "5", artist: "DNA", title: "dna", bpm: 120, seconds: 180 },
];

test("a track is flagged with each reason it lacks, and a complete one with none", () => {
  assert.deepEqual(trackFlags(complete), []);
  assert.deepEqual(trackFlags({}), ["no artist", "no title", "no BPM", "no key", "no length"]);
  assert.deepEqual(trackFlags({ ...complete, key: "H minor" }), ["key not read"]);
});

test("a library's summary counts tracks, flagged tracks and each reason", () => {
  const s = summarize({ name: "x.xml", tracks });
  assert.equal(s.tracks, 5);
  assert.equal(s.flagged, 3);
  assert.deepEqual(s.byReason, { "no artist": 1, "no title": 0, "no BPM": 1, "no key": 1, "key not read": 1, "no length": 0 });
});

test("search ignores case and accents, and every word must match", () => {
  const ids = (q: Parameters<typeof queryLibrary>[1]) => queryLibrary(tracks, q).map((t) => t.id);
  assert.equal(fold("Zürich CAFÉ"), "zurich cafe");
  assert.deepEqual(ids({ text: "manha" }), ["2"]);
  assert.deepEqual(ids({ text: "CAFE zurich" }), ["4"]);
  assert.deepEqual(ids({ text: "music amazon" }), ["1"], "the path is searched too");
  assert.deepEqual(ids({ text: "dna" }), ["5"]);
});

test("filters on BPM, length, key in any notation, and flags", () => {
  const ids = (q: Parameters<typeof queryLibrary>[1]) => queryLibrary(tracks, q).map((t) => t.id);
  assert.deepEqual(ids({ minBpm: 100, maxBpm: 130 }), ["1", "5"]);
  assert.deepEqual(ids({ maxSeconds: 300 }), ["2", "3", "5"]);
  assert.deepEqual(ids({ key: "8A" }), ["1", "2"], "Am and 8A are one key");
  assert.deepEqual(ids({ flag: "any" }), ["3", "4", "5"]);
  assert.deepEqual(ids({ flag: "none" }), ["1", "2"]);
  assert.deepEqual(ids({ flag: "key not read" }), ["4"]);
});

test("sorts on every field, with what is missing last either way", () => {
  const ids = (q: Parameters<typeof queryLibrary>[1]) => queryLibrary(tracks, q).map((t) => t.id);
  assert.deepEqual(ids({ sort: "artist" }), ["2", "4", "5", "1", "3"]);
  assert.deepEqual(ids({ sort: "artist", desc: true }), ["1", "5", "4", "2", "3"]);
  assert.deepEqual(ids({ sort: "bpm" }), ["2", "5", "1", "4", "3"]);
  assert.deepEqual(ids({ sort: "bpm", desc: true }), ["4", "1", "5", "2", "3"]);
  assert.deepEqual(ids({ sort: "key" }), ["3", "1", "2", "4", "5"], "4A before 8A, and unread and absent keys last");
  assert.deepEqual(ids({ sort: "seconds" }), ["5", "3", "2", "4", "1"]);
  assert.deepEqual(ids({ sort: "title" }), ["1", "5", "2", "3", "4"]);
  assert.deepEqual(ids({ sort: "path" }), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(ids({ sort: "flags" }), ["1", "2", "5", "4", "3"], "complete first, then one reason in its order, then two");
});

function sessionWithSet(library: Library): Session {
  const set = addToPool(newSet(env()), [tracks[0], tracks[1], tracks[2]]);
  return { ...addSet(emptySession(), set), library };
}

test("tracks added to a pool keep a copy of the library's fields", () => {
  const set = addToPool(newSet(env()), [complete]);
  assert.deepEqual(set.pool, [{ libraryId: "1", copy: { artist: "IULY.B", title: "Amazon Night", bpm: 127, key: "Am", seconds: 412, path: "C:\\Music\\Amazon Night.mp3" } }]);
  assert.deepEqual(removeFromPool(set, 0).pool, []);
});

test("loading a library again keeps every set, matching by id, then by path", () => {
  const before = sessionWithSet({ name: "old.xml", tracks });
  // Track 1 is gone, track 2 is back under a new id at a path spelt with other slashes and case, track 3 is as it was.
  const next: Library = {
    name: "new.xml",
    tracks: [{ ...tracks[1], id: "22", path: "c:/music/Azymuth - Manhã.mp3", title: "Manhã (edit)" }, tracks[2]],
  };
  const result = loadLibrary(before, next);
  assert.deepEqual([result.byId, result.byPath, result.missing], [1, 1, 1]);
  assert.equal(result.session.library, next);
  const pool = result.session.sets[0].pool;
  assert.deepEqual(pool.map((r) => r.libraryId), ["1", "22", "3"]);
  assert.equal(pool[1].copy.title, "Manhã", "a copy is what the track was when it was added");

  const found = lookup(next);
  assert.deepEqual(pool.map((r) => inLibrary(r, found)), [false, true, true], "the track the new library lacks is still there, flagged");
});

test("a slot's chosen track follows its candidate to its new id", () => {
  const base = sessionWithSet({ name: "old.xml", tracks });
  const set = base.sets[0];
  const slot = { id: "s1", candidates: set.pool.slice(0, 2), chosen: "2" };
  const session = { ...base, sets: [{ ...set, slots: [slot] }] };
  const next: Library = { name: "new.xml", tracks: [{ ...tracks[1], id: "22" }] };
  const relinked = loadLibrary(session, next).session.sets[0].slots[0];
  assert.deepEqual(relinked.candidates.map((c) => c.libraryId), ["1", "22"]);
  assert.equal(relinked.chosen, "22");
});

test("a library with no path for a missing id leaves the track flagged, not guessed", () => {
  const before = sessionWithSet({ name: "old.xml", tracks });
  const result = loadLibrary(before, { name: "empty.xml", tracks: [] });
  assert.deepEqual([result.byId, result.byPath, result.missing], [0, 0, 3]);
  assert.deepEqual(result.session.sets[0].pool, before.sets[0].pool);
});
