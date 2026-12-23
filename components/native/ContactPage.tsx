// /contact/ — the one monitored channel: the form is where the eye lands, the
// page's own sections follow it (what the form is for, the four kinds of
// message, what cannot be helped with). The form posts to the site's own
// Worker, which stores the message in D1 and the status line says so.
import { Section, Points } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContactForm } from "@/components/site/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderInline } from "@/lib/rich-text";
import type { PageContent, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function ContactPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language);
  const topicSection = (content.sections ?? []).find(
    (section) => section.id === "what-to-write-about",
  );
  const topics = topicSection?.items ?? [];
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
        <div className="ss-form-wrap">
          <ContactForm t={t} topics={topics} path={route.path} />
        </div>
        {(content.sections ?? []).map((section) => (
          <Section
            key={section.id}
            id={section.id}
            title={section.title}
            lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}
          >
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ title: item.title, text: item.body }))} />
            ) : null}
          </Section>
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
