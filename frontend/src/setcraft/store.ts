// The one setcraft session in this tab, held outside React so it outlives the
// route: leaving `#/sets` for a report and coming back finds the sets as they
// were. It is saved to the tab's sessionStorage (autosave.ts), at most once a
// second and once more as the page goes away, and restored when the page
// loads, so a reload or a crash keeps it and closing the tab ends it (D6).
import { useSyncExternalStore } from "react";
import { restoreSession, saveSession, type SaveResult, type StorageLike } from "./autosave.ts";
import type { Session } from "./model.ts";

/** At most one save a second: a session with a library is a megabyte or more of JSON. */
const SAVE_EVERY_MS = 1000;

/** The tab's sessionStorage, or null where the browser refuses it (some private windows, blocked storage). */
function tabStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

const storage = tabStorage();
const restored = restoreSession(storage);
let session: Session = restored.session;

export interface SaveState extends SaveResult {
  /** Why the saved session could not be read when the page loaded. */
  restoreProblem?: string;
}

let saveState: SaveState = {
  omitted: [],
  failed: storage === null,
  ...(restored.problem ? { restoreProblem: restored.problem } : {}),
};
const listeners = new Set<() => void>();
let timer: number | undefined;
let lastSave = 0;

function notify() {
  for (const listener of listeners) listener();
}

function save() {
  timer = undefined;
  lastSave = Date.now();
  if (!storage) return;
  const result = saveSession(storage, session);
  const same =
    result.failed === saveState.failed && result.omitted.join() === saveState.omitted.join();
  if (!same) {
    saveState = { ...saveState, ...result };
    notify();
  }
}

/** A save at the end of this second's window, unless one is already waiting: it will save what the session is by then. */
function scheduleSave() {
  if (timer !== undefined || !storage) return;
  timer = window.setTimeout(save, Math.max(0, lastSave + SAVE_EVERY_MS - Date.now()));
}

if (storage) {
  // A reload right after an edit comes before the timer: save what is waiting.
  window.addEventListener("pagehide", () => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
      save();
    }
  });
}

export function getSession(): Session {
  return session;
}

/** Apply a change, as one of `model.ts`'s operations, tell every view, and save it soon. */
export function updateSession(change: (current: Session) => Session): void {
  const next = change(session);
  if (next === session) return;
  session = next;
  notify();
  scheduleSave();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession);
}

function getSaveState(): SaveState {
  return saveState;
}

/** What the tab's save left out, or why it could not save or restore. */
export function useSaveState(): SaveState {
  return useSyncExternalStore(subscribe, getSaveState);
}
