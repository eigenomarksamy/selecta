// A library `selecta library` wrote (SET4), as a setcraft library.
//
// The page reads a Rekordbox collection XML itself (rekordboxXml.ts). What it
// cannot read, an encrypted master.db, a USB's export.pdb and a folder's tags,
// Python reads through that command, which writes
// `out/library/library_<name>.json`. Setcraft opens the file from the page's
// report list or from disk, so one the CLI made opens too.
//
// The file holds `Track`'s fields as Python names them
// (src/selecta/core/track.py). What it writes is kept as written: a blank
// string or a null is an absent field, and a BPM or length of 0 is "not
// recorded", absent too, as the XML's are, so the library's flags see them.
import { LIBRARY_KINDS, type Library, type LibraryKind, type LibraryTrack } from "./model.ts";
import { parseRekordboxXml } from "./rekordboxXml.ts";

/** What the file says it is: `FORMAT` and `FORMAT_VERSION` in `features/library/command.py`. */
export const SELECTA_LIBRARY_FORMAT = "selecta-library";
export const SELECTA_LIBRARY_VERSION = 1;

/** The library a `selecta library` report holds, named `name`. Throws an `Error` that says what is wrong. */
export function readSelectaLibrary(data: unknown, name: string): Library {
  if (!isObject(data) || data.format !== SELECTA_LIBRARY_FORMAT) {
    throw new Error(`${name} is not a library selecta wrote: it does not say "format": "${SELECTA_LIBRARY_FORMAT}".`);
  }
  const version = data.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    throw new Error(`${name} has no version setcraft can read.`);
  }
  if (version > SELECTA_LIBRARY_VERSION) {
    throw new Error(
      `${name} is a version ${version} library, made by a newer selecta. This page reads version ${SELECTA_LIBRARY_VERSION}: run the library again with this version, or update it.`,
    );
  }
  if (!Array.isArray(data.tracks)) throw new Error(`${name} has no list of tracks.`);
  const library: Library = { name, tracks: data.tracks.map((t, index) => trackFromEntry(t, index)) };
  // What it was read from (SET18): a folder's library is its tags alone.
  const kind = isObject(data.source) ? data.source.kind : undefined;
  if (LIBRARY_KINDS.includes(kind as LibraryKind) && kind !== "xml") library.kind = kind as LibraryKind;
  return library;
}

/** One track from one entry of the file's `tracks`. `index` names an entry with neither an id nor a path. */
export function trackFromEntry(entry: unknown, index = 0): LibraryTrack {
  const e = isObject(entry) ? entry : {};
  const track: LibraryTrack = { id: "" };
  const artist = text(e.artist);
  const title = text(e.title);
  const bpm = positive(e.bpm);
  const key = text(e.key);
  const seconds = positive(e.duration_seconds);
  const path = text(e.file_path);
  if (artist !== undefined) track.artist = artist;
  if (title !== undefined) track.title = title;
  if (bpm !== undefined) track.bpm = bpm;
  if (key !== undefined) track.key = key;
  if (seconds !== undefined) track.seconds = seconds;
  if (path !== undefined) track.path = path;
  track.id = text(e.id) ?? path ?? `track ${index + 1}`;
  return track;
}

/**
 * A library from a file the visitor picked: a `selecta library` report, which
 * is JSON, or a Rekordbox collection XML. Told apart by their first character,
 * since a file's name and type are whatever the visitor's system says.
 */
export function parseLibraryFile(content: string, name: string): Library {
  if (content.trimStart().startsWith("{")) {
    let data: unknown;
    try {
      data = JSON.parse(content);
    } catch {
      throw new Error(`${name} is not well-formed JSON, so it cannot be read.`);
    }
    return readSelectaLibrary(data, name);
  }
  return parseRekordboxXml(content, name);
}

/** Whether a report is a library `selecta library` wrote, by its folder and name. */
export function isLibraryReport(file: { folder: string; name: string }): boolean {
  return file.folder === "library" && /^library_.+\.json$/.test(file.name);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

function positive(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : undefined;
}
