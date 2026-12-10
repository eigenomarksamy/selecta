// Setcraft's model: a session, its sets and their properties, as plain data.
//
// Plain data on purpose. A session is written to a file and to the tab's
// sessionStorage exactly as it is held (SET5), so nothing here is a class,
// a Map, a Date or a function, and every operation is a pure function that
// returns a new session, which is also what React's state wants.
//
// What a set holds is decided here once, for the whole lane: its pool, its
// slots with their candidates, its phases, its versions, its dismissed
// warnings and its settings. SET1 builds only the properties; the tickets that
// fill the rest (SET6, SET7, SET9, SET11, SET15) add fields to those shapes as
// optional ones, so a file written now still reads then.
//
// Imports name their `.ts` extension: `node --test` runs these modules as they
// are, with the types stripped, and Node resolves no extension itself.

/** The media of play the page offers. Anything else the user types is kept as written. */
export const MEDIA = ["club", "event", "radio show", "stream"] as const;

export const RECORDING_STATUSES = ["not planned", "planned", "recorded"] as const;
export type RecordingStatus = (typeof RECORDING_STATUSES)[number];

/** What a set keeps of a track from when it was added, so it reads the same against another library. */
export interface TrackCopy {
  artist?: string;
  title?: string;
  bpm?: number;
  key?: string;
  seconds?: number;
  path?: string;
  /**
   * The library a BPM or key the source lacked was filled from (SET18,
   * fill.ts), by its name. Absent for a value the source read itself.
   */
  bpmFrom?: string;
  keyFrom?: string;
}

export interface LibraryTrack extends TrackCopy {
  /** The library's own id for the track: Rekordbox's `TrackID`, or a path. */
  id: string;
}

/** What a library was read from: the page's XML reader, or the source `selecta library` names. */
export const LIBRARY_KINDS = ["xml", "master.db", "export.pdb", "folder"] as const;
export type LibraryKind = (typeof LIBRARY_KINDS)[number];

export interface Library {
  name: string;
  tracks: LibraryTrack[];
  /** Absent for a library loaded before SET18, or a report that does not say. */
  kind?: LibraryKind;
}

/**
 * A track in a set: the library's id, and the copy, whose values never
 * change. The user's own values for it in this set sit beside them (SET6),
 * each optional and absent when cleared.
 */
export interface TrackRef {
  libraryId: string;
  copy: TrackCopy;
  note?: string;
  /** The BPM it is played at, where that differs from its own. */
  playingBpm?: number;
  /** How long it is played for, in seconds. */
  playingSeconds?: number;
}

export interface Slot {
  id: string;
  candidates: TrackRef[];
  /** The chosen candidate's `libraryId`, if one is chosen. */
  chosen?: string;
  note?: string;
}

/** A named range of slots, which moves with its end slots (SET11). */
export interface Phase {
  id: string;
  name: string;
  firstSlot: string;
  lastSlot: string;
}

/** A snapshot of a set (SET15). */
export interface Version {
  id: string;
  label: string;
  takenAt: string;
  kind: "planned" | "played";
}

/** Every property is optional. A cleared one is absent, never an empty string. */
export interface SetProperties {
  name?: string;
  targetSeconds?: number;
  styles?: string[];
  genres?: string[];
  /** One of `MEDIA`, or the user's own text. */
  medium?: string;
  /** The picked image as a data URL. Shown through a canvas (`artwork.ts`), never as a URL. */
  artwork?: string;
  /** As `<input type="datetime-local">` gives it: a wall-clock time, with no zone. */
  performedAt?: string;
  recordingStatus?: RecordingStatus;
  /** As `<input type="date">` gives it. */
  recordedOn?: string;
  description?: string;
  intention?: string;
  notes?: string;
}

