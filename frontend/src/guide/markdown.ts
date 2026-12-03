// The guide's Markdown (plan, DOC11): the few pieces docs/guide/ uses, parsed
// into plain data that GuidePage renders as React elements, never as HTML.
//
// GitHub shows the same files, so this is a subset of GitHub's Markdown, not a
// dialect of its own: headings to ###, paragraphs, lists, fenced code, inline
// code, **strong**, *emphasis* and links, plus two of GitHub's own: a
// blockquote, which is the guide's box, and <details> with a <summary> line,
// which is its folded part. Anything else is reported in `problems` rather
// than half-supported, and a test keeps every guide page free of them, so no
// page can read one way on GitHub and another here.
//
// Plain functions over strings: `npm test` runs them as they are.

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "em"; children: Inline[] }
  | { kind: "link"; href: string; children: Inline[] };

export type Block =
  | { kind: "heading"; level: 1 | 2 | 3; id: string; children: Inline[] }
  | { kind: "paragraph"; children: Inline[] }
  | { kind: "list"; ordered: boolean; start: number; items: Block[][] }
  | { kind: "code"; lang: string; text: string }
  | { kind: "box"; children: Block[] }
  | { kind: "fold"; summary: string; children: Block[] };

export interface GuideDoc {
  /** The first level-1 heading's text, or "" when there is none. */
  title: string;
  blocks: Block[];
  /** What GitHub would show differently from the page, one line each, with its line number. */
  problems: string[];
}

interface Line {
  text: string;
  n: number;
}

