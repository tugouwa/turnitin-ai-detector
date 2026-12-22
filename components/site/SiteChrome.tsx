"use client";

// The site's chrome: the skip link, the header (brand, the config's nav with
// one main action at the far right) and the footer (the config's link groups
// and the small print). Each page passes its own config and path, so the
// chrome is the site's, not a module's; words it writes itself come from
// lib/ui-strings.ts by key.

import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import { VisitTracker } from "@/components/site/VisitTracker";
import { normalizeRoutePath, type SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

function navLink(href: string, label: string, here: string, key: string) {
  const anchor = href.startsWith("#");
  return (
    <a
      key={key}
      href={href}
      aria-current={anchor ? undefined : normalizeRoutePath(href) === here ? "page" : undefined}
    >
      {label}
    </a>
  );
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const t = uiStringsFor(config.language);
  const here = normalizeRoutePath(currentPath ?? pathname ?? "/");
  return (
    <>
      {/* The site's own visit step: one "visit" event per page load, outside the kit's page_view. */}
      <VisitTracker />
      <a className="ss-skip" href="#main">
        {t.skipToContent}
      </a>
      <Header
        menuLabel={t.menu}
        brand={
          <Brand
            href="/"
            name={t.brandName}
            logo={
              config.brandLogo ? (
                <img className="brand-logo" src={config.brandLogo} alt="" width={30} height={30} />
              ) : undefined
            }
          />
        }
        links={[
          ...config.nav.map((item, index) => navLink(item.href, item.label, here, `nav-${index}`)),
          navLink("/contact/", t.navContact, here, "nav-contact"),
        ]}
        actions={
          <a className="ss-primary ss-header-cta" href={here === "/" ? "#check" : "/#check"}>
            {t.navRunCheck}
          </a>
        }
      />
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <Footer smallprint={<p>{config.footerNote}</p>}>
      {(config.footerGroups ?? []).map((group) => (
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
