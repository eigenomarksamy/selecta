import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addEntry,
  addSet,
  createdName,
  deleteSet,
  displayName,
  duplicateSet,
  emptySession,
  findSet,
  newSet,
  removeEntry,
  setProperty,
  updateSet,
  type Env,
} from "./model.ts";

/** Ids a, b, c… and a clock that moves a minute per call, from a local time, so the names are known. */
function fixedEnv(): Env {
  let n = 0;
  let t = new Date(2026, 10, 29, 3, 41).getTime();
  return {
    id: () => String.fromCharCode(97 + n++),
    now: () => new Date((t += 60_000) - 60_000),
  };
}

test("a new set is empty and named by the time it was created", () => {
  const set = newSet(fixedEnv());
  assert.deepEqual(set.properties, {});
  assert.deepEqual([set.pool, set.slots, set.phases, set.versions, set.dismissedWarnings], [[], [], [], [], []]);
  assert.equal(displayName(set), "Set of 29 Nov 2026, 03:41");
  assert.equal(createdName(new Date(2026, 0, 5, 22, 7).toISOString()), "Set of 5 Jan 2026, 22:07");
});

test("two sets exist side by side, each with its own properties", () => {
  const env = fixedEnv();
  const first = newSet(env);
  const second = newSet(env);
  let session = addSet(addSet(emptySession(), first), second);
  session = updateSet(session, first.id, (s) => setProperty(s, "name", "Warm-up"));
  assert.equal(session.sets.length, 2);
  assert.equal(displayName(findSet(session, first.id)!), "Warm-up");
  assert.equal(displayName(findSet(session, second.id)!), "Set of 29 Nov 2026, 03:42");
});

test("every property can be set and cleared", () => {
  let set = newSet(fixedEnv());
  const values = {
    name: "Closing",
    targetSeconds: 7200,
    styles: ["Deep house"],
    genres: ["House", "Techno"],
    medium: "radio show",
    artwork: "data:image/png;base64,AAAA",
    performedAt: "2026-12-05T22:00",
    recordingStatus: "planned",
    recordedOn: "2026-12-06",
    description: "A description",
    intention: "Start slow",
    notes: "Bring headphones",
  } as const;
  for (const [key, value] of Object.entries(values)) {
    set = setProperty(set, key as keyof typeof values, value as never);
  }
  assert.deepEqual(set.properties, values);

  for (const key of Object.keys(values)) set = setProperty(set, key as keyof typeof values, undefined);
  assert.deepEqual(set.properties, {});
});

test("an empty or blank value clears its property, and text keeps its case and spacing", () => {
  let set = setProperty(newSet(fixedEnv()), "name", "  DNA (Live)  ");
  assert.equal(set.properties.name, "  DNA (Live)  ");
  set = setProperty(set, "name", "   ");
  assert.equal("name" in set.properties, false);
  set = setProperty(setProperty(set, "styles", []), "targetSeconds", Number.NaN);
  assert.deepEqual(set.properties, {});
});

test("a list property takes entries once each, and drops them by position", () => {
  let set = newSet(fixedEnv());
  set = addEntry(set, "styles", " Dub Techno ");
  set = addEntry(set, "styles", "Dub Techno");
  set = addEntry(set, "styles", "");
  set = addEntry(set, "styles", "Minimal");
  assert.deepEqual(set.properties.styles, ["Dub Techno", "Minimal"]);
  set = removeEntry(set, "styles", 0);
  assert.deepEqual(set.properties.styles, ["Minimal"]);
  set = removeEntry(set, "styles", 0);
  assert.equal("styles" in set.properties, false);
});

test("a duplicate follows its source and changes without changing it", () => {
  const env = fixedEnv();
  let session = addSet(emptySession(), newSet(env));
  const source = session.sets[0];
  session = updateSet(session, source.id, (s) => addEntry(s, "genres", "House"));
  const other = newSet(env);
  session = addSet(session, other);

  const result = duplicateSet(session, source.id, env);
  const copy = result.copy!;
  session = result.session;
  assert.deepEqual(session.sets.map((s) => s.id), [source.id, copy.id, other.id]);
  assert.equal(displayName(copy), "Set of 29 Nov 2026, 03:41 (copy)");
  assert.notEqual(copy.createdAt, source.createdAt);

  session = updateSet(session, copy.id, (s) => addEntry(s, "genres", "Techno"));
  assert.deepEqual(findSet(session, source.id)!.properties.genres, ["House"]);
  assert.deepEqual(findSet(session, copy.id)!.properties.genres, ["House", "Techno"]);
  assert.equal("name" in findSet(session, source.id)!.properties, false);
});

test("a deleted set is gone, and an unknown id changes nothing", () => {
  const env = fixedEnv();
  const kept = newSet(env);
  const gone = newSet(env);
  let session = addSet(addSet(emptySession(), kept), gone);
  session = deleteSet(session, gone.id);
  assert.deepEqual(session.sets.map((s) => s.id), [kept.id]);
  assert.equal(updateSet(session, "nope", (s) => setProperty(s, "name", "x")), session);
  assert.equal(duplicateSet(session, "nope", env).copy, undefined);
});

test("a session is plain data, and survives JSON unchanged", () => {
  const env = fixedEnv();
  let session = addSet(emptySession(), newSet(env));
  session = updateSet(session, session.sets[0].id, (s) => setProperty(addEntry(s, "styles", "Électro"), "targetSeconds", 5400));
  assert.deepEqual(JSON.parse(JSON.stringify(session)), session);
});
