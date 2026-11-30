import assert from "node:assert/strict";
import { test } from "node:test";
import { restoreSession, saveSession, SESSION_KEY, type StorageLike } from "./autosave.ts";
import { addSet, emptySession, newSet, setProperty, type Env, type Library, type Session } from "./model.ts";

function env(): Env {
  let n = 0;
  return { id: () => `id-${n++}`, now: () => new Date(Date.UTC(2026, 10, 30, 12, 0)) };
}

/** sessionStorage with a quota in characters, which throws as a full one does. */
function storage(quota = Infinity): StorageLike & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => {
      if (v.length > quota) throw new DOMException("full", "QuotaExceededError");
      items.set(k, v);
    },
    removeItem: (k) => void items.delete(k),
  };
}

const library: Library = {
  name: "collection.xml",
  tracks: Array.from({ length: 200 }, (_, i) => ({ id: String(i), artist: `Artist ${i}`, title: `Title ${i}`, seconds: 300 })),
};

function session(artworkChars = 0): Session {
  const e = env();
  let set = setProperty(newSet(e), "name", "Warm-up");
  if (artworkChars) set = setProperty(set, "artwork", `data:image/png;base64,${"A".repeat(artworkChars)}`);
  return { ...addSet(emptySession(), set), library };
}

test("a session that fits is saved whole, and restored as it was", () => {
  const s = storage();
  const saved = session(100);
  assert.deepEqual(saveSession(s, saved), { omitted: [], failed: false });
  assert.deepEqual(restoreSession(s), { session: saved });
});

test("when it does not fit, the artwork is left out first, then the library", () => {
  const whole = JSON.stringify(session(50_000)).length;
  const s = storage(whole - 40_000);
  assert.deepEqual(saveSession(s, session(50_000)), { omitted: ["artwork"], failed: false });
  const restored = restoreSession(s).session;
  assert.equal(restored.sets[0].properties.artwork, undefined);
  assert.equal(restored.sets[0].properties.name, "Warm-up");
  assert.equal(restored.library?.tracks.length, 200);

  const tight = storage(500);
  assert.deepEqual(saveSession(tight, session(50_000)), { omitted: ["artwork", "library"], failed: false });
  assert.equal(restoreSession(tight).session.library, null);
  assert.equal(restoreSession(tight).session.sets.length, 1);

  const noArtwork = storage(500);
  assert.deepEqual(saveSession(noArtwork, session()), { omitted: ["library"], failed: false });
});

test("when nothing fits, the save says so and leaves no older save behind", () => {
  const s = storage(10);
  s.items.set(SESSION_KEY, "an older save");
  assert.deepEqual(saveSession(s, session(1000)), { omitted: [], failed: true });
  assert.equal(s.items.has(SESSION_KEY), false);
});

test("a tab with nothing saved, or no storage, starts empty; a save it cannot read says why", () => {
  assert.deepEqual(restoreSession(storage()), { session: emptySession() });
  assert.deepEqual(restoreSession(null), { session: emptySession() });
  const s = storage();
  s.items.set(SESSION_KEY, "{not json");
  const restored = restoreSession(s);
  assert.deepEqual(restored.session, emptySession());
  assert.match(restored.problem ?? "", /saved session is not JSON/);
});
