// A set's exports on its page (SET12): plain text, `.m3u8` and HTML, each of the
// chosen tracks in the set's order. The logic and the formats are
// `setExports.ts`; this is the choices and the buttons. The choices are kept
// with the set (`settings.export`), so they survive a reload and travel in its
// file.
//
// Everything stays in the tab: a copy goes to the clipboard, and a download is
// a blob URL (`download.ts`), so the browser CSP needs no new origin. The HTML
// is not previewed here: it shows the artwork as a data URL, which the browser
// build's CSP refuses in the page (`img-src 'self'`), and the exported file is
// outside that CSP, so it is the place to look at it.
import { useState } from "react";
import { CopyButton } from "../components";
import { plural } from "../format";
import { TRACK_ORDER_LABEL, TRACK_ORDERS } from "../trackList.ts";
import { downloadText } from "./download.ts";
import { displayName, type SetcraftSet } from "./model.ts";
import { fileStem } from "./setcraftFile.ts";
import {
  COLUMN_LABEL,
  COLUMNS,
  exportLines,
  exportSettings,
  htmlExport,
  m3u8Export,
  tabFolders,
  textExport,
  withExportSettings,
  type ExportSettings,
  type HtmlOptions,
  type TextOptions,
} from "./setExports.ts";

type Change = (edit: (set: SetcraftSet) => SetcraftSet) => void;
type Kind = "text" | "m3u8" | "html";

const KINDS: [Kind, string][] = [
  ["text", "Text"],
  ["m3u8", ".m3u8"],
  ["html", "HTML"],
];

