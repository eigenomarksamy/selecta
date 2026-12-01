// The files a set is imported from (SET13), read into lines: what each line
// says about one track, in the file's order. Matching them against the library
// is importMatch.ts's; nothing here knows the library.
//
// - **Plain text:** one track a line, as a tracklist is written: `Artist -
//   Title` or `Title - Artist`, which the user says. Leading numbers and
//   timestamps are left out.
// - **`.m3u8`:** `#EXTINF:<seconds>,<artist> - <title>` and the file's path,
//   as SET12 writes it, and as most players do.
// - **Rekordbox's playlist `.txt`:** what Rekordbox writes when a playlist is
//   exported to a file: tab-separated, UTF-16 with a byte-order mark or UTF-8,
//   with the columns its browser was showing. Told from plain text by its
//   header row, and read by the columns' names, so their order is the file's.
//
// Setcraft's own file (setcraftFile.ts) and a collection XML's playlists
// (rekordboxXml.ts) are read where their formats are; `detect` tells all five
// apart from the file's text. Plain functions: `npm test` runs them as they are.
import { oneLine } from "../trackList.ts";
import { parseTrackLength } from "./duration.ts";
import type { TrackCopy } from "./model.ts";
import { pathFromLocation } from "./rekordboxXml.ts";

/** One line of an imported file: what it says about a track, as a set's copy holds it. */
export interface ImportLine {
  copy: TrackCopy;
  /** Rekordbox's `TrackID`, for a collection XML's playlist entry. */
  trackId?: string;
  /** The line as the user would recognise it, for the list of what did not match. */
  text: string;
}

export type ImportKind = "setcraft" | "xml" | "m3u8" | "rekordbox-txt" | "text";

/**
 * A file's bytes as text. A byte-order mark says the encoding: Rekordbox
 * writes its `.txt` as UTF-16 with one. Without one, UTF-8, and where that
 * does not decode, Windows' code page, which an older tracklist may be in.
 */
