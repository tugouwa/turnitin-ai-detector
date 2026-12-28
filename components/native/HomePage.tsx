// The home page: the tool is the first screen — one compact headline, the
// paste-and-check loop, and nothing else above it. The sections below it
// render content/home.json's sections in the array's order, so the owner can
// reorder them from the Studio without a code change.

import { Cards, Closing, Faq, HeroTool, Points, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { AiTextCheckTool } from "./AiTextCheckTool";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { renderInline } from "@/lib/rich-text";
import type { PageContent, PageSection } from "@/lib/content";
import type { Route, SiteConfig } from "@/lib/site-config";
import { formatDateLabel } from "@/lib/date-format";
import type { ReactNode } from "react";

function sectionNode(section: PageSection, t: UiStrings): ReactNode {
  if (section.id === "closing") {
    return (
      <Closing
        key={section.id}
        id={section.id}
        title={section.title}
        line={renderInline(section.body, "closing-line")}
        action={
          <a className="ss-primary" href="#check">
            {t.pasteLabel}
          </a>
        }
      />
    );
  }
  const items = section.items ?? [];
  const isTool = section.id === "tool";
  return (
    <Section
      key={section.id}
      id={isTool ? "how-to-check" : section.id}
      title={section.title}
      lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}
    >
      {isTool && section.steps ? (
        <div className="ss-steps">
          {section.steps.map((step) => (
            <div className="ss-step" key={step.title}>
              <h3>{step.title}</h3>
              <p>{renderInline(step.body, `step-${step.title}`)}</p>
            </div>
          ))}
        </div>
      ) : null}
      {isTool ? (
        <figure className="ss-figure ss-result-shape">
          <div className="ss-result-demo" aria-hidden="true">
            <div className="ss-demo-row">
              <span className="ss-demo-label">{t.resultLabel}</span>
              <span className="ss-demo-track"><span className="ss-demo-fill" style={{ width: "18%" }} /></span>
              <span className="ss-demo-chip">{t.bandLow}</span>
            </div>
            <div className="ss-demo-row">
              <span className="ss-demo-label">{t.flagsHeading}</span>
              <span className="ss-demo-track">
                <span className="ss-demo-fill ss-demo-flag" style={{ width: "40%" }} />
                <span className="ss-demo-fill ss-demo-flag ss-demo-flag-mid" style={{ width: "18%" }} />
              </span>
            </div>
            <div className="ss-demo-scale" data-label={t.bandScaleLabel}>
              <span>{t.bandLow}</span>
              <span>{t.bandMid}</span>
              <span>{t.bandHigh}</span>
            </div>
          </div>
          <figcaption>
            What one scan returns: the overall band above, a flag on every suspect paragraph, and the readout of what moved the score — exactly what the tool at the top of this page draws.
          </figcaption>
        </figure>
      ) : null}
      {section.id === "what-this-is" ? (
        <figure className="ss-figure">
          <img
            src="/images/student-reviewing-draft.png"
            alt={t.figureAlt}
            width={1200}
            height={675}
            loading="lazy"
          />
          <figcaption>{t.figureCaption}</figcaption>
        </figure>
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
  const rest = sections.filter((section) => section.id !== "closing");
  const faq = content.faq ?? [];
  const updated = content.lastUpdated
    ? formatDateLabel(content.lastUpdated)
    : "";
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <HeroTool id="check" title={content.h1} intro={content.heroText}>
          <AiTextCheckTool strings={t} language={config.language || "en"} />
        </HeroTool>
        {updated ? (
          <div className="ss-page-shell">
            <p className="ss-updated">
              Last updated{" "}
              <time dateTime={content.lastUpdated}>{updated}</time>
            </p>
          </div>
        ) : null}
        {rest.map((section) => sectionNode(section, t))}
        {faq.length ? (
          <Section id="faq" title={t.faqHeading}>
            <Faq items={faq.map((item) => ({ ...item, key: item.question }))} />
          </Section>
        ) : null}
        {closing ? sectionNode(closing, t) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
