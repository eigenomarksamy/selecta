import { useEffect, useState } from "react";
import { ErrorBox } from "../components";
import { guideSource } from "./content.ts";
import { anchorId, guideHash, type HowTo } from "./links.ts";
import { parseGuide, type GuideDoc } from "./markdown.ts";
import { GuideBlocks } from "./Markdown.tsx";

type Loaded = { page: string; doc: GuideDoc } | { page: string; error: unknown };

/**
 * The guide (plan, DOC11): `#/guide` is its index, docs/guide/README.md, and
 * `#/guide/<page>` a how-to, with `?section=` for a heading, since the router
 * owns the `#`. Opening a page or a section moves the focus to its heading, so
 * a keyboard carries on from there.
 */
export function GuidePage({ page, section }: { page: string; section: string | null }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let live = true;
    const source = guideSource(page);
    if (!source) {
      setLoaded({ page, error: new Error(`The guide has no page "${page}".`) });
      return;
    }
    source.then(
      (text) => live && setLoaded({ page, doc: parseGuide(text) }),
      (error: unknown) => live && setLoaded({ page, error }),
    );
    return () => {
      live = false;
    };
  }, [page]);

  const doc = loaded && loaded.page === page && "doc" in loaded ? loaded.doc : null;
  useEffect(() => {
    if (!doc) return;
    const heading =
      (section && document.getElementById(anchorId(section))) || document.querySelector<HTMLElement>(".guide-body h1");
    heading?.focus();
    if (!section) document.querySelector(".content")?.scrollTo({ top: 0 });
  }, [doc, section]);

  if (!loaded || loaded.page !== page) return <div className="muted">Loading…</div>;
  return (
    <div className="page guide">
      {page && (
        <div className="crumbs">
          <a href={guideHash("")}>guide</a>
          {doc && <> / {doc.title}</>}
        </div>
      )}
      {"error" in loaded ? (
        <>
          <ErrorBox error={loaded.error} />
          <p>
            <a href={guideHash("")}>Every how-to</a>
          </p>
        </>
      ) : (
        <article className="guide-body">
          <GuideBlocks blocks={loaded.doc.blocks} page={page} />
        </article>
      )}
    </div>
  );
}

/** A link to a how-to, from the part of the page it explains. */
export function HowToLink({ howTo }: { howTo: HowTo | undefined }) {
  if (!howTo) return null;
  return (
    <a className="howto-link" href={guideHash(howTo.page)}>
      How-to: {howTo.title}
    </a>
  );
}
