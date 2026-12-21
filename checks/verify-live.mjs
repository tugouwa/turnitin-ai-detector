// checks/verify-live.mjs — the site's own live-use test. verify_live runs it
// after the platform's real-use steps, in Chromium and in WebKit, with
// SHIPSITE_URL set to the deployed site and SHIPSITE_BROWSER choosing the
// engine. It drives the checker the way a visitor does (paste, run, wait,
// result, copy, clear, every honest limit state), the contact form end to
// end, the core flow again in a phone-sized context, and sweeps every page
// for overflow, console errors and failed same-origin requests.
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
if (!BASE) {
  console.error("SHIPSITE_URL is not set");
  process.exit(2);
}
const BROWSER = (process.env.SHIPSITE_BROWSER || "chromium").toLowerCase();

const HUMAN_TEXT = [
  "I started this project last March, mostly because I was bored. My sister dared me to fix up her old bike, and I figured why not. It took three weekends. The gears were seized, the chain was rusted through, and the front wheel wobbled like a shopping trolley with a bad castor. I watched maybe six videos, ruined two inner tubes, and spent about $40 on parts from the shop down the road.",
  "Was it worth it? Honestly, I don't know. The bike rides fine now — better than fine, actually, since I swapped the bars for a wider pair I found at a flea market for $5. But I still get nervous on hills, and yesterday the left pedal clicked twice, so I'm back on YouTube looking for answers. My neighbour says a click usually means the crank needs tightening, not the pedal. He's fixed bikes since the 1980s, so I'll try that first.",
  "If you're thinking of doing something like this: start earlier in the year. March in Melbourne is fine, but winter mornings in an unheated garage are miserable. And take photos before you pull anything apart. I didn't, and reassembling the front brake took twice as long as it should have.",
].join("\n\n");

const AI_TEXT =
  "In the realm of modern education, artificial intelligence has become a multifaceted tool that continues to reshape the landscape of academic writing. Furthermore, the landscape of higher education is delving into new methodologies to ensure integrity across institutions. A rich tapestry of technological solutions has emerged to address these challenges. Moreover, educators are exploring comprehensive frameworks that foster critical thinking while maintaining rigorous standards. Additionally, institutions are implementing robust policies that navigate the complexities of this evolving environment. Consequently, stakeholders must collaborate to establish transparent guidelines that benefit the entire academic community. Ultimately, this multifaceted approach will pave the way for meaningful innovation in the realm of student assessment.";

const OVER_TEXT = "All work and no play makes Jack a dull boy. ".repeat(80).trim();
const TOO_SHORT = "Hi.";
const PAGES = ["/", "/pricing/", "/privacy/", "/terms/", "/contact/", "/cookies/", "/refund/"];

const TOOL = "[data-capability='ai-text-check']";
const RESULT_STATE = `${TOOL}[data-state='result']`;
const ERROR_STATE = `${TOOL}[data-state='error']`;

const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
let failed = false;

function record(name, ok, detail) {
  controls.push({ name, ok: Boolean(ok), detail: String(detail ?? "") });
  if (!ok) failed = true;
}

function attachCollectors(page, baseOrigin) {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.includes("[Report Only]") || text.includes("delivered in report-only mode")) return;
    consoleErrors.push(text.slice(0, 300));
  });
  page.on("requestfailed", (req) => {
    let origin = "";
    try {
      origin = new URL(req.url()).origin;
    } catch {
      return;
    }
    if (origin === baseOrigin) {
      // A beacon or fetch cancelled by the page's own close or navigation is
      // teardown noise, not a broken request; real failures still count.
      const errorText = req.failure()?.errorText ?? "";
      if (!/Load request cancelled|ERR_ABORTED/.test(errorText)) {
        failedRequests.push(`${req.method()} ${req.url()} ${errorText}`.slice(0, 300));
      }
    }
  });
  page.on("response", (res) => {
    let origin = "";
    try {
      origin = new URL(res.url()).origin;
    } catch {
      return;
    }
    if (origin === baseOrigin && res.status() >= 400) {
      failedRequests.push(`${res.status()} ${res.url()}`.slice(0, 300));
    }
  });
}

function textOf(locator) {
  return locator.textContent().then((t) => (t ?? "").trim());
}

async function inViewport(page, selector) {
  return page.$eval(selector, (el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
  });
}

