// The home page: the tool is the first screen — one compact headline, the
// paste-and-check loop, and nothing else above it. The sections below it
// render content/home.json's sections in the array's order, so the owner can
// reorder them from the Studio without a code change. The comp draws no
// figure, no demo and no banner: the tool's own result is the proof.

import { Cards, Closing, Faq, HeroTool, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import AiTextCheckTool from "./AiTextCheckTool";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { renderInline } from "@/lib/rich-text";
import type { PageContent, PageSection } from "@/lib/content";
import type { Route, SiteConfig } from "@/lib/site-config";
import { formatDateLabel } from "@/lib/date-format";
import type { ReactNode } from "react";

function sectionNode(section: PageSection, t: UiStrings): ReactNode {
  const items = section.items ?? [];
  return (
    <Section
      key={section.id}
      id={section.id}
      title={section.title}
      lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}
    >
      {section.id === "how-it-works" && section.steps ? (
        <div className="ss-steps">
          {section.steps.map((step) => (
            <div className="ss-step" key={step.title}>
              <h3>{step.title}</h3>
              <p>{renderInline(step.body, `step-${step.title}`)}</p>
            </div>
          ))}
        </div>
      ) : null}
      {items.length >= 3 ? (
        <Cards>
          {items.map((item, index) => (
            <div className="ss-card" key={item.title ?? index}>
              {item.title ? <h3>{item.title}</h3> : null}
              {item.body ? <p>{renderInline(item.body, `card-${section.id}-${index}`)}</p> : null}
            </div>
          ))}
        </Cards>
      ) : items.length > 0 ? (
        <Points items={items} />
      ) : null}
    </Section>
  );
}

export default function HomePage({
  content,
  config,
  route,
}: {
  content: PageContent;
  config: SiteConfig;
  route: Route;
}) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  const closing = sections.find((section) => section.id === "closing");
  const faq = content.faq ?? [];
  const updated = content.lastUpdated ? formatDateLabel(content.lastUpdated) : "";
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" data-page="home">
        <HeroTool id="check" title={content.h1} intro={content.heroText}>
          <AiTextCheckTool strings={t} language={config.language || "en"} />
        </HeroTool>
        {content.ctas.length ? (
          <div className="ss-page-shell ss-cta-row">
            {content.ctas.map((cta) => (
              <a
                key={cta.label}
                className={cta.primary ? "ss-primary ss-cta-primary" : "ss-link"}
                href={cta.href === "/" ? "#tool" : cta.href}
              >
                {cta.label}
              </a>
            ))}
          </div>
        ) : null}
        {updated ? (
          <div className="ss-page-shell">
            <p className="ss-updated">
              Last updated{" "}
              <time dateTime={content.lastUpdated}>{updated}</time>
            </p>
          </div>
        ) : null}
        {sections
          .filter((section) => section.id !== "closing")
          .map((section) => sectionNode(section, t))}
        {faq.length ? (
          <Section id="faq" title={t.faqHeading}>
            <Faq items={faq.map((item) => ({ ...item, key: item.question }))} />
          </Section>
        ) : null}
        {closing ? (
          <Closing
            id={closing.id}
            title={closing.title}
            line={closing.body}
            action={
              <a className="ss-primary" href="#check">
                Paste your draft first
              </a>
            }
          />
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
