// A Rekordbox collection XML (File › Export Collection in xml format) as a
// setcraft library.
//
// The page parses the file with the browser's DOMParser, which loads nothing
// and adds no dependency. Everything after the parse is a walk over elements
// that only needs a tag name, attributes and children, so the tests drive it
// with plain objects: Node has no DOMParser.
//
// What the file writes is kept as written. A blank attribute is an absent
// field, and a BPM or length of 0 is Rekordbox's "not analysed", absent too,
// which is what the library's flags look for (library.ts).
import type { Library, LibraryTrack } from "./model.ts";

/** What the walk needs of an element: a DOM `Element` is one. */
export interface XmlElementLike {
  tagName: string;
  getAttribute(name: string): string | null;
  children: ArrayLike<XmlElementLike>;
}

/** Parse the file's text and read its collection. Throws an `Error` that says what is wrong. */
export function parseRekordboxXml(text: string, name: string): Library {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    throw new Error(`${name} is not well-formed XML, so it cannot be read.`);
  }
  return { name, tracks: readCollection(doc.documentElement, name), kind: "xml" };
}

/** Each `TRACK` directly under `COLLECTION`, in the file's order. Playlists' `TRACK`s are references, not tracks. */
export function readCollection(root: XmlElementLike, name = "the file"): LibraryTrack[] {
  if (root.tagName !== "DJ_PLAYLISTS") {
    throw new Error(`${name} is not a Rekordbox collection XML: it starts with <${root.tagName}>, not <DJ_PLAYLISTS>.`);
  }
  const collection = Array.from(root.children).find((el) => el.tagName === "COLLECTION");
  if (!collection) throw new Error(`${name} has no <COLLECTION>, so it holds no tracks.`);
  return Array.from(collection.children)
    .filter((el) => el.tagName === "TRACK")
    .map((el, index) => trackFromAttributes((attr) => el.getAttribute(attr), index));
}

/** One track from a `TRACK`'s attributes. `index` names a track that has neither a `TrackID` nor a path. */
export function trackFromAttributes(get: (name: string) => string | null, index = 0): LibraryTrack {
  const track: LibraryTrack = { id: "" };
  const artist = text(get("Artist"));
  const title = text(get("Name"));
  const bpm = positive(get("AverageBpm"));
  const key = text(get("Tonality"));
  const seconds = positive(get("TotalTime"));
  const path = pathFromLocation(get("Location") ?? "");
  if (artist !== undefined) track.artist = artist;
  if (title !== undefined) track.title = title;
  if (bpm !== undefined) track.bpm = bpm;
  if (key !== undefined) track.key = key;
  if (seconds !== undefined) track.seconds = seconds;
  if (path !== undefined) track.path = path;
  track.id = text(get("TrackID")) ?? path ?? `track ${index + 1}`;
  return track;
}

const FILE_URL = /^file:\/\/(?:localhost)?\//i;

/**
 * The file's path from Rekordbox's `file://localhost/` URL, in the form its
 * own system writes it: `C:\Music\…` on Windows, `/Users/dj/Music/…` on a Mac.
 *
 * Decoded by hand, not with `new URL`: Rekordbox leaves `#` and `+` in a
 * file name unescaped (`Register #02.mp3`), and a URL parser would cut the
 * path at the `#` and could read the `+` as a space. A location that is no
 * file URL (a streaming entry) has no path.
 */
export function pathFromLocation(location: string): string | undefined {
  if (!FILE_URL.test(location)) return undefined;
  const rest = location.replace(FILE_URL, "");
  let decoded: string;
  try {
    decoded = decodeURIComponent(rest);
  } catch {
    decoded = rest; // a stray `%`: the rest of the path is still worth having
  }
  if (!decoded) return undefined;
  return /^[A-Za-z]:\//.test(decoded) ? decoded.replaceAll("/", "\\") : `/${decoded}`;
}

function text(value: string | null): string | undefined {
  return value === null || value.trim() === "" ? undefined : value;
}

function positive(value: string | null): number | undefined {
  const n = value === null ? Number.NaN : Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}
