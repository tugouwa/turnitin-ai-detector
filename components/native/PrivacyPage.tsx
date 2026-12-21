// /privacy/ — the visitor is checking what happens to their text before they
// paste it. Its sections are short prose; the page answers in one quiet read.
import { LegalPage } from "./LegalPage";
import type { PageContent, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function PrivacyPage(props: Props) {
  return <LegalPage {...props} />;
}
