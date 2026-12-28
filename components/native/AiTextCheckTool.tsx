"use client";

// The ai-text-check tool: one paste well, one primary action, one honest
// result. Everything the visitor reads here comes from lib/ui-strings.ts;
// the scoring itself is lib/ai-text-check.ts, run entirely in this browser.
// The free limit (10,000 characters a scan) is named once, in the tool's own
// fineprint. A longer draft warns as it is typed, checks its opening, and
// says so on the result — it never refuses (P17). No checkout lives here —
// sales are paused for this site (lib/site-config.json publicSalesAllowed
// false), so no buy control exists.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { automated, mayReport, track } from "@/lib/shipsite-events";

import { ToolFrame } from "@/components/Layout";
import { formatMessage, formatNumber, type UiStrings } from "@/lib/ui-strings";
import {
  FREE_CHAR_LIMIT,
  checkText,
  trimToLimit,
  type Band,
  type CheckOutcome,
  type FlagKind,
  type ParagraphFlag,
  type ScanResult,
} from "@/lib/ai-text-check";
import { SAMPLE_DRAFT } from "@/lib/sample-draft";

/** Fires one funnel event at the moment it happens, when measurement is allowed
 *  (no Do Not Track / Global Privacy Control, not an automated browser). The
 *  session id rides along from the kit's own tracker. */
function report(name: string, props: Record<string, unknown>) {
  if (!mayReport()) return;
  if (automated()) return;
  void track(name, props);
}

/** The staged scan the visitor watches: two named stages, then the result. */
const STAGES = [
  { at: 0, progress: 40, stage: 1 },
  { at: 450, progress: 75, stage: 2 },
] as const;
const SCAN_TOTAL_MS = 900;
/** Flagged paragraphs shown on the page; the rest stay in the copied summary. */
const FLAG_CAP = 4;
/** Characters of a flagged paragraph quoted under its heading. */
const FLAG_EXCERPT_CHARS = 300;

type Phase = "idle" | "working" | "result" | "error";

const KIND_KEY: Record<FlagKind, string> = {
  boilerplate: "kindBoilerplate",
  uniform: "kindUniform",
  polished: "kindPolished",
  human: "kindHuman",
  short: "kindShort",
};

function excerptOf(text: string): { text: string; cut: number } {
  if (text.length <= FLAG_EXCERPT_CHARS) return { text, cut: text.length };
  const stop = text.lastIndexOf(". ", FLAG_EXCERPT_CHARS);
  const cut = stop > 140 ? stop + 1 : FLAG_EXCERPT_CHARS;
  return { text: text.slice(0, cut).trimEnd(), cut };
}

/** The paragraph's own sentences, the ones that drove the flag painted with
 *  the marker's highlight bar. */
function FlagExcerpt({ flag }: { flag: ParagraphFlag }) {
  const { text: excerpt, cut } = excerptOf(flag.text);
  const spans = flag.spans
    .filter(([a]) => a < cut)
    .map(([a, b]) => [a, Math.min(b, cut)] as [number, number]);
  const nodes: ReactNode[] = [];
  let at = 0;
  spans.forEach(([a, b], i) => {
    if (a > at) nodes.push(<Fragment key={`plain-${i}`}>{excerpt.slice(at, a)}</Fragment>);
    nodes.push(<span className="ss-hl" key={`mark-${i}`}>{excerpt.slice(a, b)}</span>);
    at = Math.max(at, b);
  });
  if (at < excerpt.length) nodes.push(<Fragment key="tail">{excerpt.slice(at)}</Fragment>);
  return (
    <p className="ss-flag-text">
      “{nodes}
      {flag.text.length > cut ? "…" : ""}”
    </p>
  );
}

