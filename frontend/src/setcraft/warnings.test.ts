import assert from "node:assert/strict";
import { test } from "node:test";
import { keepPlaceholder } from "./importMatch.ts";
import { loadLibrary } from "./library.ts";
import { addSet, emptySession, newSet, type Env, type Library, type LibraryTrack, type SetcraftSet } from "./model.ts";
import { addToOrder, moveInOrder, removeFromOrder, setTrackField } from "./sequence.ts";
import { exportSets, importSets, parse } from "./setcraftFile.ts";
import { checkSettings, withCheckSettings, type Check } from "./transitions.ts";
import { renameTracksIn, warningId } from "./warningIds.ts";
import { setWarnings, setWarningState, transitionFlags, type Warning } from "./warnings.ts";

function env(): Env {
  let n = 0;
  return { id: () => `s${n++}`, now: () => new Date(Date.UTC(2026, 11, 10, 12, 0)) };
}

const t = (id: string, key: string, bpm: number, extra: Partial<LibraryTrack> = {}): LibraryTrack => ({
  id,
  artist: `Artist ${id}`,
  title: `Title ${id}`,
  bpm,
  key,
  seconds: 300,
  path: `C:\\Music\\${id}.mp3`,
  ...extra,
});

// a → b mixes (8A → 9A, +1.7%); b → c does not, by key (9A → 3A) or BPM (122 → 140).
const a = t("a", "8A", 120);
const b = t("b", "Em", 122);
const c = t("c", "3A", 140);
const d = t("d", "3A", 138);
const library: Library = { name: "fixture.xml", tracks: [a, b, c, d], kind: "xml" };

const build = (tracks: LibraryTrack[]) => {
  const e = env();
  return addToOrder(newSet(e), tracks, undefined, e);
};
const shown = (ws: Warning[]) => ws.map((w) => `${w.kind} ${w.positions.map((p) => p + 1).join(",")}: ${w.text}`);
const byKind = (ws: Warning[], kind: Warning["kind"]) => ws.filter((w) => w.kind === kind);

test("a pair that does not mix warns by key and by BPM, in the order's order", () => {
  const set = build([a, b, c]);
  assert.deepEqual(shown(setWarnings(set, library)), [
    "key 2,3: key 9A → 3A: not one of Camelot's moves",
    "bpm 2,3: BPM 122 → 140, +14.8%: no ratio this set allows is within 10%",
  ]);
});

test("an empty slot between two tracks means they are not a pair", () => {
  const set = build([a, b, c]);
  const broken: SetcraftSet = { ...set, slots: [set.slots[0], set.slots[1], { id: "empty", candidates: [] }, set.slots[2]] };
  assert.deepEqual(setWarnings(broken, library), []);
});

test("the warnings follow every edit, and an edit that removes the cause removes the warning", () => {
  let set = build([a, b, c]);
  assert.equal(setWarnings(set, library).length, 2);
  // Played slower, with key lock on (the default), so its key stays 3A.
  set = setTrackField(set, { in: "order", index: 2 }, "playingBpm", 124);
  assert.deepEqual(byKind(setWarnings(set, library), "bpm"), [], "a playing BPM that mixes removes the BPM warning");
  assert.equal(byKind(setWarnings(set, library), "key").length, 1);
  set = removeFromOrder(set, 2);
  assert.deepEqual(setWarnings(set, library), [], "removing the track removes the rest");
});

test("a dismissed warning stays dismissed through an edit that keeps its pair, and a new pair's warning is new", () => {
  let set = build([a, b, c]);
  const key = byKind(setWarnings(set, library), "key")[0];
  set = setWarningState(set, key.id, "dismissed");
  assert.equal(byKind(setWarnings(set, library), "key")[0].state, "dismissed");
  // The pair moved to the top of the order: the same tracks, the same warning.
  set = moveInOrder(moveInOrder(set, 1, 0), 2, 1);
  assert.deepEqual(set.slots.map((s) => s.chosen), ["b", "c", "a"]);
  const moved = byKind(setWarnings(set, library), "key");
  assert.deepEqual(moved.map((w) => [w.positions, w.state]), [[[0, 1], "dismissed"], [[1, 2], "new"]], "c → a is another pair, so new");
  // The cause gone, then back: dismissed again, since the set keeps the id.
  const cut = removeFromOrder(set, 1);
  assert.equal(byKind(setWarnings(cut, library), "key").length, 0);
  assert.equal(byKind(setWarnings(addToOrder(cut, [c], 1, env()), library), "key")[0].state, "dismissed");
});

test("a warning is acknowledged, dismissed and back to new, one at a time", () => {
  let set = build([a, b, c]);
  const [key, bpm] = setWarnings(set, library);
  set = setWarningState(set, key.id, "acknowledged");
  set = setWarningState(set, bpm.id, "dismissed");
  assert.deepEqual(setWarnings(set, library).map((w) => w.state), ["acknowledged", "dismissed"]);
  set = setWarningState(set, key.id, "dismissed");
  assert.deepEqual(set.dismissedWarnings, [bpm.id, key.id]);
  assert.equal(set.acknowledgedWarnings, undefined, "an empty list is left out");
  set = setWarningState(setWarningState(set, key.id, "new"), bpm.id, "new");
  assert.deepEqual(setWarnings(set, library).map((w) => w.state), ["new", "new"]);
  assert.deepEqual(set.dismissedWarnings, []);
});

