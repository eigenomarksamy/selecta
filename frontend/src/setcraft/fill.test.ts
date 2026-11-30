import assert from "node:assert/strict";
import { test } from "node:test";
import { fillFrom, matchTrack, indexSource, pathParts, sharedTail } from "./fill.ts";
import type { Library, LibraryTrack } from "./model.ts";
import { readSelectaLibrary } from "./selectaLibrary.ts";
import { exportSets, parse } from "./setcraftFile.ts";
import { addToOrder } from "./sequence.ts";
import { newSet } from "./model.ts";

const lib = (name: string, tracks: LibraryTrack[], kind?: Library["kind"]): Library => ({ name, tracks, ...(kind ? { kind } : {}) });

const source = lib(
  "collection.xml",
  [
    { id: "1", artist: "Azymuth", title: "Manhã", bpm: 118, key: "8A", seconds: 412, path: "C:\\Music\\postmodern\\Azymuth - Manhã.mp3" },
    { id: "2", artist: "Röyksopp", title: "Track - Original Mix", bpm: 122.5, key: "Dbm", seconds: 365, path: "C:\\Music\\postmodern\\Röyksopp - Track.mp3" },
    // two files called Intro.mp3, in different folders
    { id: "3", artist: "A", title: "Intro", bpm: 100, key: "1A", seconds: 60, path: "C:\\Music\\one\\Intro.mp3" },
    { id: "4", artist: "B", title: "Intro", bpm: 110, key: "2A", seconds: 90, path: "C:\\Music\\two\\Intro.mp3" },
    { id: "5", artist: "Moig", title: "Sexo en Paris", bpm: 129, key: "Cm", seconds: 416, path: "C:\\elsewhere\\x.mp3" },
    { id: "6", artist: "No", title: "Analysis", seconds: 200, path: "C:\\Music\\postmodern\\none.mp3" },
  ],
  "xml",
);

test("a path's parts and the tail two share", () => {
  assert.deepEqual(pathParts("C:\\Music\\DJ\\Set\\Á.mp3"), ["c:", "music", "dj", "set", "á.mp3"]);
  assert.equal(sharedTail(pathParts("/music/postmodern/a.mp3"), pathParts("C:\\Music\\postmodern\\A.mp3")), 3);
  assert.equal(sharedTail(pathParts("/music/x/a.mp3"), pathParts("C:/songs/b.mp3")), 0);
});

test("the same path first", () => {
  const found = matchTrack({ id: "t", path: "c:/music/postmodern/azymuth - manhã.mp3" }, indexSource(source));
  assert.deepEqual(found, { track: source.tracks[0], by: "path" });
});

test("a tab's path meets the real one by its tail, accents and case aside", () => {
  const found = matchTrack({ id: "t", path: "/music/postmodern/ROYKSOPP - Track.mp3".replace("ROYKSOPP", "Röyksopp") }, indexSource(source));
  assert.deepEqual(found, { track: source.tracks[1], by: "tail" });
});

test("a tail two source tracks share equally matches neither, and the deeper tail wins", () => {
  const index = indexSource(source);
  assert.deepEqual(matchTrack({ id: "t", path: "/music/other/Intro.mp3" }, index), { ambiguous: true });
  assert.deepEqual(matchTrack({ id: "t", path: "/music/two/Intro.mp3" }, index), { track: source.tracks[3], by: "tail" });
});

test("a match on the file name alone must agree on length", () => {
  const index = indexSource(source);
  const near = matchTrack({ id: "t", path: "D:\\Contents\\USB\\Azymuth - Manhã.mp3", seconds: 412.4 }, index);
  assert.deepEqual(near, { track: source.tracks[0], by: "tail" });
  assert.equal(matchTrack({ id: "t", path: "D:\\Contents\\USB\\Azymuth - Manhã.mp3", seconds: 30 }, index), null);
  const off = matchTrack({ id: "t", path: "D:\\Contents\\USB\\Azymuth - Manhã.mp3", seconds: 413.9 }, index);
  assert.deepEqual(off, { track: source.tracks[0], by: "tail" }, "a tag's length a little off Rekordbox's: within 2 s");
  assert.equal(matchTrack({ id: "t", path: "D:\\Contents\\USB\\Azymuth - Manhã.mp3", seconds: 414.5 }, index), null);
});