export default function AiTextCheckTool({ language, strings: t }: { language: string; strings: UiStrings }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<1 | 2>(1);
  const [trimNote, setTrimNote] = useState<{ kept: number; total: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [savedDraft, setSavedDraft] = useState<string | null>(null);
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);
  const pending = useRef<{ outcome: CheckOutcome; trim: { kept: number; total: number } | null } | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const working = phase === "working";
  const result = outcome?.kind === "result" ? outcome.result : null;
  const ready = text.trim().length > 0 && !working;
  const overLimit = text.trim().length > FREE_CHAR_LIMIT;

  const finishScan = useCallback(() => {
    clearTimers();
    const pendingScan = pending.current;
    pending.current = null;
    setProgress(100);
    if (!pendingScan) {
      setPhase("idle");
      return;
    }
    setOutcome(pendingScan.outcome);
    setTrimNote(pendingScan.trim);
    setPhase("result");
    if (pendingScan.outcome.kind === "result") {
      const r = pendingScan.outcome.result;
      report("result_shown", {
        overall: r.overall,
        band: r.band,
        flags: r.flagged,
        chars: pendingScan.trim ? pendingScan.trim.kept : r.stats.words > 0 ? null : null,
      });
    }
  }, [clearTimers]);

  const run = useCallback(() => {
    if (working) return;
    const raw = areaRef.current ? areaRef.current.value : text;
    const trimmed = raw.trim();
    if (!trimmed) {
      setOutcome(null);
      setTrimNote(null);
      setPhase("error");
      areaRef.current?.focus();
      return;
    }
    setCopied(false);
    setCopyFailed(false);
    report("tool_start", { chars: trimmed.length });
    const over = trimmed.length > FREE_CHAR_LIMIT;
    const draft = over
      ? trimToLimit(trimmed)
      : { text: trimmed, kept: trimmed.length, total: trimmed.length };
    let scanned: CheckOutcome;
    try {
      scanned = checkText(draft.text);
    } catch {
      setOutcome(null);
      setTrimNote(null);
      setPhase("error");
      return;
    }
    pending.current = {
      outcome: scanned,
      trim: over && scanned.kind === "result" ? { kept: draft.kept, total: draft.total } : null,
    };
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      finishScan();
      return;
    }
    setPhase("working");
    setProgress(0);
    setStage(1);
    for (const s of STAGES) {
      timers.current.push(
        window.setTimeout(() => {
          setProgress(s.progress);
          setStage(s.stage);
        }, s.at),
      );
    }
    timers.current.push(window.setTimeout(finishScan, SCAN_TOTAL_MS));
  }, [text, working, finishScan]);

  const loadSample = useCallback(() => {
    setSavedDraft(text);
    setSampleLoaded(true);
    setText(SAMPLE_DRAFT.text);
    setPhase("idle");
    setOutcome(null);
    setTrimNote(null);
    setCopied(false);
    areaRef.current?.focus();
    report("sample_loaded", {});
  }, [text]);

  const undoSample = useCallback(() => {
    setText(savedDraft ?? "");
    setSavedDraft(null);
    setSampleLoaded(false);
    setPhase("idle");
    setOutcome(null);
    setTrimNote(null);
  }, [savedDraft]);

  const summary = useMemo(() => {
    if (!result) return "";
    const band = result.band === "high" ? t.bandHigh : result.band === "mid" ? t.bandMid : t.bandLow;
    const word = result.band === "high" ? t.scoreWordHigh : result.band === "mid" ? t.scoreWordMid : t.scoreWordLow;
    const lines = [
      t.summaryTitle,
      formatMessage(t.summaryOverall, { percent: formatNumber(result.overall, language), band, word }),
      formatMessage(t.summaryFlags, { flagged: result.flagged, total: result.stats.paragraphs }),
    ];
    for (const flag of result.flags) {
      lines.push(
        formatMessage(t.summaryFlagLine, {
          index: flag.index,
          percent: formatNumber(flag.score, language),
          reason: reasonOf(flag, t),
        }),
      );
    }
    lines.push(formatMessage(t.summarySignals, { signals: result.signals.join("; ") }));
    lines.push(t.summaryPrivacy);
    return lines.join("\n");
  }, [result, language, t]);

  const copySummary = useCallback(() => {
    if (!summary) return;
    const finish = () => {
      setCopied(true);
      setCopyFailed(false);
      report("summary_copied", {});
    };
    const fail = () => {
      setCopied(false);
      setCopyFailed(true);
    };
    if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(summary).then(finish, fail);
    } else if (areaRef.current) {
      areaRef.current.focus();
      fail();
    }
  }, [summary]);

  const flaggedFlags = result ? result.flags.filter((f) => f.band !== "low") : [];
  const humanIndices = result ? result.flags.filter((f) => f.band === "low").map((f) => f.index) : [];
  const visibleFlags = flaggedFlags.slice(0, FLAG_CAP);
  const hiddenFlags = flaggedFlags.length - visibleFlags.length;

  const bandOf = (band: Band) =>
    band === "high"
      ? { label: t.bandHigh, color: "var(--accent)", word: t.scoreWordHigh }
      : band === "mid"
        ? { label: t.bandMid, color: "var(--warn)", word: t.scoreWordMid }
        : { label: t.bandLow, color: "var(--good)", word: t.scoreWordLow };

  const kindLabel = (kind: FlagKind) => t[KIND_KEY[kind] as keyof UiStrings] as string;

  const alertText =
    outcome?.kind === "too-short"
      ? t.tooShort
      : outcome === null
        ? t.emptyPaste
        : t.errorGeneric;
  const errorCode = outcome?.kind === "too-short" ? "too-short" : outcome === null ? "empty-input" : "scan-failed";

  const onEdit = (next: string) => {
    setText(next);
    if (phase === "result" || phase === "error") {
      setPhase("idle");
      setOutcome(null);
      setTrimNote(null);
    }
  };

  return (
    <div
      data-capability="ai-text-check"
      data-operation="tool-spec"
      data-state={phase}
      data-overlimit={trimNote ? "true" : undefined}
    >
      <ToolFrame
        id="tool"
        label={t.toolLabel}
        state={phase === "result" ? "result" : phase}
        error={phase === "error" ? errorCode : undefined}
      >
        <div className="ss-tool-body">
          <div className="ss-tool-part">
            <label className="ss-field-label" htmlFor="draft">
              {t.pasteLabel}
            </label>
            <textarea
              id="draft"
              className="ss-tool-input"
              data-tool-input="draft"
              rows={9}
              value={text}
              onChange={(e) => onEdit(e.target.value)}
              placeholder={t.pastePlaceholder}
              aria-describedby="draft-count"
            />
            {phase === "error" ? (
              <p className="ss-alert" role="alert">
                {alertText}
              </p>
            ) : null}
            <p className="ss-count" id="draft-count">
              {formatMessage(overLimit ? t.charCountOver : t.charCount, {
                count: formatNumber(text.length, language),
              })}
              {sampleLoaded && savedDraft !== null ? (
                <button type="button" className="ss-link" onClick={undoSample}>
                  {t.undoSample}
                </button>
              ) : null}
            </p>
            {sampleLoaded ? (
              <p className="ss-credit">
                <a href={SAMPLE_DRAFT.sourceUrl} target="_blank" rel="noreferrer noopener">
                  {SAMPLE_DRAFT.credit}
                </a>
              </p>
            ) : null}
            <div className="ss-actions">
              <button
                type="button"
                className="ss-primary"
                data-tool-action="run"
                aria-disabled={!ready}
                aria-busy={working || undefined}
                onClick={() => {
                  if (!ready) {
                    areaRef.current?.focus();
                    return;
                  }
                  run();
                }}
              >
                {working ? t.primaryWorking : result ? t.primaryAgain : ready ? t.primaryReady : t.primaryNotReady}
              </button>
              <button type="button" className="ss-secondary" data-tool-action="load-sample" onClick={loadSample}>
                {t.loadSample}
              </button>
            </div>
            {working ? (
              <div className="ss-progress" role="status">
                <p className="ss-progress-line">{stage === 1 ? t.stageOne : t.stageTwo}</p>
                <div
                  className="ss-progressbar"
                  role="progressbar"
                  aria-label={t.progressAria}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                >
                  <i style={{ inlineSize: `${progress}%` }} />
                </div>
              </div>
            ) : null}
            <p className="ss-fineprint">
              {t.fineprint} — <a href="/pricing/">{t.paidPlansLink}</a>.
            </p>
          </div>
          {result ? (
            <div className="ss-result" aria-live="polite">
              <span className="ss-sr">{t.resultLabel}</span>
              {trimNote ? (
                <p className="ss-warn" role="status">
                  {formatMessage(t.overLimitResult, { chars: formatNumber(trimNote.total, language) })}
                </p>
              ) : null}
              <div className="ss-score-row">
                <span className="ss-score">{formatNumber(result.overall, language)}%</span>
                <span className="ss-band-label" style={{ color: bandOf(result.band).color }}>
                  {bandOf(result.band).label}
                </span>
              </div>
              <div className="ss-scale" aria-hidden="true">
                <span className="ss-cursor" style={{ insetInlineStart: `${result.overall}%` }} />
              </div>
              <p className="ss-score-guide">{t.scoreGuide}</p>
              {visibleFlags.map((flag) => (
                <div className="ss-flag" key={flag.index}>
                  <h3>{formatMessage(t.flagHeading, { index: flag.index, label: kindLabel(flag.kind) })}</h3>
                  <FlagExcerpt flag={flag} />
                  <p className="ss-flag-reason">{reasonOf(flag, t)}</p>
                </div>
              ))}
              {hiddenFlags > 0 ? (
                <p className="ss-flags-more">{formatMessage(t.moreFlags, { more: hiddenFlags })}</p>
              ) : null}
              {flaggedFlags.length === 0 ? (
                <div className="ss-flag ss-flag-good">
                  <h3>{formatMessage(t.humanAllTitle, { total: result.stats.paragraphs })}</h3>
                  <p className="ss-flag-reason">{t.humanStripBody}</p>
                </div>
              ) : humanIndices.length > 0 ? (
                <div className="ss-flag ss-flag-good">
                  <h3>{formatMessage(t.humanStripTitle, { list: humanIndices.join(", ") })}</h3>
                  <p className="ss-flag-reason">{t.humanStripBody}</p>
                </div>
              ) : null}
              <p className="ss-guide">{t.guideNote}</p>
              <div className="ss-next">
                <button
                  type="button"
                  className="ss-secondary"
                  data-tool-action="copy-summary"
                  data-shipsite-export="summary-clipboard"
                  onClick={copySummary}
                >
                  {copied ? t.copied : t.copySummary}
                </button>
                <a href="/methodology/">{t.methodLink}</a>
              </div>
              {copyFailed ? (
                <p className="ss-hint" role="status">
                  {t.copyFail}
                </p>
              ) : null}
            </div>
          ) : outcome?.kind === "too-short" ? (
            <div className="ss-result" aria-live="polite">
              <p className="ss-guide">{t.tooShort}</p>
              <p className="ss-guide">{t.guideNote}</p>
            </div>
          ) : null}
        </div>
      </ToolFrame>
    </div>
  );
}

function reasonOf(flag: ParagraphFlag, t: UiStrings): string {
  if (flag.kind === "short") return t.reasonShort;
  if (flag.kind === "boilerplate")
    return formatMessage(t.reasonBoilerplate, { samples: flag.samples.join("”, “") });
  if (flag.kind === "uniform") return t.reasonUniform;
  if (flag.kind === "polished") return t.reasonPolished;
  return t.reasonHuman;
}