const FENCE = /^(\s*)(`{3,})\s*([\w+-]*)\s*$/;
const HEADING = /^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const LIST_ITEM = /^( {0,3})(-|\*|\d{1,9}[.)])( +)(.*)$/;
const SUMMARY = /^<summary>(.*)<\/summary>$/;

export function parseGuide(source: string): GuideDoc {
  const lines = source
    .replace(/^﻿/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((text, i) => ({ text: text.replace(/\t/g, "    "), n: i + 1 }));
  const problems: string[] = [];
  const blocks = parseBlocks(lines, problems, new Map());
  const h1 = allBlocks(blocks).find((b) => b.kind === "heading" && b.level === 1);
  return { title: h1 && h1.kind === "heading" ? plainText(h1.children) : "", blocks, problems };
}

function leading(text: string): number {
  return text.length - text.trimStart().length;
}

function isListItem(text: string): RegExpExecArray | null {
  return LIST_ITEM.exec(text);
}

/** Whether a line starts a block of its own, so it ends a paragraph. */
function startsBlock(text: string): boolean {
  const t = text.trim();
  return (
    FENCE.test(text) ||
    HEADING.test(text) ||
    t.startsWith(">") ||
    isListItem(text) !== null ||
    t === "<details>" ||
    t === "</details>" ||
    SUMMARY.test(t)
  );
}

function parseBlocks(lines: Line[], problems: string[], slugs: Map<string, number>): Block[] {
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const { text, n } = lines[i];
    const t = text.trim();
    if (t === "") {
      i++;
      continue;
    }

    const fence = FENCE.exec(text);
    if (fence) {
      const indent = fence[1].length;
      const marker = fence[2];
      const body: string[] = [];
      i++;
      while (i < lines.length && lines[i].text.trim() !== marker) {
        const line = lines[i].text;
        body.push(line.slice(Math.min(indent, leading(line))));
        i++;
      }
      if (i >= lines.length) problems.push(`line ${n}: a code block that is never closed`);
      i++;
      out.push({ kind: "code", lang: fence[3], text: body.join("\n") });
      continue;
    }

    const heading = HEADING.exec(text);
    if (heading) {
      const level = heading[1].length;
      if (level > 3) problems.push(`line ${n}: a heading deeper than ###`);
      const children = parseInline(heading[2]);
      checkInline(children, n, problems);
      out.push({ kind: "heading", level: Math.min(level, 3) as 1 | 2 | 3, id: uniqueSlug(plainText(children), slugs), children });
      i++;
      continue;
    }

    if (t === "<details>") {
      let j = i + 1;
      while (j < lines.length && lines[j].text.trim() === "") j++;
      const summary = j < lines.length ? SUMMARY.exec(lines[j].text.trim()) : null;
      if (!summary) {
        problems.push(`line ${n}: <details> without a <summary> line after it`);
        i++;
        continue;
      }
      if (j + 1 < lines.length && lines[j + 1].text.trim() !== "") {
        // GitHub reads Markdown inside <details> only after a blank line.
        problems.push(`line ${lines[j].n}: no blank line after <summary>`);
      }
      let depth = 1;
      let k = j + 1;
      for (; k < lines.length; k++) {
        const tk = lines[k].text.trim();
        if (tk === "<details>") depth++;
        else if (tk === "</details>" && --depth === 0) break;
      }
      if (k >= lines.length) problems.push(`line ${n}: <details> is never closed`);
      else if (k > 0 && lines[k - 1].text.trim() !== "") problems.push(`line ${lines[k].n}: no blank line before </details>`);
      if (/[*`[<]/.test(summary[1])) problems.push(`line ${lines[j].n}: <summary> is HTML, so it holds plain text only`);
      out.push({ kind: "fold", summary: summary[1].trim(), children: parseBlocks(lines.slice(j + 1, k), problems, slugs) });
      i = k + 1;
      continue;
    }

    if (t === "</details>" || SUMMARY.test(t)) {
      problems.push(`line ${n}: ${t} outside a <details>`);
      i++;
      continue;
    }

    if (t.startsWith(">")) {
      const inner: Line[] = [];
      while (i < lines.length && lines[i].text.trim().startsWith(">")) {
        inner.push({ text: lines[i].text.trim().replace(/^> ?/, ""), n: lines[i].n });
        i++;
      }
      out.push({ kind: "box", children: parseBlocks(inner, problems, slugs) });
      continue;
    }

    const item = isListItem(text);
    if (item) {
      const [list, next] = parseList(lines, i, problems, slugs);
      out.push(list);
      i = next;
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && lines[i].text.trim() !== "" && (para.length === 0 || !startsBlock(lines[i].text))) {
      checkLine(lines[i], problems);
      para.push(lines[i].text.trim());
      i++;
    }
    const children = parseInline(para.join("\n"));
    checkInline(children, n, problems);
    out.push({ kind: "paragraph", children });
  }
  return out;
}

function parseList(lines: Line[], from: number, problems: string[], slugs: Map<string, number>): [Block, number] {
  const first = isListItem(lines[from].text)!;
  const ordered = /\d/.test(first[2]);
  const indent = first[1].length;
  const items: Block[][] = [];
  let i = from;
  while (i < lines.length) {
    const m = isListItem(lines[i].text);
    if (!m || /\d/.test(m[2]) !== ordered || m[1].length !== indent) break;
    const content = m[1].length + m[2].length + m[3].length;
    const own: Line[] = [{ text: m[4], n: lines[i].n }];
    i++;
    while (i < lines.length) {
      const line = lines[i];
      if (line.text.trim() === "") {
        // A blank line ends the item unless what follows is indented into it.
        let j = i;
        while (j < lines.length && lines[j].text.trim() === "") j++;
        if (j < lines.length && leading(lines[j].text) >= content) {
          for (; i < j; i++) own.push({ text: "", n: lines[i].n });
          continue;
        }
        break;
      }
      if (leading(line.text) >= content) {
        own.push({ text: line.text.slice(content), n: line.n });
        i++;
        continue;
      }
      // A line that is not indented carries on the item's paragraph, as GitHub
      // reads it, unless it starts something else.
      if (startsBlock(line.text)) break;
      own.push({ text: line.text.trim(), n: line.n });
      i++;
    }
    items.push(parseBlocks(own, problems, slugs));
    let j = i;
    while (j < lines.length && lines[j].text.trim() === "") j++;
    const next = j < lines.length ? isListItem(lines[j].text) : null;
    if (next && /\d/.test(next[2]) === ordered && next[1].length === indent) {
      i = j;
      continue;
    }
    break;
  }
  return [{ kind: "list", ordered, start: ordered ? parseInt(first[2], 10) : 1, items }, i];
}

/** A paragraph line GitHub would read as something this parser does not. */
function checkLine({ text, n }: Line, problems: string[]): void {
  const t = text.trim();
  if (t.startsWith("|")) problems.push(`line ${n}: a table`);
  else if (/^(-{3,}|={3,}|\*{3,}|_{3,})$/.test(t)) problems.push(`line ${n}: a rule or an underlined heading`);
  else if (t.startsWith("<")) problems.push(`line ${n}: HTML other than <details> and <summary>`);
  if (/!\[[^\]]*\]\(/.test(t)) problems.push(`line ${n}: an image`);
}

/** Text that GitHub would turn into something else: HTML, an entity, underscore emphasis. */
function checkInline(nodes: Inline[], n: number, problems: string[]): void {
  for (const node of nodes) {
    if (node.kind === "text") {
      if (/<[A-Za-z/!]/.test(node.text)) problems.push(`line ${n}: HTML in text; put it in backticks`);
      if (/&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(node.text)) problems.push(`line ${n}: an HTML entity`);
      if (/(^|[^\w\\])_[^_\s]([^_]*[^_\s])?_(?!\w)/.test(node.text)) problems.push(`line ${n}: _emphasis_; use *emphasis*`);
    } else if (node.kind !== "code") {
      checkInline(node.children, n, problems);
    }
  }
}

const PUNCTUATION = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/;

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => {
    if (text) out.push({ kind: "text", text });
    text = "";
  };
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === "\\" && i + 1 < src.length && PUNCTUATION.test(src[i + 1])) {
      text += src[i + 1];
      i += 2;
      continue;
    }
    if (c === "\n") {
      text += " ";
      i++;
      continue;
    }
    if (c === "`") {
      const run = runLength(src, i, "`");
      const end = findBackticks(src, i + run, run);
      if (end >= 0) {
        flush();
        let code = src.slice(i + run, end).replace(/\n/g, " ");
        if (code.length > 2 && code.startsWith(" ") && code.endsWith(" ") && code.trim() !== "") code = code.slice(1, -1);
        out.push({ kind: "code", text: code });
        i = end + run;
        continue;
      }
      text += src.slice(i, i + run);
      i += run;
      continue;
    }
    if (c === "[") {
      const close = matchBracket(src, i);
      if (close > 0 && src[close + 1] === "(") {
        const paren = src.indexOf(")", close + 2);
        const href = paren > 0 ? src.slice(close + 2, paren).trim() : "";
        if (href && !/\s/.test(href)) {
          flush();
          out.push({ kind: "link", href, children: parseInline(src.slice(i + 1, close)) });
          i = paren + 1;
          continue;
        }
      }
      text += c;
      i++;
      continue;
    }
    if (c === "*") {
      const marker = src[i + 1] === "*" ? "**" : "*";
      const start = i + marker.length;
      if (start < src.length && !/\s/.test(src[start])) {
        const end = findCloser(src, start, marker);
        if (end > start) {
          flush();
          out.push({ kind: marker === "**" ? "strong" : "em", children: parseInline(src.slice(start, end)) });
          i = end + marker.length;
          continue;
        }
      }
      text += marker;
      i += marker.length;
      continue;
    }
    text += c;
    i++;
  }
  flush();
  return out;
}

