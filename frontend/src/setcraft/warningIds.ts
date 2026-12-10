// What names a warning (SET9), so a set can keep that it was dismissed or
// acknowledged.
//
// A warning is named by what it is about and the tracks it is about, never
// their positions: moving a pair elsewhere in the order keeps its warning's
// state, and when the pair changes, the warning is new. The id is a JSON
// array, `[kind, detail, ...libraryIds]`, so the tracks can be found in it
// again: when a library or an import relinks a track under another id
// (library.ts's `matchRefs`), the set's kept ids follow it.
//
// It is apart from warnings.ts because library.ts needs it, and warnings.ts
// needs library.ts.

/** `detail` is what tells two warnings of one kind on one track apart, such as a flag's reason; "" when nothing does. */
export function warningId(kind: string, detail: string, trackIds: string[]): string {
  return JSON.stringify([kind, detail, ...trackIds]);
}

/** An id with each track id `rename` has moved under its new one. An id that is not one of these is kept as it is. */
export function renameTracksIn(id: string, rename: Map<string, string>): string {
  let parts: unknown;
  try {
    parts = JSON.parse(id);
  } catch {
    return id;
  }
  if (!Array.isArray(parts) || parts.length < 2 || !parts.every((p) => typeof p === "string")) return id;
  const [kind, detail, ...tracks] = parts as string[];
  return warningId(kind, detail, tracks.map((t) => rename.get(t) ?? t));
}

/** A list of kept ids with the tracks renamed, or the same list when no track in it moved. */
export function renameTracksInAll(ids: string[], rename: Map<string, string>): string[] {
  if (!rename.size) return ids;
  const out = ids.map((id) => renameTracksIn(id, rename));
  return out.every((id, i) => id === ids[i]) ? ids : out;
}
