import assert from "node:assert/strict";
import { test } from "node:test";
import { isTrackOrder, trackLine, trackList } from "./trackList.ts";

const tracks = [
  { artist: "Bicep", title: "Glue" },
  { artist: "Fred again.., Skrillex", title: "Rumble" },
  { artist: "Röyksopp", title: "Track - Original Mix" },
  { artist: "", title: "local only" },
];

test("artist first: one line per track, both sides as written", () => {
  assert.equal(
    trackList(tracks, "artist-track"),
    "Bicep - Glue\nFred again.., Skrillex - Rumble\nRöyksopp - Track - Original Mix\nlocal only",
  );
});

test("title first", () => {
  assert.equal(
    trackList(tracks, "track-artist"),
    "Glue - Bicep\nRumble - Fred again.., Skrillex\nTrack - Original Mix - Röyksopp\nlocal only",
  );
});

test("an empty side is left out, and two empty sides are an empty line", () => {
  assert.equal(trackLine("Azymuth", "", "artist-track"), "Azymuth");
  assert.equal(trackLine("", "", "track-artist"), "");
  assert.equal(trackList(tracks, "artist-track").split("\n").length, tracks.length);
});

test("a line break inside a value becomes a space, so a track stays one line", () => {
  assert.equal(trackLine("A\r\nB", "Title\nPart 2", "artist-track"), "A B - Title Part 2");
});

test("only the two orders are orders", () => {
  assert.ok(isTrackOrder("artist-track") && isTrackOrder("track-artist"));
  assert.ok(!isTrackOrder("Artist - Track") && !isTrackOrder(null));
});
