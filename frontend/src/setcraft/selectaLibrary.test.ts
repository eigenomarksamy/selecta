import assert from "node:assert/strict";
import { test } from "node:test";
import { summarize } from "./library.ts";
import {
  isLibraryReport,
  parseLibraryFile,
  readSelectaLibrary,
  SELECTA_LIBRARY_FORMAT,
  trackFromEntry,
} from "./selectaLibrary.ts";

/** A track as `selecta library` writes one: `Track`'s fields, as Python names them. */
const amazon = {
  id: "223490628",
  title: "Amazon Night",
  artist: "IULY.B",
  file_path: "C:/Music/postmodern/Amazon Night.mp3",
  bpm: 127,
  key: "8A",
  duration_seconds: 412,
};

const report = (tracks: unknown[], version = 1) => ({
  format: SELECTA_LIBRARY_FORMAT,
  version,
  name: "master",
  source: { kind: "master.db", path: "/picked/master.db" },
  tracks,
});

test("a track's fields come from Track's, its text as written", () => {
  assert.deepEqual(trackFromEntry(amazon), {
    id: "223490628",
    artist: "IULY.B",
    title: "Amazon Night",
    bpm: 127,
    key: "8A",
    seconds: 412,
    path: "C:/Music/postmodern/Amazon Night.mp3",
  });
  const accents = trackFromEntry({ ...amazon, title: "Apr\u00e8s faut aimer la f\u00eate", artist: "  DNA  " });
  assert.equal(accents.title, "Après faut aimer la fête");
  assert.equal(accents.artist, "  DNA  ");
});

test("blank, null and zero fields are absent, so the flags see them", () => {
  const track = trackFromEntry({ id: "7", title: "Untitled", artist: "", file_path: "/music/USB/a.mp3", bpm: null, key: "  ", duration_seconds: 0 });
  assert.deepEqual(track, { id: "7", title: "Untitled", path: "/music/USB/a.mp3" });
  const library = readSelectaLibrary(report([track, amazon]), "library_master.json");
  const summary = summarize(library);
  assert.equal(summary.flagged, 1);
  assert.equal(summary.byReason["no artist"], 1);
  assert.equal(summary.byReason["no BPM"], 1);
  assert.equal(summary.byReason["no key"], 1);
  assert.equal(summary.byReason["no length"], 1);
});

test("a folder's track is named by its path, and one with neither by its place", () => {
  assert.equal(trackFromEntry({ file_path: "F:\\Songs\\a.mp3" }).id, "F:\\Songs\\a.mp3");
  assert.equal(trackFromEntry({}, 4).id, "track 5");
  assert.equal(trackFromEntry("not an entry", 0).id, "track 1");
});

test("a report reads into a library named by its file, in the file's order", () => {
  const library = readSelectaLibrary(report([amazon, { ...amazon, id: "2", title: "Second" }]), "library_master.json");
  assert.equal(library.name, "library_master.json");
  assert.deepEqual(library.tracks.map((t) => t.id), ["223490628", "2"]);
});

test("another format, no version, a newer version and no tracks are refused with a reason", () => {
  assert.throws(() => readSelectaLibrary({ format: "setcraft", version: 1, sets: [] }, "x.json"), /not a library selecta wrote/);
  assert.throws(() => readSelectaLibrary([amazon], "x.json"), /not a library selecta wrote/);
  assert.throws(() => readSelectaLibrary({ format: SELECTA_LIBRARY_FORMAT }, "x.json"), /no version/);
  assert.throws(() => readSelectaLibrary(report([], 2), "x.json"), /version 2 library, made by a newer selecta/);
  assert.throws(() => readSelectaLibrary({ format: SELECTA_LIBRARY_FORMAT, version: 1 }, "x.json"), /no list of tracks/);
});

test("a picked file is read as JSON when it starts with a brace", () => {
  const library = parseLibraryFile(`\n  ${JSON.stringify(report([amazon]))}`, "library_master.json");
  assert.equal(library.tracks.length, 1);
  assert.throws(() => parseLibraryFile("{ not json", "broken.json"), /not well-formed JSON/);
});

test("only library_*.json under library/ is a library report", () => {
  assert.equal(isLibraryReport({ folder: "library", name: "library_master.json" }), true);
  assert.equal(isLibraryReport({ folder: "library", name: "library_.json" }), false);
  assert.equal(isLibraryReport({ folder: "rekordbox", name: "library_master.json" }), false);
  assert.equal(isLibraryReport({ folder: "library", name: "notes.txt" }), false);
});
