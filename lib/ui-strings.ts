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
  brandName: "AI Detector",
  navContact: "Contact",
  navRunCheck: "Run a check",

  // --- ai-text-check tool
  toolLabel: "AI likelihood checker",
  pasteLabel: "Paste your draft text",
  pastePlaceholder:
    "Paste your essay, coursework or research writing here. Nothing is uploaded — the check runs in your browser.",
  charCount: "{count} characters",
  charCountOver: "{count} characters — over the 10,000-character free scan",
  loadSample: "Load sample",
  loadSampleAria: "Load the sample draft into the box",
  undoSample: "Undo — restore my draft",
  primaryNotReady: "Paste your draft first",
  primaryReady: "Analyze text",
  primaryWorking: "Checking your draft…",
  primaryAgain: "Check again",
  stageOne: "Scanning paragraph rhythm…",
  stageTwo: "Reading sentence variety…",
  progressAria: "Check progress",
  resultLabel: "AI-likelihood report",
  scoreAria: "AI-likelihood {percent} percent — {band}",
  scoreGuide:
    "Mostly human-written under 35% · Mixed signals 35–60% · High AI-like patterns over 60%",
  bandLow: "Mostly human-written",
  bandMid: "Mixed signals",
  bandHigh: "High AI-like patterns",
  scoreWordLow: "reads as human-written",
  scoreWordMid: "reads as mixed",
  scoreWordHigh: "reads as AI-written",
  flagsHeading: "Flagged paragraphs",
  flagHeading: "Paragraph {index} — {label}",
  kindBoilerplate: "stock AI phrases",
  kindUniform: "uniform sentence rhythm",
  kindPolished: "AI-polished style",
  kindHuman: "reads as your own",
  kindShort: "too short to read",
  humanStripTitle: "Paragraphs {list} — reads as your own",
  humanAllTitle: "All {total} paragraphs — read as your own",
  humanStripBody:
    "Varied sentence rhythm and specific wording; nothing here looks machine-uniform.",
  moreFlags: "…and {more} more in the summary below.",
  guideNote:
    "Every score is an estimate, not a verdict — read the reasons, rework what they point at, then check again.",
  methodLink: "How this score is worked out",
  summaryTitle: "AI Detector — text check",
  summaryOverall: "Overall: {percent}% AI-likelihood ({band} — {word})",
  summaryFlags: "Paragraphs flagged: {flagged} of {total}",
  summaryFlagLine: "Paragraph {index} — {percent}% — {reason}",
  summarySignals: "Signals: {signals}",
  summaryPrivacy:
    "Scanned in your browser — the text never left this device. Scores are estimates, not verdicts.",
  reasonBoilerplate:
    "Reads like AI boilerplate: stock phrasing ({samples}) with even, uniform sentence rhythm.",
  reasonUniform:
    "Sentences repeat the same length and shape — vary them in your own voice.",
  reasonPolished:
    "Polished, even prose with mild stock phrasing — worth a second look.",
  reasonHuman:
    "Varied sentence rhythm and concrete detail — reads like human writing.",
  reasonShort: "Short sample — not enough signal for a confident read.",
  signalsHeading: "What moved the score",
  copySummary: "Copy summary",
  copied: "Summary copied",
  copyFail: "Copy failed — select the summary text instead",
  tooShort:
    "That text is too short to check — paste at least a paragraph, then run it again.",
  emptyPaste: "Paste your draft first",
  overLimitResult:
    "Checked the first 10,000 of {chars} characters. Trim the draft and check again to scan the rest.",
  errorGeneric:
    "Something went wrong while checking — try again. Your text is still here.",
  fineprint: "Free check covers up to 10,000 characters per scan",
  paidPlansLink: "what paid plans add",
  faqHeading: "Common questions",

  // --- contact form (contact-message capability)
  contactFormLabel: "Send a message to the site owner",
  contactName: "Your name",
  contactEmail: "Your email",
  contactMessage: "Your message",
  contactMessagePlaceholder: "What happened, and which page were you on?",
  contactSend: "Send the message",
  contactSending: "Sending…",
  contactSent: "Message sent — a reply goes to {email}.",
  contactErrorName: "Add your name so the owner knows who to reply to.",
  contactErrorEmail: "Add the email you want the reply at.",
  contactErrorMessage: "Write the message itself.",
  contactErrorSend:
    "The message did not go through — try again in a moment. Your words are still in the form.",
  contactStatusSending: "Sending your message…",
  contactStorageError:
    "The message could not be stored just now. It is still in the form — try again in a minute.",
  contactPrivacyNote:
    "Only this form reaches the server: it stores your name, email and message so the owner can reply, and nothing else.",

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
const translations: Record<string, Partial<UiStrings>> = {};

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
