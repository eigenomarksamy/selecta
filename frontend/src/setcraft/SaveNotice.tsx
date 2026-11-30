// The tab's save, said where the user works: what it left out to fit in the
// tab's sessionStorage, or why it cannot save or could not restore, so a
// reload never loses something without the page having said it would.
import { useSaveState } from "./store.ts";

/** What this tab's save left out, or why it cannot save, so the user knows what a reload would lose. */
export function SaveNotice() {
  const state = useSaveState();
  const lines: string[] = [];
  if (state.restoreProblem) lines.push(`${state.restoreProblem} This tab started with no sets.`);
  if (state.failed) {
    lines.push("This tab cannot save your sets, so a reload would lose them. Export them to keep them.");
  } else if (state.omitted.length) {
    const what = state.omitted.join(" and the ");
    const reload = state.omitted.includes("library")
      ? "A reload would keep the sets but lose the artwork and the library, which you would load again."
      : "A reload would keep the sets but lose their artwork.";
    lines.push(`With the ${what}, your session is larger than this tab can keep, so its save leaves the ${what} out. ${reload} Export the sets to keep everything.`);
  }
  if (!lines.length) return null;
  return (
    <div className="warn-box save-notice" role="status">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}