function runLength(src: string, at: number, ch: string): number {
  let n = 0;
  while (src[at + n] === ch) n++;
  return n;
}

/** The start of the next run of exactly `run` backticks from `from`, or -1. */
function findBackticks(src: string, from: number, run: number): number {
  for (let j = from; j < src.length; j++) {
    if (src[j] !== "`") continue;
    const n = runLength(src, j, "`");
    if (n === run) return j;
    j += n - 1;
  }
  return -1;
}

/** The `]` closing the `[` at `open`, skipping code spans and nested brackets, or -1. */
function matchBracket(src: string, open: number): number {
  let depth = 0;
  for (let j = open; j < src.length; j++) {
    const c = src[j];
    if (c === "\\") j++;
    else if (c === "`") {
      const run = runLength(src, j, "`");
      const end = findBackticks(src, j + run, run);
      if (end >= 0) j = end + run - 1;
      else j += run - 1;
    } else if (c === "[") depth++;
    else if (c === "]" && --depth === 0) return j;
  }
  return -1;
}

/** Where `marker` closes emphasis opened before `from`: not after a space, and a single * never half of a **. */
function findCloser(src: string, from: number, marker: "*" | "**"): number {
  for (let j = from; j < src.length; j++) {
    const c = src[j];
    if (c === "\\") {
      j++;
      continue;
    }
    if (c === "`") {
      const run = runLength(src, j, "`");
      const end = findBackticks(src, j + run, run);
      j = (end >= 0 ? end + run : j + run) - 1;
      continue;
    }
    if (c === "[") {
      // A link's text is its own: emphasis does not close inside it.
      const close = matchBracket(src, j);
      if (close > 0) {
        j = close;
        continue;
      }
    }
    if (c !== "*") continue;
    const run = runLength(src, j, "*");
    if (/\s/.test(src[j - 1])) {
      j += run - 1;
      continue;
    }
    // A run of three closes both: the inner emphasis first, as GitHub reads it.
    if (marker === "**" && run === 3) return j + 1;
    if (marker === "**" && run === 2) return j;
    if (marker === "*" && run === 1) return j;
    if (marker === "*" && run === 3) return j + 2;
    j += run - 1;
  }
  return -1;
}