export function decodeText(bytes: Uint8Array): string {
  const [a, b, c] = bytes;
  if (a === 0xff && b === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (a === 0xfe && b === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  if (a === 0xef && b === 0xbb && c === 0xbf) return new TextDecoder("utf-8").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Rekordbox's column names, as its English browser writes them. */
const REKORDBOX_COLUMNS = [
  "#",
  "artwork",
  "track title",
  "artist",
  "album",
  "genre",
  "bpm",
  "time",
  "key",
  "comments",
  "label",
  "rating",
  "date added",
  "remixer",
  "composer",
  "bitrate",
  "mix name",
  "location",
  "year",
  "color",
  "my tag",
];

function lines(text: string): string[] {
  return text.split(/\r\n|\r|\n/);
}

/** The header row's names, if the first line is a Rekordbox `.txt` header: tab-separated, naming the title. */
function rekordboxHeader(text: string): string[] | null {
  const first = lines(text)[0] ?? "";
  if (!first.includes("\t")) return null;
  const names = first.split("\t").map((n) => n.trim().toLowerCase());
  const known = names.filter((n) => REKORDBOX_COLUMNS.includes(n)).length;
  return names.includes("track title") && known >= 2 ? names : null;
}

/** Which of the five formats a file is, from its text, and its name only for a playlist with no header. */
export function detect(text: string, name = ""): ImportKind {
  const start = text.replace(/^﻿/, "").trimStart();
  if (start.startsWith("{")) return "setcraft";
  if (start.startsWith("<")) return "xml";
  if (start.startsWith("#EXTM3U") || /\.m3u8?$/i.test(name)) return "m3u8";
  if (rekordboxHeader(start)) return "rekordbox-txt";
  return "text";
}

// --- Rekordbox's playlist .txt -------------------------------------------------

/**
 * The rows of a Rekordbox playlist `.txt`, in the file's order. Each column is
 * found by its name, and one this page does not use is ignored. A blank value
 * is absent, and so is a BPM of 0, Rekordbox's "not analysed". `Time` is m:ss.
 */
export function readRekordboxTxt(text: string): ImportLine[] {
  const all = lines(text.replace(/^﻿/, ""));
  const header = rekordboxHeader(all[0] ?? "");
  if (!header) throw new Error("This is not a Rekordbox playlist export: its first line names no Track Title column.");
  const at = (name: string) => header.indexOf(name);
  const col = { title: at("track title"), artist: at("artist"), bpm: at("bpm"), time: at("time"), key: at("key"), location: at("location") };
  const out: ImportLine[] = [];
  for (const row of all.slice(1)) {
    if (row.trim() === "") continue;
    const cells = row.split("\t");
    const get = (i: number) => (i < 0 ? undefined : cells[i]?.trim() || undefined);
    const copy: TrackCopy = {};
    const artist = get(col.artist);
    const title = get(col.title);
    const bpm = Number((get(col.bpm) ?? "").replace(",", "."));
    const seconds = parseTrackLength(get(col.time) ?? "");
    const key = get(col.key);
    const location = get(col.location);
    if (artist !== undefined) copy.artist = artist;
    if (title !== undefined) copy.title = title;
    if (bpm > 0) copy.bpm = bpm;
    if (key !== undefined) copy.key = key;
    if (seconds !== null) copy.seconds = seconds;
    if (location !== undefined) {
      const path = /^file:/i.test(location) ? pathFromLocation(location) : location;
      if (path) copy.path = path;
    }
    out.push({ copy, text: [artist, title].filter(Boolean).join(" - ") || row.trim() });
  }
  return out;
}

// --- .m3u8 -----------------------------------------------------------------------

/** `Artist - Title`, split at its first separator; with none, a title alone. */
function splitArtistTitle(text: string): { artist?: string; title?: string } {
  const match = SEPARATOR.exec(text);
  if (!match) return text.trim() ? { title: text.trim() } : {};
  const artist = text.slice(0, match.index).trim();
  const title = text.slice(match.index + match[0].length).trim();
  return { ...(artist ? { artist } : {}), ...(title ? { title } : {}) };
}

/**
 * Each entry of an `.m3u8` or `.m3u`, in order: its path, and from the
 * `#EXTINF` line before it the length, unless it is -1, and `Artist - Title`.
 * A `file://` path is decoded as Rekordbox's are. Other `#` lines are comments.
 */
export function readM3u8(text: string): ImportLine[] {
  const out: ImportLine[] = [];
  let info: { seconds?: number; display: string } | null = null;
  for (const raw of lines(text.replace(/^﻿/, ""))) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      // `#EXTINF:<seconds> <attributes>,<display>`; the attributes are an extension some players write.
      const m = /^#EXTINF:\s*(-?\d+(?:\.\d+)?)[^,]*,(.*)$/i.exec(line);
      if (m) info = { seconds: Number(m[1]) > 0 ? Number(m[1]) : undefined, display: m[2].trim() };
      continue;
    }
    const path = /^file:/i.test(line) ? pathFromLocation(line) : line;
    const copy: TrackCopy = {};
    if (info) {
      Object.assign(copy, splitArtistTitle(info.display));
      if (info.seconds !== undefined) copy.seconds = info.seconds;
    }
    if (path) copy.path = path;
    out.push({ copy, text: info?.display || line });
    info = null;
  }
  return out;
}

// --- plain text ------------------------------------------------------------------

/** What joins artist and title in a tracklist: a hyphen, en dash or em dash between spaces. */
const SEPARATOR = / [-–—] /;

/** A timestamp at the start of a line, `12:34`, `1:02:03`, `[12:34]` or `(12:34)`, and a separator after it. */
const TIMESTAMP = /^[[(]?\d{1,2}:\d{2}(?::\d{2})?[\])]?\s*(?:[-–—|]\s*)?/;

/** A position written as one: `1.`, `01)`, `#1`, and a separator after it. */
const MARKED_NUMBER = /^(?:#\d{1,3}|\d{1,3}[.)])\s*(?:[-–—]\s*)?/;

/** A bare position, `01 Artist - Title`: taken as one only when every line starts with one. */
const BARE_NUMBER = /^(\d{1,3})\s+/;

export type TextOrder = "artist-track" | "track-artist";

export interface TextImport {
  lines: ImportLine[];
  /** SET12's `(empty slot)` lines, left out: a set without slots has nowhere to keep one. */
  emptySlots: number;
}

/**
 * A tracklist, one track a line, in its order. Timestamps and positions at
 * the start of a line are left out: a marked position (`1.`, `01)`) always,
 * and a bare number only when every line starts with one, so a title like
 * `7 элемент` keeps its number. A line is split at its first separator for
 * `Artist - Title`, and at its last for `Title - Artist`, since a title is
 * what holds one more often (`Track - Original Mix`). A line without one is a
 * title alone. Blank lines are skipped.
 */
export function readTextList(text: string, order: TextOrder, placeholder = "(empty slot)"): TextImport {
  const rows = lines(text.replace(/^﻿/, ""))
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.replace(TIMESTAMP, "").replace(MARKED_NUMBER, "").replace(TIMESTAMP, ""));
  const bare = rows.length > 0 && rows.every((r) => BARE_NUMBER.test(r));
  const out: ImportLine[] = [];
  let emptySlots = 0;
  for (let row of rows) {
    if (bare) row = row.replace(BARE_NUMBER, "");
    row = row.trim();
    if (!row) continue;
    if (row.startsWith(placeholder)) {
      emptySlots++;
      continue;
    }
    let artist: string | undefined;
    let title: string | undefined;
    if (order === "artist-track") ({ artist, title } = splitArtistTitle(row));
    else {
      // Split at the last separator: the title is the side that may hold one.
      const all = [...row.matchAll(new RegExp(SEPARATOR.source, "g"))];
      const last = all[all.length - 1];
      if (last?.index === undefined) title = row;
      else {
        title = row.slice(0, last.index).trim() || undefined;
        artist = row.slice(last.index + last[0].length).trim() || undefined;
      }
    }
    const copy: TrackCopy = {};
    if (artist !== undefined) copy.artist = artist;
    if (title !== undefined) copy.title = title;
    out.push({ copy, text: oneLine(row) });
  }
  return { lines: out, emptySlots };
}
