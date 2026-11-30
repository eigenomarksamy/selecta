// A set's chosen tracks, in its order, as plain text, `.m3u8` and HTML (SET12).
//
// None of them writes to the library, and each writes the library's text as
// the set's copy holds it: a title with a spaced hyphen, accents and capitals
// come out as they went in. Empty slots, which SET7's slots can have, are left
// out, unless the text or HTML export is asked for placeholders. `.m3u8` never
// has them: a playlist entry is a file.
//
// The text export's lines are `trackList.ts`'s, which the playlist-export view
// uses too (W17), so the two lists read alike. A track's lengths and BPMs are
// its own, from the copy, beside the user's playing values where the HTML asks
// for both, and the statistics take a playing value over the track's own.
//
// Nothing here reads the clock or the page, so an export of the same set is
// the same file every time, and `npm test` runs this as it is.
import { oneLine, trackLine, isTrackOrder, type TrackOrder } from "../trackList.ts";
import { formatLength } from "./duration.ts";
import { displayName, type SetcraftSet, type SetProperties, type Slot, type TrackRef } from "./model.ts";
import { chosenRef } from "./sequence.ts";

/** One entry of an export: a slot, and its chosen track unless it is an empty slot. */
export interface Line {
  slot: Slot;
  ref?: TrackRef;
}

/** The order as an export reads it: every slot with its chosen track, and empty slots only when asked for. */
export function exportLines(set: SetcraftSet, placeholders: boolean): Line[] {
  const lines: Line[] = [];
  for (const slot of set.slots) {
    const ref = chosenRef(slot);
    if (ref || placeholders) lines.push({ slot, ref });
  }
  return lines;
}

/** What a placeholder line says: the words, and the slot's note when it has one. */
export const PLACEHOLDER = "(empty slot)";

function placeholder(slot: Slot): string {
  return slot.note ? `${PLACEHOLDER} ${oneLine(slot.note)}` : PLACEHOLDER;
}

function fileName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/** A track's artist and title for a line: its file's name stands in for a title it lacks. */
function names(ref: TrackRef): { artist: string; title: string } {
  const { artist = "", title, path } = ref.copy;
  return { artist, title: title ?? (path ? fileName(path) : "") };
}

// --- plain text ------------------------------------------------------------------

export interface TextOptions {
  order: TrackOrder;
  numbered: boolean;
  placeholders: boolean;
}

/** One line per track, `1. Artist - Title` when numbered, with no line break after the last. */
export function textExport(set: SetcraftSet, options: TextOptions): string {
  return exportLines(set, options.placeholders)
    .map((line, i) => {
      const body = line.ref ? trackLine(names(line.ref).artist, names(line.ref).title, options.order) : placeholder(line.slot);
      return options.numbered ? `${i + 1}. ${body}` : body;
    })
    .join("\n");
}

// --- .m3u8 -----------------------------------------------------------------------

/**
 * Where the browser build mounts a folder the visitor picks (`browser.py`'s
 * `MUSIC_ROOT`), so a library read in a tab has paths like
 * `/music/Songs/a.mp3`, which no program outside the tab can open.
 */
export const MUSIC_ROOT = "/music/";

/** The picked folder's name a tab's path is under, or null for a path of this machine. */
export function tabFolder(path: string): string | null {
  const match = /^\/music\/([^/]+)\//.exec(path);
  return match ? match[1] : null;
}

/** The picked folders the set's chosen tracks are in, each once, in the order they first play. */
export function tabFolders(set: SetcraftSet): string[] {
  const found = new Set<string>();
  for (const { ref } of exportLines(set, false)) {
    const folder = ref?.copy.path ? tabFolder(ref.copy.path) : null;
    if (folder !== null) found.add(folder);
  }
  return [...found];
}

/**
 * A path as this machine has it. A path of this machine is kept as written; a
 * tab's goes under the folder the user said it is, with that folder's kind of
 * slash: `F:\Songs` gives `F:\Songs\sub\a.mp3`, `/mnt/songs` gives
 * `/mnt/songs/sub/a.mp3`. Null while that folder is not given.
 */