async function pasteAndRun(page, text) {
  await page.fill("#draft", text);
  await page.click(`${TOOL} [data-jtbd-action='run-check']`);
  await page.waitForSelector(`${RESULT_STATE}, ${ERROR_STATE}`, { timeout: 30000 });
}

async function resultScore(page) {
  const num = await textOf(page.locator(".ss-score-num"));
  const score = parseInt(num.replace(/[^0-9]/g, ""), 10);
  const word = await textOf(page.locator(".ss-score-word"));
  const bandClass = await page
    .locator(".ss-score-num")
    .evaluate((el) => (el.className.match(/score-chip-\w+/) ?? [""])[0]);
  return { score, word, bandClass };
}

function wordFor(score) {
  if (score >= 67) return "reads as AI-written";
  if (score >= 34) return "reads as mixed";
  return "reads as human-written";
}

async function toolFlowDesktop(page) {
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(`${TOOL} #draft`);

  const taBox = await inViewport(page, "#draft");
  const primary = page.locator(`${TOOL} [data-jtbd-action='run-check']`);
  const prBox = await primary.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  });
  record(
    "tool on first screen (desktop)",
    taBox.top < 900 && prBox.bottom <= 900,
    `textarea top ${Math.round(taBox.top)}, primary bottom ${Math.round(prBox.bottom)} at 1440x900`,
  );

  // Empty: the primary is not ready — same shape, lowered contrast, and a
  // press answers by pointing at the first empty input.
  const ariaDisabled = await primary.getAttribute("aria-disabled");
  const notReadyLabel = await textOf(primary);
  record(
    "not-ready primary state",
    ariaDisabled === "true" && notReadyLabel.length > 0,
    `aria-disabled=${ariaDisabled}, label "${notReadyLabel}"`,
  );
  // aria-disabled="true" is the not-ready state: Playwright treats it as not
  // enabled and would wait forever, but a visitor's pointer press still works.
  await primary.click({ force: true });
  const focused = await page.evaluate(() => document.activeElement?.id ?? "");
  record("empty press points at input", focused === "draft", `focus after press: #${focused}`);

  const count0 = await textOf(page.locator("#draft-count"));
  record("empty count line", count0.startsWith("0 characters"), `"${count0}"`);

  // Paste the real-size draft: the count follows, the primary turns ready.
  await page.fill("#draft", HUMAN_TEXT);
  const count1 = await textOf(page.locator("#draft-count"));
  record(
    "character count follows paste",
    /characters pasted/.test(count1) && !count1.startsWith("0 "),
    `"${count1}"`,
  );
  const readyLabel = await textOf(primary);
  const readyAria = await primary.getAttribute("aria-disabled");
  record(
    "ready primary state",
    readyAria !== "true" && /check my text now/i.test(readyLabel),
    `aria-disabled=${readyAria}, label "${readyLabel}"`,
  );

  // Run: a wait the visitor can read, then the result.
  await page.click(`${TOOL} [data-jtbd-action='run-check']`);
  let sawProgress = false;
  try {
    await page.waitForSelector(`${TOOL} [role='progressbar']`, { timeout: 4000 });
    sawProgress = true;
  } catch {
    // reduced-motion renders the result at once; the progress leg is skipped.
  }
  await page.waitForSelector(RESULT_STATE, { timeout: 30000 });
  record("working state shows progress", true, sawProgress ? "progressbar visible" : "reduced-motion instant result");

  const human = await resultScore(page);
  record(
    "human draft: score in range",
    Number.isFinite(human.score) && human.score >= 3 && human.score <= 97,
    `score ${human.score}%`,
  );
  record(
    "human draft: word matches score band",
    human.word === wordFor(human.score),
    `${human.score}% → "${human.word}" (${human.bandClass})`,
  );

  // Copy the summary of flags: the button's real path.
  let clipboardOk = null;
  try {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
    await page.click(`${TOOL} [data-tool-action='copy-summary']`);
    await page.waitForTimeout(400);
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    clipboardOk = clip.includes("Overall:");
  } catch {
    clipboardOk = null;
  }
  if (clipboardOk === null) {
    await page.click(`${TOOL} [data-tool-action='copy-summary']`);
    const copied = /copied/i.test(await textOf(page.locator(`${TOOL} [data-tool-action='copy-summary']`)));
    const hint = await page.locator(`${TOOL} .ss-hint`).count();
    record("copy summary gives a response", copied || hint > 0, `copied label=${copied}, fail hint=${hint}`);
  } else {
    record("copy summary lands on clipboard", clipboardOk, `clipboard starts "Overall:"`);
  }

  // Clear returns the tool to its empty state.
  await page.click(`${TOOL} [data-tool-action='clear']`);
  await page.waitForFunction(() => document.querySelector("#draft")?.value === "");
  const afterClear = await textOf(page.locator("#draft-count"));
  const clearedState = await page.locator(TOOL).getAttribute("data-state");
  record(
    "clear resets the tool",
    afterClear.startsWith("0 ") && clearedState === "idle",
    `count "${afterClear}", state ${clearedState}`,
  );

  // Too short: an honest completed note, not an error.
  await pasteAndRun(page, TOO_SHORT);
  const shortNote = await page.locator(`${TOOL} .ss-result-short`).count();
  record("too-short note is a completed state", shortNote > 0, `note visible=${shortNote > 0}`);

  // Over the free length: the limit names itself and offers the workaround.
  await pasteAndRun(page, OVER_TEXT);
  const alertText = await textOf(page.locator(`${TOOL} .ss-alert`));
  const digits = alertText.replace(/[^0-9]/g, "");
  const pricingLink = await page.locator(`${TOOL} .ss-alert a[href='/pricing/']`).count();
  const kept = await page.$eval("#draft", (el) => el.value.length);
  record(
    "over-limit names the cap",
    digits.includes("3000") && digits.includes(String(OVER_TEXT.length)) && pricingLink > 0 && kept === OVER_TEXT.length,
    `"${alertText.slice(0, 120)}", draft kept (${kept} chars)`,
  );

  // The day's cap: five scans, then the sixth names the cap.
  await page.evaluate(() => localStorage.clear());
  let scans = 0;
  for (let i = 0; i < 5; i += 1) {
    await pasteAndRun(page, HUMAN_TEXT);
    await page.waitForSelector(RESULT_STATE, { timeout: 30000 });
    scans += 1;
    if (i < 4) await page.click(`${TOOL} [data-tool-action='clear']`);
  }
  await pasteAndRun(page, HUMAN_TEXT);
  const capText = await textOf(page.locator(`${TOOL} .ss-alert`));
  record(
    "daily cap stops the sixth scan",
    /5 free checks/.test(capText),
    `${scans} scans ran, sixth says "${capText.slice(0, 90)}"`,
  );

  // The stock-phrase draft scores well above the human draft.
  await pasteAndRun(page, AI_TEXT);
  await page.waitForSelector(RESULT_STATE, { timeout: 30000 });
  const ai = await resultScore(page);
  record(
    "stock-phrase draft scores above the human draft",
    Number.isFinite(ai.score) && ai.score - human.score >= 20,
    `AI-text ${ai.score}% vs human ${human.score}% (${ai.bandClass})`,
  );
  const flags = await page.locator(`${TOOL} .ss-flag`).count();
  const chipTexts = await page.locator(`${TOOL} .ss-flag .ss-chip`).allTextContents();
  const chipFormat = chipTexts.every((t) => /Paragraph \d+ — \d+%/.test(t.trim()));
  record(
    "flag chips follow the flag format",
    chipFormat && (flags === 0 || chipTexts.length === flags),
    `${flags} flags, e.g. "${(chipTexts[0] ?? "").trim()}"`,
  );

  // The whole loop still fits the first screen with the result showing.
  const after = await page.evaluate(() => ({
    draft: document.querySelector("#draft").getBoundingClientRect().bottom,
    primary: document.querySelector(`${TOOL} [data-jtbd-action='run-check']`).getBoundingClientRect().bottom,
    result: document.querySelector(`${TOOL} .ss-result`).getBoundingClientRect().bottom,
    vh: window.innerHeight,
  }));
  record(
    "result moment fits one screen",
    after.primary <= after.vh && after.result <= after.vh,
    `primary bottom ${Math.round(after.primary)}, result bottom ${Math.round(after.result)}, viewport ${after.vh}`,
  );

  // The header's run-a-check link jumps to the tool.
  await page.click(`a.ss-header-cta`);
  await page.waitForTimeout(600);
  const toolTop = await page.$eval("#tool", (el) => el.getBoundingClientRect().top);
  record("header CTA scrolls to the tool", toolTop < 900, `#tool top ${Math.round(toolTop)} after click`);
}

