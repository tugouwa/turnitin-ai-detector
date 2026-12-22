"use client";

// The site's own visit marker (owner request orq_rd5dzkoxat, conversion step 1
// 「测量真相」: let the site record that a visit happened). This lives outside
// the platform's measurement kit (lib/shipsite-events.ts and
// components/SiteEvents.tsx are rewritten on every build, so an edit there
// never ships): the kit keeps its own page_view untouched, and this reports a
// separate one-time "visit" event per page load through the events route, so
// the conversion story's first step stays derivable from the site's own code.
// It reports only when measurement is allowed (mayReport: measurement mode on,
// no Do Not Track / Global Privacy Control) and the browser is not automated,
// and once per page load even if the chrome mounts twice.

import { useEffect } from "react";
import { automated, mayReport, track } from "@/lib/shipsite-events";

let reportedThisLoad = false;

export function VisitTracker() {
  useEffect(() => {
    if (reportedThisLoad) return;
    reportedThisLoad = true;
    if (!mayReport() || automated()) return;
    track("visit", { path: window.location.pathname });
  }, []);
  return null;
}
