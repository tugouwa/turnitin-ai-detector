// The ai-text-check engine: a deterministic, client-side estimator of how
// much a text reads as AI-generated. It never uploads anything — the whole
// scan runs on the visitor's device. It computes, per paragraph: stock AI
// phrase density, sentence-length uniformity (burstiness), repeated sentence
// openers, formal connector density and punctuation polish, against the
// human signals (contractions, first person, concrete specifics). The result
// is one overall percentage on a low/mid/high band plus a flag per suspect
// paragraph. The words the visitor reads for labels, states and errors come
// from lib/ui-strings.ts; this module returns data and signal tags only.
//
// This is the free lane only: the pricing contract's free tier is 5 scans a
// day, up to 3,000 characters per scan, and those are the only limits this
// module enforces. It takes no payment, offers no checkout and knows nothing
// about tiers — sales are paused for this site (publicSalesAllowed false).
//
// The daily counter lives in localStorage on this device only.

export const FREE_CHAR_LIMIT = 3000;
export const FREE_SCANS_PER_DAY = 5;

const MIN_WORDS = 8;
const MIN_CHARS = 45;

export type Band = "low" | "mid" | "high";

export type FlagKind = "boilerplate" | "uniform" | "polished" | "human" | "short";

export interface ParagraphFlag {
  /** 1-based paragraph number as the visitor counts them. */
  index: number;
  score: number;
  band: Band;
  kind: FlagKind;
  /** Stock phrases found here, quoted into the reason line. */
  samples: string[];
}

export interface ScanStats {
  paragraphs: number;
  sentences: number;
  words: number;
  burstiness: number;
}

export interface ScanResult {
  overall: number;
  band: Band;
  flags: ParagraphFlag[];
  /** How many flags sit above the low band. */
  flagged: number;
  stats: ScanStats;
  signals: string[];
}

export type CheckOutcome =
  | { kind: "too-short" }
  | { kind: "over-limit"; chars: number }
  | { kind: "daily-limit"; used: number }
  | { kind: "result"; result: ScanResult };

