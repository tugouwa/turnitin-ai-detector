// The policy pages' shared composition (privacy, terms, cookies, refund): a
// calm reading column under one display heading, the page's own sections in
// their array order — a section renders by the shape its copy carries (prose,
// a points list), never by id, so the owner can reorder sections from the
// Studio. The pages' one accent is the links the copy itself carries; these
// pages are read, not decorated.
import { Section, Points } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderInline } from "@/lib/rich-text";
import type { PageContent, PageSection, Route, SiteConfig } from "@/lib/content";

type Props = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

function sectionNode(section: PageSection) {
  const body = section.body
    ? renderInline(section.body, `sec-${section.id}`)
    : undefined;
  return (
    <Section key={section.id} id={section.id} title={section.title} lead={body}>
      {section.items?.length ? (
        <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
      ) : null}
    </Section>
  );
}

export function LegalPage({ route, content, config }: Props) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="ss-page-head">
          <div className="ss-page-shell">
            <h1>{content.h1}</h1>
            {content.description ? (
              <p className="ss-page-lede">{content.description}</p>
            ) : null}
          </div>
        </div>
        {(content.sections ?? []).map((section) => sectionNode(section))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
