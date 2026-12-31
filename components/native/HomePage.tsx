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

// The two rooms of a submission, drawn in code: where the institutional scan
// runs versus where this browser check runs. The labels reuse the section's
// own facts; the figure is the page's visual anchor under the prose.
function RoomsFigure() {
  return (
    <figure className="ss-rooms">
      <div>
        <h3>The institution&apos;s side</h3>
        <p>You hand in the file. Turnitin scans it. The indicator reaches the instructor, and the grade depends on it.</p>
      </div>
      <div data-yours="">
        <h3>Your side, in this tab</h3>
        <p>You paste the draft. The check runs in your browser. The first reader of the score is you.</p>
      </div>
      <figcaption>Same draft, two places it can be read — before or after submission.</figcaption>
    </figure>
  );
}

/** A section's table, drawn as the kit's wide element so the prose sits beside it. */
function sectionTable(section: PageSection): ReactNode {
  const table = section.table;
  if (!table) return null;
  return (
    <table>
      {table.caption ? <caption>{table.caption}</caption> : null}
      <thead>
        <tr>
          {table.columns.map((column) => (
            <th scope="col" key={column}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, rowIndex) => (
          <tr key={row.cells[0] ?? rowIndex}>
            {row.cells.map((cell, cellIndex) => (
              <td key={cellIndex}>{renderInline(cell, `table-${section.id}-${rowIndex}-${cellIndex}`)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function sectionNode(section: PageSection, t: UiStrings): ReactNode {
  const items = section.items ?? [];
  // "How the check works" puts its three steps in the Section's aside slot,
  // beside the prose, so the lead column never sits alone with an empty half
  // beside it; the score-guide table follows the prose at the flow's width.
  const stepsAside =
    section.id === "how-it-works" && section.steps ? (
      <div className="ss-steps">
        {section.steps.map((step) => (
          <div className="ss-step" key={step.title}>
            <h3>{step.title}</h3>
            <p>{renderInline(step.body, `step-${step.title}`)}</p>
          </div>
        ))}
      </div>
    ) : null;
  return (
    <Section
      key={section.id}
      id={section.id}
      title={section.title}
      lead={stepsAside ? undefined : section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}
      aside={stepsAside ?? sectionTable(section)}
    >
      {stepsAside && section.body ? <p>{renderInline(section.body, `sec-${section.id}`)}</p> : null}
      {section.id === "who-this-is-for" ? <RoomsFigure /> : null}
      {stepsAside ? sectionTable(section) : null}
      {section.id === "limitations" && items.length >= 3 ? (
        <table>
          <thead>
            <tr>
              <th scope="col">What can go wrong</th>
              <th scope="col">How to read it</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={item.title ?? index}>
                <th scope="row">{item.title}</th>
                <td>{item.body ? renderInline(item.body, `limit-${section.id}-${index}`) : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : items.length >= 3 ? (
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
