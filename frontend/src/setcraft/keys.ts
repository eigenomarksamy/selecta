// Musical keys in the three notations a library writes them in, read into one
// form for the checks.
//
// Rekordbox writes musical names (`Am`, `Dbm`, `F#`), other tools Camelot
// (`8A`) or Open Key (`1m`), and a user may type any of them. Each is read into
// its Camelot position, because that is what compatibility is reckoned on
// (SET9, SET14). The text the library wrote is never replaced: this is for
// comparing, and the page shows the original.
//
// What none of the three is, is refused rather than guessed at. That includes
// a capital `M` after a note (`AM`), which some tools mean as major and others
// as minor.

export type Mode = "minor" | "major";

/** A key as its Camelot position: 1–12, minor on the A wheel and major on the B. */
export interface Key {
  number: number;
  mode: Mode;
}

const NOTES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const SHIFT: Record<string, number> = { "": 0, "#": 1, "♯": 1, b: -1, "♭": -1 };

const CAMELOT = /^(1[0-2]|0?[1-9])\s*([ab])$/i;
const OPEN_KEY = /^(1[0-2]|0?[1-9])\s*([md])$/i;
// The short minor suffix is a lowercase `m` only; the words read in any case.
const MUSICAL = /^([a-g])\s*([#♯b♭]?)\s*(m|[mM][iI][nN](?:[oO][rR])?|[mM][aA][jJ](?:[oO][rR])?)?$/i;

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

/** A key in any of the three notations, or null for text that is none of them. */
export function readKey(text: string): Key | null {
  const value = text.trim();
  let match: RegExpMatchArray | null;

  if ((match = value.match(CAMELOT))) {
    return { number: Number(match[1]), mode: match[2].toLowerCase() === "a" ? "minor" : "major" };
  }
  if ((match = value.match(OPEN_KEY))) {
    // Open Key 1 is Camelot 8: C major is 8B and 1d, A minor 8A and 1m.
    return { number: mod12(Number(match[1]) + 6) + 1, mode: match[2].toLowerCase() === "m" ? "minor" : "major" };
  }
  if ((match = value.match(MUSICAL))) {
    const [, note, accidental, suffix = ""] = match;
    // `MUSICAL` is case-insensitive for the words; the short suffix must be `m` exactly.
    if (suffix.length === 1 && suffix !== "m") return null;
    const pitch = mod12(NOTES[note.toLowerCase()] + SHIFT[accidental]);
    const mode: Mode = suffix === "m" || /^min/i.test(suffix) ? "minor" : "major";
    // One step round the wheel is a fifth, seven semitones, and 7 is its own
    // inverse mod 12. A minor and C major sit at 8.
    const steps = mod12(7 * (pitch - (mode === "minor" ? 9 : 0)));
    return { number: mod12(7 + steps) + 1, mode };
  }
  return null;
}

/** "8A", "12B". */
export function camelot(key: Key): string {
  return `${key.number}${key.mode === "minor" ? "A" : "B"}`;
}

/** "1m", "12d". */
export function openKey(key: Key): string {
  return `${mod12(key.number - 8) + 1}${key.mode === "minor" ? "m" : "d"}`;
}

/** An order round the wheel, 1A, 1B, 2A…, for sorting. */
export function keyRank(key: Key): number {
  return key.number * 2 + (key.mode === "major" ? 1 : 0);
}

/** The 24 keys in that order, as Camelot. */
export const CAMELOT_KEYS: string[] = Array.from({ length: 24 }, (_, i) =>
  camelot({ number: Math.floor(i / 2) + 1, mode: i % 2 ? "major" : "minor" }),
);
