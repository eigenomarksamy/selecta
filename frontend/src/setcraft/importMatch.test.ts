import assert from "node:assert/strict";
import { test } from "node:test";
import { readM3u8, readTextList } from "./importFormats.ts";
import {
  importIndex,
  keepPlaceholder,
  keptPlaceholders,
  matchLine,
  nameFromFile,
  PLACEHOLDER_PREFIX,
  resolveRef,
  setFromLines,
  unresolved,
} from "./importMatch.ts";
import { newSet, type Env, type Library, type LibraryTrack, type SetcraftSet } from "./model.ts";
import { addToOrder } from "./sequence.ts";
import { m3u8Export, textExport } from "./setExports.ts";

let n = 0;
const env: Env = { id: () => `id${++n}`, now: () => new Date("2026-12-01T12:00:00Z") };

const tracks: LibraryTrack[] = [
  { id: "101", artist: "Azymuth", title: "Manhã", bpm: 118, key: "8A", seconds: 412, path: "C:\\Music\\postmodern\\Azymuth - Manhã.mp3" },
  { id: "102", artist: "Röyksopp", title: "Track - Original Mix", bpm: 122.5, key: "Dbm", seconds: 365, path: "C:\\Music\\postmodern\\Röyksopp - Track.mp3" },
  // One title, two releases: a length tells them apart.
  { id: "103", artist: "Moig", title: "Sexo en Paris", bpm: 129, key: "Cm", seconds: 416, path: "C:\\Music\\a\\sexo.mp3" },
  { id: "104", artist: "Moig", title: "Sexo en Paris", bpm: 129, key: "Cm", seconds: 300, path: "C:\\Music\\b\\sexo.mp3" },
  // The same artist, title and length twice: only a BPM and key settle it.
  { id: "105", artist: "Shonky", title: "Bombay", bpm: 125, key: "Cm", seconds: 528, path: "C:\\Music\\x\\bombay.mp3" },
  { id: "106", artist: "Shonky", title: "Bombay", bpm: 126, key: "Gm", seconds: 528, path: "C:\\Music\\y\\bombay.mp3" },
  // No artist, no title: named by its file.
  { id: "107", seconds: 200, path: "C:\\Music\\postmodern\\untitled 07.wav" },
];
const xml: Library = { name: "collection.xml", tracks, kind: "xml" };
const folder: Library = { name: "Contents", tracks: tracks.map((t) => ({ ...t, id: t.path! })), kind: "folder" };

test("a TrackID first, but only against a library whose ids are Rekordbox's", () => {
  assert.deepEqual(matchLine({ title: "anything" }, importIndex(xml), "102"), { track: tracks[1], by: "id" });
  assert.equal(matchLine({}, importIndex(folder), "C:\\Music\\a\\sexo.mp3"), null, "a folder's ids are paths: no TrackID looks there");
  assert.equal(matchLine({}, importIndex({ ...xml, kind: "export.pdb" }), "102"), null, "an export.pdb's ids are its own");
});

test("then the path, one kind of slash and no case on a drive", () => {
  const found = matchLine({ path: "c:/music/postmodern/azymuth - manhã.mp3" }, importIndex(folder));
  assert.equal(found && "track" in found && found.by, "path");
});

test("then the path's tail, which a tab's /music/ path meets", () => {
  const found = matchLine({ path: "/music/postmodern/Röyksopp - Track.mp3" }, importIndex(xml));
  assert.deepEqual(found, { track: tracks[1], by: "tail" });
  const shared = matchLine({ path: "/music/other/sexo.mp3" }, importIndex(xml));
  assert.deepEqual(shared, { candidates: [tracks[2], tracks[3]] }, "a tail two tracks share equally is theirs to choose between");
  assert.deepEqual(matchLine({ path: "/music/other/sexo.mp3", seconds: 300 }, importIndex(xml)), { track: tracks[3], by: "tail" }, "a file name alone agrees on length");
});

test("then artist and title, ignoring case and spacing, a length telling releases apart", () => {
  const index = importIndex(xml);
  assert.deepEqual(matchLine({ artist: "azymuth", title: "MANHÃ " }, index), { track: tracks[0], by: "meta" });
  assert.deepEqual(matchLine({ artist: "Moig", title: "Sexo  en Paris" }, index), { candidates: [tracks[2], tracks[3]] });
  assert.deepEqual(matchLine({ artist: "Moig", title: "Sexo en Paris", seconds: 415 }, index), { track: tracks[2], by: "meta" });
  assert.equal(matchLine({ artist: "Moig", title: "Sexo en Paris", seconds: 360 }, index), null);
  assert.equal(matchLine({ artist: "Nobody", title: "Manhã" }, index), null, "another artist is another track");
});

test("a BPM and key settle a near-tie, and only that", () => {
  const index = importIndex(xml);
  assert.deepEqual(matchLine({ artist: "Shonky", title: "Bombay", seconds: 528, bpm: 125, key: "5A" }, index), { track: tracks[4], by: "meta" });
  assert.deepEqual(matchLine({ artist: "Shonky", title: "Bombay", seconds: 528 }, index), { candidates: [tracks[4], tracks[5]] });
  assert.deepEqual(matchLine({ artist: "Shonky", title: "Bombay", bpm: 130 }, index), { candidates: [tracks[4], tracks[5]] }, "agreeing with neither settles nothing");
});