test("a dismissed or acknowledged warning stays so through an export and an import", () => {
  let set = build([a, b, c, d]);
  const before = setWarnings(set, library);
  set = setWarningState(set, before[0].id, "dismissed");
  set = setWarningState(set, before[1].id, "acknowledged");
  const states = setWarnings(set, library).map((w) => [w.id, w.state]);
  const file = exportSets([set]);
  const session = { ...emptySession(), library };
  const imported = importSets(session, parse(file)).sets[0];
  assert.deepEqual(setWarnings(imported, library).map((w) => [w.id, w.state]), states);
  assert.equal(exportSets([imported]), file, "and the file is the same again");
});

test("a track found under another id keeps its warnings' states", () => {
  let set = build([a, b, c]);
  const [key, bpm] = setWarnings(set, library);
  set = setWarningState(setWarningState(set, key.id, "dismissed"), bpm.id, "acknowledged");
  // Another library, where every track has another id and the same path.
  const other: Library = { name: "other.xml", tracks: library.tracks.map((x) => ({ ...x, id: `new-${x.id}` })) };
  const imported = importSets({ ...emptySession(), library: other }, parse(exportSets([set]))).sets[0];
  assert.deepEqual(imported.slots.map((s) => s.chosen), ["new-a", "new-b", "new-c"]);
  assert.deepEqual(setWarnings(imported, other).map((w) => w.state), ["dismissed", "acknowledged"]);
  // Loading a library again does the same.
  const reloaded = loadLibrary(addSet({ ...emptySession(), library }, set), other).session.sets[0];
  assert.deepEqual(setWarnings(reloaded, other).map((w) => w.state), ["dismissed", "acknowledged"]);
});

test("what a track lacks, a repeat and a track the library lacks are warnings too, about the order alone", () => {
  const bare = t("e", "8A", 120, { artist: undefined, bpm: undefined });
  delete bare.artist;
  delete bare.bpm;
  const missing = t("gone", "9A", 121);
  const e = env();
  let set = addToOrder(newSet(e), [a, bare, a, missing], undefined, e);
  set = { ...set, pool: [{ libraryId: "x", copy: {} }] };
  const withBare: Library = { ...library, tracks: [...library.tracks, bare] };
  assert.deepEqual(shown(setWarnings(set, withBare)), [
    "repeat 1,3: plays 2 times",
    "flag 2: no artist",
    "flag 2: no BPM",
    "unmatched 4: not in the library",
  ]);
  assert.deepEqual(
    shown(setWarnings(set, null)).filter((w) => w.startsWith("unmatched")),
    [],
    "without a library, nothing is matched against, so nothing is unmatched",
  );
  const kept = keepPlaceholder(set, "gone");
  assert.equal(byKind(setWarnings(kept, withBare), "unmatched")[0].text, "not in the library, kept as a placeholder");
});

test("each check is switched off on its own", () => {
  const bare = t("e", "8A", 120);
  delete bare.title;
  const set = build([a, b, c, a, bare, t("gone", "3A", 140)]);
  const kinds: Record<Check, Warning["kind"]> = { key: "key", bpm: "bpm", flags: "flag", repeats: "repeat", unmatched: "unmatched" };
  const all = setWarnings(set, library);
  for (const kind of Object.values(kinds)) assert.ok(byKind(all, kind).length, `${kind} warns with every check on`);
  for (const [check, kind] of Object.entries(kinds) as [Check, Warning["kind"]][]) {
    const s = checkSettings(set);
    const off = withCheckSettings(set, { ...s, enabled: { ...s.enabled, [check]: false } });
    const left = setWarnings(off, library);
    assert.equal(byKind(left, kind).length, 0, `${check} off`);
    assert.equal(left.length, all.length - byKind(all, kind).length, `${check} off leaves the others`);
  }
});

test("a row shows the transitions into it that are not dismissed", () => {
  let set = build([a, b, c]);
  const ws = setWarnings(set, library);
  assert.deepEqual([...transitionFlags(ws)], [[2, ["key 9A → 3A", "BPM +14.8%"]]]);
  set = setWarningState(set, ws[0].id, "dismissed");
  assert.deepEqual([...transitionFlags(setWarnings(set, library))], [[2, ["BPM +14.8%"]]]);
});

test("a warning's id names its kind and tracks, and a track renamed in it is found", () => {
  const id = warningId("key", "", ["a", "C:\\Music\\b.mp3"]);
  assert.equal(renameTracksIn(id, new Map([["C:\\Music\\b.mp3", "7"]])), warningId("key", "", ["a", "7"]));
  assert.equal(renameTracksIn(warningId("flag", "no BPM", ["a"]), new Map([["no BPM", "x"]])), warningId("flag", "no BPM", ["a"]), "a flag's reason is not a track");
  assert.equal(renameTracksIn("not json", new Map([["a", "b"]])), "not json");
});
