"use client";

// The ai-text-check tool: one paste well, one primary action, one honest
// result. Everything the visitor reads here comes from lib/ui-strings.ts;
// the scoring itself is lib/ai-text-check.ts, run entirely in this browser.
// The free tier's limits (3,000 characters a scan, 5 scans a day) are named
// where they are hit; the plans page is where their meaning is explained.
// No checkout lives here — sales are paused, so no buy control exists.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { automated, mayReport, track } from "@/lib/shipsite-events";

/** Fires one funnel event at the moment it happens, when measurement is allowed
 *  (no Do Not Track / Global Privacy Control, not an automated browser). The
 *  session id rides along from the kit's own tracker. buy_click, checkout_open,
 *  purchase and first_paid_use have no client moment while sales are paused:
 *  there is no buy control, and purchase stays reserved for the payment
 *  webhook (backend/api.mjs) so revenue is never counted from a client. */
function report(name: string, props: Record<string, unknown> = {}): void {
  if (!mayReport() || automated()) return;
  track(name, props);
}
import { PrimaryAction, ToolFrame } from "@/components/Layout";
import { formatMessage, formatNumber, type UiStrings } from "@/lib/ui-strings";
import {
  FREE_CHAR_LIMIT,
  FREE_SCANS_PER_DAY,
  checkText,
  recordScan,
  scansUsedToday,
  type CheckOutcome,
  type ParagraphFlag,
} from "@/lib/ai-text-check";

type Phase = "idle" | "working" | "result" | "error";

/** The staged progress of an in-browser scan; it is quick, so the stages are short. */
const STAGES: Array<{ at: number; progress: number }> = [
  { at: 90, progress: 22 },
  { at: 230, progress: 48 },
  { at: 390, progress: 72 },
  { at: 540, progress: 92 },
];
const SCAN_TOTAL_MS = 660;