test("a line with no artist matches by its title, a track with no title by its file's name", () => {
  const index = importIndex(xml);
  assert.deepEqual(matchLine({ title: "Manhã" }, index), { track: tracks[0], by: "meta" });
  assert.deepEqual(matchLine({ title: "untitled 07.wav" }, index), { track: tracks[6], by: "meta" });
});

test("a file becomes a set in its order, with a placeholder where a line matched nothing", () => {
  const lines = readTextList("1. Azymuth - Manhã\n2. Nobody - Nothing\n3. Moig - Sexo en Paris\n4. Röyksopp - Track - Original Mix", "artist-track").lines;
  const r = setFromLines("warm-up", lines, xml, env);
  assert.equal(r.set.properties.name, "warm-up");
  assert.deepEqual({ matched: r.matched, ambiguous: r.ambiguous, unmatched: r.unmatched }, { matched: { id: 0, path: 0, tail: 0, meta: 2 }, ambiguous: 1, unmatched: 1 });
  const order = r.set.slots.map((s) => s.chosen);
  assert.equal(order[0], "101");
  assert.ok(order[1]!.startsWith(PLACEHOLDER_PREFIX));
  assert.ok(order[2]!.startsWith(PLACEHOLDER_PREFIX));
  assert.equal(order[3], "102");
  assert.deepEqual(r.set.slots[1].candidates[0].copy, { artist: "Nobody", title: "Nothing" }, "a placeholder keeps the line's own values");
  assert.equal(nameFromFile("pro-bus.txt"), "pro-bus");
});

test("the list: each placeholder once, with its candidates, resolved or kept by hand", () => {
  const lines = readTextList("Moig - Sexo en Paris\nNobody - Nothing\nMoig - Sexo en Paris", "artist-track").lines;
  let set = setFromLines("s", lines, xml, env).set;
  // Two lines alike are two placeholders: each is its own line of the file.
  let list = unresolved(set, xml);
  assert.deepEqual(list.map((u) => [u.copy.title, u.positions, u.candidates.map((c) => c.id)]), [
    ["Sexo en Paris", [1], ["103", "104"]],
    ["Nothing", [2], []],
    ["Sexo en Paris", [3], ["103", "104"]],
  ]);
  set = { ...set, slots: set.slots.map((s, i) => (i === 0 ? { ...s, candidates: [{ ...s.candidates[0], note: "opener", playingBpm: 127 }] } : s)) };
  set = resolveRef(set, list[0].libraryId, tracks[3]);
  assert.deepEqual(set.slots[0].candidates[0], { libraryId: "104", copy: { artist: "Moig", title: "Sexo en Paris", bpm: 129, key: "Cm", seconds: 300, path: "C:\\Music\\b\\sexo.mp3" }, note: "opener", playingBpm: 127 }, "the user's values stay");
  assert.equal(set.slots[0].chosen, "104");
  set = keepPlaceholder(set, list[1].libraryId);
  list = unresolved(set, xml);
  assert.deepEqual(list.map((u) => u.positions), [[3]], "a kept placeholder is listed no more");
  assert.ok(set.slots[1].chosen!.startsWith(PLACEHOLDER_PREFIX), "and stays in its place");
  assert.equal(unresolved(set, null).length, 0, "without a library there is nothing to resolve against");
  set = resolveRef(set, keptPlaceholders(set)[0], tracks[0]);
  assert.deepEqual(keptPlaceholders(set), [], "resolving a kept one forgets it was kept");
});

test("SET12's text and .m3u8 import back to the same tracks", () => {
  const library: Library = { name: "collection.xml", tracks: tracks.filter((t) => t.id !== "104" && t.id !== "106"), kind: "xml" };
  const set = addToOrder({ ...setFromLines("x", [], library, env).set }, library.tracks, undefined, env);
  const ids = library.tracks.map((t) => t.id);
  for (const order of ["artist-track", "track-artist"] as const) {
    const text = textExport(set, { order, numbered: true, placeholders: false });
    const back = setFromLines("x", readTextList(text, order).lines, library, env);
    assert.deepEqual(back.set.slots.map((s) => s.chosen), ids, `text, ${order}`);
  }
  const m3u8 = m3u8Export(set, {});
  const back = setFromLines("x", readM3u8(m3u8.text), library, env);
  assert.deepEqual(back.set.slots.map((s) => s.chosen), ids, ".m3u8");
  assert.equal(back.matched.path, ids.length);
});

test("a slot's candidate the library lacks is listed as a candidate, and resolving it keeps it unchosen (SET7)", () => {
  const ghost = { libraryId: "ghost", copy: { artist: "Moig", title: "Sexo en Paris" } };
  const chosen = { libraryId: "101", copy: { artist: "A", title: "B" } };
  let set: SetcraftSet = { ...newSet(env), slots: [{ id: "s1", candidates: [chosen, ghost], chosen: "101" }, { id: "s2", candidates: [ghost] }] };
  const list = unresolved(set, xml);
  assert.deepEqual(list.map((u) => [u.libraryId, u.positions, u.candidateIn, u.inPool]), [["ghost", [], [1, 2], false]]);
  set = resolveRef(set, "ghost", tracks[3]);
  assert.deepEqual(set.slots.map((s) => [s.candidates.map((c) => c.libraryId), s.chosen ?? null]), [[["101", "104"], "101"], [["104"], null]]);
});
