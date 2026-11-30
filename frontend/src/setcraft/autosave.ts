// The tab's autosave (D6): the session in setcraft's own format, kept in the
// tab's sessionStorage, so a reload or a crash keeps it and closing the tab
// ends it. Setcraft never uses localStorage, and what must outlive the tab is
// exported.
//
// sessionStorage holds about 5 MB per origin, and a set's artwork is a data
// URL, so a session can outgrow it. Then the save leaves the artwork out
// first, then the library, and says which, so the page can tell the user what
// a reload would lose. store.ts decides when to save: at most once a second,
// and once more as the page goes away.
import { FORMAT, FORMAT_VERSION, parse, serialize } from "./setcraftFile.ts";
import { emptySession, type SetcraftSet, type Session } from "./model.ts";

export const SESSION_KEY = "selecta.setcraft.session";

/** What the autosave needs of `sessionStorage`, so the tests can give it a small one. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type Omitted = "artwork" | "library";

export interface SaveResult {
  /** What the save left out to fit, in the order it was left out. */
  omitted: Omitted[];
  /** Nothing fitted, or the tab has no storage: a reload loses the session. */
  failed: boolean;
}

function withoutArtwork(sets: SetcraftSet[]): SetcraftSet[] {
  return sets.map((set) => {
    if (set.properties.artwork === undefined) return set;
    const { artwork: _artwork, ...properties } = set.properties;
    return { ...set, properties };
  });
}

/** Save the session, leaving out the artwork, then the library, until it fits. */
export function saveSession(storage: StorageLike, session: Session): SaveResult {
  const hasArtwork = session.sets.some((s) => s.properties.artwork !== undefined);
  const attempts: { omitted: Omitted[]; sets: SetcraftSet[]; library: Session["library"] }[] = [
    { omitted: [], sets: session.sets, library: session.library },
  ];
  if (hasArtwork) attempts.push({ omitted: ["artwork"], sets: withoutArtwork(session.sets), library: session.library });
  if (session.library) {
    attempts.push({ omitted: hasArtwork ? ["artwork", "library"] : ["library"], sets: withoutArtwork(session.sets), library: null });
  }
  for (const attempt of attempts) {
    // Compact, unlike an exported file: here every byte counts against the quota.
    const text = serialize(
      { format: FORMAT, version: FORMAT_VERSION, sets: attempt.sets, ...(attempt.library ? { library: attempt.library } : {}) },
      0,
    );
    try {
      storage.setItem(SESSION_KEY, text);
      return { omitted: attempt.omitted, failed: false };
    } catch {
      // QuotaExceededError, or storage the browser refuses: try with less.
    }
  }
  // An older save would come back on a reload as if it were this one.
  try {
    storage.removeItem(SESSION_KEY);
  } catch {
    // Nothing more to do: the result says the save failed.
  }
  return { omitted: [], failed: true };
}

export interface Restored {
  session: Session;
  /** Why a saved session could not be read: the tab then starts empty. */
  problem?: string;
}

/** The session the tab saved, or an empty one. */
export function restoreSession(storage: StorageLike | null): Restored {
  let text: string | null = null;
  try {
    text = storage?.getItem(SESSION_KEY) ?? null;
  } catch {
    text = null;
  }
  if (text === null) return { session: emptySession() };
  try {
    const file = parse(text, "This tab's saved session");
    return { session: { library: file.library ?? null, sets: file.sets } };
  } catch (err) {
    return { session: emptySession(), problem: err instanceof Error ? err.message : String(err) };
  }
}
