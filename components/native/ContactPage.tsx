// /contact/ — the page where a visitor reaches the site's owner: the form is
// the eye's landing point, under the page's one-line title, before every word
// of explanation. The words under it answer what to write about, what to
// include and what the owner cannot help with, in the copy's own order. Each
// section renders by the shape its copy carries (prose or a points list),
// never by id, so the owner can reorder sections from the Studio.
import { HeroTool, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContactForm } from "@/components/site/ContactForm";
import { renderInline } from "@/lib/rich-text";
import { uiStringsFor } from "@/lib/ui-strings";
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

export default function ContactPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language);
  const cta = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <HeroTool id="write-to-us" title={content.h1} intro={content.heroText}>
          <ContactForm t={t} path={route.path} />
        </HeroTool>
        {cta ? (
          <div className="ss-page-shell ss-cta-row">
            <a
              className={cta.primary ? "ss-primary ss-cta-primary" : "ss-link"}
              href={cta.href === route.path ? "#contact-form" : cta.href}
              data-cta={cta.primary ? "primary" : undefined}
            >
              {cta.label}
            </a>
          </div>
        ) : null}
        {(content.sections ?? []).map((section) => sectionNode(section))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
