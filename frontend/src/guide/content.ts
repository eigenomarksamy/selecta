// The guide's pages, docs/guide/*.md, bundled as text from this repository
// (plan, DOC11). Each is a chunk of its own, loaded when it is first opened,
// and comes from the page's own origin, so the browser build's CSP is
// unchanged. vite.config.ts lets the dev server read the folder.

const pages = import.meta.glob<string>("../../../docs/guide/*.md", { query: "?raw", import: "default" });

/** A guide page's Markdown, by name ("" is the index), or null when there is no such page. */
export function guideSource(page: string): Promise<string> | null {
  if (!/^[a-z0-9-]*$/.test(page)) return null;
  const load = pages[`../../../docs/guide/${page || "README"}.md`];
  return load ? load() : null;
}