test("artist, title and length last, ignoring case and spacing", () => {
  const found = matchTrack({ id: "t", artist: "moig", title: "Sexo  en paris", seconds: 416.6, path: "/music/USB/y.mp3" }, indexSource(source));
  assert.deepEqual(found, { track: source.tracks[4], by: "meta" });
  assert.equal(matchTrack({ id: "t", artist: "moig", title: "Sexo en Paris", seconds: 300 }, indexSource(source)), null);
  assert.equal(matchTrack({ id: "t", artist: "moig", title: "Sexo en Paris", seconds: 418.5 }, indexSource(source)), null, "beyond 2 s");
});

test("only gaps are filled, each marked with the source's name, and the counts add up", () => {
  const folder = lib(
    "Contents",
    [
      { id: "a", artist: "Azymuth", title: "Manhã", seconds: 412.3, path: "/music/postmodern/Azymuth - Manhã.mp3" },
      { id: "b", artist: "Röyksopp", title: "Track - Original Mix", bpm: 124, path: "/music/postmodern/Röyksopp - Track.mp3" },
      { id: "c", title: "Intro", path: "/music/other/Intro.mp3" },
      { id: "d", title: "Unknown", path: "/music/other/unknown.mp3" },
      { id: "e", artist: "Full", title: "Track", bpm: 120, key: "8A", path: "/music/other/full.mp3" },
      { id: "f", title: "Analysis", path: "/music/postmodern/none.mp3", seconds: 200 },
    ],
    "folder",
  );
  const r = fillFrom(folder, source);
  const [a, b, c, d, e, f] = r.library.tracks;
  assert.deepEqual(a, { ...folder.tracks[0], bpm: 118, bpmFrom: "collection.xml", key: "8A", keyFrom: "collection.xml" });
  assert.deepEqual(b, { ...folder.tracks[1], key: "Dbm", keyFrom: "collection.xml" }, "a tag's BPM stays");
  assert.equal(c, folder.tracks[2], "an ambiguous track is left as it was");
  assert.equal(d, folder.tracks[3]);
  assert.equal(e, folder.tracks[4], "a track with no gap is not even matched");
  assert.deepEqual(f, folder.tracks[5], "a source track with no analysis fills nothing");
  assert.deepEqual(
    { bpm: r.bpm, key: r.key, matched: r.matched, ambiguous: r.ambiguous, unmatched: r.unmatched, noBpm: r.noBpm, noKey: r.noKey },
    { bpm: 1, key: 2, matched: { path: 0, tail: 3, meta: 0 }, ambiguous: 1, unmatched: 1, noBpm: 3, noKey: 3 },
  );
  assert.equal(r.library.kind, "folder");
});

test("a filled value travels in a set's copy and through its file", () => {
  const filled = fillFrom(lib("Contents", [{ id: "a", title: "Manhã", path: "/music/postmodern/Azymuth - Manhã.mp3" }]), source).library;
  const set = addToOrder(newSet(), filled.tracks);
  const [back] = parse(exportSets([set])).sets;
  assert.deepEqual(back.slots[0].candidates[0].copy, { title: "Manhã", path: "/music/postmodern/Azymuth - Manhã.mp3", bpm: 118, bpmFrom: "collection.xml", key: "8A", keyFrom: "collection.xml" });
});

test("a selecta library report says what it was read from", () => {
  const report = (kind: unknown) => ({ format: "selecta-library", version: 1, source: { kind, path: "x" }, tracks: [] });
  assert.equal(readSelectaLibrary(report("folder"), "r").kind, "folder");
  assert.equal(readSelectaLibrary(report("export.pdb"), "r").kind, "export.pdb");
  assert.equal(readSelectaLibrary(report("master.db"), "r").kind, "master.db");
  assert.equal(readSelectaLibrary(report("tape"), "r").kind, undefined, "a kind it does not know is no kind");
  assert.equal(readSelectaLibrary({ format: "selecta-library", version: 1, tracks: [] }, "r").kind, undefined);
});
