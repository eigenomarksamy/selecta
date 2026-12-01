import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeText, detect, readM3u8, readRekordboxTxt, readTextList } from "./importFormats.ts";
import { playlistLines, readPlaylists, type XmlElementLike } from "./rekordboxXml.ts";

/** Text as Rekordbox writes its `.txt`: UTF-16LE with a byte-order mark, CRLF lines. */
function utf16(text: string): Uint8Array {
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xff;
  bytes[1] = 0xfe;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xff;
    bytes[3 + i * 2] = code >> 8;
  }
  return bytes;
}

// A Rekordbox playlist export's first rows, as Rekordbox wrote them: the comment cell ends in spaces.
const EXPORT = [
  "#\tArtwork\tTrack Title\tArtist\tGenre\tBPM\tTime\tKey\tComments",
  "1\t\tBon Baiser De Bombay (Original Mix)\tShonky\tTech House\t125.00\t08:48\tCm\t",
  "2\t\tTake This (Original Mix)\tSepp\tMinimal / Deep Tech\t129.00\t07:04\tGm\t                              ",
  "15\t\t7 элемент\tVitas\t\t128.00\t04:09\tFm\t",
  "",
].join("\r\n");

test("a byte-order mark says the encoding; without one UTF-8, else Windows' code page", () => {
  assert.equal(decodeText(utf16("Größe")), "Größe");
  assert.equal(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])), "a");
  assert.equal(decodeText(new TextEncoder().encode("7 элемент")), "7 элемент");
  assert.equal(decodeText(new Uint8Array([0x43, 0x61, 0x66, 0xe9])), "Café", "not UTF-8: cp1252");
});

test("the five formats are told apart by their text", () => {
  assert.equal(detect('{"format":"setcraft"}'), "setcraft");
  assert.equal(detect('<?xml version="1.0"?><DJ_PLAYLISTS/>'), "xml");
  assert.equal(detect("#EXTM3U\n#EXTINF:1,a - b\nC:\\Music\\a.mp3\n"), "m3u8");
  assert.equal(detect("C:\\Music\\a.mp3\n", "set.m3u"), "m3u8", "a playlist with no header, by its name");
  assert.equal(detect(decodeText(utf16(EXPORT))), "rekordbox-txt");
  assert.equal(detect("Shonky - Bon Baiser De Bombay\nSepp - Take This\n"), "text");
  assert.equal(detect("a\tTrack Title\n"), "text", "one known column is not a header");
});

test("Rekordbox's .txt in UTF-16: every row in order, values as written, blanks absent", () => {
  const rows = readRekordboxTxt(decodeText(utf16(EXPORT)));
  assert.deepEqual(
    rows.map((r) => r.copy),
    [
      { artist: "Shonky", title: "Bon Baiser De Bombay (Original Mix)", bpm: 125, key: "Cm", seconds: 528 },
      { artist: "Sepp", title: "Take This (Original Mix)", bpm: 129, key: "Gm", seconds: 424 },
      { artist: "Vitas", title: "7 элемент", bpm: 128, key: "Fm", seconds: 249 },
    ],
  );
  assert.equal(rows[0].text, "Shonky - Bon Baiser De Bombay (Original Mix)");
});

test("Rekordbox's .txt with its columns in another order, a Location, and a BPM of 0", () => {
  const text = [
    "Key\tTime\tLocation\tArtist\tBPM\tTrack Title\tMy Tag",
    "8A\t6:52\tC:\\Music\\a.mp3\tAzymuth\t0.00\tManhã\twarm",
    "\t1:02:03\tfile://localhost/C:/Music/b%20c.mp3\t\t\tLong",
  ].join("\n");
  assert.deepEqual(
    readRekordboxTxt(text).map((r) => r.copy),
    [
      { artist: "Azymuth", title: "Manhã", key: "8A", seconds: 412, path: "C:\\Music\\a.mp3" },
      { title: "Long", seconds: 3723, path: "C:\\Music\\b c.mp3" },
    ],
  );
});

