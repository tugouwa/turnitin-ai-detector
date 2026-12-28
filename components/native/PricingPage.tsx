// /pricing/ — the conventional, scannable pricing page: the three plans side
// by side under a monthly/annual switch, each card led by the price the buyer
// pays today (the $1.99 first month on Plus, the monthly average on the
// yearly cards), one comparison table and the billing questions. Approved
// copy lives in content/pricing.json; the figures and checkout targets come
// from the pricing contract (Plus $7.99/mo or $59.99/yr with a $1.99 first
// month for new customers; Pro $14.99/mo or $99.99/yr). Every paid plan's
// button is its own checkout link.
import type { ReactNode } from "react";
import { Closing, Faq, PlanCard, Plans, Section, inline } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent, PageSection, PageTable, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

/** The site's entry offer: Plus monthly with the $1.99 first month. */
const ENTRY_OFFER = "plus-intro";

/** One checkout link, marked for the selling funnel. */
function CheckoutLink({
  product,
  label,
  tone = "secondary",
  offer,
}: {
  product: string;
  label: string;
  tone?: "primary" | "secondary";
  offer?: string;
}) {
  return (
    <a
      href={`/api/pay/checkout?plan=${product}`}
      className={tone === "primary" ? "ss-primary" : "ss-secondary"}
      data-shipsite-checkout=""
      data-product={product}
      data-shipsite-cta=""
      data-shipsite-moment="page"
      data-shipsite-offer={offer}
    >
      {label}
    </a>
  );
}

/** The card's feature list is the plan's own copy, one sentence per row. */
function featureList(body: string): string[] {
  return body
    .split(". ")
    .map((sentence, index, all) => (index === all.length - 1 ? sentence.replace(/\.$/, "") : sentence))
    .map((sentence) => sentence.trim())
    .filter(Boolean);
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
        <div className="ss-container">
          <div className="ss-page-head">
            <h1>{content.h1}</h1>
            <p className="ss-page-lede">{inline(content.heroText)}</p>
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
                price={<>$1.99<del className="p-strike">$7.99</del></>}
                period="first month"
                terms="then $7.99/mo. New customers only."
                features={plusFeatures}
                action={
                  <>
                    <CheckoutLink product="plus" offer={ENTRY_OFFER} tone="primary" label="Upgrade to Plus" />
                    <span className="ss-plan-terms p-plan-save">Saves $6.00 on the first month.</span>
                  </>
                }
              />
              <PlanCard
                name="Plus"
                billing="year"
                featured
                price={<>$5.00<span className="p-save">Save 37%</span></>}
                period="per month"
                terms="$59.99 a year, billed yearly."
                features={plusFeatures}
                action={
                  <>
                    <CheckoutLink product="plus-annual" tone="primary" label="Upgrade to Plus" />
                    <span className="ss-plan-terms p-plan-save">Save $35.89 compared to monthly.</span>
                  </>
                }
              />
              <PlanCard
                name="Pro"
                billing="month"
                price="$14.99"
                period="per month"
                features={proFeatures}
                action={
                  <>
                    <CheckoutLink product="pro" label="Choose Pro" />
                    <span className="ss-plan-terms p-plan-save">No difference compared to monthly.</span>
                  </>
                }
              />
              <PlanCard
                name="Pro"
                billing="year"
                price={<>$8.33<span className="p-save">Save 44%</span></>}
                period="per month"
                terms="$99.99 a year, billed yearly."
                features={proFeatures}
                action={
                  <>
                    <CheckoutLink product="pro-annual" label="Choose Pro" />
                    <span className="ss-plan-terms p-plan-save">Save $79.89 compared to monthly.</span>
                  </>
                }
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
