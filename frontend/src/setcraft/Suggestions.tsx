// Suggestions on a set's page (SET14): for a place in the order, the tracks
// that fit the tracks around it, ranked by suggestions.ts under the set's own
// checks, each saying why, and placed in one click.
//
// The place is the end of the order or a position typed here, an empty slot
// (its row's *suggest*), or a track of a transition that does not mix, for
// alternatives to it (the warning's buttons). The set's page holds the place,
// so those buttons can choose it; this section holds where the tracks come
// from and how many are shown.
//
// Suggestions advise, as warnings do: nothing is placed until the user
// chooses a track, and every button is a button, so it all works by keyboard
// alone.
import { useEffect, useMemo, useState } from "react";
import { plural } from "../format";
import { Flags } from "./LibraryPage.tsx";
import { trackFlags } from "./library.ts";
import type { Library, SetcraftSet, TrackRef } from "./model.ts";
import { Flag } from "./SetExport.tsx";
import { chosenRef } from "./sequence.ts";
import { building } from "./slots.ts";
import { IN_SET_WORDS, offer, place, suggest, validTarget, type Neighbour, type Source, type Suggestion, type Target } from "./suggestions.ts";
import { checkSettings } from "./transitions.ts";

type Change = (edit: (set: SetcraftSet) => SetcraftSet) => void;

/** How many suggestions show at first, and how many more each click adds. */
const PAGE = 20;

const name = (ref: TrackRef) => ref.copy.title ?? ref.copy.artist ?? ref.libraryId;

/** The end of the order: where suggestions start. */
export const AT_END = (set: SetcraftSet): Target => ({ at: "gap", position: set.slots.length });

