import assert from "node:assert/strict";
import { test } from "node:test";
import { pathFromLocation, readCollection, trackFromAttributes, type XmlElementLike } from "./rekordboxXml.ts";

/** An element as the walk sees one, standing in for the DOM Node lacks. */
function el(tagName: string, attrs: Record<string, string> = {}, children: XmlElementLike[] = []): XmlElementLike {
  return { tagName, getAttribute: (name) => attrs[name] ?? null, children };
}

const amazon = {
  TrackID: "223490628",
  Name: "Amazon Night",
  Artist: "IULY.B",
  AverageBpm: "127.00",
  Tonality: "Am",
  TotalTime: "412",
  Location: "file://localhost/C:/Music/postmodern/Amazon%20Night.mp3",
  Genre: "Electronic",
};

test("a track's fields come from its attributes, its text as written", () => {
  const track = trackFromAttributes((name) => (amazon as Record<string, string>)[name] ?? null);
  assert.deepEqual(track, {
    id: "223490628",
    artist: "IULY.B",
    title: "Amazon Night",
    bpm: 127,
    key: "Am",
    seconds: 412,
    path: "C:\\Music\\postmodern\\Amazon Night.mp3",
  });
});

test("accents, capitals and spacing stay as the file writes them", () => {
  const attrs: Record<string, string> = { TrackID: "1", Name: "Apr\u00e8s faut aimer la f\u00eate", Artist: "  DNA  ", Tonality: "F#m" };
  const track = trackFromAttributes((name) => attrs[name] ?? null);
  assert.equal(track.title, "Après faut aimer la fête");
  assert.equal(track.artist, "  DNA  ");
});

test("a blank attribute, and a BPM or length of 0, are absent", () => {
  const attrs: Record<string, string> = { TrackID: "2", Name: "Untitled", Artist: "", AverageBpm: "0.00", TotalTime: "0", Tonality: " " };
  assert.deepEqual(
    trackFromAttributes((name) => attrs[name] ?? null),
    { id: "2", title: "Untitled" },
  );
});

test("a track with no TrackID is known by its path, or else by its place", () => {
  assert.equal(trackFromAttributes((n) => (n === "Location" ? "file://localhost/C:/Music/a.mp3" : null)).id, "C:\\Music\\a.mp3");
  assert.equal(trackFromAttributes(() => null, 4).id, "track 5");
});

test("a location keeps the # and + Rekordbox leaves unescaped, and decodes UTF-8", () => {
  const cases: [string, string | undefined][] = [
    ["file://localhost/C:/Music/Binary%20Algorithms,%20UFO95%20-%20Register%20#01.mp3", "C:\\Music\\Binary Algorithms, UFO95 - Register #01.mp3"],
    ["file://localhost/C:/Music/eusexua%20+%20lost%20highway.mp3", "C:\\Music\\eusexua + lost highway.mp3"],
    ["file://localhost/C:/Music/Azymuth%20-%20Manh%C3%A3.mp3", "C:\\Music\\Azymuth - Manhã.mp3"],
    ["file://localhost/Users/dj/Music/Caf%C3%A9.mp3", "/Users/dj/Music/Café.mp3"],
    ["file:///D:/Contents/x.mp3", "D:\\Contents\\x.mp3"],
    ["file://localhost/C:/Music/100%%20mix.mp3", "C:\\Music\\100%%20mix.mp3"],
    ["spotify:track:59pipp9kNnYNo3sYvMBwNu", undefined],
    ["", undefined],
  ];
  for (const [location, path] of cases) assert.equal(pathFromLocation(location), path, location);
});

test("the collection's TRACKs are read in order, and the playlists' are not", () => {
  const root = el("DJ_PLAYLISTS", { Version: "1.0.0" }, [
    el("PRODUCT", { Name: "rekordbox" }),
    el("COLLECTION", { Entries: "2" }, [
      el("TRACK", { TrackID: "10", Name: "One" }, [el("TEMPO", { Bpm: "120" })]),
      el("TRACK", { TrackID: "11", Name: "Two" }),
    ]),
    el("PLAYLISTS", {}, [el("NODE", { Type: "0", Name: "ROOT" }, [el("NODE", { Type: "1" }, [el("TRACK", { Key: "10" })])])]),
  ]);
  assert.deepEqual(readCollection(root).map((t) => [t.id, t.title]), [["10", "One"], ["11", "Two"]]);
});

test("a file that is no collection says why", () => {
  assert.throws(() => readCollection(el("NML"), "set.nml"), /set\.nml is not a Rekordbox collection XML/);
  assert.throws(() => readCollection(el("DJ_PLAYLISTS", {}, [el("PRODUCT")]), "x.xml"), /x\.xml has no <COLLECTION>/);
  assert.deepEqual(readCollection(el("DJ_PLAYLISTS", {}, [el("COLLECTION", { Entries: "0" })])), []);
});
