import assert from "node:assert/strict";
import { test } from "node:test";
import { lookup } from "./library.ts";
import { addToPool } from "./sequence.ts";
import { addSet, emptySession, newSet, setProperty, type Env, type Library, type LibraryTrack, type SetcraftSet } from "./model.ts";
import { exportName, exportSets, FileError, FORMAT_VERSION, importSets, parse, serialize } from "./setcraftFile.ts";

function env(): Env {
  let n = 0;
  return { id: () => `id-${n++}`, now: () => new Date(Date.UTC(2026, 10, 30, 12, 0)) };
}

const tracks: LibraryTrack[] = [
  { id: "1", artist: "IULY.B", title: "Amazon Night", bpm: 127, key: "Am", seconds: 412, path: "C:\\Music\\Amazon Night.mp3" },
  { id: "2", artist: "Azymuth", title: "Manhã", bpm: 98.5, key: "8A", seconds: 300, path: "C:\\Music\\Azymuth - Manhã.mp3" },
  { id: "3", artist: "DNA", title: "dna", bpm: 120, key: "Fm", seconds: 180 },
];
const library: Library = { name: "collection.xml", tracks };

/** A set with every field set: every property, a pool, slots with candidates and a chosen track, phases, versions, warnings and settings, and a field a later ticket may add. */
function fullSet(): SetcraftSet {
  const e = env();
  let set = newSet(e);
  const properties = {
    name: "Closing — Après",
    targetSeconds: 7200,
    styles: ["Deep house"],
    genres: ["House", "Techno"],
    medium: "radio show",
    artwork: "data:image/png;base64,iVBORw0KGgo=",
    performedAt: "2026-12-05T22:00",
    recordingStatus: "planned",
    recordedOn: "2026-12-06",
    description: "A description",
    intention: "Start slow",
    notes: "Bring headphones",
  } as const;
  for (const [k, v] of Object.entries(properties)) set = setProperty(set, k as keyof typeof properties, v as never);
  set = addToPool(set, [tracks[0], tracks[1]]);
  return {
    ...set,
    pool: [{ ...set.pool[0], playingBpm: 126 } as SetcraftSet["pool"][number], set.pool[1]],
    slots: [
      { id: "s1", candidates: [{ libraryId: "2", copy: { artist: "Azymuth", title: "Manhã", seconds: 300 } }, { libraryId: "3", copy: { artist: "DNA", title: "dna", seconds: 180 } }], chosen: "3", note: "the peak" },
    ],
    phases: [{ id: "p1", name: "Warm-up", firstSlot: "s1", lastSlot: "s1" }],
    versions: [{ id: "v1", label: "as planned", takenAt: "2026-11-30T12:00:00.000Z", kind: "planned" }],
    dismissedWarnings: ["key-clash:s1"],
    settings: { bpmTolerance: 6 },
  };
}

test("a set that uses every field exports, imports into a fresh tab, and exports again byte-identical", () => {
  const first = exportSets([fullSet()]);
  const file = parse(first, "closing.setcraft.json");
  const fresh = { ...emptySession(), library };
  const imported = importSets(fresh, file);
  assert.equal(imported.sets.length, 1);
  assert.deepEqual([imported.byId, imported.byPath, imported.byMeta, imported.missing], [4, 0, 0, 0]);
  assert.equal(exportSets(imported.sets), first);
  assert.equal((imported.sets[0].pool[0] as unknown as { playingBpm: number }).playingBpm, 126, "a field this page does not know is kept");
});

test("a file names its format and version, and several sets go in one file", () => {
  const e = env();
  const sets = [newSet(e), setProperty(newSet(e), "name", "B")];
  const data = JSON.parse(exportSets(sets));
  assert.equal(data.format, "setcraft");
  assert.equal(data.version, FORMAT_VERSION);
  assert.equal(data.sets.length, 2);
  assert.equal("library" in data, false, "an exported file holds no library");
  assert.ok(exportSets(sets).endsWith("}\n"));
});

test("a file is named after its set, or its count, with what a file name cannot hold replaced", () => {
  const e = env();
  assert.equal(exportName([setProperty(newSet(e), "name", "Closing: 2/3 ")]), "Closing- 2-3.setcraft.json");
  assert.equal(exportName([newSet(e), newSet(e)]), "2 sets.setcraft.json");
  assert.equal(exportName([setProperty(newSet(e), "name", "...")]), "set.setcraft.json");
});

