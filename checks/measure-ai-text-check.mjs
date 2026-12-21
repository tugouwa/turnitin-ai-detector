// checks/measure-ai-text-check.mjs — the detector's numbers, checked
// independently on the deployed site: the score sits in its clamp, the word
// the page shows matches the score's band, a stock-phrase draft separates
// from a human draft by a wide margin, flag chips carry well-formed
// percentages, and the same input returns the same score twice. verify_live
// runs this after the browsers, with SHIPSITE_URL set.
import { chromium } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
if (!BASE) {
  console.error("SHIPSITE_URL is not set");
  process.exit(2);
}

const HUMAN_TEXT = [
  "I started this project last March, mostly because I was bored. My sister dared me to fix up her old bike, and I figured why not. It took three weekends. The gears were seized, the chain was rusted through, and the front wheel wobbled like a shopping trolley with a bad castor. I watched maybe six videos, ruined two inner tubes, and spent about $40 on parts from the shop down the road.",
  "Was it worth it? Honestly, I don't know. The bike rides fine now — better than fine, actually, since I swapped the bars for a wider pair I found at a flea market for $5. But I still get nervous on hills, and yesterday the left pedal clicked twice, so I'm back on YouTube looking for answers.",
].join("\n\n");

const AI_TEXT =
  "In the realm of modern education, artificial intelligence has become a multifaceted tool that continues to reshape the landscape of academic writing. Furthermore, the landscape of higher education is delving into new methodologies to ensure integrity across institutions. A rich tapestry of technological solutions has emerged to address these challenges. Moreover, educators are exploring comprehensive frameworks that foster critical thinking while maintaining rigorous standards. Additionally, institutions are implementing robust policies that navigate the complexities of this evolving environment. Consequently, stakeholders must collaborate to establish transparent guidelines that benefit the entire academic community. Ultimately, this multifaceted approach will pave the way for meaningful innovation in the realm of student assessment.";

const OVER_TEXT = "All work and no play makes Jack a dull boy. ".repeat(80).trim();

const TOOL = "[data-capability='ai-text-check']";
const RESULT_STATE = `${TOOL}[data-state='result']`;
const ERROR_STATE = `${TOOL}[data-state='error']`;

let allOk = true;
function measure(name, ok, value, unit, detail) {
  console.log(`MEASURE ${JSON.stringify({ name, ok: Boolean(ok), value, unit, detail })}`);
  if (!ok) allOk = false;
}

function wordFor(score) {
  if (score >= 67) return "reads as AI-written";
  if (score >= 34) return "reads as mixed";
  return "reads as human-written";
}

async function scan(page, text) {
  await page.fill("#draft", text);
  await page.click(`${TOOL} [data-jtbd-action='run-check']`);
  await page.waitForSelector(`${RESULT_STATE}, ${ERROR_STATE}`, { timeout: 30000 });
  const state = await page.locator(TOOL).getAttribute("data-state");
  if (state !== "result") return null;
  const num = (await page.locator(".ss-score-num").textContent()).trim();
  const score = parseInt(num.replace(/[^0-9]/g, ""), 10);
  const word = (await page.locator(".ss-score-word").textContent()).trim();
  const chips = await page.locator(".ss-flag .ss-chip").allTextContents();
  return { score, word, chips };
}

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.waitForSelector(`${TOOL} #draft`);

  const human = await scan(page, HUMAN_TEXT);
  measure("human draft score in clamp", human && human.score >= 3 && human.score <= 97, human?.score ?? null, "percent", "bounds 3..97");
  measure(
    "human draft word matches score",
    Boolean(human) && human.word === wordFor(human.score),
    human?.word ?? null,
    "word",
    `expected "${human ? wordFor(human.score) : ""}"`,
  );

  const ai = await scan(page, AI_TEXT);
  measure("stock-phrase draft score in clamp", ai && ai.score >= 3 && ai.score <= 97, ai?.score ?? null, "percent", "bounds 3..97");
  measure(
    "stock-phrase draft word matches score",
    Boolean(ai) && ai.word === wordFor(ai.score),
    ai?.word ?? null,
    "word",
    `expected "${ai ? wordFor(ai.score) : ""}"`,
  );
  measure(
    "stock-phrase draft separates from human draft",
    Boolean(human && ai) && ai.score - human.score >= 20,
    human && ai ? ai.score - human.score : null,
    "percent gap",
    "needs >= 20 points",
  );

  const badChips = (ai?.chips ?? []).filter((t) => !/Paragraph \d+ — \d+%/.test(t.trim()));
  measure("flag chips are well-formed", badChips.length === 0, (ai?.chips ?? []).length - badChips.length, "chips", badChips.length ? `bad: ${badChips[0]}` : "all match 'Paragraph N — X%'");

  const humanAgain = await scan(page, HUMAN_TEXT);
  measure(
    "same draft, same score",
    Boolean(human && humanAgain) && humanAgain.score === human.score,
    human && humanAgain ? humanAgain.score : null,
    "percent",
    human && humanAgain ? `first ${human.score}, repeat ${humanAgain.score}` : "missing run",
  );

  const overLimit = await scan(page, OVER_TEXT);
  measure(
    "over-limit draft names the free cap",
    overLimit === null,
    overLimit ? "scanned anyway" : "stopped",
    "state",
    overLimit ? "expected the 3,000-character stop" : "tool stops at the free cap",
  );

  await browser.close();
  process.exit(allOk ? 0 : 1);
}

main().catch((error) => {
  console.error(String(error));
  process.exit(1);
});
