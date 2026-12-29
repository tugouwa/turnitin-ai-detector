/* /pricing/ — the conventional, scannable pricing page: the three plans under
// a monthly/annual switch, each plan named and priced exactly as the pricing
// contract sells it (Free $0; Plus $7.99/month, first month $1.99; Plus
// $59.99/year; Pro $14.99/month; Pro $99.99/year — each yearly price beside
// its monthly plan), one comparison table and the billing questions. Approved
// copy lives in content/pricing.json. The site launches free-first: the
// check on the home page is the product today, so the paid plans are listed
// with their contract figures but carry no buy control until payments are
// connected — "Coming soon" in place of a checkout link.
*/
import { Closing, Faq, PlanCard, Plans, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { formatDateLabel } from "@/lib/date-format";
import type { PageContent, PageSection, PageTable, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** The card's feature list is the plan's own copy, one sentence per row. */
function featureList(body: string): string[] {
  return body
    .split(". ")
    .map((sentence, index, all) => (index === all.length - 1 ? sentence.replace(/\.$/, "") : sentence))
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/** Paid plans are listed but not purchasable while the site is free-first. */
function ComingSoon() {
  return <span className="ss-plan-coming">Coming soon</span>;
}

/** The comparison table: the recommended column tinted; on a phone each row
 *  becomes a labelled card. */
function ComparisonTable({ table }: { table: PageTable }) {
  return (
    <div className="ss-scroll">
      <table className="p-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((column, i) => (
              <th key={i} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r}>
              <th scope="row">{row.cells[0]}</th>
              {row.cells.slice(1).map((cell, i) => (
                <td key={i} data-label={table.columns[i + 1]}>
                  {inline(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function PricingPage({ route, content, config }: Props) {
  const section = (id: string): PageSection | undefined => (content.sections ?? []).find((s) => s.id === id);
  const plans = section("plans");
  const comparison = section("comparison");
  const faq = section("faq");
  const closing = section("cta");
  const planBody = (title: string): string => plans?.items?.find((item) => item.title === title)?.body ?? "";
  const freeFeatures = featureList(planBody("Free"));
  const plusFeatures = featureList(planBody("Plus"));
  const proFeatures = featureList(planBody("Pro"));

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="ss-lines">
          <div className="ss-container">
            <div className="ss-page-head">
              <h1>{content.h1}</h1>
              <p className="ss-page-lede">{inline(content.heroText)}</p>
              {content.lastUpdated ? (
                <p className="ss-updated">
                  Last updated{" "}
                  <time dateTime={content.lastUpdated}>{formatDateLabel(content.lastUpdated)}</time>
                </p>
              ) : null}
            </div>
          </div>
        </div>
        {plans ? (
          <Section id={plans.id} title={plans.title} lead={plans.body}>
            <Plans periods={{ month: "Monthly", year: "Yearly", label: "Billing period" }}>
              <PlanCard
                name="Free"
                price="$0"
                features={freeFeatures}
                action={<a className="ss-secondary" href="/">Start free on the home page</a>}
              />
              <PlanCard
                name={<>Plus<span className="ss-plan-rec">Recommended</span></>}
                billing="month"
                featured
                price="$7.99"
                period="per month"
                terms="First month $1.99, new customers only."
                features={plusFeatures}
                action={<ComingSoon />}
              />
              <PlanCard
                name="Plus"
                billing="year"
                featured
                price="$59.99"
                period="per year"
                terms="Billed yearly."
                action={<ComingSoon />}
              />
              <PlanCard
                name="Pro"
                billing="month"
                price="$14.99"
                period="per month"
                features={proFeatures}
                action={<ComingSoon />}
              />
              <PlanCard
                name="Pro"
                billing="year"
                price="$99.99"
                period="per year"
                terms="Billed yearly."
                action={<ComingSoon />}
              />
            </Plans>
          </Section>
        ) : null}
        {comparison?.table ? (
          <Section id={comparison.id} title={comparison.title} lead={comparison.body}>
            <ComparisonTable table={comparison.table} />
          </Section>
        ) : null}
        {faq?.items?.length ? (
          <Section id={faq.id} title={faq.title} lead={faq.body}>
            <Faq items={faq.items.map((item) => ({ question: item.title, answer: item.body }))} />
          </Section>
        ) : null}
        {closing ? (
          <Closing
            id={closing.id}
            title={closing.title}
            line={closing.body}
            action={<a className="ss-primary" href="/">Start free on the home page</a>}
          />
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
