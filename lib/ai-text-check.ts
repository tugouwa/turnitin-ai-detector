// The ai-text-check engine: a deterministic, client-side estimator of how
// much a text reads as AI-generated. It never uploads anything — the whole
// scan runs on the visitor's device. It computes, per paragraph: stock AI
// phrase density, sentence-length uniformity (burstiness), repeated sentence
// openers, verbatim sentence repetition, formal connector density and
// punctuation polish, against the human signals (contractions, first person,
// concrete specifics). The result is one overall percentage on a low/mid/high
// band plus a flag per suspect paragraph, each carrying the paragraph's own
// text and the character ranges that drove the flag — the on-page highlight
// the marker draws. The words the visitor reads for labels, states and errors
// come from lib/ui-strings.ts; this module returns data and signal tags only.
//
// This is the free lane only: the free tier is one scan of up to 10,000
// characters, and that is the only limit this module knows. A longer draft
// is trimmed to its opening by trimToLimit() — the tool warns and says so on
// the result; it never refuses. It takes no payment, offers no checkout and
// knows nothing about tiers — sales are paused for this site
// (lib/site-config.json publicSalesAllowed false) — and nothing lands in
// storage on the device either: the old lane's daily counter is gone.

export const FREE_CHAR_LIMIT = 10000;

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
  /** The paragraph's own text, quoted on the page under the flag. */
  text: string;
  /** Character ranges inside `text` that drive this flag: the highlight. */
  spans: Array<[number, number]>;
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

export type CheckOutcome = { kind: "too-short" } | { kind: "result"; result: ScanResult };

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

/** Sentences with their offsets inside `text` — the highlight needs ranges,
 *  not just strings, so the built page can paint the exact words. */
interface LocatedSentence {
  text: string;
  start: number;
  end: number;
  words: number;
}