export function SetExport({ set, change }: { set: SetcraftSet; change: Change }) {
  const [kind, setKind] = useState<Kind>("text");
  const choices = exportSettings(set);
  const save = (next: ExportSettings) => change((s) => withExportSettings(s, next));
  const stem = fileStem(displayName(set));
  const tracks = exportLines(set, false).length;
  const emptySlots = set.slots.length - tracks;

  return (
    <section className="set-export">
      <h2>Export</h2>
      <p className="help">
        The order's {plural(tracks, "track")}, with the library's text as written. Nothing is written to the library.
      </p>
      <div className="toolbar">
        <div className="segmented" role="group" aria-label="Export as">
          {KINDS.map(([k, label]) => (
            <button key={k} className={kind === k ? "active" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {kind === "text" && (
        <TextExport set={set} stem={stem} emptySlots={emptySlots} options={choices.text} onChange={(text) => save({ ...choices, text })} />
      )}
      {kind === "m3u8" && (
        <M3u8Export set={set} stem={stem} folders={choices.folders} onChange={(folders) => save({ ...choices, folders })} />
      )}
      {kind === "html" && (
        <HtmlExport
          set={set}
          stem={stem}
          emptySlots={emptySlots}
          options={choices.html}
          text={choices.text}
          onChange={(html) => save({ ...choices, html })}
        />
      )}
    </section>
  );
}

/** A checkbox with its label: SET9's checks use it too. */
export function Flag({
  id,
  label,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="field field-flag">
      <label htmlFor={id}>
        <input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
    </div>
  );
}

function TextExport({
  set,
  stem,
  emptySlots,
  options,
  onChange,
}: {
  set: SetcraftSet;
  stem: string;
  emptySlots: number;
  options: TextOptions;
  onChange: (options: TextOptions) => void;
}) {
  const text = textExport(set, options);
  return (
    <div className="export-panel">
      <div className="export-choices">
        <div className="segmented" role="group" aria-label="Order of each line">
          {TRACK_ORDERS.map((o) => (
            <button
              key={o}
              className={options.order === o ? "active" : ""}
              aria-pressed={options.order === o}
              onClick={() => onChange({ ...options, order: o })}
            >
              {TRACK_ORDER_LABEL[o]}
            </button>
          ))}
        </div>
        <Flag id="export-text-numbered" label="Numbered" checked={options.numbered} onChange={(numbered) => onChange({ ...options, numbered })} />
        <Flag
          id="export-text-placeholders"
          label={emptySlots ? `Placeholders for ${plural(emptySlots, "empty slot")}` : "Placeholders for empty slots (none in this set)"}
          checked={options.placeholders}
          disabled={!emptySlots}
          onChange={(placeholders) => onChange({ ...options, placeholders })}
        />
      </div>
      <pre className="log export-preview as-is" aria-label="The text export">
        {text}
      </pre>
      <div className="toolbar">
        <CopyButton text={text} label="Copy" />
        <button disabled={!text} onClick={() => downloadText(`${text}\n`, `${stem}.txt`, "text/plain;charset=utf-8")}>
          Download .txt
        </button>
      </div>
    </div>
  );
}

function M3u8Export({
  set,
  stem,
  folders,
  onChange,
}: {
  set: SetcraftSet;
  stem: string;
  folders: Record<string, string>;
  onChange: (folders: Record<string, string>) => void;
}) {
  const tab = tabFolders(set);
  const missing = tab.filter((f) => !folders[f]?.trim());
  const playlist = m3u8Export(set, folders);
  const noFile = playlist.left.filter((l) => l.why === "no file");

  return (
    <div className="export-panel">
      <p className="help">
        A playlist of the tracks' files, which Rekordbox and most players import. Each line is a file's absolute path, so a
        track without a file is left out.
      </p>
      {tab.map((folder) => (
        <div className="field" key={folder}>
          <label htmlFor={`export-folder-${folder}`}>
            Where is “<span className="as-is">{folder}</span>” on this computer?
          </label>
          <input
            id={`export-folder-${folder}`}
            type="text"
            className="as-is"
            spellCheck={false}
            placeholder={`D:\\Music\\${folder}`}
            value={folders[folder] ?? ""}
            onChange={(e) => onChange({ ...folders, [folder]: e.target.value })}
          />
          <p className="help">
            The library read this folder in the tab, where its paths start <code className="as-is">/music/{folder}/</code>,
            which no program outside the tab can open. Its tracks are written under the folder you give.
          </p>
        </div>
      ))}
      {noFile.length > 0 && (
        <p className="help warn">
          Left out, with no file: {noFile.map((l) => `#${l.position}`).join(", ")}.
        </p>
      )}
      <pre className="log export-preview as-is" aria-label="The .m3u8 export">
        {playlist.text}
      </pre>
      <div className="toolbar">
        <button
          disabled={missing.length > 0 || playlist.tracks === 0}
          onClick={() => downloadText(playlist.text, `${stem}.m3u8`, "audio/x-mpegurl;charset=utf-8")}
        >
          Download .m3u8
        </button>
        {missing.length > 0 && (
          <span className="muted">
            Say where <span className="as-is">{missing.join(", ")}</span> {missing.length === 1 ? "is" : "are"} first.
          </span>
        )}
      </div>
    </div>
  );
}

function HtmlExport({
  set,
  stem,
  emptySlots,
  options,
  text,
  onChange,
}: {
  set: SetcraftSet;
  stem: string;
  emptySlots: number;
  options: HtmlOptions;
  text: TextOptions;
  onChange: (options: HtmlOptions) => void;
}) {
  const p = set.properties;
  const toggle = (column: (typeof COLUMNS)[number], on: boolean) =>
    onChange({ ...options, columns: on ? [...options.columns, column] : options.columns.filter((c) => c !== column) });

  return (
    <div className="export-panel">
      <p className="help">One file with everything inside it, the artwork too, so it opens offline in any browser.</p>
      <fieldset className="export-fieldset">
        <legend>Columns</legend>
        {COLUMNS.map((c) => (
          <Flag
            key={c}
            id={`export-column-${c}`}
            label={c === "position" ? "Position (#)" : COLUMN_LABEL[c]}
            checked={options.columns.includes(c)}
            onChange={(on) => toggle(c, on)}
          />
        ))}
      </fieldset>
      <fieldset className="export-fieldset">
        <legend>With</legend>
        <Flag id="export-html-properties" label="Properties" checked={options.properties} onChange={(properties) => onChange({ ...options, properties })} />
        <Flag
          id="export-html-artwork"
          label={p.artwork ? "Artwork" : "Artwork (none in this set)"}
          checked={options.artwork}
          disabled={!p.artwork}
          onChange={(artwork) => onChange({ ...options, artwork })}
        />
        <Flag
          id="export-html-notes"
          label={p.notes ? "Notes" : "Notes (none in this set)"}
          checked={options.notes}
          disabled={!p.notes}
          onChange={(notes) => onChange({ ...options, notes })}
        />
        <Flag id="export-html-statistics" label="Statistics" checked={options.statistics} onChange={(statistics) => onChange({ ...options, statistics })} />
        <Flag
          id="export-html-placeholders"
          label={emptySlots ? `Placeholders for ${plural(emptySlots, "empty slot")}` : "Placeholders for empty slots (none in this set)"}
          checked={options.placeholders}
          disabled={!emptySlots}
          onChange={(placeholders) => onChange({ ...options, placeholders })}
        />
      </fieldset>
      <div className="toolbar">
        <CopyHtmlButton html={() => htmlExport(set, options)} text={() => textExport(set, text)} />
        <button onClick={() => downloadText(htmlExport(set, options), `${stem}.html`, "text/html;charset=utf-8")}>Download .html</button>
      </div>
    </div>
  );
}

/**
 * Copies the document as HTML, with the text export beside it for a program
 * that takes only plain text. Says "Copied" the way `CopyButton` does.
 */
function CopyHtmlButton({ html, text }: { html: () => string; text: () => string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              "text/html": new Blob([html()], { type: "text/html" }),
              "text/plain": new Blob([text()], { type: "text/plain" }),
            }),
          ]);
          setDone(true);
          window.setTimeout(() => setDone(false), 1200);
        } catch {
          // Not copied: a browser without ClipboardItem, or a refused permission. Download still works.
        }
      }}
    >
      {done ? "Copied" : "Copy as HTML"}
    </button>
  );
}
