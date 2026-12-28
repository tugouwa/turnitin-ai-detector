"use client";

// The site's chrome: the skip link, the header (the marker brand mark, the
// config's nav with one main action at the far right) and the footer (the
// config's link groups and the small print). Each page passes its own config
// and path, so the chrome is the site's, not a module's; words it writes
// itself come from lib/ui-strings.ts by key.

import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import { VisitTracker } from "@/components/site/VisitTracker";
import { normalizeRoutePath, type SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

/** The signature mark: three ink lines with the berry marker over part of the
 *  last one — the same highlight the tool paints on flagged text. */
function MarkerMark() {
  return (
    <svg aria-hidden="true" width="22" height="18" viewBox="0 0 22 18" fill="none">
      <path d="M3 4.5h16M3 9.5h16M3 14.5h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="3" y="12.55" width="9.5" height="3.9" rx="1.2" fill="#A8235C" />
    </svg>
  );
}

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
                      <img className="brand-logo" src={config.brandLogo} alt="" width={22} height={22} />
                    ) : (
                      <MarkerMark />
                    )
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
