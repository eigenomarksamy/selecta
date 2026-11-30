import { useEffect, useState } from "react";
import { api } from "../api";
import { CopyButton, ErrorBox } from "../components";
import { store } from "../format";
import { TableView } from "./TableView";
import { isTrackOrder, TRACK_ORDER_LABEL, TRACK_ORDERS, trackList, type TrackOrder } from "../trackList";

// `core/playlist.py`'s EXPORT_COLUMNS, as `write_playlist_csv` writes them.
const TITLE = "Track Name";
const ARTIST = "Artist Name(s)";
const ORDER_KEY = "selecta.playlistExport.order";
// Spotify caps a playlist at 10,000 tracks, so one request holds any export.
const LIMIT = 50000;

type Track = { artist: string; title: string };

/**
 * A `playlist-export` CSV: the plain table, under a bar that copies the
 * playlist's tracks as a list of lines (plan, W17). The list is the whole CSV
 * in its own order, whatever the table below is filtered or sorted by, so it
 * always has one line per row of the file. Nothing is recomputed: both columns
 * are copied as the export wrote them. A CSV without the two columns, a stray
 * file in that folder, gets the table alone.
 */
export function PlaylistExportView({ path }: { path: string }) {
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [foreign, setForeign] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [order, setOrder] = useState<TrackOrder>(() => {
    const saved = store.get<unknown>(ORDER_KEY, "artist-track");
    return isTrackOrder(saved) ? saved : "artist-track";
  });

  useEffect(() => store.set(ORDER_KEY, order), [order]);

  useEffect(() => {
    let current = true;
    setTracks(null);
    setForeign(false);
    setError(null);
    api
      .table(path, { limit: LIMIT })
      .then((page) => {
        if (!current) return;
        const t = page.header.indexOf(TITLE);
        const a = page.header.indexOf(ARTIST);
        if (t < 0 || a < 0) {
          setForeign(true);
          return;
        }
        setTracks(page.rows.map((cells) => ({ artist: cells[a] ?? "", title: cells[t] ?? "" })));
      })
      .catch((e) => current && setError(e));
    return () => {
      current = false;
    };
  }, [path]);

  return (
    <div>
      {error ? (
        <ErrorBox error={error} />
      ) : (
        !foreign && (
          <div className="toolbar">
            <div className="segmented" role="group" aria-label="Order of each line">
              {TRACK_ORDERS.map((o) => (
                <button key={o} className={order === o ? "active" : ""} aria-pressed={order === o} onClick={() => setOrder(o)}>
                  {TRACK_ORDER_LABEL[o]}
                </button>
              ))}
            </div>
            {tracks === null ? (
              <span className="muted">Loading…</span>
            ) : (
              tracks.length > 0 && <CopyButton text={trackList(tracks, order)} label="Copy as list" />
            )}
          </div>
        )
      )}
      <TableView path={path} />
    </div>
  );
}