test(".m3u8: each path with its #EXTINF line, -1 an unknown length", () => {
  const text = [
    "#EXTM3U",
    "#EXTINF:412,Azymuth - Manhã",
    "C:\\Music\\a.mp3",
    "#EXTINF:-1,Röyksopp - Track - Original Mix",
    "/music/Songs/b.mp3",
    "# a comment",
    "#EXTINF:300 tvg-id=\"x\",Only a Title",
    "file://localhost/C:/Music/c%23.mp3",
    "D:\\Songs\\no info.mp3",
    "",
  ].join("\n");
  assert.deepEqual(
    readM3u8(text).map((l) => l.copy),
    [
      { artist: "Azymuth", title: "Manhã", seconds: 412, path: "C:\\Music\\a.mp3" },
      { artist: "Röyksopp", title: "Track - Original Mix", path: "/music/Songs/b.mp3" },
      { title: "Only a Title", seconds: 300, path: "C:\\Music\\c#.mp3" },
      { path: "D:\\Songs\\no info.mp3" },
    ],
  );
});

test("a tracklist: positions and timestamps left out, the order the user says", () => {
  const text = "1. Azymuth - Manhã\n02) [00:07:12] Röyksopp – Track - Original Mix\n\n#3 00:15:00 - Moig - Sexo en Paris\n";
  const artistFirst = readTextList(text, "artist-track").lines.map((l) => l.copy);
  assert.deepEqual(artistFirst, [
    { artist: "Azymuth", title: "Manhã" },
    { artist: "Röyksopp", title: "Track - Original Mix" },
    { artist: "Moig", title: "Sexo en Paris" },
  ]);
  const titleFirst = readTextList("Manhã - Azymuth\nTrack - Original Mix - Röyksopp\nOnly a title\n", "track-artist").lines;
  assert.deepEqual(
    titleFirst.map((l) => l.copy),
    [{ artist: "Azymuth", title: "Manhã" }, { artist: "Röyksopp", title: "Track - Original Mix" }, { title: "Only a title" }],
  );
});

test("a bare number is a position only when every line starts with one", () => {
  assert.deepEqual(
    readTextList("01 Azymuth - Manhã\n02 Vitas - 7 элемент\n", "artist-track").lines.map((l) => l.copy),
    [{ artist: "Azymuth", title: "Manhã" }, { artist: "Vitas", title: "7 элемент" }],
  );
  assert.deepEqual(
    readTextList("7 элемент - Vitas\nManhã - Azymuth\n", "track-artist").lines.map((l) => l.copy),
    [{ artist: "Vitas", title: "7 элемент" }, { artist: "Azymuth", title: "Manhã" }],
    "a title that starts with a number keeps it",
  );
});

test("SET12's placeholder lines are counted and left out", () => {
  const read = readTextList("1. A - B\n2. (empty slot) a long breakdown\n3. C - D", "artist-track");
  assert.equal(read.lines.length, 2);
  assert.equal(read.emptySlots, 1);
});

function el(tagName: string, attrs: Record<string, string> = {}, children: XmlElementLike[] = []): XmlElementLike {
  return { tagName, getAttribute: (name) => attrs[name] ?? null, children };
}

test("an XML's playlists, in their folders, each entry through the collection", () => {
  const root = el("DJ_PLAYLISTS", {}, [
    el("COLLECTION"),
    el("PLAYLISTS", {}, [
      el("NODE", { Type: "0", Name: "ROOT" }, [
        el("NODE", { Type: "1", Name: "empty", KeyType: "0" }),
        el("NODE", { Type: "0", Name: "export manager" }, [
          el("NODE", { Type: "1", Name: "warm-up", KeyType: "0" }, [el("TRACK", { Key: "2" }), el("TRACK", { Key: "1" }), el("TRACK", { Key: "9" })]),
        ]),
        el("NODE", { Type: "1", Name: "by path", KeyType: "1" }, [el("TRACK", { Key: "file://localhost/C:/Music/a.mp3" })]),
      ]),
    ]),
  ]);
  const playlists = readPlaylists(root);
  assert.deepEqual(
    playlists.map((p) => [p.folders.join("/"), p.name, p.keys.length, p.byPath]),
    [["", "empty", 0, false], ["export manager", "warm-up", 3, false], ["", "by path", 1, true]],
  );
  const collection = [
    { id: "1", artist: "A", title: "One", seconds: 100 },
    { id: "2", artist: "B", title: "Two", path: "C:\\Music\\two.mp3" },
  ];
  assert.deepEqual(
    playlistLines(playlists[1], collection).map((l) => [l.trackId, l.copy]),
    [["2", { artist: "B", title: "Two", path: "C:\\Music\\two.mp3" }], ["1", { artist: "A", title: "One", seconds: 100 }], ["9", {}]],
  );
  assert.deepEqual(playlistLines(playlists[2], collection)[0].copy, { path: "C:\\Music\\a.mp3" });
});
