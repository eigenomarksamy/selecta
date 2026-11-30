// Setcraft's own format: `<name>.setcraft.json`, one file holding one set or
// several, and the same shape the tab's autosave keeps in sessionStorage.
//
// A set is written exactly as the model holds it (model.ts is plain data for
// this reason), so every field a set has, today's and any a later ticket adds,
// is kept without this module naming it. A later ticket adds a field as an
// optional one and the format stays at version 1. Only a change that cannot be
// optional bumps `FORMAT_VERSION`, with an entry in `UPGRADES` that turns the
// old shape into the new, so an older file still imports. A newer file is
// refused rather than half read.
//
// What a file holds is what a set holds: each track's library id and its copy,
// never the library. The autosave adds the session's library, so a reload
// keeps it too. Export, import and export again is byte-identical: nothing is
// stamped with the time of export, and a set keeps its id and key order.
import { lookup, matchRefs, type RelinkCounts, type Unmatched } from "./library.ts";
import { displayName, type Library, type SetcraftSet, type Session } from "./model.ts";

export const FORMAT = "setcraft";
export const FORMAT_VERSION = 1;

export interface SetcraftFile {
  format: typeof FORMAT;
  version: number;
  sets: SetcraftSet[];
  /** The autosave's alone: a file exported for keeping holds no library. */
  library?: Library;
}

/** An older version's file, as parsed, into the next version's. Keyed by the version it upgrades from. */
export type Upgrade = (file: Record<string, unknown>) => Record<string, unknown>;

/** Version 1 is the first, so nothing upgrades yet. Version n's upgrade is `UPGRADES[n]`, to n + 1. */
export const UPGRADES: Record<number, Upgrade> = {};

/** A file's text: two-space JSON and a final newline, so it diffs and reads well; `indent` 0 for the compact autosave. */
export function serialize(file: SetcraftFile, indent = 2): string {
  return indent ? `${JSON.stringify(file, null, indent)}\n` : JSON.stringify(file);
}

/** The file one set or several are exported as. */
export function exportSets(sets: SetcraftSet[]): string {
  return serialize({ format: FORMAT, version: FORMAT_VERSION, sets });
}

/** `<name>.setcraft.json` for one set, `<n> sets.setcraft.json` for several, with what a file name cannot hold replaced. */
export function exportName(sets: SetcraftSet[]): string {
  return `${fileStem(sets.length === 1 ? displayName(sets[0]) : `${sets.length} sets`)}.setcraft.json`;
}

/** A name as a file name on any system: no character Windows refuses, no leading or trailing dot or space. */
export function fileStem(name: string): string {
  const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/^[\s.]+|[\s.]+$/g, "").slice(0, 120);
  return safe || "set";
}

/** Why a file cannot be read, said so the user knows what to do about it. */
export class FileError extends Error {}

/**
 * A file's text as the current version, or a `FileError`. An older version is
 * upgraded step by step; a newer one is refused, since this page cannot know
 * what its new fields mean.
 */
export function parse(
  text: string,
  name = "the file",
  upgrades: Record<number, Upgrade> = UPGRADES,
  current: number = FORMAT_VERSION,
): SetcraftFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new FileError(`${name} is not JSON, so it is not a setcraft file.`);
  }
  if (!isObject(data) || data.format !== FORMAT) {
    throw new FileError(`${name} is not a setcraft file: it does not say "format": "${FORMAT}".`);
  }
  let version = data.version;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    throw new FileError(`${name} has no version this page knows.`);
  }
  if (version > current) {
    throw new FileError(
      `${name} is setcraft's format version ${version}, from a newer selecta. This page reads version ${current} and older; open it in the newer selecta, or update this one.`,
    );
  }
  let file: Record<string, unknown> = data;
  while (version < current) {
    const upgrade = upgrades[version];
    if (!upgrade) throw new FileError(`${name} is version ${version}, which this page cannot upgrade.`);
    file = { ...upgrade(file), version: version + 1 };
    version++;
  }
  if (!Array.isArray(file.sets)) throw new FileError(`${name} holds no list of sets.`);
  const sets = file.sets.map((s, i) => readSet(s, `${name}'s set ${i + 1}`));
  const result: SetcraftFile = { format: FORMAT, version: current, sets };
  if (isObject(file.library) && Array.isArray(file.library.tracks)) result.library = file.library as unknown as Library;
  return result;
}

/** A set as the file holds it, its fields kept in their order, and a missing list or object filled in at the end. */
function readSet(value: unknown, where: string): SetcraftSet {
  if (!isObject(value) || typeof value.id !== "string" || typeof value.createdAt !== "string") {
    throw new FileError(`${where} has no id or creation time, so it is not a set.`);
  }
  const set: Record<string, unknown> = { ...value };
  if (!isObject(set.properties)) set.properties = {};
  for (const key of ["pool", "slots", "phases", "versions", "dismissedWarnings"]) {
    if (!Array.isArray(set[key])) set[key] = [];
  }
  if (!isObject(set.settings)) set.settings = {};
  return set as unknown as SetcraftSet;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface Imported extends RelinkCounts {
  session: Session;
  sets: SetcraftSet[];
  /** Sets whose id was already in the session, given a new one. */
  renamedIds: number;
  unmatched: Unmatched[];
}

/**
 * A file's sets added to the session. Each track is matched against the
 * session's library by id, then by path, then by artist, title and length; one
 * that matches nothing, or more than one track, is listed and kept, shown from
 * its copy and flagged, for SET13 to resolve. A set whose id the session
 * already has gets a new one, so importing a file twice gives two copies.
 */
export function importSets(session: Session, file: SetcraftFile, newId: () => string = () => crypto.randomUUID()): Imported {
  const taken = new Set(session.sets.map((s) => s.id));
  let renamedIds = 0;
  const fresh = file.sets.map((set) => {
    if (!taken.has(set.id)) {
      taken.add(set.id);
      return set;
    }
    renamedIds++;
    const id = newId();
    taken.add(id);
    return { ...set, id };
  });
  const matched = matchRefs(fresh, lookup(session.library), { byMeta: true, hasLibrary: session.library !== null });
  return {
    session: { ...session, sets: [...session.sets, ...matched.sets] },
    sets: matched.sets,
    renamedIds,
    byId: matched.byId,
    byPath: matched.byPath,
    byMeta: matched.byMeta,
    missing: matched.missing,
    unmatched: matched.unmatched,
  };
}
