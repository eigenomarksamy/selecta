import assert from "node:assert/strict";
import { test } from "node:test";
import { formatLength, parseLength, parseTrackLength } from "./duration.ts";

test("h:mm and h:mm:ss are hours, a bare number is minutes", () => {
  assert.equal(parseLength("2:00"), 7200);
  assert.equal(parseLength("1:30:15"), 5415);
  assert.equal(parseLength(" 90 "), 5400);
  assert.equal(parseLength("0:45"), 2700);
});

test("hours and minutes written out read too", () => {
  assert.equal(parseLength("2h"), 7200);
  assert.equal(parseLength("90 min"), 5400);
  assert.equal(parseLength("1h 30m"), 5400);
  assert.equal(parseLength("1 hour 15 minutes"), 4500);
});

test("anything else, and a length of zero, is refused", () => {
  for (const text of ["", "abc", "1:5", "1:60", "1:30:60", "-5", "1.5", "0", "0:00", "h"]) {
    assert.equal(parseLength(text), null, text);
  }
});

test("a length is written h:mm, with the seconds only when there are some", () => {
  assert.equal(formatLength(7200), "2:00");
  assert.equal(formatLength(5415), "1:30:15");
  assert.equal(formatLength(2700), "0:45");
  for (const text of ["2:00", "1:30:15", "0:45"]) assert.equal(formatLength(parseLength(text)!), text);
});

test("a track's length reads as m:ss or h:mm:ss, and nothing else", () => {
  assert.equal(parseTrackLength("6:52"), 412);
  assert.equal(parseTrackLength(" 0:45 "), 45);
  assert.equal(parseTrackLength("12:03"), 723);
  assert.equal(parseTrackLength("1:02:03"), 3723);
  for (const text of ["", "412", "6:5", "6:60", "1:60:00", "0:00", "6.52", "6m52"]) {
    assert.equal(parseTrackLength(text), null, JSON.stringify(text));
  }
});