export interface SetcraftSet {
  id: string;
  /** ISO 8601, in UTC. The name a set shows when it has none. */
  createdAt: string;
  properties: SetProperties;
  pool: TrackRef[];
  slots: Slot[];
  phases: Phase[];
  versions: Version[];
  /** Warnings left out of the set's list, by their id (SET9, warningIds.ts). */
  dismissedWarnings: string[];
  /** Warnings kept in the list as seen (SET9). Absent when there are none. */
  acknowledgedWarnings?: string[];
  settings: Record<string, unknown>;
}

export interface Session {
  library: Library | null;
  sets: SetcraftSet[];
}

/** Where new ids and the time come from, so the tests can fix both. */
export interface Env {
  id: () => string;
  now: () => Date;
}

export const defaultEnv: Env = {
  id: () => crypto.randomUUID(),
  now: () => new Date(),
};

export function emptySession(): Session {
  return { library: null, sets: [] };
}

export function newSet(env: Env = defaultEnv): SetcraftSet {
  return {
    id: env.id(),
    createdAt: env.now().toISOString(),
    properties: {},
    pool: [],
    slots: [],
    phases: [],
    versions: [],
    dismissedWarnings: [],
    settings: {},
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "Set of 29 Nov 2026, 03:41", in the viewer's time zone. Built by hand rather
 * than with `Intl`, so the tests and every browser give the same text.
 */
export function createdName(createdAt: string): string {
  const d = new Date(createdAt);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `Set of ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The set's name, or the time it was created when it has none. */
export function displayName(set: SetcraftSet): string {
  return set.properties.name ?? createdName(set.createdAt);
}

/** Whether a value counts as no value: what clearing a field leaves. */
function isCleared(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  if (typeof value === "number") return !Number.isFinite(value);
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/** Set one property, or remove it when the value is cleared. */
export function setProperty<K extends keyof SetProperties>(
  set: SetcraftSet,
  key: K,
  value: SetProperties[K] | undefined,
): SetcraftSet {
  const properties = { ...set.properties };
  if (isCleared(value)) delete properties[key];
  else properties[key] = value;
  return { ...set, properties };
}

/** Add one entry to a list property (styles, genres), unless it is blank or already there. */
export function addEntry(set: SetcraftSet, key: "styles" | "genres", entry: string): SetcraftSet {
  const text = entry.trim();
  const current = set.properties[key] ?? [];
  if (!text || current.includes(text)) return set;
  return setProperty(set, key, [...current, text]);
}

export function removeEntry(set: SetcraftSet, key: "styles" | "genres", index: number): SetcraftSet {
  const current = set.properties[key] ?? [];
  return setProperty(set, key, current.filter((_, i) => i !== index));
}

export function findSet(session: Session, id: string): SetcraftSet | undefined {
  return session.sets.find((s) => s.id === id);
}

export function addSet(session: Session, set: SetcraftSet): Session {
  return { ...session, sets: [...session.sets, set] };
}

/** Replace one set by applying `change` to it. Unknown ids leave the session as it was. */
export function updateSet(session: Session, id: string, change: (set: SetcraftSet) => SetcraftSet): Session {
  if (!findSet(session, id)) return session;
  return { ...session, sets: session.sets.map((s) => (s.id === id ? change(s) : s)) };
}

/**
 * A copy of a set, placed after it: everything it holds, deep-copied so that
 * editing one never changes the other, under a new id, a new creation time and
 * the source's name with " (copy)" after it.
 */
export function duplicateSet(session: Session, id: string, env: Env = defaultEnv): { session: Session; copy?: SetcraftSet } {
  const index = session.sets.findIndex((s) => s.id === id);
  if (index < 0) return { session };
  const source = session.sets[index];
  const copy: SetcraftSet = {
    ...structuredClone(source),
    id: env.id(),
    createdAt: env.now().toISOString(),
  };
  copy.properties.name = `${displayName(source)} (copy)`;
  const sets = [...session.sets];
  sets.splice(index + 1, 0, copy);
  return { session: { ...session, sets }, copy };
}

export function deleteSet(session: Session, id: string): Session {
  return { ...session, sets: session.sets.filter((s) => s.id !== id) };
}