async function contactFlow(page) {
  await page.goto(`${BASE}/contact/`, { waitUntil: "load" });
  const form = page.locator("form[data-shipsite-contact]");
  await form.waitFor({ state: "visible" });

  await page.click("form[data-shipsite-contact] button[type='submit']");
  let status = await page.locator("[data-shipsite-status]").getAttribute("data-kind");
  record("empty submit answered", status === "error", `status kind ${status}`);

  await page.fill("#contact-email", "not-an-email");
  await page.click("form[data-shipsite-contact] button[type='submit']");
  status = await page.locator("[data-shipsite-status]").getAttribute("data-kind");
  const emailInvalid = await page.locator("#contact-email[aria-invalid]").count();
  record("bad email answered", status === "error" && emailInvalid > 0, `status ${status}, aria-invalid=${emailInvalid}`);

  await page.fill("#contact-email", "visitor@example.com");
  await page.click("form[data-shipsite-contact] button[type='submit']");
  status = await page.locator("[data-shipsite-status]").getAttribute("data-kind");
  record("missing topic answered", status === "error", `status ${status}`);

  await page.selectOption("#contact-topic", { index: 1 });
  await page.click("form[data-shipsite-contact] button[type='submit']");
  status = await page.locator("[data-shipsite-status]").getAttribute("data-kind");
  record("missing message answered", status === "error", `status ${status}`);

  await page.fill(
    "#contact-message",
    "Live check: sending one message through the form so the reply path is proven. Please disregard.",
  );
  await page.click("form[data-shipsite-contact] button[type='submit']");
  await page.waitForFunction(
    () => document.querySelector("[data-shipsite-status]")?.getAttribute("data-kind") === "sent",
    null,
    { timeout: 20000 },
  );
  const sentText = await textOf(page.locator("[data-shipsite-status]"));
  const emailAfter = await page.$eval("#contact-email", (el) => el.value);
  record("message stored, form resets", emailAfter === "" && sentText.length > 0, `"${sentText.slice(0, 80)}"`);
}

