// A set's warnings on its page (SET9): the one list, worked out from the set by
// warnings.ts, and the checks that make it, kept with the set
// (`settings.checks`, transitions.ts) so they survive a reload and travel in
// its file.
//
// Warnings advise and never stop an edit (the lane's rule). Each is
// acknowledged, kept in the list as seen, or dismissed, left out of it, and
// either can be undone. Every button is a button, so the list works by
// keyboard alone.
import { useEffect, useState } from "react";
import { plural } from "../format";
import type { SetcraftSet, TrackRef } from "./model.ts";
import type { Target } from "./suggestions.ts";
import { Flag } from "./SetExport.tsx";
import {
  CHECK_NAMES,
  CHECKS,
  checkSettings,
  CONVENTIONAL_MOVES,
  DEFAULT_CHECKS,
  KEY_MOVE_NAMES,
  KEY_MOVES,
  RATIOS,
  withCheckSettings,
  type CheckSettings,
} from "./transitions.ts";
import { setWarningState, type Warning, type WarningState } from "./warnings.ts";

type Change = (edit: (set: SetcraftSet) => SetcraftSet) => void;

const name = (ref: TrackRef) => ref.copy.title ?? ref.copy.artist ?? ref.libraryId;

export function Warnings({
  set,
  warnings,
  change,
  onSuggest,
}: {
  set: SetcraftSet;
  warnings: Warning[];
  change: Change;
  /** Show SET14's suggestions: here, alternatives to either track of a transition that does not mix. */
  onSuggest?: (target: Target) => void;
}) {
  const [showDismissed, setShowDismissed] = useState(false);
  const dismissed = warnings.filter((w) => w.state === "dismissed").length;
  const fresh = warnings.filter((w) => w.state === "new").length;
  const listed = showDismissed ? warnings : warnings.filter((w) => w.state !== "dismissed");
  const mark = (w: Warning, state: WarningState) => change((s) => setWarningState(s, w.id, state));

  return (
    <section className="set-warnings">
      <h2>
        Warnings{" "}
        <span className="muted small">
          {fresh ? plural(fresh, "new one") : "none new"}
          {dismissed ? `, ${dismissed} dismissed` : ""}
        </span>
      </h2>
      <p className="help">
        Checked on every change: the keys and BPMs of each pair of neighbouring tracks, what a track lacks, a track played
        twice, and a track the library lacks. They advise and stop nothing. Mark one as seen, or dismiss it: the set keeps
        that for those tracks, so a warning on another pair is new.
      </p>
      {listed.length === 0 ? (
        <p className="muted">{warnings.length ? "Every warning is dismissed." : "Nothing to warn about in the order."}</p>
      ) : (
        <ol className="warning-list">
          {listed.map((w) => (
            <li key={w.id} className={`warning-row ${w.state}`}>
              <span className={`badge ${w.kind === "flag" ? "issue-warn" : "issue-bad"}`}>{w.state === "new" ? "new" : w.state === "acknowledged" ? "seen" : "dismissed"}</span>
              <span className="warning-about">
                <About warning={w} />
              </span>
              <span className="warning-text">{w.text}</span>
              <span className="warning-actions">
                {onSuggest && (w.kind === "key" || w.kind === "bpm") && w.positions.length === 2 && (
                  <>
                    {w.positions.map((p) => (
                      <button
                        key={p}
                        className="ghost small"
                        aria-label={`Suggest alternatives to #${p + 1}`}
                        title={`The tracks that could take #${p + 1}'s place, by key and BPM`}
                        onClick={() => onSuggest({ at: "replace", index: p })}
                      >
                        instead of #{p + 1}
                      </button>
                    ))}
                  </>
                )}
                {w.state === "new" && (
                  <button className="ghost small" onClick={() => mark(w, "acknowledged")}>
                    seen
                  </button>
                )}
                {w.state !== "dismissed" && (
                  <button className="ghost small" onClick={() => mark(w, "dismissed")}>
                    dismiss
                  </button>
                )}
                {w.state !== "new" && (
                  <button className="ghost small" onClick={() => mark(w, "new")}>
                    {w.state === "dismissed" ? "restore" : "not seen"}
                  </button>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}
      {dismissed > 0 && (
        <Flag id={`warnings-dismissed-${set.id}`} label={`Show ${plural(dismissed, "dismissed warning")}`} checked={showDismissed} onChange={setShowDismissed} />
      )}
      <Checks set={set} change={change} />
    </section>
  );
}

/** "#2 Title → #3 Title" for a transition, "#1, #4 Title" for a track. */
function About({ warning: w }: { warning: Warning }) {
  if ((w.kind === "key" || w.kind === "bpm") && w.positions.length === 2) {
    const [from, to] = w.positions;
    const [a, b = a] = w.tracks;
    return (
      <>
        #{from + 1} <span className="as-is">{name(a)}</span> → #{to + 1} <span className="as-is">{name(b)}</span>
      </>
    );
  }
  return (
    <>
      {w.positions.map((p) => `#${p + 1}`).join(", ")} <span className="as-is">{name(w.tracks[0])}</span>
    </>
  );
}

function Checks({ set, change }: { set: SetcraftSet; change: Change }) {
  const s = checkSettings(set);
  const save = (next: CheckSettings) => change((x) => withCheckSettings(x, next));
  const id = (part: string) => `checks-${set.id}-${part}`;
  return (
    <details className="checks">
      <summary>Checks</summary>
      <div className="checks-body">
        <fieldset className="export-fieldset">
          <legend>Warn about</legend>
          {CHECKS.map((c) => (
            <Flag key={c} id={id(c)} label={CHECK_NAMES[c]} checked={s.enabled[c]} onChange={(on) => save({ ...s, enabled: { ...s.enabled, [c]: on } })} />
          ))}
        </fieldset>
        <fieldset className="export-fieldset" disabled={!s.enabled.key}>
          <legend>Keys: the moves that mix</legend>
          <div className="check-group">
            {KEY_MOVES.filter((m) => CONVENTIONAL_MOVES.includes(m)).map((m) => (
              <Flag key={m} id={id(m)} label={KEY_MOVE_NAMES[m]} checked={s.moves[m]} onChange={(on) => save({ ...s, moves: { ...s.moves, [m]: on } })} />
            ))}
          </div>
          <p className="help">Four more, off until you switch them on. They suggest and pass more pairs, each for an effect:</p>
          <div className="check-group">
            {KEY_MOVES.filter((m) => !CONVENTIONAL_MOVES.includes(m)).map((m) => (
              <Flag key={m} id={id(m)} label={KEY_MOVE_NAMES[m]} checked={s.moves[m]} onChange={(on) => save({ ...s, moves: { ...s.moves, [m]: on } })} />
            ))}
          </div>
          <Flag
            id={id("key-lock")}
            label="Key lock: a playing BPM keeps the key"
            checked={s.keyLock}
            onChange={(keyLock) => save({ ...s, keyLock })}
          />
          <p className="help">
            With key lock off, a track played at another BPM is pitched: its key moves by a semitone for about every 6% of
            tempo before the check.
          </p>
        </fieldset>
        <fieldset className="export-fieldset" disabled={!s.enabled.bpm}>
          <legend>BPMs: within a threshold, at a ratio</legend>
          <Threshold value={s.bpmPercent} id={id("percent")} onChange={(bpmPercent) => save({ ...s, bpmPercent })} />
          {RATIOS.map((r) => (
            <Flag key={r} id={id(`ratio-${r}`)} label={r} checked={s.ratios[r]} onChange={(on) => save({ ...s, ratios: { ...s.ratios, [r]: on } })} />
          ))}
          <p className="help">Outgoing to incoming: 1:2 is a track at twice the BPM of the one before it.</p>
        </fieldset>
        <div className="toolbar">
          <button className="ghost small" onClick={() => save(structuredClone(DEFAULT_CHECKS))}>
            Back to the defaults
          </button>
        </div>
      </div>
    </details>
  );
}

/** The BPM threshold in percent, read when the field is left or Enter is pressed. */
function Threshold({ value, id, onChange }: { value: number; id: string; onChange: (value: number) => void }) {
  const [typed, setTyped] = useState(String(value));
  const [bad, setBad] = useState(false);
  useEffect(() => setTyped(String(value)), [value]);
  const commit = () => {
    const n = Number(typed.replace(",", "."));
    const ok = typed.trim() !== "" && Number.isFinite(n) && n >= 0;
    setBad(!ok);
    if (ok && n !== value) onChange(n);
  };
  return (
    <div className="field field-flag">
      <label htmlFor={id}>
        within{" "}
        <input
          id={id}
          className="playing-input"
          type="text"
          inputMode="decimal"
          aria-invalid={bad}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
        />{" "}
        %
      </label>
    </div>
  );
}