export function plainText(nodes: Inline[]): string {
  return nodes.map((node) => (node.kind === "text" || node.kind === "code" ? node.text : plainText(node.children))).join("");
}

/**
 * A heading's anchor as GitHub makes it: lowercased, punctuation dropped, each
 * space a hyphen. So `## In the browser — selecta.eigenomar.com` is
 * `in-the-browser--selectaeigenomarcom`, and a link written for GitHub finds
 * the same heading here.
 */
export function slug(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

/** GitHub numbers a repeated heading's anchor: `steps`, `steps-1`, `steps-2`. */
function uniqueSlug(text: string, seen: Map<string, number>): string {
  const original = slug(text);
  let id = original;
  while (seen.has(id)) {
    const count = (seen.get(original) ?? 0) + 1;
    seen.set(original, count);
    id = `${original}-${count}`;
  }
  seen.set(id, 0);
  return id;
}

/** Every block, nested ones included, in document order. */
export function allBlocks(blocks: Block[]): Block[] {
  const out: Block[] = [];
  const walk = (list: Block[]) => {
    for (const b of list) {
      out.push(b);
      if (b.kind === "box" || b.kind === "fold") walk(b.children);
      else if (b.kind === "list") b.items.forEach(walk);
    }
  };
  walk(blocks);
  return out;
}

/** Every heading's anchor in the document. */
export function headingIds(doc: GuideDoc): string[] {
  return allBlocks(doc.blocks).flatMap((b) => (b.kind === "heading" ? [b.id] : []));
}

/** Every link's target in the document, in order. */
export function linkTargets(doc: GuideDoc): string[] {
  const out: string[] = [];
  const inline = (nodes: Inline[]) => {
    for (const node of nodes) {
      if (node.kind === "link") out.push(node.href);
      if (node.kind === "strong" || node.kind === "em" || node.kind === "link") inline(node.children);
    }
  };
  for (const b of allBlocks(doc.blocks)) {
    if (b.kind === "heading" || b.kind === "paragraph") inline(b.children);
  }
  return out;
}
