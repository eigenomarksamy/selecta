import assert from "node:assert/strict";
import { test } from "node:test";
import { newSet, setProperty, type Env, type LibraryTrack, type SetcraftSet } from "./model.ts";
import { addToOrder, setTrackField } from "./sequence.ts";
import { exportSets, parse } from "./setcraftFile.ts";
import {
  DEFAULT_EXPORT,
  exportSettings,
  htmlExport,
  m3u8Export,
  machinePath,
  statistics,
  tabFolders,
  textExport,
  trackClock,
  wallClock,
  withExportSettings,
  type HtmlOptions,
} from "./setExports.ts";

function env(): Env {
  let n = 0;
  return { id: () => `s${n++}`, now: () => new Date(Date.UTC(2026, 10, 30, 12, 0)) };
}

const tracks: LibraryTrack[] = [
  { id: "1", artist: "Azymuth", title: "Manhã", bpm: 118, key: "8A", seconds: 412.4, path: "C:\\Music\\Azymuth - Manhã.mp3" },
  { id: "2", artist: "Röyksopp", title: "Track - Original Mix", bpm: 122.5, key: "Dbm", seconds: 365, path: "C:\\Music\\Röyksopp - Track.mp3" },
  { id: "3", artist: "Fred again.., Skrillex", title: "Rumble", bpm: 140, seconds: 3725, path: "/music/USB/Contents/Fred again/Rumble.mp3" },
  { id: "4", title: "Untagged", path: "/music/Songs/untagged.wav" },
  { id: "5", artist: "Nobody", title: "No file" },
];

function setOf(ids = ["1", "2", "3"]): SetcraftSet {
  const e = env();
  return addToOrder(newSet(e), ids.map((id) => tracks.find((t) => t.id === id)!), undefined, e);
}

/** A slot with nothing chosen, as SET7's slots can be, at `position`. */
function withEmptySlot(set: SetcraftSet, position: number, note?: string): SetcraftSet {
  const slots = [...set.slots];
  slots.splice(position, 0, { id: `empty${position}`, candidates: [], ...(note ? { note } : {}) });
  return { ...set, slots };
}

test("text: both orders, numbered and not, accents and a spaced hyphen as written", () => {
  const set = setOf();
  assert.equal(
    textExport(set, { order: "artist-track", numbered: false, placeholders: false }),
    "Azymuth - Manhã\nRöyksopp - Track - Original Mix\nFred again.., Skrillex - Rumble",
  );
  assert.equal(
    textExport(set, { order: "track-artist", numbered: false, placeholders: false }),
    "Manhã - Azymuth\nTrack - Original Mix - Röyksopp\nRumble - Fred again.., Skrillex",
  );
  assert.equal(
    textExport(set, { order: "artist-track", numbered: true, placeholders: false }),
    "1. Azymuth - Manhã\n2. Röyksopp - Track - Original Mix\n3. Fred again.., Skrillex - Rumble",
  );
  assert.equal(
    textExport(set, { order: "track-artist", numbered: true, placeholders: false }),
    "1. Manhã - Azymuth\n2. Track - Original Mix - Röyksopp\n3. Rumble - Fred again.., Skrillex",
  );
});

test("text: a track with no artist is its title, and one with no title its file's name", () => {
  const set = setOf(["4"]);
  assert.equal(textExport(set, { order: "artist-track", numbered: false, placeholders: false }), "Untagged");
  const noTitle = addToOrder(newSet(env()), [{ id: "9", artist: "Someone", path: "D:\\x\\take 3.mp3" }]);
  assert.equal(textExport(noTitle, { order: "artist-track", numbered: false, placeholders: false }), "Someone - take 3.mp3");
});

test("text: empty slots are left out, or are placeholders that keep their number and note", () => {
  const set = withEmptySlot(withEmptySlot(setOf(["1", "2"]), 1, "something\nwarm"), 3);
  assert.equal(textExport(set, { order: "artist-track", numbered: true, placeholders: false }), "1. Azymuth - Manhã\n2. Röyksopp - Track - Original Mix");
  assert.equal(
    textExport(set, { order: "artist-track", numbered: true, placeholders: true }),
    "1. Azymuth - Manhã\n2. (empty slot) something warm\n3. Röyksopp - Track - Original Mix\n4. (empty slot)",
  );
});

test("text: an empty set is an empty text", () => {
  assert.equal(textExport(newSet(env()), DEFAULT_EXPORT.text), "");
});