test("a newer version is refused with a message saying so, and other files with theirs", () => {
  const newer = JSON.stringify({ format: "setcraft", version: FORMAT_VERSION + 1, sets: [] });
  assert.throws(() => parse(newer, "next.setcraft.json"), (e: unknown) => e instanceof FileError && /version 2, from a newer selecta/.test(e.message));
  assert.throws(() => parse("{", "x.json"), /x\.json is not JSON/);
  assert.throws(() => parse(JSON.stringify({ format: "other", version: 1 }), "y.json"), /y\.json is not a setcraft file/);
  assert.throws(() => parse(JSON.stringify({ format: "setcraft", version: 1 }), "z.json"), /holds no list of sets/);
  assert.throws(() => parse(JSON.stringify({ format: "setcraft", version: 1, sets: [{}] }), "w.json"), /w\.json's set 1 has no id/);
});

test("an older version is upgraded on import, one step at a time", () => {
  // Version 1 is the only one so far, so the test plays version 2's arrival:
  // version 2 renames `dismissedWarnings` to `dismissed`, which could not be optional.
  const upgrades = {
    1: (file: Record<string, unknown>) => ({
      ...file,
      sets: (file.sets as Record<string, unknown>[]).map(({ dismissedWarnings, ...rest }) => ({ ...rest, dismissed: dismissedWarnings })),
    }),
  };
  const v1 = exportSets([{ ...newSet(env()), dismissedWarnings: ["w1"] }]);
  const upgraded = parse(v1, "old.setcraft.json", upgrades, 2);
  assert.equal(upgraded.version, 2);
  assert.deepEqual((upgraded.sets[0] as unknown as { dismissed: string[] }).dismissed, ["w1"]);
  assert.throws(() => parse(v1, "old.setcraft.json", {}, 2), /version 1, which this page cannot upgrade/);
  assert.equal(parse(v1).version, FORMAT_VERSION, "the current version needs no upgrade");
});

test("a set missing a list or the settings, as a hand-made file might, reads with them empty", () => {
  const file = parse(JSON.stringify({ format: "setcraft", version: 1, sets: [{ id: "a", createdAt: "2026-11-30T12:00:00.000Z", properties: { name: "Hand-made" } }] }));
  const set = file.sets[0];
  assert.deepEqual([set.pool, set.slots, set.phases, set.versions, set.dismissedWarnings, set.settings], [[], [], [], [], [], {}]);
});

test("an import matches by id, then by path, then by artist, title and length, and lists what it cannot", () => {
  const ref = (libraryId: string, copy: LibraryTrack | Record<string, unknown>) => ({ libraryId, copy: { ...copy, id: undefined } as never });
  const set: SetcraftSet = {
    ...newSet(env()),
    pool: [
      // id 1 is in the library, though its path is track 2's: the id wins.
      ref("1", { title: "Amazon Night", path: "C:\\Music\\Azymuth - Manhã.mp3" }),
      // an id this library lacks, at track 2's path, spelt with other slashes and case.
      ref("old-2", { title: "Manhã", path: "c:/music/Azymuth - Manhã.mp3", artist: "Azymuth", seconds: 999 }),
      // no id, no path: artist and title in another case and spacing, one second longer.
      ref("old-3", { artist: " dna ", title: "DNA", seconds: 181 }),
      // nothing like it in the library.
      ref("old-4", { artist: "Nobody", title: "Nothing", seconds: 100 }),
      // the right artist and title, but a length two seconds out.
      ref("old-5", { artist: "DNA", title: "dna", seconds: 183 }),
    ],
  };
  const file = parse(exportSets([set]));
  const result = importSets({ ...emptySession(), library }, file);
  assert.deepEqual(result.sets[0].pool.map((r) => r.libraryId), ["1", "2", "3", "old-4", "old-5"]);
  assert.deepEqual([result.byId, result.byPath, result.byMeta, result.missing], [1, 1, 1, 2]);
  assert.deepEqual(result.unmatched.map((u) => [u.copy.title, u.reason]), [["Nothing", "not in the library"], ["dna", "not in the library"]]);
  assert.equal(result.sets[0].pool[2].copy.title, "DNA", "a matched track's copy is kept as it was");

  // Two library tracks alike in artist, title and length: listed, not guessed.
  const twins: Library = { name: "twins.xml", tracks: [...tracks, { id: "4", artist: "DNA", title: "dna", seconds: 180.4 }] };
  const ambiguous = importSets({ ...emptySession(), library: twins }, file);
  assert.equal(ambiguous.unmatched.find((u) => u.copy.title === "DNA")?.reason, "more than one match");

  // With no library, nothing matches, and each is listed as such.
  const none = importSets(emptySession(), file);
  assert.equal(none.missing, 5);
  assert.ok(none.unmatched.every((u) => u.reason === "no library"));
  assert.equal(lookup(null).byText.size, 0);
});

test("importing a set whose id the tab has gives it a new id, so a file imported twice is two copies", () => {
  const e = env();
  const set = newSet(e);
  const file = parse(exportSets([set]));
  let session = addSet(emptySession(), set);
  const result = importSets(session, file, () => "fresh");
  session = result.session;
  assert.equal(result.renamedIds, 1);
  assert.deepEqual(session.sets.map((s) => s.id), [set.id, "fresh"]);
});

test("serialize writes compact JSON for the autosave", () => {
  const file = { format: "setcraft" as const, version: 1, sets: [] };
  assert.equal(serialize(file, 0), '{"format":"setcraft","version":1,"sets":[]}');
});
