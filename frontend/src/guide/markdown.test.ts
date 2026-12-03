import assert from "node:assert/strict";
import { test } from "node:test";
import { guideHash, howToForReport, resolveLink } from "./links.ts";
import { headingIds, linkTargets, parseGuide, parseInline, slug, type Block } from "./markdown.ts";

const blocks = (source: string): Block[] => {
  const doc = parseGuide(source);
  assert.deepEqual(doc.problems, [], "a supported piece reports no problem");
  return doc.blocks;
};

test("headings take GitHub's anchors, numbered when repeated", () => {
  const doc = parseGuide("# Find duplicate tracks\n\n## What you need\n\n## Steps\n\n### Steps\n");
  assert.equal(doc.title, "Find duplicate tracks");
  assert.deepEqual(headingIds(doc), ["find-duplicate-tracks", "what-you-need", "steps", "steps-1"]);
  assert.deepEqual(doc.blocks[0], { kind: "heading", level: 1, id: "find-duplicate-tracks", children: [{ kind: "text", text: "Find duplicate tracks" }] });
});

test("an anchor drops punctuation and keeps letters, as GitHub's does", () => {
  assert.equal(slug("In the browser — selecta.eigenomar.com"), "in-the-browser--selectaeigenomarcom");
  assert.equal(slug("`selecta playlist-diff`"), "selecta-playlist-diff");
  assert.equal(slug("Ideas — not implemented"), "ideas--not-implemented");
  assert.equal(slug("See a USB's beat grids and phrases"), "see-a-usbs-beat-grids-and-phrases");
  assert.equal(slug("Трек 7"), "трек-7");
  // A heading's code counts by its text.
  assert.deepEqual(headingIds(parseGuide("## `selecta catalog`")), ["selecta-catalog"]);
});

test("a paragraph joins its lines with a space", () => {
  assert.deepEqual(blocks("One line\nand the next.\n\nA second."), [
    { kind: "paragraph", children: [{ kind: "text", text: "One line and the next." }] },
    { kind: "paragraph", children: [{ kind: "text", text: "A second." }] },
  ]);
});

test("inline code, strong, emphasis and links, nested", () => {
  assert.deepEqual(parseInline("Run `selecta catalog` and click **Run selecta catalog**."), [
    { kind: "text", text: "Run " },
    { kind: "code", text: "selecta catalog" },
    { kind: "text", text: " and click " },
    { kind: "strong", children: [{ kind: "text", text: "Run selecta catalog" }] },
    { kind: "text", text: "." },
  ]);
  assert.deepEqual(parseInline("*Get more out of it*"), [{ kind: "em", children: [{ kind: "text", text: "Get more out of it" }] }]);
  assert.deepEqual(parseInline("see [**the README**](../../README.md#install)"), [
    { kind: "text", text: "see " },
    { kind: "link", href: "../../README.md#install", children: [{ kind: "strong", children: [{ kind: "text", text: "the README" }] }] },
  ]);
  assert.deepEqual(parseInline("**File › Export *Collection***"), [
    { kind: "strong", children: [{ kind: "text", text: "File › Export " }, { kind: "em", children: [{ kind: "text", text: "Collection" }] }] },
  ]);
});

test("code keeps what is inside it, and a backslash escapes", () => {
  assert.deepEqual(parseInline("`C:\\Music\\*.mp3` and ``a ` b``"), [
    { kind: "code", text: "C:\\Music\\*.mp3" },
    { kind: "text", text: " and " },
    { kind: "code", text: "a ` b" },
  ]);
  assert.deepEqual(parseInline("2 \\* 3 and a \\[bracket\\]"), [{ kind: "text", text: "2 * 3 and a [bracket]" }]);
  // A star with a space after it is a star.
  assert.deepEqual(parseInline("a * b"), [{ kind: "text", text: "a * b" }]);
  // A bracket that is not a link stays as written.
  assert.deepEqual(parseInline("[not a link] here"), [{ kind: "text", text: "[not a link] here" }]);
});

test("lists: bullets, numbers from their first, items of several lines and blocks", () => {
  const [list] = blocks("1. Open **catalog**.\n2. Choose the folder,\n   and wait.\n3. Run it.");
  assert.equal(list.kind, "list");
  if (list.kind !== "list") return;
  assert.equal(list.ordered, true);
  assert.equal(list.items.length, 3);
  assert.deepEqual(list.items[1], [{ kind: "paragraph", children: [{ kind: "text", text: "Choose the folder, and wait." }] }]);

  const [later] = blocks("3. Third\n4. Fourth");
  assert.equal(later.kind === "list" && later.start, 3);

  const [bullets] = blocks("- one\n\n- two\n\n  a second paragraph\n\n  ```ps1\n  selecta catalog Music\n  ```\n- three\n  - nested");
  assert.equal(bullets.kind, "list");
  if (bullets.kind !== "list") return;
  assert.equal(bullets.ordered, false);
  assert.equal(bullets.items.length, 3);
  assert.deepEqual(
    bullets.items[1].map((b) => b.kind),
    ["paragraph", "paragraph", "code"],
  );
  assert.deepEqual(bullets.items[1][2], { kind: "code", lang: "ps1", text: "selecta catalog Music" });
  assert.equal(bullets.items[2][1].kind, "list");
});

test("fenced code keeps its lines and its language", () => {
  assert.deepEqual(blocks('```ps1\nselecta catalog "F:\\Songs" --missing-metadata\n  indented\n```'), [
    { kind: "code", lang: "ps1", text: 'selecta catalog "F:\\Songs" --missing-metadata\n  indented' },
  ]);
});