export function Suggestions({
  set,
  library,
  target,
  onTarget,
  change,
}: {
  set: SetcraftSet;
  library: Library | null;
  /** The place, or null while the section is closed. */
  target: Target | null;
  onTarget: (target: Target | null) => void;
  change: Change;
}) {
  const [poolOnly, setPoolOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const source: Source = poolOnly || !library ? "pool" : "library";
  // A place the set no longer has, after an edit elsewhere, falls back to the end.
  const place_ = target && (validTarget(set, target) ? target : AT_END(set));
  const settings = useMemo(() => checkSettings(set), [set]);
  // The place by value, so a new object for the same place neither recomputes nor resets the page.
  const placeKey = place_ && JSON.stringify(place_);
  const result = useMemo(
    () => (place_ ? suggest(set, place_, settings, source, library?.tracks) : null),
    [set, settings, source, library, placeKey],
  );
  useEffect(() => setShown(PAGE), [placeKey, source]);

  if (!place_ || !result) {
    return (
      <section className="set-suggestions" id="set-suggestions">
        <h2>Suggestions</h2>
        <p className="help">
          The tracks that fit a place in the order by key and BPM, under this set's checks, closest first.
        </p>
        <button onClick={() => onTarget(AT_END(set))} disabled={!library && set.pool.length === 0}>
          Suggest tracks…
        </button>
        {!library && set.pool.length === 0 && <span className="muted small"> Load a library, or put tracks in the pool, first.</span>}
      </section>
    );
  }

  const put = (s: Suggestion) => {
    change((x) => place(x, place_, s));
    // Into a gap, the next suggestions are for the place after the track just added, so a set is built one track at a time.
    onTarget(place_.at === "gap" ? { at: "gap", position: place_.position + 1 } : AT_END(set));
  };
  const action = place_.at === "gap" ? "add here" : place_.at === "slot" ? "put in the slot" : "swap in";
  // Built by slots, a slot's suggestion can also join its candidates unchosen (SET7).
  const canOffer = place_.at !== "gap" && building(set) === "slots";
  const candidate = (s: Suggestion) => change((x) => offer(x, place_, s));
  const list = result.ranked.slice(0, shown);

  return (
    <section className="set-suggestions" id="set-suggestions">
      <h2 tabIndex={-1}>
        Suggestions <span className="muted small">{plural(result.ranked.length, "track")} fit</span>
      </h2>
      <p className="help">
        The tracks that fit the tracks around the place by key and BPM, under this set's checks: the closest key move
        first, then the closest BPM. Key and BPM are the only grounds.
      </p>
      <div className="toolbar suggest-controls">
        <PlacePicker set={set} target={place_} onTarget={onTarget} />
        <Flag
          id={`suggest-pool-${set.id}`}
          label={library ? "From the pool only" : "From the pool (no library loaded)"}
          checked={source === "pool"}
          disabled={!library}
          onChange={setPoolOnly}
        />
        <button className="ghost small" aria-label="Close the suggestions" title="Close" onClick={() => onTarget(null)}>
          ✕
        </button>
      </div>
      <Around before={result.before} after={result.after} />
      {!result.before && !result.after ? (
        <p className="muted">Nothing is placed around it to fit, so there is nothing to suggest yet.</p>
      ) : result.ranked.length === 0 ? (
        <p className="muted">
          No {source === "pool" ? "track in the pool" : "track in the library"} fits. The checks under the set's
          warnings say which key moves and BPM ratios count.
        </p>
      ) : (
        <div className="table-scroll">
          <table className="table suggest-table">
            <thead>
              <tr>
                <th className="num">#</th>
                <th>Track</th>
                <th>Key</th>
                <th className="num">BPM</th>
                {result.before && <th>From #{result.before.position + 1}</th>}
                {result.after && <th>Into #{result.after.position + 1}</th>}
                <th>Flags</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {list.map((s, i) => (
                <tr key={`${s.poolIndex ?? ""}:${s.ref.libraryId}`}>
                  <td className="num">{i + 1}</td>
                  <td>
                    <span className="track-title as-is">{s.ref.copy.title}</span>
                    <span className="track-artist muted small as-is">{s.ref.copy.artist}</span>
                  </td>
                  <td className="as-is nowrap">{s.ref.copy.key}</td>
                  <td className="num nowrap">
                    {s.ref.copy.bpm?.toFixed(2)}
                    {s.ref.playingBpm !== undefined && <span className="muted small"> · {s.ref.playingBpm}</span>}
                  </td>
                  {result.before && <td className="nowrap mix-cell">{s.from}</td>}
                  {result.after && <td className="nowrap mix-cell">{s.into}</td>}
                  <td>
                    {s.inSet && <span className="badge in-set">{IN_SET_WORDS[s.inSet]}</span>}
                    <Flags reasons={trackFlags(s.ref.copy)} />
                  </td>
                  <td className="nowrap">
                    <button className="small" aria-label={`${action}: ${name(s.ref)}`} onClick={() => put(s)}>
                      {action}
                    </button>
                    {canOffer && (
                      <button
                        className="ghost small"
                        aria-label={`Add ${name(s.ref)} to the slot's candidates`}
                        title="Add to the slot's candidates, unchosen"
                        onClick={() => candidate(s)}
                      >
                        + candidate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="toolbar suggest-status">
        {result.ranked.length > shown && (
          <button className="ghost small" onClick={() => setShown((n) => n + PAGE)}>
            Show {Math.min(PAGE, result.ranked.length - shown)} more of {result.ranked.length - shown}
          </button>
        )}
        {result.unjudged > 0 && (
          <span className="muted small">
            {plural(result.unjudged, "track")} left out, without the key or BPM a check needs.
          </span>
        )}
      </div>
    </section>
  );
}

/** The tracks around the place, and the checks one of them cannot take part in. */
function Around({ before, after }: { before?: Neighbour; after?: Neighbour }) {
  const one = (n: Neighbour, side: string) => (
    <span>
      {side} #{n.position + 1} <span className="as-is">{name(n.ref)}</span>
      {n.lacks.length > 0 && <span className="muted small"> ({n.lacks.join(", ")}: not checked on that side)</span>}
    </span>
  );
  if (!before && !after) return null;
  return (
    <p className="suggest-around">
      Fits {before && one(before, "after")}
      {before && after && " and "}
      {after && one(after, "before")}
    </p>
  );
}

/** Where suggestions are for: the end, a position typed, or the slot or track chosen from elsewhere. */
function PlacePicker({ set, target, onTarget }: { set: SetcraftSet; target: Target; onTarget: (target: Target) => void }) {
  const count = set.slots.length;
  const atEnd = target.at === "gap" && target.position === count;
  const [typed, setTyped] = useState("");
  useEffect(() => setTyped(target.at === "gap" && !atEnd ? String(target.position + 1) : ""), [target, atEnd]);
  const id = `suggest-place-${set.id}`;
  const kind = target.at !== "gap" ? target.at : atEnd ? "end" : "position";
  return (
    <span className="suggest-place">
      <label htmlFor={id}>for</label>{" "}
      <select
        id={id}
        value={kind}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "end") onTarget(AT_END(set));
          else if (v === "position") onTarget({ at: "gap", position: Math.max(0, count - 1) });
        }}
      >
        <option value="end">the end of the order</option>
        <option value="position">a position in the order</option>
        {target.at === "slot" && <option value="slot">slot #{target.index + 1}, nothing chosen</option>}
        {target.at === "replace" && (
          <option value="replace">
            alternatives to #{target.index + 1} {name(chosenRef(set.slots[target.index])!)}
          </option>
        )}
      </select>
      {kind === "position" && (
        <>
          {" "}
          <input
            className="position-input"
            type="number"
            min={1}
            max={count + 1}
            aria-label="Position in the order, then Enter"
            title="The position the track would take, then Enter"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              const n = Number(typed);
              if (Number.isInteger(n) && n >= 1) onTarget({ at: "gap", position: Math.min(n, count + 1) - 1 });
            }}
          />
        </>
      )}
    </span>
  );
}