test("m3u8: #EXTM3U, then #EXTINF with whole seconds and the path, a line break after each line", () => {
  const { text, tracks: count, left } = m3u8Export(setOf(["1", "2"]), {});
  assert.equal(
    text,
    "#EXTM3U\n" +
      "#EXTINF:412,Azymuth - Manhã\nC:\\Music\\Azymuth - Manhã.mp3\n" +
      "#EXTINF:365,Röyksopp - Track - Original Mix\nC:\\Music\\Röyksopp - Track.mp3\n",
  );
  assert.equal(count, 2);
  assert.deepEqual(left, []);
});

test("m3u8: a tab's folder is asked for, and its paths go under the folder given, with its slashes", () => {
  const set = setOf(["1", "3", "4", "5"]);
  assert.deepEqual(tabFolders(set), ["USB", "Songs"]);

  const none = m3u8Export(set, {});
  assert.equal(none.tracks, 1);
  assert.deepEqual(
    none.left.map((l) => [l.position, l.ref.libraryId, l.why]),
    [
      [2, "3", "folder not given"],
      [3, "4", "folder not given"],
      [4, "5", "no file"],
    ],
  );

  const given = m3u8Export(set, { USB: "E:\\", Songs: "/mnt/songs/" });
  assert.equal(
    given.text,
    "#EXTM3U\n" +
      "#EXTINF:412,Azymuth - Manhã\nC:\\Music\\Azymuth - Manhã.mp3\n" +
      "#EXTINF:3725,Fred again.., Skrillex - Rumble\nE:\\Contents\\Fred again\\Rumble.mp3\n" +
      "#EXTINF:-1,Untagged\n/mnt/songs/untagged.wav\n",
  );
  assert.deepEqual(given.left.map((l) => l.why), ["no file"]);
});

test("m3u8: a folder given as a drive, a share or a POSIX path", () => {
  const path = "/music/Songs/a/b.mp3";
  assert.equal(machinePath(path, { Songs: "F:\\Songs" }), "F:\\Songs\\a\\b.mp3");
  assert.equal(machinePath(path, { Songs: "F:/Songs/" }), "F:\\Songs\\a\\b.mp3", "a drive's path takes backslashes throughout");
  assert.equal(machinePath(path, { Songs: "\\\\nas\\music" }), "\\\\nas\\music\\a\\b.mp3");
  assert.equal(machinePath(path, { Songs: "/mnt/songs" }), "/mnt/songs/a/b.mp3");
  assert.equal(machinePath(path, { Songs: "  " }), null);
  assert.equal(machinePath("C:\\x.mp3", {}), "C:\\x.mp3", "a path of this machine is kept");
  assert.equal(machinePath("/mnt/music/x.mp3", {}), "/mnt/music/x.mp3", "so is a POSIX one outside /music");
});

test("m3u8: empty slots are never written", () => {
  const { text } = m3u8Export(withEmptySlot(setOf(["1"]), 0, "opener"), {});
  assert.equal(text, "#EXTM3U\n#EXTINF:412,Azymuth - Manhã\nC:\\Music\\Azymuth - Manhã.mp3\n");
});

test("statistics take a playing value over the track's own", () => {
  let set = withEmptySlot(setOf(["1", "2", "4"]), 1);
  set = setTrackField(set, { in: "order", index: 0 }, "playingSeconds", 300);
  set = setTrackField(set, { in: "order", index: 2 }, "playingBpm", 124);
  assert.deepEqual(statistics(set), { tracks: 3, emptySlots: 1, seconds: 665, unknownLengths: 1, bpmLow: 118, bpmHigh: 124 });
});

const html: HtmlOptions = { ...DEFAULT_EXPORT.html };

