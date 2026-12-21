// /refund/ — how to cancel, what gets refunded, and the Deadline Pass's terms.
import { LegalPage } from "./LegalPage";
import type { PageContent, Route, SiteConfig } from "@/lib/content";

type Props = { route: Route; content: PageContent; config: SiteConfig };

export default function RefundPage(props: Props) {
  return <LegalPage {...props} />;
}