function locateSentences(text: string): LocatedSentence[] {
  const out: LocatedSentence[] = [];
  const re = /[^.!?]+[.!?]+["')\]]*|\S+$/g;
  for (const m of text.matchAll(re)) {
    const raw = m[0];
    const pad = raw.length - raw.trimStart().length;
    const sentence = raw.trim();
    if (wordsOf(sentence).length > 0) {
      const start = (m.index ?? 0) + pad;
      out.push({ text: sentence, start, end: start + sentence.length, words: wordsOf(sentence).length });
    }
  }
  return out;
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
  /** The unit's own text, carried into its flag. */
  text: string;
  /** Character ranges inside `text` that drove the flag. */
  spans: Array<[number, number]>;
}

function analyseUnit(text: string): UnitAnalysis {
  const located = locateSentences(text);
  const sentenceList = located.map((s) => s.text);
  const lengths = located.map((s) => s.words);
  const wordList = wordsOf(text);

  const markers: string[] = [];
  const markerSpans: Array<[number, number]> = [];
  let markerScore = 0;
  for (const [re, weight] of MARKERS) {
    const found = text.match(new RegExp(re.source, "gi"));
    if (found) {
      markers.push(found[0].replace(/\s+/g, " ").trim());
      markerScore += weight * Math.min(found.length, 2);
      for (const m of text.matchAll(new RegExp(re.source, "gi"))) {
        if (markerSpans.length >= 4) break;
        const at = m.index ?? 0;
        markerSpans.push([at, at + m[0].length]);
      }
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

  // Verbatim repeated sentences — the classic tell of padded AI prose.
  const verbatimRepeats = sentenceList.length - new Set(sentenceList.map((s) => s.toLowerCase())).size;
  const repeatScore = Math.min(30, verbatimRepeats * 15);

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

  const raw = 14 + markerScore + burstScore + openerScore + repeatScore + connectorScore + punctScore - humanScore;
  const score = Math.round(clamp(raw, 3, 97));

  const kind: FlagKind =
    sentenceList.length < 2 ? "short"
    : markerScore >= 18 ? "boilerplate"
    : score >= 67 ? "uniform"
    : score >= 34 ? "polished"
    : "human";

  // The highlight each flag kind draws, in the paragraph's own text:
  // - boilerplate: the stock phrases themselves;
  // - uniform: the sentences sitting on the modal length (three or more of
  //   one length is what makes the rhythm uniform);
  // - polished: the connector-led, semicolon-polished sentences.
  const modalSpans: Array<[number, number]> = [];
  if (lengths.length >= 3) {
    const counts = new Map<number, number>();
    for (const l of lengths) counts.set(l, (counts.get(l) ?? 0) + 1);
    let modal = -1;
    let modalCount = 0;
    for (const [l, c] of counts) {
      if (c > modalCount || (c === modalCount && l > modal)) {
        modal = l;
        modalCount = c;
      }
    }
    if (modalCount >= 3) {
      for (const s of located) {
        if (modalSpans.length >= 4) break;
        if (s.words === modal) modalSpans.push([s.start, s.end]);
      }
    }
  }
  const polishSpans: Array<[number, number]> = [];
  for (const s of located) {
    if (polishSpans.length >= 3) break;
    if (SENTENCE_CONNECTORS.test(s.text) || /[;—–]/.test(s.text)) polishSpans.push([s.start, s.end]);
  }
  if (polishSpans.length === 0 && located.length > 0) {
    const longest = [...located].sort((a, b) => b.words - a.words)[0];
    polishSpans.push([longest.start, longest.end]);
  }
  const spans =
    kind === "boilerplate" ? markerSpans
    : kind === "uniform" ? modalSpans
    : kind === "polished" ? polishSpans
    : [];

  return {
    words: wordList.length,
    sentenceCount: sentenceList.length,
    score,
    markers,
    markerScore,
    burstiness,
    kind,
    hasPolish: polishMarks > 0,
    text,
    spans,
  };
}

function bandOf(score: number): Band {
  if (score >= 67) return "high";
  if (score >= 34) return "mid";
  return "low";
}

/** One scan of the visitor's own text, in this browser. */
export function checkText(text: string): CheckOutcome {
  const trimmed = (text ?? "").trim();
  const chars = [...trimmed].length;
  if (wordsOf(trimmed).length < MIN_WORDS || chars < MIN_CHARS) return { kind: "too-short" };

  // Paragraph blocks. A lone wall of text (240+ words) splits into sentence
   // groups so its flags stay paragraph-sized; a normal paragraph stays
   // whole, so uniformity and repetition evidence keeps its full weight.
   let blocks = trimmed.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
   if (blocks.length === 1) {
     const sentences = sentencesOf(blocks[0]);
     if (blocks[0].split(/\s+/).length > 240 && sentences.length >= 6) {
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
    text: u.text,
    spans: u.spans,
  }));

  const docBurst = units.reduce((a, u) => a + u.burstiness * u.words, 0) / totalWords;
  const markerCount = units.reduce((a, u) => a + u.markers.length, 0);
  const docRepeats = units.reduce((a, u) => {
    const located = locateSentences(u.text);
    return a + Math.max(0, located.length - new Set(located.map((s) => s.text.toLowerCase())).size);
  }, 0);
  const signals: string[] = [];
  if (docBurst < 0.35) signals.push(`even sentence rhythm (burstiness ${docBurst.toFixed(2)})`);
  if (markerCount > 0) signals.push(`${markerCount} stock AI phrase${markerCount === 1 ? "" : "s"}`);
  if (docRepeats > 0) signals.push(`${docRepeats} verbatim repeated sentence${docRepeats === 1 ? "" : "s"}`);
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

/** The opening of a draft that runs past the free limit: cut at the last
 *  paragraph break (or sentence end) that fits, so a flag never lands
 *  mid-thought. The tool warns and scans this opening; it never refuses. */
export interface TrimmedDraft {
  text: string;
  kept: number;
  total: number;
}

export function trimToLimit(text: string): TrimmedDraft {
  const trimmed = text.trim();
  const total = [...trimmed].length;
  if (total <= FREE_CHAR_LIMIT) return { text: trimmed, kept: total, total };
  const hard = trimmed.slice(0, FREE_CHAR_LIMIT);
  const paraBreak = Math.max(hard.lastIndexOf("\n\n"), hard.lastIndexOf("\n"));
  const sentenceEnd = Math.max(
    hard.lastIndexOf(". "),
    hard.lastIndexOf(".\n"),
    hard.lastIndexOf("! "),
    hard.lastIndexOf("? "),
  );
  const cut = paraBreak > FREE_CHAR_LIMIT * 0.5 ? paraBreak : sentenceEnd > FREE_CHAR_LIMIT * 0.5 ? sentenceEnd + 1 : FREE_CHAR_LIMIT;
  const out = trimmed.slice(0, cut).trim();
  return { text: out, kept: [...out].length, total };
}
