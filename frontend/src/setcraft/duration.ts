// A set's lengths as people type them, and back.
//
// A target length is hours more often than minutes, so "2:00" is two hours,
// not two minutes: the form is h:mm, or h:mm:ss. A bare number is minutes,
// since "90" is how a set's length is said. "2h", "90 min" and "1h 30m" read
// too. Anything else is refused rather than guessed at.

const UNITS = /^(?:(\d+)\s*h(?:ours?|rs?)?)?\s*(?:(\d+)\s*m(?:in(?:utes?)?)?)?$/i;

/** Seconds, or null for text that is no length, or a length of zero. */
export function parseLength(text: string): number | null {
  const value = text.trim();
  let seconds: number | null = null;

  let match: RegExpMatchArray | null;
  if (/^\d+$/.test(value)) {
    seconds = Number(value) * 60;
  } else if ((match = value.match(/^(\d+):([0-5]\d)(?::([0-5]\d))?$/))) {
    seconds = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0);
  } else if (value && (match = value.match(UNITS)) && (match[1] || match[2])) {
    seconds = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60;
  }
  return seconds ? seconds : null;
}

/** h:mm, or h:mm:ss when the seconds are not zero. "2:00", "1:30:15". */
export function formatLength(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  return s ? `${h}:${mm}:${String(s).padStart(2, "0")}` : `${h}:${mm}`;
}

/**
 * A track's length as people write it, m:ss or h:mm:ss, in seconds; null for
 * anything else or zero. Not `parseLength`: a set is hours, so there "6:52"
 * is six hours, while a track is minutes, so here it is 412 seconds.
 */
export function parseTrackLength(text: string): number | null {
  const match = text.trim().match(/^(?:(\d+):)?(\d+):([0-5]\d)$/);
  if (!match) return null;
  const [, h, m, s] = match;
  if (h !== undefined && Number(m) > 59) return null;
  const seconds = Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s);
  return seconds || null;
}