test("html: one document, the chosen columns in their own order, every value escaped", () => {
  let set = setProperty(setOf(["1", "2"]), "name", "Late <b>& early</b>");
  set = setTrackField(set, { in: "order", index: 1 }, "note", 'cue "drop" at 1:20');
  const doc = htmlExport(set, { ...html, columns: ["note", "title", "position"], properties: false, statistics: false });
  assert.ok(doc.startsWith("<!doctype html>\n"));
  assert.ok(doc.includes("<title>Late &lt;b&gt;&amp; early&lt;/b&gt;</title>"));
  assert.ok(doc.includes('<th class="num">#</th><th>Title</th><th>Note</th>'));
  assert.ok(doc.includes('<tr><td class="num">2</td><td>Track - Original Mix</td><td>cue &quot;drop&quot; at 1:20</td></tr>'));
  assert.ok(!/<(script|link|iframe)|src="http/i.test(doc), "it loads nothing");
  assert.equal(htmlExport(set, html), htmlExport(set, html), "the same set is the same document");
});

test("html: properties, statistics and notes only when asked for", () => {
  let set = setOf(["1", "2"]);
  set = setProperty(set, "medium", "club");
  set = setProperty(set, "performedAt", "2026-12-05T22:30");
  set = setProperty(set, "targetSeconds", 5400);
  set = setProperty(set, "styles", ["deep", "jazz-funk"]);
  set = setProperty(set, "intention", "Warm the room");
  set = setProperty(set, "notes", "Bring the USB");
  const all = htmlExport(set, { ...html, notes: true });
  assert.ok(all.includes("<dt>Medium</dt><dd>club</dd><dt>Performed</dt><dd>5 Dec 2026, 22:30</dd><dt>Target length</dt><dd>1:30</dd><dt>Styles</dt><dd>deep, jazz-funk</dd>"));
  assert.ok(all.includes("<h2>Intention</h2>\n<p class=\"text\">Warm the room</p>"));
  // 412.4 + 365 seconds, in a set's h:mm:ss.
  assert.ok(all.includes('<p class="stats">2 tracks · 0:12:57 · 118–122.5 BPM</p>'));
  assert.ok(all.includes("<h2>Notes</h2>\n<p class=\"text\">Bring the USB</p>"));
  const bare = htmlExport(set, { ...html, properties: false, statistics: false, notes: false });
  assert.ok(!bare.includes("<dl>") && !bare.includes("Intention") && !bare.includes('class="stats"') && !bare.includes("Bring the USB"));
});

test("html: the artwork as the set holds it, and only an image the page could have read", () => {
  const png = "data:image/png;base64,iVBORw0KGgo=";
  const set = setProperty(setOf(["1"]), "artwork", png);
  assert.ok(htmlExport(set, html).includes(`<img src="${png}" alt="">`));
  assert.ok(!htmlExport(set, { ...html, artwork: false }).includes("<img"));
  const svg = setProperty(setOf(["1"]), "artwork", 'data:image/svg+xml;base64,PHN2Zz4=" onerror="x');
  assert.ok(!htmlExport(svg, html).includes("<img"));
});

test("html: a placeholder row keeps its number and spans the rest", () => {
  const set = withEmptySlot(setOf(["1"]), 0, "opener");
  const doc = htmlExport(set, { ...html, columns: ["position", "artist", "title"], placeholders: true });
  assert.ok(doc.includes('<tr><td class="num">1</td><td class="empty" colspan="2">(empty slot) opener</td></tr>'));
  assert.ok(doc.includes('<tr><td class="num">2</td><td>Azymuth</td><td>Manhã</td></tr>'));
  assert.ok(!htmlExport(set, { ...html, statistics: false }).includes("empty slot"));
  assert.ok(htmlExport(set, html).includes("1 track · 0:06:52 · 118 BPM · 1 empty slot"), "the statistics count it either way");
});

test("lengths and dates as people write them", () => {
  assert.equal(trackClock(412.4), "6:52");
  assert.equal(trackClock(3725), "1:02:05");
  assert.equal(trackClock(undefined), "");
  assert.equal(wallClock("2026-12-05"), "5 Dec 2026");
  assert.equal(wallClock("2026-12-05T09:05"), "5 Dec 2026, 09:05");
});

test("the choices are kept with the set, through its file, and junk reads as the defaults", () => {
  const set = setOf(["1"]);
  assert.deepEqual(exportSettings(set), DEFAULT_EXPORT);
  const choices = {
    text: { order: "track-artist" as const, numbered: true, placeholders: true },
    folders: { Songs: "F:\\Songs" },
    html: { ...html, columns: ["title" as const, "position" as const], notes: true },
  };
  const kept = withExportSettings(set, choices);
  const [back] = parse(exportSets([kept])).sets;
  assert.deepEqual(exportSettings(back), { ...choices, html: { ...choices.html, columns: ["position", "title"] } });

  const junk = { ...set, settings: { export: { text: { order: "sideways", numbered: "yes" }, folders: { A: 3, B: "/b" }, html: { columns: "all" } } } };
  assert.deepEqual(exportSettings(junk), { ...DEFAULT_EXPORT, folders: { B: "/b" } });
});