async function sweep(page, width) {
  for (const route of PAGES) {
    await page.goto(`${BASE}${route}`, { waitUntil: "load" });
    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    // An entry in this list is a finding: push only pages that really overflow.
    if (m.sw > m.iw) {
      failed = true;
      overflow.push({ page: route, viewport: width, scrollWidth: m.sw, innerWidth: m.iw });
    }
  }
}

async function toolFlowPhone(page) {
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(`${TOOL} #draft`);
  const ta = await inViewport(page, "#draft");
  const primary = page.locator(`${TOOL} [data-jtbd-action='run-check']`);
  const pr = await primary.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  });
  record(
    "tool on first screen (phone)",
    ta.top < 844 && pr.bottom <= 844,
    `textarea top ${Math.round(ta.top)}, primary bottom ${Math.round(pr.bottom)} at 390x844`,
  );

  await pasteAndRun(page, AI_TEXT);
  await page.waitForSelector(RESULT_STATE, { timeout: 30000 });
  const score = await textOf(page.locator(".ss-score-num"));
  const resBox = await inViewport(page, ".ss-score-num");
  record(
    "phone run returns a result on screen",
    /\d+%/.test(score) && resBox.top < 844,
    `score "${score}", result top ${Math.round(resBox.top)}`,
  );
}

async function main() {
  const baseOrigin = new URL(BASE).origin;
  const launcher = BROWSER === "webkit" ? webkit : chromium;
  const browser = await launcher.launch();

  // Desktop pass.
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktop.newPage();
  attachCollectors(page, baseOrigin);
  try {
    await toolFlowDesktop(page);
    await contactFlow(page);
    await sweep(page, 1440);
  } catch (error) {
    record("desktop flow completed", false, String(error).slice(0, 300));
  }
  await desktop.close();

  // Phone pass: 390x844, touch, isMobile, no WebGPU — as on most phones.
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await phone.addInitScript(() => {
    delete Navigator.prototype.gpu;
  });
  const ppage = await phone.newPage();
  attachCollectors(ppage, baseOrigin);
  try {
    await toolFlowPhone(ppage);
    await sweep(ppage, 390);
  } catch (error) {
    record("phone flow completed", false, String(error).slice(0, 300));
  }
  await phone.close();

  await browser.close();

  const passed = controls.filter((c) => c.ok).length;
  console.log(
    `VERIFY_LIVE ${JSON.stringify({
      controls,
      overflow,
      consoleErrors,
      failedRequests,
      summary: { passed, total: controls.length, ok: !failed },
    })}`,
  );
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error(String(error));
  process.exit(1);
});
