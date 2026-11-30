/**
 * A list of tracks as text, one line per track: `Artist - Track` or
 * `Track - Artist`, joined by a plain hyphen between spaces. Both sides are
 * written as the report has them, so a title that already holds a spaced
 * hyphen (`Track - Original Mix`) or artists joined by commas come through
 * unchanged. A side that is empty is left out rather than leaving a dangling
 * hyphen, as `PlaylistDiffView`'s list already does for a track with no artist.
 *
 * Plain functions with no React, so setcraft's export (plan, SET12) can move
 * this where both can use it.
 */
export type TrackOrder = "artist-track" | "track-artist";

export const TRACK_ORDERS: readonly TrackOrder[] = ["artist-track", "track-artist"];

export const TRACK_ORDER_LABEL: Record<TrackOrder, string> = {
  "artist-track": "Artist - Track",
  "track-artist": "Track - Artist",
};

export function isTrackOrder(value: unknown): value is TrackOrder {
  return value === "artist-track" || value === "track-artist";
}

export function trackLine(artist: string, title: string, order: TrackOrder): string {
  const parts = order === "artist-track" ? [artist, title] : [title, artist];
  return parts.filter((p) => p !== "").join(" - ");
}

export function trackList(tracks: readonly { artist: string; title: string }[], order: TrackOrder): string {
  return tracks.map((t) => trackLine(t.artist, t.title, order)).join("\n");
}
