// Renders the design's own vector assets to the raster files the site ships:
// the apple-touch icon from the monogram and the what-this-is figure from the
// asset plan's generated drawing. Run with `node scripts/render-brand-assets.mjs`.
// Both SVGs are the design stage's originals (asset_plan: ai-generated-original).

import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import sharp from "sharp";

const root = process.cwd();

const monogram =
  '<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg"><rect x="64" y="64" width="384" height="384" rx="64" fill="#14181F"/><g fill="none" stroke="#F1F3F6" stroke-width="22" stroke-linecap="round"><line x1="150" y1="216" x2="362" y2="216"/><line x1="150" y1="296" x2="330" y2="296"/></g><line x1="138" y1="258" x2="268" y2="252" stroke="#A61E5E" stroke-width="34" stroke-linecap="round"/></svg>';

const figure =
  '<svg viewBox="0 0 800 450" xmlns="http://www.w3.org/2000/svg"><rect width="800" height="450" fill="#F1F3F6"/><g stroke="#D4D9E2" stroke-width="10" stroke-linecap="round"><line x1="90" y1="110" x2="710" y2="110"/><line x1="90" y1="160" x2="660" y2="160"/><line x1="90" y1="260" x2="700" y2="260"/><line x1="90" y1="310" x2="590" y2="310"/></g><g stroke="#A61E5E" stroke-width="26" stroke-linecap="round" opacity="0.85"><line x1="80" y1="212" x2="470" y2="206"/></g></svg>';

function write(buffer, path) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  return sharp(buffer).png().toFile(file);
}

await write(Buffer.from(figure), "public/images/student-reviewing-draft.png", { density: 150 });
await sharp(Buffer.from(figure), { density: 170 })
  .resize(1200)
  .png({ quality: 90 })
  .toFile(join(root, "public/images/student-reviewing-draft.png"));

await sharp(Buffer.from(monogram), { density: 150 })
  .resize(180, 180)
  .png()
  .toFile(join(root, "public/apple-touch-icon.png"));

console.log("brand assets rendered: figure + apple-touch-icon");
