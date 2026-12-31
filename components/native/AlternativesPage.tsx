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

function sectionNode(section: PageSection) {
  const lead = section.body && !section.body.includes("\n") ? inline(section.body, `sec-${section.id}`) : undefined;
  return (
    <Section
      key={section.id}
      id={section.id}
      title={section.title}
      lead={lead}
    >
      {section.body && section.body.includes("\n") ? bodyBlocks(section.body, `sec-${section.id}`) : null}
      {section.items?.length ? (
        <Cards>{section.items.map((item, index) => cardNode(item, section.id, index))}</Cards>
      ) : null}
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
