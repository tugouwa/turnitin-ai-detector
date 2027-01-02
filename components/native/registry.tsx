import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import AccuracyPage from "./AccuracyPage";
import AlternativesPage from "./AlternativesPage";
import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import MethodologyPage from "./MethodologyPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import RefundPage from "./RefundPage";
import TermsPage from "./TermsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/alternatives/": AlternativesPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/is-turnitin-ai-detector-accurate/": AccuracyPage,
  // The free-check page shares the accuracy page's article renderer: same
  // Section/Cards/Faq/Closing family, its own frozen content under its route.
  "/turnitin-ai-detector-free/": AccuracyPage,
  // The students guide shares the methodology page's article renderer: same
  // Section/Cards/Faq/Closing family, its own frozen content under its route.
  "/turnitin-ai-detector-for-students/": MethodologyPage,
  "/methodology/": MethodologyPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

