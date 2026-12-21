"use client";
// The site's production analytics loader. Shipsite keeps analyticsTags in
// lib/site-config.json current; this component renders nothing and, on a
// production build only, appends each configured tag's script to <head>,
// with the vendor bootstrap written as ordinary code (never as script text).
// Preview and dev builds never measure, and a tag whose script is already on
// the page is left alone rather than loaded twice.
import { useEffect } from "react";
import siteConfig from "../../lib/site-config.json";
import measurementMode from "../../lib/shipsite-measure-mode";

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (measurementMode === "none") return;
    const tags = (siteConfig as { analyticsTags?: Record<string, unknown> } | null | undefined)?.analyticsTags;
    if (!tags || typeof tags !== "object") return;
    const head = document.head;

    // Every address below is one of the vendors the measurement kit names;
    // no other host is ever written here.
    const GTAG_LOADER = "https://www.googletagmanager.com/gtag/js?id=";
    const GTM_LOADER = "https://www.googletagmanager.com/gtm.js?id=";
    const CLARITY_TAG = "https://www.clarity.ms/tag/";
    const CLOUDFLARE_BEACON = "https://static.cloudflareinsights.com/beacon.min.js";

    const present = (src: string) => {
      const escaped = src.replace(/["\\]/g, "\\$&");
      return head.querySelector(`script[src="${escaped}"]`);
    };
    const append = (src: string, attrs?: Record<string, string>) => {
      if (present(src)) return;
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs ?? {})) script.setAttribute(name, value);
      head.appendChild(script);
    };

    const w = window as any;

    // Google Tag Manager: the dataLayer bootstrap, then the container loader.
    if (typeof tags.gtm === "string" && tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append(GTM_LOADER + encodeURIComponent(tags.gtm));
    }

    // GA4: the dataLayer/gtag bootstrap, then the loader for the property id.
    if (typeof tags.ga4 === "string" && tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      w.gtag =
        w.gtag ||
        function () {
          w.dataLayer.push(arguments);
        };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      append(GTAG_LOADER + encodeURIComponent(tags.ga4));
    }

    // Microsoft Clarity: the queue shim, then the tag script.
    if (typeof tags.clarity === "string" && tags.clarity) {
      w.clarity =
        w.clarity ||
        function () {
          (w.clarity.q = w.clarity.q || []).push(arguments);
        };
      append(CLARITY_TAG + encodeURIComponent(tags.clarity));
    }

    // Cloudflare Web Analytics: the beacon with its token attribute.
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      append(CLOUDFLARE_BEACON, { "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }) });
    }

    // Plausible: the script URL comes from the config (never written here),
    // with the site's domain as data-domain. An invalid URL is skipped.
    const plausible = tags.plausible as { src?: unknown; domain?: unknown } | undefined;
    if (plausible && typeof plausible.src === "string" && plausible.src) {
      try {
        const url = new URL(plausible.src);
        if (url.protocol === "https:") {
          const attrs: Record<string, string> = {};
          if (typeof plausible.domain === "string" && plausible.domain) attrs["data-domain"] = plausible.domain;
          append(plausible.src, attrs);
        }
      } catch {
        // An unparseable address contributes no tag.
      }
    }
  }, []);

  return null;
}
