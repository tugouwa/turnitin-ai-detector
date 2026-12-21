// /terms/ — the rules of using the site, read when a visitor or a school
// asks what the service promises. Prose sections with rule lists.
import { LegalPage } from "./LegalPage";
import type { PageContent, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function TermsPage(props: Props) {
  return <LegalPage {...props} />;
}