/** [regex, weight] — phrases and patterns that read as unedited AI prose. */
const MARKERS: Array<[RegExp, number]> = [
  [/in today'?s rapidly evolving (?:world|society|digital)/i, 12],
  [/it is important to note/i, 10],
  [/plays? a (?:crucial|pivotal|vital|significant) role/i, 9],
  [/cannot be overstated/i, 9],
  [/it is essential to/i, 8],
  [/multifaceted/i, 7],
  [/in the realm of/i, 7],
  [/delv(?:e|es|ed|ing) into/i, 6],
  [/a rich tapestry|tapestry of/i, 6],
  [/the landscape of/i, 5],
  [/navigat(?:e|ing) the complexit/i, 5],
  [/underscor(?:e|es|ing)/i, 5],
  [/a testament to/i, 5],
  [/seamless(?:ly)?/i, 4],
  [/ever-evolving|rapidly evolving/i, 4],
  [/not only .{0,48}? but also/i, 4],
  [/in this (?:essay|paper|discussion|article)/i, 3],
  [/it is worth noting/i, 3],
  [/plays? an? important part/i, 3],
  [/unlock(?:s|ing)? the (?:potential|power)/i, 4],
];

const SENTENCE_CONNECTORS =
  /^(?:moreover|furthermore|additionally|however|therefore|consequently|in conclusion|overall|ultimately|in addition|nevertheless|thus)[,;]/i;

const CONTRACTIONS = /\p{L}+['’](?:s|t|re|ve|ll|d|m)\b/u;
const FIRST_PERSON = /\b(?:I|me|my|mine|we|our|ours|us)\b/g;

function wordsOf(text: string): string[] {
  return text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
}

function sentencesOf(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+["')\]]*|\S+$/g) ?? [])
    .map((s) => s.trim())
    .filter((s) => wordsOf(s).length > 0);
}

function stdev(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

interface UnitAnalysis {
  words: number;
  sentenceCount: number;
  score: number;
  markers: string[];
  markerScore: number;
  burstiness: number;
  kind: FlagKind;
  hasPolish: boolean;
}

function analyseUnit(text: string): UnitAnalysis {
  const sentenceList = sentencesOf(text);
  const wordList = wordsOf(text);
  const lengths = sentenceList.map((s) => wordsOf(s).length);

  const markers: string[] = [];
  let markerScore = 0;
  for (const [re, weight] of MARKERS) {
    const found = text.match(new RegExp(re.source, "gi"));
    if (found) {
      markers.push(found[0].replace(/\s+/g, " ").trim());
      markerScore += weight * Math.min(found.length, 2);
    }
  }
  markerScore = Math.min(58, markerScore);

  // Burstiness: humans vary sentence length a lot; unedited AI prose does not.
  const mean = lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0;
  const burstiness = lengths.length >= 3 && mean > 0 ? stdev(lengths) / mean : 0.5;
  let burstScore = 0;
  if (lengths.length >= 3) {
    if (burstiness < 0.3) burstScore = 22;
    else if (burstiness < 0.42) burstScore = 10;
    else if (burstiness > 0.62) burstScore = -8;
  }

  // Repeated sentence openers ("The system… The system…").
  const openers = new Map<string, number>();
  for (const sentence of sentenceList) {
    const ws = wordsOf(sentence).slice(0, 2).map((w) => w.toLowerCase()).join(" ");
    if (ws.length > 3) openers.set(ws, (openers.get(ws) ?? 0) + 1);
  }
  const openerRepeats = [...openers.values()].reduce((a, n) => a + (n - 1), 0);
  const openerScore = Math.min(10, openerRepeats * 4);

  // Formal connectors opening sentences.
  const connectorCount = sentenceList.filter((s) => SENTENCE_CONNECTORS.test(s.trim())).length;
  const connectorScore = Math.min(9, connectorCount * 3);

  // Punctuation polish: semicolons and em dashes per sentence.
  const polishMarks = (text.match(/[;—–]/g) ?? []).length;
  const punctScore = polishMarks / Math.max(1, sentenceList.length) > 0.2 ? 4 : 0;

  // Human signals.
  const contractions = (text.match(CONTRACTIONS) ?? []).length;
  const firstPerson = (text.match(FIRST_PERSON) ?? []).length / Math.max(8, wordList.length);
  const digits = /\d/.test(text) ? 2 : 0;
  const humanScore = (contractions > 0 ? 5 : 0) + (firstPerson > 0.02 ? 6 : 0) + digits;

  const raw = 14 + markerScore + burstScore + openerScore + connectorScore + punctScore - humanScore;
  const score = Math.round(clamp(raw, 3, 97));

  const kind: FlagKind =
    sentenceList.length < 2 ? "short"
    : markerScore >= 18 ? "boilerplate"
    : score >= 67 ? "uniform"
    : score >= 34 ? "polished"
    : "human";

  return {
    words: wordList.length,
    sentenceCount: sentenceList.length,
    score,
    markers,
    markerScore,
    burstiness,
    kind,
    hasPolish: polishMarks > 0,
  };
}

function bandOf(score: number): Band {
  if (score >= 67) return "high";
  if (score >= 34) return "mid";
  return "low";
}

/** One scan. `scansUsed` is the count of successful scans already made today. */
export function checkText(text: string, scansUsed: number): CheckOutcome {
  const trimmed = (text ?? "").trim();
  const chars = [...trimmed].length;
  if (wordsOf(trimmed).length < MIN_WORDS || chars < MIN_CHARS) return { kind: "too-short" };
  if (chars > FREE_CHAR_LIMIT) return { kind: "over-limit", chars };
  if (scansUsed >= FREE_SCANS_PER_DAY) return { kind: "daily-limit", used: scansUsed };

  // Paragraph blocks; a single long block splits into sentence groups so the
  // flags stay paragraph-sized.
  let blocks = trimmed.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 1) {
    const sentences = sentencesOf(blocks[0]);
    if (sentences.length >= 4) {
      const groupSize = Math.max(2, Math.ceil(sentences.length / 3));
      const groups: string[] = [];
      for (let i = 0; i < sentences.length; i += groupSize) groups.push(sentences.slice(i, i + groupSize).join(" "));
      blocks = groups;
    }
  }

  const units = blocks.map(analyseUnit);
  const totalWords = units.reduce((a, u) => a + u.words, 0) || 1;
  const overallRaw = units.reduce((a, u) => a + u.score * u.words, 0) / totalWords;
  const overall = Math.round(clamp(overallRaw, 3, 97));
  const band = bandOf(overall);

  const flags: ParagraphFlag[] = units.map((u, i) => ({
    index: i + 1,
    score: u.score,
    band: bandOf(u.score),
    kind: u.kind,
    samples: u.markers.slice(0, 2).map((m) => (m.length > 44 ? `${m.slice(0, 44)}…` : m)),
  }));

  const docBurst = units.reduce((a, u) => a + u.burstiness * u.words, 0) / totalWords;
  const markerCount = units.reduce((a, u) => a + u.markers.length, 0);
  const signals: string[] = [];
  if (docBurst < 0.35) signals.push(`even sentence rhythm (burstiness ${docBurst.toFixed(2)})`);
  if (markerCount > 0) signals.push(`${markerCount} stock AI phrase${markerCount === 1 ? "" : "s"}`);
  if (units.some((u) => u.hasPolish)) signals.push("formal punctuation patterns");
  if (!signals.length) signals.push("varied sentence rhythm and concrete detail");

  return {
    kind: "result",
    result: {
      overall,
      band,
      flags,
      flagged: flags.filter((f) => f.band !== "low").length,
      stats: {
        paragraphs: units.length,
        sentences: units.reduce((a, u) => a + u.sentenceCount, 0),
        words: totalWords,
        burstiness: Number(docBurst.toFixed(2)),
      },
      signals,
    },
  };
}

// --- the on-device daily counter (localStorage only; nothing is sent anywhere)

const SCAN_KEY = "aid-scans-v1";

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readCounter(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(SCAN_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    return parsed.date === todayKey() ? Math.max(0, Number(parsed.count) || 0) : 0;
  } catch {
    return 0;
  }
}

export function scansUsedToday(): number {
  return readCounter();
}

export function recordScan(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SCAN_KEY, JSON.stringify({ date: todayKey(), count: readCounter() + 1 }));
  } catch {
    // Storage unavailable (private mode): the check still runs, just uncounted.
  }
}
