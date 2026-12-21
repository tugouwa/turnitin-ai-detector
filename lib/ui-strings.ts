// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // --- chrome
  skipToContent: "Skip to content",
  menu: "Menu",
  closeMenu: "Close menu",

  // --- ai-text-check tool
  toolLabel: "AI text check",
  pasteLabel: "Paste your draft",
  pastePlaceholder: "Paste your essay or assignment text here…",
  charCount: "{count} characters pasted — the free check covers up to 3,000 per scan",
  primaryNotReady: "Paste your draft first",
  primaryReady: "Check my text now",
  primaryWorking: "Checking…",
  clear: "Clear",
  clearAria: "Clear the pasted draft",
  brandName: "AI Detector",
  navContact: "Contact",
  navRunCheck: "Run a check",
  scoreWordLow: "reads as human-written",
  scoreWordMid: "reads as mixed",
  scoreWordHigh: "reads as AI-written",
  figureAlt: "Abstract drawing of text lines with a berry highlighter swash over one line",
  figureCaption: "One draft, one flagged line: what the checker marks and why.",
  faqHeading: "Common questions",
  summaryTitle: "AI Detector — text check",
  summaryOverall: "Overall: {percent}% AI-likelihood ({band} band — {word})",
  summaryFlags: "Paragraphs flagged: {flagged} of {total}",
  summaryFlagLine: "Paragraph {index} — {percent}% — {reason}",
  summarySignals: "Signals: {signals}",
  summaryPrivacy: "Scanned in your browser — the text never left this device. Scores are estimates, not verdicts.",
  privacyLine: "Runs in your browser — your text never leaves your device.",
  limitsLine: "5 free checks a day, up to 3,000 characters each.",
  paidPlansLead: "Longer scans on ",
  paidPlansLink: "paid plans",
  workingLine: "Scanning your draft — checking paragraph by paragraph…",
  progressAria: "Check progress",
  resultLabel: "AI-likelihood result",
  scoreAria: "AI-likelihood {percent} percent — {band} band",
  bandScaleLabel: "Score bands from low through mid-range to high",
  bandLow: "Low",
  bandMid: "Mid-range",
  bandHigh: "High",
  verdictHigh: "High band — {flagged} of {total} paragraphs flagged below.",
  verdictMid: "Mid band — {flagged} of {total} paragraphs flagged below.",
  verdictLow: "Low band — {flagged} of {total} paragraphs crossed the flag line.",
  flagsHeading: "Paragraph flags",
  flagChip: "Paragraph {index} — {percent}%",
  flagChipAria: "Paragraph {index}: {percent} percent AI-likelihood",
  reasonBoilerplate: "Reads like AI boilerplate: stock phrasing ({samples}) with even, uniform sentence rhythm.",
  reasonUniform: "Uniform, polished sentence rhythm with few concrete details — typical of unedited AI drafts.",
  reasonPolished: "Polished, even prose with mild stock phrasing — worth a second look.",
  reasonHuman: "Varied sentence rhythm and concrete detail — reads like human writing.",
  reasonShort: "Short sample — not enough signal for a confident read.",
  signalsHeading: "What moved the score",
  statsLine: "{paragraphs} paragraphs · {sentences} sentences · {words} words",
  estimateNote: "An estimate to read your draft by — not a verdict, and not a Turnitin score.",
  copySummary: "Copy summary of flags",
  copied: "Summary copied",
  copyFail: "Copy failed — select the summary text instead",
  tooShort: "That text is too short to check — paste at least a paragraph, then run it again.",
  overLimit: "This draft is {chars} characters — the free check covers up to 3,000 characters per scan. Split it and check the first 3,000, or see the plans for longer scans.",
  dailyLimit: "You've used your {count} free checks for today — they reset tomorrow. Paid plans raise the daily cap.",
  seePlans: "See the plans",
  errorGeneric: "Something went wrong while checking — try again.",

  // --- contact form (contact-form capability)
  contactFormLabel: "Send a message to the owner",
  contactEmail: "Your email",
  contactTopic: "What is it about",
  contactMessage: "Your message",
  contactMessagePlaceholder: "Tell us what happened, with the text or the receipt if it helps…",
  contactSend: "Send the message",
  contactSending: "Sending…",
  contactSent: "Your message is sent. We usually reply within a few days.",
  contactErrorEmail: "Add the email you want the reply at.",
  contactErrorTopic: "Pick what the message is about.",
  contactErrorMessage: "Write the message itself.",
  contactErrorSend: "The message did not go through — try again in a moment.",
  contactStatusSending: "Sending your message…",
  topicWrongResult: "A result that looks wrong",
  topicBilling: "Billing and refunds",
  topicPrivacy: "Privacy and deletion",
  topicFeatures: "Missing features",

  // --- pricing chrome words (copy numbers come from content/pricing.json)
  billingMonthly: "Monthly",
  billingYearly: "Yearly",
  periodMonth: "per month",
  periodYear: "per year",
  thenPrice: "then {price}",
  saveYearly: "save {amount}",
  billedYearlyNote: "billed yearly as {amount}",
  firstMonth: "first month",
  compareHeading: "Plan limits at a glance",
  comparePlan: "Plan",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