export function AiTextCheckTool({ strings: t, language }: { strings: UiStrings; language: string }) {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const timers = useRef<number[]>([]);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const ready = text.trim().length > 0;
  const working = phase === "working";
  const result = outcome?.kind === "result" ? outcome.result : null;

  const bandLabel = (band: "low" | "mid" | "high") =>
    band === "high" ? t.bandHigh : band === "mid" ? t.bandMid : t.bandLow;
  const scoreWord = (band: "low" | "mid" | "high") =>
    band === "high" ? t.scoreWordHigh : band === "mid" ? t.scoreWordMid : t.scoreWordLow;

  const flagReason = useCallback(
    (flag: ParagraphFlag) => {
      if (flag.kind === "boilerplate") {
        return formatMessage(t.reasonBoilerplate, {
          samples: flag.samples.map((sample) => `“${sample}”`).join(", "),
        });
      }
      if (flag.kind === "uniform") return t.reasonUniform;
      if (flag.kind === "polished") return t.reasonPolished;
      if (flag.kind === "human") return t.reasonHuman;
      return t.reasonShort;
    },
    [t],
  );

  const summary = useMemo(() => {
    if (!result) return "";
    return [
      t.summaryTitle,
      formatMessage(t.summaryOverall, {
        percent: result.overall,
        band: bandLabel(result.band),
        word: scoreWord(result.band),
      }),
      formatMessage(t.summaryFlags, { flagged: result.flagged, total: result.flags.length }),
      ...result.flags.map((flag) =>
        formatMessage(t.summaryFlagLine, {
          index: flag.index,
          percent: flag.score,
          reason: flagReason(flag),
        }),
      ),
      formatMessage(t.summarySignals, { signals: result.signals.join("; ") }),
      t.summaryPrivacy,
    ].join("\n");
  }, [result, t, bandLabel, scoreWord, flagReason]);

  const finishScan = useCallback(() => {
    const checked = checkText(text, scansUsedToday());
    if (checked.kind === "result") {
      report("result_shown", {
        ai_percent: checked.result.overall,
        band: checked.result.band,
        flagged: checked.result.flagged,
      });
      recordScan();
      setOutcome(checked);
      setPhase("result");
      requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    } else if (checked.kind === "too-short") {
      setOutcome(checked);
      setPhase("result");
    } else {
      setOutcome(checked);
      setPhase("error");
    }
  }, [text]);

  const run = useCallback(() => {
    if (working) return;
    const value = text.trim();
    if (!value) {
      areaRef.current?.focus();
      return;
    }
    clearTimers();
    setCopied(false);
    setCopyFailed(false);
    // The free limits answer before the wait: over-limit and the day's cap are
    // the tool's honest stops, and each names the limit it hit. A paste under
    // one paragraph is the third honest stop; the plan's contract lists it as
    // a completed scan case, so it answers as a result note, not an error.
    const chars = value.length;
    if (chars > FREE_CHAR_LIMIT) {
      // The honest stop that names the plans page: this is the paywall moment.
      report("paywall_seen", { reason: "over-limit", chars });
      setOutcome({ kind: "over-limit", chars });
      setPhase("error");
      return;
    }
    if (scansUsedToday() >= FREE_SCANS_PER_DAY) {
      report("paywall_seen", { reason: "daily-limit", used: scansUsedToday() });
      setOutcome({ kind: "daily-limit", used: scansUsedToday() });
      setPhase("error");
      return;
    }
    report("tool_start", { chars });
    const scanned = checkText(value, scansUsedToday());
    if (scanned.kind === "too-short") {
      setOutcome(scanned);
      setPhase("result");
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      finishScan();
      return;
    }
    setPhase("working");
    setProgress(10);
    for (const stage of STAGES) {
      timers.current.push(window.setTimeout(() => setProgress(stage.progress), stage.at));
    }
    timers.current.push(window.setTimeout(finishScan, SCAN_TOTAL_MS));
  }, [text, working, clearTimers, finishScan]);

  const clear = useCallback(() => {
    clearTimers();
    setText("");
    setOutcome(null);
    setProgress(0);
    setCopied(false);
    setCopyFailed(false);
    setPhase("idle");
    areaRef.current?.focus();
  }, [clearTimers]);

  const copySummary = useCallback(async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopyFailed(false);
      setCopied(true);
      report("export", { format: "summary-clipboard" });
      timers.current.push(window.setTimeout(() => setCopied(false), 2500));
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
  }, [summary]);

  const errorText = (() => {
    if (!outcome || outcome.kind === "result") return t.errorGeneric;
    if (outcome.kind === "too-short") return t.tooShort;
    if (outcome.kind === "over-limit")
      return formatMessage(t.overLimit, { chars: formatNumber(outcome.chars, language) });
    if (outcome.kind === "daily-limit")
      return formatMessage(t.dailyLimit, { count: formatNumber(outcome.used, language) });
    return t.errorGeneric;
  })();
  const errorKind = outcome && outcome.kind !== "result" ? outcome.kind : "scan-failed";

  const verdict = (() => {
    if (!result) return "";
    const flagged = result.flagged;
    const total = result.flags.length;
    if (result.band === "high") return formatMessage(t.verdictHigh, { flagged, total });
    if (result.band === "mid") return formatMessage(t.verdictMid, { flagged, total });
    return formatMessage(t.verdictLow, { flagged, total });
  })();

  return (
    <div data-capability="ai-text-check" data-operation="tool-spec" data-state={phase}>
      <ToolFrame
        id="tool"
        label={t.toolLabel}
        state={phase}
        error={phase === "error" ? errorKind : undefined}
      >
        <div className="ss-paste">
          <label className="ss-tool-label" htmlFor="draft">
            {t.pasteLabel}
          </label>
          <textarea
            id="draft"
            ref={areaRef}
            className="ss-textarea"
            data-tool-input="source-text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t.pastePlaceholder}
            rows={7}
            spellCheck={false}
            aria-describedby="draft-count"
          />
          <p className="ss-count" id="draft-count">
            {formatMessage(t.charCount, { count: formatNumber(text.trim().length, language) })}
          </p>
        </div>
        <div className="ss-actions capability-actions">
          <PrimaryAction
            aria-disabled={!ready || working}
            aria-busy={working || undefined}
            data-jtbd-action="run-check"
            onClick={run}
          >
            {working ? t.primaryWorking : ready ? t.primaryReady : t.primaryNotReady}
          </PrimaryAction>
          <button
            type="button"
            className="ss-secondary"
            data-tool-action="clear"
            onClick={clear}
            disabled={working || undefined}
          >
            {t.clear}
          </button>
        </div>
        {phase === "error" && outcome ? (
          <p className="ss-alert" role="alert">
            {errorText}
            {outcome.kind === "over-limit" || outcome.kind === "daily-limit" ? (
              <>
                {" "}
                <a href="/pricing/">{t.seePlans}</a>
              </>
            ) : null}
          </p>
        ) : null}
        {working ? (
          <div className="ss-progress" role="status">
            <p className="ss-progress-line">{t.workingLine}</p>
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
        {phase === "result" && outcome?.kind === "too-short" ? (
          <div className="ss-result ss-result-short" role="status" data-tool-output>
            <p>{t.tooShort}</p>
          </div>
        ) : null}
        {result ? (
          <div
            className="ss-result"
            ref={resultRef}
            role="region"
            aria-label={t.resultLabel}
            data-tool-output
          >
            <div className="ss-score-row">
              <span className={`ss-score-num score-chip-${result.band}`}>
                {formatNumber(result.overall, language)}%
              </span>
              <span className={`ss-score-word score-chip-${result.band}`}>{scoreWord(result.band)}</span>
            </div>
            <div className="ss-score-band" aria-hidden="true">
              <i className="ss-score-cursor" style={{ left: `${result.overall}%` }} />
            </div>
            <p className="ss-verdict">{verdict}</p>
            {result.flags.length ? (
              <div className="ss-flags">
                <p className="ss-flags-heading">{t.flagsHeading}</p>
                {result.flags.map((flag) => (
                  <div className="ss-flag" key={flag.index}>
                    <span className="ss-chip">
                      {formatMessage(t.flagChip, {
                        index: flag.index,
                        percent: flag.score,
                      })}
                    </span>
                    <p className="ss-flag-reason">{flagReason(flag)}</p>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="ss-copy-row">
              <button
                type="button"
                className="ss-secondary ss-copy"
                data-tool-action="copy-summary"
                data-shipsite-export="summary-clipboard"
                onClick={() => void copySummary()}
              >
                {copied ? t.copied : t.copySummary}
              </button>
              {copyFailed ? (
                <p className="ss-hint" role="status">
                  {t.copyFail}
                </p>
              ) : null}
            </div>
            <p className="ss-signals">
              <strong>{t.signalsHeading}:</strong> {result.signals.join(", ")}
            </p>
            <p className="ss-estimate">{t.estimateNote}</p>
          </div>
        ) : null}
        <p className="ss-fineprint">
          {t.privacyLine} {t.limitsLine} {t.paidPlansLead}
          <a href="/pricing/">{t.paidPlansLink}</a>.
        </p>
      </ToolFrame>
    </div>
  );
}
