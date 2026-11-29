// The one setcraft session in this tab, held outside React so it outlives the
// route: leaving `#/sets` for a report and coming back finds the sets as they
// were. It lasts as long as the tab's page does. SET5 saves it to the tab's
// sessionStorage after each change, so that a reload keeps it too (D6).
import { useSyncExternalStore } from "react";
import { emptySession, type Session } from "./model.ts";

let session: Session = emptySession();
const listeners = new Set<() => void>();

export function getSession(): Session {
  return session;
}

/** Apply a change, as one of `model.ts`'s operations, and tell every view. */
export function updateSession(change: (current: Session) => Session): void {
  const next = change(session);
  if (next === session) return;
  session = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession);
}
