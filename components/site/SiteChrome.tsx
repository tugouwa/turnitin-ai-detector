// The site's chrome: the skip link, the header (brand, nav, account) and the
// footer (the config's link groups and the small print). Both pieces read the
// frozen config and the page's language; every word they write themselves
// comes from lib/ui-strings.ts.

import { siteConfig, normalizeRoutePath } from "@/lib/site-config";
import { Brand, Footer, Header } from "@/components/Layout";
import { AccountArea } from "@/components/AccountArea";
import { uiStringsFor } from "@/lib/ui-strings";

export function SiteHeader({ path = "/" }: { path?: string }) {
  const t = uiStringsFor(siteConfig.language);
  const here = normalizeRoutePath(path);
  const navLink = (href: string, label: string, key: string) => (
    <a
      key={key}
      href={href}
      aria-current={href.startsWith("#") ? undefined : normalizeRoutePath(href) === here ? "page" : undefined}
    >
      {label}
    </a>
  );
  const runCheckHref = here === "/" ? "#check" : "/#check";
  return (
    <>
      <a className="ss-skip" href="#main">
        {t.skipToContent}
      </a>
      <Header
        brand={
          <Brand
            href="/"
            name={t.brandName}
            logo={<img src={siteConfig.brandLogo ?? "/favicon.svg"} alt="" width={30} height={30} />}
          />
        }
        links={[
          ...siteConfig.nav.map((item, index) => navLink(item.href, item.label, `nav-${index}`)),
          navLink("/contact/", t.navContact, "nav-contact"),
          navLink(runCheckHref, t.navRunCheck, "nav-run-check"),
        ]}
        actions={<AccountArea pricingHref="/pricing/" />}
        menuLabel={t.menu}
      />
    </>
  );
}

export function SiteFooter() {
  const t = uiStringsFor(siteConfig.language);
  void t;
  return (
    <Footer smallprint={<p>{siteConfig.footerNote}</p>}>
      {(siteConfig.footerGroups ?? []).map((group) => (
        <div key={group.title} className="ss-footer-col">
          <h3 className="ss-footer-title">{group.title}</h3>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Footer>
  );
}
