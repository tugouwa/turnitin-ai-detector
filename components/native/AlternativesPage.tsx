// /alternatives/ — the comparison page: why Turnitin itself cannot check a
// draft, the two verified free rivals and this site's browser check side by
// side, and how to read any score. Words come from content/alternatives.json
// and are rendered as they are; the layout is the site's own (Section, Cards,
// Faq, Closing), the same family as /methodology/.
import type { ReactNode } from "react";

import { Cards, Closing, Faq, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { resolveHref } from "@/lib/content";
import type { PageContent, PageSection, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

// The same inline conventions as the other article pages (links, **bold**) plus
// a single-asterisk emphasis span the copy uses; words are never changed.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/;
const BOLD = /\*\*([^*]+)\*\*/;
const ITALIC = /\*([^*\n]+)\*/;

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let k = 0;
  while (rest.length > 0) {
    const link = LINK.exec(rest);
    const bold = BOLD.exec(rest);
    const italic = ITALIC.exec(rest);
    const candidates = [link, bold, italic].filter((m): m is RegExpExecArray => m !== null);
    if (candidates.length === 0) {
      nodes.push(rest);
      break;
    }
    const match = candidates.sort((a, b) => a.index - b.index)[0];
    const tag = match === link ? "a" : match === bold ? "strong" : "em";
    if (match.index > 0) nodes.push(rest.slice(0, match.index));
    if (tag === "a") {
      nodes.push(
        <a key={`${keyPrefix}-${k++}`} href={match[2]}>
          {match[1]}
        </a>,
      );
    } else if (tag === "strong") {
      nodes.push(<strong key={`${keyPrefix}-${k++}`}>{match[1]}</strong>);
    } else {
      nodes.push(<em key={`${keyPrefix}-${k++}`}>{match[1]}</em>);
    }
    rest = rest.slice(match.index + match[0].length);
  }
  return nodes;
}

// A body field as blocks: blank-line separated paragraphs, `>` blockquotes and
// `1.` numbered lists rendered as the elements they are written as.
function bodyBlocks(body: string, keyPrefix: string): ReactNode[] {
  return body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => {
      const key = `${keyPrefix}-${index}`;
      const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
      if (lines.length > 0 && lines.every((line) => line.startsWith(">"))) {
        return (
          <blockquote key={key}>
            {lines.map((line, lineIndex) => (
              <p key={`${key}-${lineIndex}`}>{inline(line.replace(/^>\s?/, ""), `${key}-${lineIndex}`)}</p>
            ))}
          </blockquote>
        );
      }
      if (lines.length > 0 && lines.every((line) => /^\d+\.\s/.test(line))) {
        return (
          <ol key={key}>
            {lines.map((line, lineIndex) => (
              <li key={`${key}-${lineIndex}`}>{inline(line.replace(/^\d+\.\s/, ""), `${key}-${lineIndex}`)}</li>
            ))}
          </ol>
        );
      }
      return <p key={key}>{inline(block, key)}</p>;
    });
}

function cardNode(item: { title?: string; body?: string }, sectionId: string, index: number) {
  const key = `${sectionId}-${index}`;
  return (
    <article key={key} className="ss-card">
      {item.title ? <h3>{item.title}</h3> : null}
      {item.body ? <p>{inline(item.body, key)}</p> : null}
    </article>
  );
}

// Two rooms of a submission, drawn in code: where the institutional scan runs
// versus where this browser check runs. The labels reuse the section's own
// facts; the figure is the anchor under the prose.
function RoomsFigure() {
  return (
    <figure className="ss-rooms">
      <div>
        <h3>The institutional scan</h3>
        <p>Work is handed in, then scanned. The AI indicator appears in the instructor&apos;s report.</p>
      </div>
      <div data-yours="">
        <h3>The free check in this tab</h3>
        <p>You paste a draft, and a score with flags comes back in your browser. Nobody but you sees it.</p>
      </div>
      <figcaption>Where a scan runs decides who sees its score.</figcaption>
    </figure>
  );
}

