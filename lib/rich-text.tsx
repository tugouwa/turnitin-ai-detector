// Approved page copy arrives as plain text with a few inline conventions:
// paragraphs split on blank lines, [text](href) links and **bold**. This
// renders exactly those, nothing else — content/*.json is trusted copy, and
// the renderer creates elements instead of injecting markup, so nothing in
// it can smuggle attributes through.

import type { ReactNode } from "react";

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/;
const BOLD = /\*\*([^*]+)\*\*/;

/** One run of text with its links and bold spans as elements. */
export function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let k = 0;
  while (rest.length > 0) {
    const link = LINK.exec(rest);
    const bold = BOLD.exec(rest);
    const useLink = Boolean(link) && (!bold || (link?.index ?? 0) <= (bold?.index ?? 0));
    if (useLink && link) {
      if (link.index > 0) nodes.push(rest.slice(0, link.index));
      nodes.push(
        <a key={`${keyPrefix}-${k++}`} href={link[2]}>
          {link[1]}
        </a>,
      );
      rest = rest.slice(link.index + link[0].length);
    } else if (bold) {
      if (bold.index > 0) nodes.push(rest.slice(0, bold.index));
      nodes.push(<strong key={`${keyPrefix}-${k++}`}>{bold[1]}</strong>);
      rest = rest.slice(bold.index + bold[0].length);
    } else {
      nodes.push(rest);
      break;
    }
  }
  return nodes;
}

/** A body field as paragraphs (blank-line separated), links and bold rendered. */
export function renderRichText(body: string, keyPrefix = "rt"): ReactNode[] {
  return body
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0)
    .map((paragraph, index) => (
      <p key={`${keyPrefix}-${index}`}>{renderInline(paragraph, `${keyPrefix}-${index}`)}</p>
    ));
}
