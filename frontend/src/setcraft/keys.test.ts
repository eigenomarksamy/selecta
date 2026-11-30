import assert from "node:assert/strict";
import { test } from "node:test";
import { camelot, CAMELOT_KEYS, keyRank, openKey, readKey } from "./keys.ts";

// The wheel, written out rather than computed, so the tests check the
// arithmetic instead of repeating it: Camelot, Open Key, and the musical names
// that mean it (Rekordbox's spelling first).
const WHEEL: [string, string, string[]][] = [
  ["1A", "6m", ["Abm", "G#m", "Ab minor", "G♯m"]],
  ["2A", "7m", ["Ebm", "D#m"]],
  ["3A", "8m", ["Bbm", "A#m", "B♭m"]],
  ["4A", "9m", ["Fm", "F minor", "Fmin"]],
  ["5A", "10m", ["Cm"]],
  ["6A", "11m", ["Gm"]],
  ["7A", "12m", ["Dm"]],
  ["8A", "1m", ["Am", "A minor", "A Minor", "Amin"]],
  ["9A", "2m", ["Em"]],
  ["10A", "3m", ["Bm"]],
  ["11A", "4m", ["F#m", "Gbm"]],
  ["12A", "5m", ["Dbm", "C#m"]],
  ["1B", "6d", ["B", "Cb"]],
  ["2B", "7d", ["F#", "Gb", "F# major"]],
  ["3B", "8d", ["Db", "C#"]],
  ["4B", "9d", ["Ab", "G#"]],
  ["5B", "10d", ["Eb", "D#"]],
  ["6B", "11d", ["Bb", "A#"]],
  ["7B", "12d", ["F", "Fmaj"]],
  ["8B", "1d", ["C", "C major", "Cmaj", "C Major"]],
  ["9B", "2d", ["G"]],
  ["10B", "3d", ["D"]],
  ["11B", "4d", ["A"]],
  ["12B", "5d", ["E", "Fb"]],
];

test("every key reads the same in all three notations", () => {
  for (const [cam, open, names] of WHEEL) {
    for (const text of [cam, open, ...names]) {
      const key = readKey(text);
      assert.ok(key, `${text} reads`);
      assert.equal(camelot(key), cam, `${text} is ${cam}`);
      assert.equal(openKey(key), open, `${text} is ${open}`);
    }
  }
});

test("case and spacing around a key do not matter, but a short minor is a lowercase m", () => {
  for (const text of ["8a", " 8A ", "08A", "8 A", "1M", "am", "a m", "A min", "A MINOR"]) {
    assert.equal(camelot(readKey(text)!), "8A", text);
  }
  assert.equal(camelot(readKey("bbm")!), "3A");
  assert.equal(readKey("AM"), null, "a capital M is major to some tools and minor to others");
});

test("a key that is none of the three is refused", () => {
  for (const text of ["", "  ", "13A", "0A", "8C", "8", "1x", "0m", "13d", "H", "Hm", "Am7", "A#b", "Cmajor7", "o", "?"]) {
    assert.equal(readKey(text), null, JSON.stringify(text));
  }
});

test("the wheel's order runs 1A, 1B, 2A … 12B", () => {
  assert.equal(CAMELOT_KEYS.length, 24);
  assert.deepEqual(CAMELOT_KEYS.slice(0, 4), ["1A", "1B", "2A", "2B"]);
  assert.equal(CAMELOT_KEYS[23], "12B");
  const ranks = CAMELOT_KEYS.map((k) => keyRank(readKey(k)!));
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
});