test("a blockquote is the box, with blocks inside", () => {
  assert.deepEqual(blocks("> **Get more out of it**\n>\n> - one\n> - two"), [
    {
      kind: "box",
      children: [
        { kind: "paragraph", children: [{ kind: "strong", children: [{ kind: "text", text: "Get more out of it" }] }] },
        { kind: "list", ordered: false, start: 1, items: [[{ kind: "paragraph", children: [{ kind: "text", text: "one" }] }], [{ kind: "paragraph", children: [{ kind: "text", text: "two" }] }]] },
      ],
    },
  ]);
});

test("<details> with its <summary> line is the folded part", () => {
  assert.deepEqual(blocks("<details>\n<summary>On the command line</summary>\n\n```ps1\nselecta analyze Music\n```\n\n</details>\n\nAfter."), [
    { kind: "fold", summary: "On the command line", children: [{ kind: "code", lang: "ps1", text: "selecta analyze Music" }] },
    { kind: "paragraph", children: [{ kind: "text", text: "After." }] },
  ]);
});

test("what GitHub would show differently is reported, with its line", () => {
  const problems = (source: string) => parseGuide(source).problems;
  assert.deepEqual(problems("| a | b |\n| - | - |"), ["line 1: a table", "line 2: a table"]);
  assert.deepEqual(problems("Writes missing_<playlist>.csv"), ["line 1: HTML in text; put it in backticks"]);
  assert.deepEqual(problems("Writes `missing_<playlist>.csv`"), []);
  assert.deepEqual(problems("an _emphasis_ here"), ["line 1: _emphasis_; use *emphasis*"]);
  assert.deepEqual(problems("snake_case_words stay"), []);
  assert.deepEqual(problems("Tom &amp; Jerry"), ["line 1: an HTML entity"]);
  assert.deepEqual(problems("text\n\n#### Deep"), ["line 3: a heading deeper than ###"]);
  assert.deepEqual(problems("<details>\n<summary>x</summary>\ntext\n\n</details>"), ["line 2: no blank line after <summary>"]);
  assert.deepEqual(problems("<details>\n\ntext"), ["line 1: <details> without a <summary> line after it"]);
  assert.deepEqual(problems("```\nnever closed"), ["line 1: a code block that is never closed"]);
  assert.deepEqual(problems("![a picture](x.png)"), ["line 1: an image"]);
  assert.deepEqual(problems("---"), ["line 1: a rule or an underlined heading"]);
  assert.deepEqual(problems("<p>raw</p>"), ["line 1: HTML other than <details> and <summary>", "line 1: HTML in text; put it in backticks"]);
});

test("every link is found, in a box, a fold and a list included", () => {
  const doc = parseGuide("[a](a.md)\n\n> [b](b.md)\n\n- [c](#c)\n\n<details>\n<summary>s</summary>\n\n[d](../../README.md)\n\n</details>");
  assert.deepEqual(linkTargets(doc), ["a.md", "b.md", "#c", "../../README.md"]);
});

test("a guide link goes to the page's own route, the README to GitHub, the site to the page", () => {
  assert.deepEqual(resolveLink("duplicates.md", "missing-tags"), { kind: "guide", page: "duplicates", section: undefined });
  assert.deepEqual(resolveLink("quality.md#steps", ""), { kind: "guide", page: "quality", section: "steps" });
  assert.deepEqual(resolveLink("README.md", "quality"), { kind: "guide", page: "", section: undefined });
  assert.deepEqual(resolveLink("#what-you-get", "quality"), { kind: "guide", page: "quality", section: "what-you-get" });
  assert.deepEqual(resolveLink("../../README.md#selecta-quality", "quality"), {
    kind: "repo",
    path: "README.md",
    section: "selecta-quality",
    url: "https://github.com/eigenomarksamy/selecta/blob/main/README.md#selecta-quality",
  });
  assert.deepEqual(resolveLink("../rekordbox.md", "rekordbox"), {
    kind: "repo",
    path: "docs/rekordbox.md",
    section: undefined,
    url: "https://github.com/eigenomarksamy/selecta/blob/main/docs/rekordbox.md",
  });
  assert.deepEqual(resolveLink("https://selecta.eigenomar.com/#/spotify", "playlist-gaps"), { kind: "app", hash: "#/spotify" });
  assert.deepEqual(resolveLink("https://selecta.eigenomar.com/", "where-to-run"), { kind: "app", hash: "#/" });
  assert.deepEqual(resolveLink("https://exportify.net/", "playlist-gaps"), { kind: "external", url: "https://exportify.net/" });
  assert.equal(guideHash(""), "#/guide");
  assert.equal(guideHash("duplicates", "steps"), "#/guide/duplicates?section=steps");
});

test("a report's how-to comes from the command's folder it is in", () => {
  assert.equal(howToForReport("duplicates/duplicates.json")?.page, "duplicates");
  assert.equal(howToForReport("rekordbox/duplicates.json")?.page, "rekordbox");
  assert.equal(howToForReport("catalog/missing_metadata_Songs.csv")?.page, "missing-tags");
  assert.equal(howToForReport("catalog/mp3_file_list_Songs.csv")?.page, "library-spreadsheet");
  assert.equal(howToForReport("catalog\\mp3_file_list_Songs.csv")?.page, "library-spreadsheet");
  assert.equal(howToForReport("playlist-diff/missing_Digging.csv")?.page, "playlist-gaps");
  assert.equal(howToForReport("library/library_master.json")?.page, "build-a-set");
  assert.equal(howToForReport("elsewhere.csv"), undefined);
  assert.equal(howToForReport("notes/x.csv"), undefined);
});
