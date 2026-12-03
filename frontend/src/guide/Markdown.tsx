import type { ReactNode } from "react";
import { anchorId, guideHash, resolveLink } from "./links.ts";
import type { Block, Inline } from "./markdown.ts";

/**
 * A guide page's blocks as React elements (plan, DOC11). Nothing is set as
 * HTML: every piece is an element, and the text is text. Code keeps its case
 * (`.as-is`), since it is a command, a path or a file name; the rest is the
 * page's own words, lowercase like the rest of the page.
 */
export function GuideBlocks({ blocks, page }: { blocks: Block[]; page: string }) {
  return (
    <>
      {blocks.map((block, i) => (
        <GuideBlock key={i} block={block} page={page} />
      ))}
    </>
  );
}

function GuideBlock({ block, page }: { block: Block; page: string }) {
  switch (block.kind) {
    case "heading": {
      const content = <Inlines nodes={block.children} page={page} />;
      const id = anchorId(block.id);
      // Focusable from script, so opening a page or a section moves the focus there.
      if (block.level === 1) return <h1 id={id} tabIndex={-1}>{content}</h1>;
      if (block.level === 2) return <h2 id={id} tabIndex={-1}>{content}</h2>;
      return <h3 id={id} tabIndex={-1}>{content}</h3>;
    }
    case "paragraph":
      return (
        <p>
          <Inlines nodes={block.children} page={page} />
        </p>
      );
    case "list": {
      const items = block.items.map((item, i) => (
        <li key={i}>
          {/* An item of one paragraph is its text, as a tight list shows on GitHub. */}
          {item.length === 1 && item[0].kind === "paragraph" ? (
            <Inlines nodes={item[0].children} page={page} />
          ) : (
            <GuideBlocks blocks={item} page={page} />
          )}
        </li>
      ));
      return block.ordered ? <ol start={block.start === 1 ? undefined : block.start}>{items}</ol> : <ul>{items}</ul>;
    }
    case "code":
      return (
        <pre className="guide-code as-is">
          <code>{block.text}</code>
        </pre>
      );
    case "box":
      return (
        <aside className="guide-box">
          <GuideBlocks blocks={block.children} page={page} />
        </aside>
      );
    case "fold":
      return (
        <details className="guide-fold">
          <summary>{block.summary}</summary>
          <GuideBlocks blocks={block.children} page={page} />
        </details>
      );
  }
}

function Inlines({ nodes, page }: { nodes: Inline[]; page: string }): ReactNode {
  return nodes.map((node, i) => {
    switch (node.kind) {
      case "text":
        return node.text;
      case "code":
        return (
          <code key={i} className="as-is">
            {node.text}
          </code>
        );
      case "strong":
        return (
          <strong key={i}>
            <Inlines nodes={node.children} page={page} />
          </strong>
        );
      case "em":
        return (
          <em key={i}>
            <Inlines nodes={node.children} page={page} />
          </em>
        );
      case "link":
        return (
          <GuideLink key={i} href={node.href} page={page}>
            <Inlines nodes={node.children} page={page} />
          </GuideLink>
        );
    }
  });
}

function GuideLink({ href, page, children }: { href: string; page: string; children: ReactNode }) {
  const target = resolveLink(href, page);
  switch (target.kind) {
    case "guide":
      return <a href={guideHash(target.page, target.section)}>{children}</a>;
    case "app":
      return <a href={target.hash}>{children}</a>;
    case "repo":
    case "external":
      // A new tab: leaving this one would lose its jobs, reports and picked folders.
      return (
        <a href={target.url} target="_blank" rel="noreferrer">
          {children}
        </a>
      );
  }
}
