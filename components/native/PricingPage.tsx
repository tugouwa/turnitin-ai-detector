// /pricing/ — the page where a student compares plans before a deadline: the
// tiers side by side with the contract's own prices and limits, the limits
// table, the payment trust note, billing questions, and the hand back to the
// free check. Paid checkout is paused for this site, so the page sells
// nothing: no buy control exists, and the one action is the free check.
import { Section, Faq, Closing, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { renderInline } from "@/lib/rich-text";
import { resolveHref } from "@/lib/content";
import { formatDateLabel } from "@/lib/date-format";
import type { PageContent, PageSection, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

function splitFirstSentence(body: string): { lead: string; rest: string[] } {
  const text = String(body ?? "").trim();
  const match = text.match(/^([\s\S]*?[.!?])(?:\s+|$)/);
  if (!match) return { lead: text, rest: [] };
  const rest = text.slice(match[0].length).trim();
  return { lead: match[1], rest: rest ? rest.split(/(?<=[.!?])\s+/) : [] };
}

function planCard(item: { title: string; body: string }) {
  const { lead, rest } = splitFirstSentence(item.body);
  const key = item.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  return (
    <article key={key} className="ss-plan">
      <h3>{item.title}</h3>
      <p className="ss-plan-price">{renderInline(lead, `${key}-lead`)}</p>
      {rest.length ? (
        <ul>
          {rest.map((line, index) => (
            <li key={index}>{renderInline(line, `${key}-${index}`)}</li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

function plansNode(section: PageSection) {
  return (
    <Section key={section.id} id={section.id} title={section.title} lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}>
      <div className="ss-plans">{(section.items ?? []).map((item) => planCard(item))}</div>
    </Section>
  );
}

// An item section other than "plans" is a walk-through, not a price list: its
// items are numbered steps, set with the kit's points list in one column so the
// order of the example stays readable (data-columns="1" is the default column).
function stepsNode(section: PageSection) {
  const items = section.items ?? [];
  return (
    <Section key={section.id} id={section.id} title={section.title} lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}>
      <div className="ss-set">
        <ol className="ss-points" data-columns="1">
          {items.map((item, index) => (
            <li key={item.title}>
              <div className="ss-point">
                <strong className="ss-point-title">{item.title}.</strong>{" "}
                <span>{inline(item.body)}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

function tableNode(section: PageSection) {
  const table = section.table;
  if (!table) return null;
  return (
    <Section key={section.id} id={section.id} title={section.title} lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}>
      <div className="ss-scroll">
        <table>
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              <th scope="col" aria-label="Feature" />
              {table.columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <th scope="row">{row.cells[0]}</th>
                {row.cells.slice(1).map((cell, cellIndex) => (
                  <td key={cellIndex}>{renderInline(cell, `cell-${rowIndex}-${cellIndex}`)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

export default function PricingPage({ route, content, config }: Props) {
  const faq = content.faq ?? [];
  const cta = content.ctas[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="ss-page-head">
          <div className="ss-page-shell">
            <h1>{content.h1}</h1>
            {content.heroText ? <p className="ss-page-lede">{renderInline(content.heroText, "hero")}</p> : null}
          </div>
        </div>
        {content.lastUpdated ? (
          <div className="ss-page-shell">
            <p className="ss-updated">
              Last updated{" "}
              <time dateTime={content.lastUpdated}>{formatDateLabel(content.lastUpdated)}</time>
            </p>
          </div>
        ) : null}
        {(content.sections ?? []).map((section) => {
          if (section.table) return tableNode(section);
          if (section.id === "plans" && section.items?.length) return plansNode(section);
          if (section.items?.length) return stepsNode(section);
          if (section.id === "faq") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined}>
                {faq.length ? <Faq items={faq} /> : null}
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body ? renderInline(section.body, `sec-${section.id}`) : undefined} />
          );
        })}
        {cta ? (
          <Closing
            id="end"
            title={cta.label}
            line={
              <span>
                Wondering what the score actually reads? See{" "}
                <a href={resolveHref("/methodology/", config.routes)}>how AI detection works</a>.
              </span>
            }
            action={
              <a className="ss-primary" href={resolveHref(cta.href, config.routes)}>
                {cta.label}
              </a>
            }
          />
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
