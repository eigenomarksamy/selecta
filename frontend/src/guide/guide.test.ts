// The guide's own files (plan, DOC11): every page parses with nothing GitHub
// would show differently, has the shape of a how-to, and links only to pages,
// headings, files and routes that exist. A link that breaks fails here, not in
// front of a reader.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { HOWTO_FOR_COMMAND, LINKED_HOWTOS, pageOf, resolveLink } from "./links.ts";
import { allBlocks, headingIds, linkTargets, parseGuide, plainText, type Block, type GuideDoc } from "./markdown.ts";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const guideDir = `${repo}docs/guide/`;
const files = readdirSync(guideDir).filter((f) => f.endsWith(".md")).sort();
const pages = new Map<string, GuideDoc>(files.map((f) => [pageOf(f), parseGuide(readFileSync(guideDir + f, "utf-8"))]));

/** Pages that are not how-tos, so have no how-to's shape. */
const NOT_HOWTOS = new Set(["", "troubleshooting", "glossary"]);

/** The page's routes a guide page may link to, as `https://selecta.eigenomar.com/#/…`. */
const ROUTES = new Set(["#/", "#/sets", "#/sets/library", "#/reports", "#/jobs", "#/spotify", "#/guide", ...Object.keys(HOWTO_FOR_COMMAND).map((c) => `#/run/${c}`)]);
const spotifySections = [...readFileSync(`${repo}frontend/src/pages/SpotifySetup.tsx`, "utf-8").matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]);

const repoHeadings = new Map<string, string[]>();
function headingsOf(path: string): string[] {
  if (!repoHeadings.has(path)) repoHeadings.set(path, headingIds(parseGuide(readFileSync(repo + path, "utf-8"))));
  return repoHeadings.get(path)!;
}

test("the guide has its index and its pages", () => {
  assert.ok(pages.has(""), "docs/guide/README.md is the index");
  assert.ok(pages.size >= 10, `${pages.size} pages`);
});

test("every page parses with nothing GitHub would show differently", () => {
  for (const [page, doc] of pages) {
    assert.deepEqual(doc.problems, [], `${page || "README"}.md`);
    assert.ok(doc.title, `${page || "README"}.md has a title`);
    const h1s = allBlocks(doc.blocks).filter((b) => b.kind === "heading" && b.level === 1);
    assert.equal(h1s.length, 1, `${page || "README"}.md has one title`);
  }
});

test("every link resolves: a page and its heading, a file and its heading, or a route of the page", () => {
  for (const [page, doc] of pages) {
    const where = `${page || "README"}.md`;
    for (const href of linkTargets(doc)) {
      const target = resolveLink(href, page);
      if (target.kind === "guide") {
        const to = pages.get(target.page);
        assert.ok(to, `${where}: ${href} names no guide page`);
        if (target.section) assert.ok(headingIds(to).includes(target.section), `${where}: ${href} names no heading`);
      } else if (target.kind === "repo") {
        assert.ok(!target.path.startsWith(".."), `${where}: ${href} is outside the repository`);
        assert.ok(existsSync(repo + target.path), `${where}: ${href} names no file`);
        if (target.section) {
          assert.ok(target.path.endsWith(".md"), `${where}: ${href} has a heading in a file that has none`);
          assert.ok(headingsOf(target.path).includes(target.section), `${where}: ${href} names no heading in ${target.path}`);
        }
      } else if (target.kind === "app") {
        const [route, query] = target.hash.split("?");
        assert.ok(ROUTES.has(route), `${where}: ${href} is no route of the page`);
        if (query) {
          const section = new URLSearchParams(query).get("section");
          assert.ok(route === "#/spotify" && section && spotifySections.includes(section), `${where}: ${href} names no section`);
        }
      } else {
        assert.ok(target.url.startsWith("https://"), `${where}: ${href} is not https`);
      }
    }
  }
});

test("the index links every page", () => {
  const linked = new Set(linkTargets(pages.get("")!).map((href) => resolveLink(href, "")).flatMap((t) => (t.kind === "guide" ? [t.page] : [])));
  for (const page of pages.keys()) if (page) assert.ok(linked.has(page), `the index does not link ${page}.md`);
});

test("the page's links to a how-to name pages that exist, by their titles", () => {
  for (const howTo of LINKED_HOWTOS) {
    const doc = pages.get(howTo.page);
    assert.ok(doc, `${howTo.page}.md`);
    assert.equal(howTo.title, doc.title, `${howTo.page}.md's title`);
  }
});

/** The sections of a how-to, in order: each H2 with the blocks under it. */
function sections(doc: GuideDoc): Map<string, Block[]> {
  const out = new Map<string, Block[]>();
  let current: Block[] | null = null;
  for (const block of doc.blocks) {
    if (block.kind === "heading" && block.level === 2) out.set(plainText(block.children), (current = []));
    else if (current) current.push(block);
  }
  return out;
}

test("every how-to has the guide's shape", () => {
  for (const [page, doc] of pages) {
    if (NOT_HOWTOS.has(page)) continue;
    const where = `${page}.md`;
    assert.equal(doc.blocks[1]?.kind, "paragraph", `${where}: a line on what it is for, under the title`);
    const parts = sections(doc);
    assert.deepEqual([...parts.keys()], ["What you need", "Steps", "What you get", "Next"], `${where}: its sections`);
    const steps = parts.get("Steps")!;
    const list = steps.find((b) => b.kind === "list");
    assert.ok(list && list.kind === "list" && list.ordered, `${where}: numbered steps`);
    assert.ok(list.items.length >= 3 && list.items.length <= 8, `${where}: ${list.items.length} steps`);
    const folds = allBlocks(doc.blocks).filter((b) => b.kind === "fold");
    assert.deepEqual(
      folds.map((b) => b.kind === "fold" && b.summary),
      ["On the command line"],
      `${where}: the command line's version, folded`,
    );
    assert.ok(steps.some((b) => b.kind === "fold"), `${where}: the folded part follows the steps`);
    const boxes = allBlocks(doc.blocks).filter((b) => b.kind === "box");
    assert.equal(boxes.length, 1, `${where}: one box`);
    const box = boxes[0];
    const first = box.kind === "box" ? box.children[0] : undefined;
    assert.ok(first?.kind === "paragraph" && first.children[0]?.kind === "strong" && plainText(first.children[0].children) === "Get more out of it", `${where}: the box is *Get more out of it*`);
    assert.ok(parts.get("What you get")!.includes(box), `${where}: the box is under What you get`);
    const next = parts.get("Next")!.flatMap((b) => (b.kind === "list" ? b.items.flat() : [b]));
    assert.ok(next.length >= 1 && next.length <= 3, `${where}: a link or two to what comes next`);
  }
});