// A three-item section reads as rows, not as three narrow cards: the words
// stay as they are and the text gets room to line up.
function rowTable(section: PageSection) {
  return (
    <table className="ss-compare">
      <tbody>
        {(section.items ?? []).map((item, index) => (
          <tr key={item.title ?? index}>
            <th scope="row">{item.title}</th>
            <td>{item.body ? <p>{inline(item.body, `cmp-${section.id}-${index}`)}</p> : null}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function sectionNode(section: PageSection) {
  const body = section.body ?? "";
  const lead = body && !body.includes("\n") ? inline(body, `sec-${section.id}`) : undefined;
  const blocks = body.includes("\n") ? bodyBlocks(body, `sec-${section.id}`) : null;
  const cards = section.items?.length ? (
    <Cards>{section.items.map((item, index) => cardNode(item, section.id, index))}</Cards>
  ) : null;

  // The comparison: rows, not three narrow cards.
  if ((section.items?.length ?? 0) === 3) {
    return (
      <Section key={section.id} id={section.id} title={section.title} lead={lead}>
        {blocks}
        {rowTable(section)}
      </Section>
    );
  }

  // The free detectors against the institutional tool: the two rooms under the prose.
  if (section.id === "institutional-vs-free" || /free detectors vs/i.test(section.title ?? "")) {
    return (
      <Section key={section.id} id={section.id} title={section.title} lead={lead}>
        {blocks}
        <RoomsFigure />
        {cards}
      </Section>
    );
  }

  // The two kinds of mistakes, drawn as the page's definition table; the words
  // move from the paragraph into the pairs they name.
  const pos = body.indexOf("False positives:");
  const neg = body.indexOf("False negatives:");
  if (pos > 0 && neg > pos) {
    const outroAt = body.indexOf("So treat any score");
    const intro = body.slice(0, pos).trim();
    const positives = body.slice(pos + "False positives:".length, neg).trim();
    const negatives = body.slice(neg + "False negatives:".length, outroAt > neg ? outroAt : body.length).trim();
    const outro = outroAt > neg ? body.slice(outroAt).trim() : "";
    return (
      <Section key={section.id} id={section.id} title={section.title} lead={inline(intro, `sec-${section.id}`)}>
        <dl className="ss-kinds">
          <div>
            <dt>False positives</dt>
            <dd>{inline(positives, `kinds-${section.id}-pos`)}</dd>
          </div>
          <div>
            <dt>False negatives</dt>
            <dd>{inline(negatives, `kinds-${section.id}-neg`)}</dd>
          </div>
        </dl>
        {outro ? <p>{inline(outro, `kinds-${section.id}-outro`)}</p> : null}
      </Section>
    );
  }

  // The worked example gets its own panel under the section's prose.
  const exampleAt = body.indexOf("A worked example");
  if (exampleAt > 0) {
    return (
      <Section key={section.id} id={section.id} title={section.title} lead={inline(body.slice(0, exampleAt).trim(), `sec-${section.id}`)}>
        <figure className="ss-example">
          <p>{inline(body.slice(exampleAt).trim(), `example-${section.id}`)}</p>
        </figure>
      </Section>
    );
  }

  return (
    <Section key={section.id} id={section.id} title={section.title} lead={lead}>
      {blocks}
      {cards}
    </Section>
  );
}

export default function AlternativesPage({ route, content, config }: Props) {
  const faq = content.faq ?? [];
  const cta = content.ctas[0];
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="page-head">
          <h1>{content.h1}</h1>
          {content.heroText ? <p className="ss-lede">{inline(content.heroText, "hero")}</p> : null}
          {content.lastUpdated ? (
            <p className="ss-updated">
              Last updated <time dateTime={content.lastUpdated}>{content.lastUpdated}</time>
            </p>
          ) : null}
        </div>
        {(content.sections ?? []).map((section) => sectionNode(section))}
        {faq.length ? (
          <Section id="faq">
            <Faq items={faq} />
          </Section>
        ) : null}
        <Section id="related" title="Related on this site">
          <p>
            Writing as a student? The{" "}
            <a href={resolveHref("/turnitin-ai-detector-for-students/", config.routes)}>
              Turnitin AI detector guide for students
            </a>{" "}
            covers what schools see versus what you see, and a four-step way to pre-check a draft before you
            submit.
          </p>
        </Section>
        {cta ? (
          <Closing
            id="end"
            title={cta.label}
            line={
              <span>
                Free to try, no sign-up. The guide behind the check is on the{" "}
                <a href={resolveHref("/methodology/", config.routes)}>methodology page</a>.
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