export function machinePath(path: string, folders: Record<string, string>): string | null {
  const folder = tabFolder(path);
  if (folder === null) return path;
  const given = (folders[folder] ?? "").trim();
  if (!given) return null;
  const windows = /^[A-Za-z]:/.test(given) || given.startsWith("\\\\") || given.includes("\\");
  const root = given.replace(/[\\/]+$/, "");
  const rest = path.slice(MUSIC_ROOT.length + folder.length + 1);
  return windows ? `${root}\\${rest}`.replace(/\//g, "\\") : `${root}/${rest}`;
}

/** A track the `.m3u8` cannot hold, by its position in the order (1-based), and why. */
export interface LeftOut {
  position: number;
  ref: TrackRef;
  why: "no file" | "folder not given";
}

export interface M3u8 {
  text: string;
  tracks: number;
  left: LeftOut[];
}

/**
 * `#EXTM3U`, then for each track `#EXTINF:<seconds>,<artist> - <title>` and
 * its absolute path: UTF-8, no byte-order mark, a line break after every line.
 * The seconds are the track's own, whole, or -1 where its length is unknown,
 * as the format has it. A track without a file, or in a tab's folder not yet
 * given, is left out and listed.
 */
export function m3u8Export(set: SetcraftSet, folders: Record<string, string>): M3u8 {
  const lines = ["#EXTM3U"];
  const left: LeftOut[] = [];
  let tracks = 0;
  exportLines(set, false).forEach(({ ref }, i) => {
    if (!ref) return;
    const path = ref.copy.path;
    const where = path ? machinePath(path, folders) : null;
    if (!path || where === null) {
      left.push({ position: i + 1, ref, why: path ? "folder not given" : "no file" });
      return;
    }
    const seconds = ref.copy.seconds === undefined ? -1 : Math.round(ref.copy.seconds);
    const { artist, title } = names(ref);
    lines.push(`#EXTINF:${seconds},${trackLine(artist, title, "artist-track")}`, oneLine(where));
    tracks++;
  });
  return { text: `${lines.join("\n")}\n`, tracks, left };
}

// --- statistics ----------------------------------------------------------------------

export interface Statistics {
  tracks: number;
  emptySlots: number;
  /** The sum of the lengths known, a playing length over the track's own. */
  seconds: number;
  /** Tracks with neither a playing length nor one of their own. */
  unknownLengths: number;
  bpmLow?: number;
  bpmHigh?: number;
}

export function statistics(set: SetcraftSet): Statistics {
  const stats: Statistics = { tracks: 0, emptySlots: 0, seconds: 0, unknownLengths: 0 };
  for (const { ref } of exportLines(set, true)) {
    if (!ref) {
      stats.emptySlots++;
      continue;
    }
    stats.tracks++;
    const seconds = ref.playingSeconds ?? ref.copy.seconds;
    if (seconds === undefined) stats.unknownLengths++;
    else stats.seconds += seconds;
    const bpm = ref.playingBpm ?? ref.copy.bpm;
    if (bpm !== undefined) {
      stats.bpmLow = Math.min(stats.bpmLow ?? bpm, bpm);
      stats.bpmHigh = Math.max(stats.bpmHigh ?? bpm, bpm);
    }
  }
  return stats;
}

// --- HTML ------------------------------------------------------------------------------

export const COLUMNS = ["position", "artist", "title", "key", "bpm", "playingBpm", "length", "playingLength", "note", "path"] as const;
export type Column = (typeof COLUMNS)[number];

export const COLUMN_LABEL: Record<Column, string> = {
  position: "#",
  artist: "Artist",
  title: "Title",
  key: "Key",
  bpm: "BPM",
  playingBpm: "Playing BPM",
  length: "Length",
  playingLength: "Playing length",
  note: "Note",
  path: "File",
};

export const DEFAULT_COLUMNS: Column[] = ["position", "artist", "title", "key", "bpm", "length"];

export interface HtmlOptions {
  columns: Column[];
  /** The set's properties: medium, date, target length, styles, genres, recording, description and intention. */
  properties: boolean;
  artwork: boolean;
  /** The set's own notes. A track's note is the Note column. */
  notes: boolean;
  statistics: boolean;
  placeholders: boolean;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

/** A BPM as people write it: at most two decimals, none when it is whole. */
export function bpmText(bpm: number | undefined): string {
  return bpm === undefined ? "" : String(Number(bpm.toFixed(2)));
}

/** A track's length, m:ss, or h:mm:ss past an hour. */
export function trackClock(seconds: number | undefined): string {
  if (seconds === undefined) return "";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-05" or "2026-12-05T22:00" as "5 Dec 2026" or "5 Dec 2026, 22:00": the wall-clock time as typed. */
export function wallClock(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(value);
  if (!match) return value;
  const [, y, mo, d, time] = match;
  const date = `${Number(d)} ${MONTHS[Number(mo) - 1] ?? mo} ${y}`;
  return time ? `${date}, ${time}` : date;
}

function cell(column: Column, ref: TrackRef, position: number): string {
  const c = ref.copy;
  switch (column) {
    case "position":
      return String(position);
    case "artist":
      return c.artist ?? "";
    case "title":
      return c.title ?? "";
    case "key":
      return c.key ?? "";
    case "bpm":
      return bpmText(c.bpm);
    case "playingBpm":
      return bpmText(ref.playingBpm);
    case "length":
      return trackClock(c.seconds);
    case "playingLength":
      return trackClock(ref.playingSeconds);
    case "note":
      return ref.note ?? "";
    case "path":
      return c.path ?? "";
  }
}

const NUMERIC = new Set<Column>(["position", "bpm", "playingBpm", "length", "playingLength"]);

/** Only an image the page could have read itself: a picked PNG, JPEG, WebP or GIF, as base64. */
const ARTWORK = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

function propertyRows(p: SetProperties): [string, string][] {
  const rows: [string, string | undefined][] = [
    ["Medium", p.medium],
    ["Performed", p.performedAt && wallClock(p.performedAt)],
    ["Target length", p.targetSeconds === undefined ? undefined : formatLength(p.targetSeconds)],
    ["Styles", p.styles?.join(", ")],
    ["Genres", p.genres?.join(", ")],
    ["Recording", p.recordingStatus],
    ["Recorded", p.recordedOn && wallClock(p.recordedOn)],
  ];
  return rows.filter((r): r is [string, string] => r[1] !== undefined && r[1] !== "");
}

function statisticsText(s: Statistics): string[] {
  const parts = [`${s.tracks} ${s.tracks === 1 ? "track" : "tracks"}`];
  if (s.tracks) {
    let length = formatLength(s.seconds);
    if (s.unknownLengths) length += ` (${s.unknownLengths} without a length)`;
    parts.push(length);
  }
  if (s.bpmLow !== undefined && s.bpmHigh !== undefined) {
    parts.push(s.bpmLow === s.bpmHigh ? `${bpmText(s.bpmLow)} BPM` : `${bpmText(s.bpmLow)}–${bpmText(s.bpmHigh)} BPM`);
  }
  if (s.emptySlots) parts.push(`${s.emptySlots} empty ${s.emptySlots === 1 ? "slot" : "slots"}`);
  return parts;
}

const CSS = `
:root { color-scheme: light dark; --line: #8884; --muted: #777; }
body { font: 15px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; margin: 2rem auto; max-width: 70rem; padding: 0 1rem; }
header { display: flex; gap: 1.25rem; align-items: flex-start; margin-bottom: 1rem; }
header img { width: 8rem; height: 8rem; object-fit: cover; border-radius: 6px; flex: none; }
h1 { margin: 0 0 0.5rem; font-size: 1.6rem; }
h2 { font-size: 1.1rem; margin: 1.5rem 0 0.5rem; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.15rem 1rem; margin: 0; }
dt { color: var(--muted); }
dd { margin: 0; }
.text { white-space: pre-wrap; margin: 0.5rem 0; }
.stats { color: var(--muted); }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 0.35rem 0.6rem; border-bottom: 1px solid var(--line); vertical-align: top; }
th { font-weight: 600; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.empty { color: var(--muted); font-style: italic; }
@media print { body { margin: 0; max-width: none; } }
`;

/**
 * One self-contained document: its style inside it, the artwork as the data
 * URL the set holds, and nothing it loads, so it opens offline and anywhere.
 * Every value is escaped. The columns are written in `COLUMNS`' order,
 * whichever order they were chosen in.
 */
export function htmlExport(set: SetcraftSet, options: HtmlOptions): string {
  const p = set.properties;
  const name = displayName(set);
  const columns = COLUMNS.filter((c) => options.columns.includes(c));
  const out: string[] = [];

  out.push("<!doctype html>", '<html lang="en">', "<head>", '<meta charset="utf-8">');
  out.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
  out.push(`<title>${escapeHtml(name)}</title>`, `<style>${CSS}</style>`, "</head>", "<body>");

  out.push("<header>");
  if (options.artwork && p.artwork && ARTWORK.test(p.artwork)) out.push(`<img src="${p.artwork}" alt="">`);
  out.push("<div>", `<h1>${escapeHtml(name)}</h1>`);
  if (options.properties) {
    const rows = propertyRows(p);
    if (rows.length) out.push(`<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${escapeHtml(v)}</dd>`).join("")}</dl>`);
  }
  out.push("</div>", "</header>");

  if (options.properties) {
    if (p.description) out.push(`<p class="text">${escapeHtml(p.description)}</p>`);
    if (p.intention) out.push("<h2>Intention</h2>", `<p class="text">${escapeHtml(p.intention)}</p>`);
  }
  if (options.statistics) out.push(`<p class="stats">${escapeHtml(statisticsText(statistics(set)).join(" · "))}</p>`);

  if (columns.length) {
    out.push("<table>", "<thead><tr>");
    out.push(columns.map((c) => `<th${NUMERIC.has(c) ? ' class="num"' : ""}>${COLUMN_LABEL[c]}</th>`).join(""));
    out.push("</tr></thead>", "<tbody>");
    exportLines(set, options.placeholders).forEach(({ slot, ref }, i) => {
      if (!ref) {
        const numbered = columns[0] === "position";
        const rest = numbered ? columns.length - 1 : columns.length;
        out.push(
          `<tr>${numbered ? `<td class="num">${i + 1}</td>` : ""}` +
            (rest ? `<td class="empty" colspan="${rest}">${escapeHtml(placeholder(slot))}</td>` : "") +
            "</tr>",
        );
        return;
      }
      out.push(
        `<tr>${columns.map((c) => `<td${NUMERIC.has(c) ? ' class="num"' : ""}>${escapeHtml(cell(c, ref, i + 1))}</td>`).join("")}</tr>`,
      );
    });
    out.push("</tbody>", "</table>");
  }

  if (options.notes && p.notes) out.push("<h2>Notes</h2>", `<p class="text">${escapeHtml(p.notes)}</p>`);
  out.push("</body>", "</html>");
  return `${out.join("\n")}\n`;
}

// --- the choices, kept with the set ---------------------------------------------------

export interface ExportSettings {
  text: TextOptions;
  /** Where each of a tab's picked folders is on this machine, by its name: "Songs" -> "F:\Songs". */
  folders: Record<string, string>;
  html: HtmlOptions;
}

export const DEFAULT_EXPORT: ExportSettings = {
  text: { order: "artist-track", numbered: false, placeholders: false },
  folders: {},
  html: { columns: DEFAULT_COLUMNS, properties: true, artwork: true, notes: false, statistics: true, placeholders: false },
};

const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/**
 * The set's export choices, under `settings.export`, so they are kept with the
 * set: through a reload, and in its file. Read defensively, since a file can
 * hold anything: what is not one of the choices falls back to the default.
 */
export function exportSettings(set: SetcraftSet): ExportSettings {
  const saved = record(set.settings.export);
  const text = record(saved.text);
  const html = record(saved.html);
  const folders = Object.fromEntries(Object.entries(record(saved.folders)).filter((e): e is [string, string] => typeof e[1] === "string"));
  const d = DEFAULT_EXPORT;
  return {
    text: {
      order: isTrackOrder(text.order) ? text.order : d.text.order,
      numbered: bool(text.numbered, d.text.numbered),
      placeholders: bool(text.placeholders, d.text.placeholders),
    },
    folders,
    html: {
      columns: Array.isArray(html.columns)
        ? COLUMNS.filter((c) => (html.columns as unknown[]).includes(c))
        : d.html.columns,
      properties: bool(html.properties, d.html.properties),
      artwork: bool(html.artwork, d.html.artwork),
      notes: bool(html.notes, d.html.notes),
      statistics: bool(html.statistics, d.html.statistics),
      placeholders: bool(html.placeholders, d.html.placeholders),
    },
  };
}

export function withExportSettings(set: SetcraftSet, choices: ExportSettings): SetcraftSet {
  return { ...set, settings: { ...set.settings, export: choices } };
}
