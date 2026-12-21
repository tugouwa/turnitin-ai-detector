// /cookies/ — what the site stores in the browser and what it never stores.
import { LegalPage } from "./LegalPage";
import type { PageContent, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function CookiesPage(props: Props) {
  return <LegalPage {...props} />;
}
