/**
 * A list of tracks as text, one line per track: `Artist - Title` or
 * `Title - Artist`, joined by a plain hyphen between spaces. Both sides are
 * written as the source has them, so a title that already holds a spaced
 * hyphen (`Track - Original Mix`) or artists joined by commas come through
 * unchanged. A side that is empty is left out rather than leaving a dangling
 * hyphen, as `PlaylistDiffView`'s list already does for a track with no artist.
 * A line break inside a value becomes a space, so a track is always one line.
 *
 * Shared by the playlist-export view (plan, W17) and setcraft's text and
 * `.m3u8` exports (plan, SET12). Plain functions with no React, and no import,
 * so `npm test` runs it as it is.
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

/** One value on one line: a line break, as a title read from a tag may hold, becomes a space. */
export function oneLine(text: string): string {
  return text.replace(/[\r\n]+/g, " ");
}

export function trackLine(artist: string, title: string, order: TrackOrder): string {
  const parts = order === "artist-track" ? [artist, title] : [title, artist];
  return parts
    .filter((p) => p !== "")
    .map(oneLine)
    .join(" - ");
}

export function trackList(tracks: readonly { artist: string; title: string }[], order: TrackOrder): string {
  return tracks.map((t) => trackLine(t.artist, t.title, order)).join("\n");
}
