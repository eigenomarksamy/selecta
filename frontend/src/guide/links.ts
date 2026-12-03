// Where the guide's links go (plan, DOC11), and which how-to the rest of the
// page links to.
//
// docs/guide/ is written for GitHub, where its pages are read too: a link to
// another how-to is its file (`duplicates.md#steps`), one to the README is a
// relative path (`../../README.md#selecta-quality`), and one to the page
// itself is the site's address (`https://selecta.eigenomar.com/#/spotify`).
// The page turns each into its own kind of link, so `selecta web` and the
// browser build open the page's own route, never the site's.
//
// Plain functions: `npm test` runs them as they are, so no React and no router.

/** Where the repository's files are read on GitHub. */
export const GITHUB_BLOB = "https://github.com/eigenomarksamy/selecta/blob/main/";
/** The site's address, which a guide page uses to link a part of the page. */
export const SITE = "https://selecta.eigenomar.com/";
/** The guide's folder in the repository. */
export const GUIDE_DIR = "docs/guide/";

export type LinkTarget =
  /** A guide page; "" is the index, README.md. */
  | { kind: "guide"; page: string; section?: string }
  /** A route of the page, such as "#/spotify". */
  | { kind: "app"; hash: string }
  /** A file of the repository, read on GitHub. */
  | { kind: "repo"; path: string; section?: string; url: string }
  | { kind: "external"; url: string };

/** A guide page's name from its file name: `duplicates.md` is "duplicates", `README.md` is "". */
export function pageOf(fileName: string): string {
  const name = fileName.replace(/\.md$/, "");
  return name === "README" ? "" : name;
}

/** Where `href`, written in the guide page `from`, goes. */
export function resolveLink(href: string, from: string): LinkTarget {
  if (href.startsWith("#")) return { kind: "guide", page: from, section: href.slice(1) || undefined };
  if (href === SITE.replace(/\/$/, "") || href.startsWith(SITE)) {
    const rest = href.slice(SITE.length);
    return { kind: "app", hash: rest.startsWith("#") ? rest : "#/" };
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return { kind: "external", url: href };

  const hash = href.indexOf("#");
  const relative = hash < 0 ? href : href.slice(0, hash);
  const section = hash < 0 ? undefined : href.slice(hash + 1) || undefined;
  const path = normalize(GUIDE_DIR + relative);
  const inGuide = path.startsWith(GUIDE_DIR) && !path.slice(GUIDE_DIR.length).includes("/");
  if (inGuide && path.endsWith(".md")) return { kind: "guide", page: pageOf(path.slice(GUIDE_DIR.length)), section };
  return { kind: "repo", path, section, url: GITHUB_BLOB + path + (section ? `#${section}` : "") };
}

/** A repository path with `.` and `..` worked out. A path that climbs out of the repository keeps its `..`. */
function normalize(path: string): string {
  const parts: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === ".." && parts.length > 0 && parts[parts.length - 1] !== "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

/** The page's route for a guide page, as router.ts's `href` writes routes: `#/guide/duplicates?section=steps`. */
export function guideHash(page: string, section?: string): string {
  const search = section ? `?${new URLSearchParams({ section })}` : "";
  return `#/guide${page ? `/${encodeURIComponent(page)}` : ""}${search}`;
}

/** The anchor a guide heading gets on the page: prefixed, so it cannot meet another element's id. */
export function anchorId(id: string): string {
  return `guide-${id}`;
}

export interface HowTo {
  page: string;
  /** The page's title, its first heading, which a test keeps in step. */
  title: string;
}

/** Each command's how-to, linked from its form. */
export const HOWTO_FOR_COMMAND: Record<string, HowTo> = {
  catalog: { page: "missing-tags", title: "Find the tracks missing a title or an artist" },
  duplicates: { page: "duplicates", title: "Find duplicate tracks" },
  rekordbox: { page: "rekordbox", title: "Check a Rekordbox collection or a USB" },
  analyze: { page: "beat-grids", title: "See a USB's beat grids and phrases" },
  quality: { page: "quality", title: "Find files that are not the quality they claim" },
  "playlist-diff": { page: "playlist-gaps", title: "Find the tracks of a Spotify playlist your folder lacks" },
  "playlist-export": { page: "save-a-playlist", title: "Save a Spotify playlist as a list" },
  library: { page: "build-a-set", title: "Build a set" },
};

/** The how-tos of setcraft, linked from the Sets page, a set's page and the library page. */
export const HOWTO_BUILD_A_SET: HowTo = { page: "build-a-set", title: "Build a set" };
export const HOWTO_IMPORT_A_SET: HowTo = { page: "import-a-set", title: "Bring in a playlist or a tracklist" };

/** The catalog's full export has a how-to of its own. */
const HOWTO_LIBRARY_SPREADSHEET: HowTo = { page: "library-spreadsheet", title: "Make a spreadsheet of the whole library" };

/**
 * The how-to for a report, from the folder it is in, which is the command
 * that wrote it (`out/<command>/`). A report from elsewhere has none.
 */
export function howToForReport(rel: string): HowTo | undefined {
  const parts = rel.split(/[\\/]/).filter(Boolean);
  if (parts.length < 2) return undefined;
  const [folder, name] = [parts[0], parts[parts.length - 1]];
  if (folder === "catalog" && name.startsWith("mp3_file_list_")) return HOWTO_LIBRARY_SPREADSHEET;
  return Object.hasOwn(HOWTO_FOR_COMMAND, folder) ? HOWTO_FOR_COMMAND[folder] : undefined;
}

/** Every how-to the page links to, for the test that each exists and is named as its page is. */
export const LINKED_HOWTOS: HowTo[] = [
  ...Object.values(HOWTO_FOR_COMMAND),
  HOWTO_BUILD_A_SET,
  HOWTO_IMPORT_A_SET,
  HOWTO_LIBRARY_SPREADSHEET,
];
