// The policy pages' shared composition (privacy, terms, cookies, refund): a
// calm reading column under one display heading. The opening answers the
// visit's one question in its lede and hands the reader their next step (the
// page's one primary link); the page's own sections follow in their array
// order — a section renders by the shape its copy carries (prose, a points
// list), never by id, so the owner can reorder sections from the Studio. The
// questions that remain come last as a definition list. These pages are read,
// not decorated: their one accent is the links the copy itself carries.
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
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="ss-page-head">
          <div className="ss-page-shell">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="ss-page-lede">{renderInline(content.heroText, "hero")}</p>
            ) : null}
            {cta ? (
              <p className="ss-legal-cta">
                <a className="ss-primary" href={cta.href}>{cta.label}</a>
              </p>
            ) : null}
          </div>
        </div>
        {(content.sections ?? []).map((section) => sectionNode(section))}
        {content.faq?.length ? (
          <Section id="faq">
            <dl className="ss-legal-faq">
              {content.faq.map((item, index) => (
                <div key={index} className="ss-faq-pair">
                  <dt>{renderInline(item.question, `faq-q-${index}`)}</dt>
                  <dd>{renderInline(item.answer, `faq-a-${index}`)}</dd>
                </div>
              ))}
            </dl>
          </Section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
