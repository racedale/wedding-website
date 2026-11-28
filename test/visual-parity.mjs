import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";
import { startWorker } from "./worker-runtime.mjs";

const baselineRef = process.env.VISUAL_BASELINE_REF;
assert.ok(baselineRef, "Set VISUAL_BASELINE_REF to the known-good commit or tag.");

const baselineDirectory = mkdtempSync(join(tmpdir(), "wedding-baseline-"));
const archive = execFileSync("git", ["archive", baselineRef]);
execFileSync("tar", ["-x", "-C", baselineDirectory], { input: archive });

const baseline = startWorker({ assetsDirectory: baselineDirectory });
const migrated = startWorker();
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL });
const fixedTime = new Date("2026-11-28T12:00:00Z");

const cases = [];
for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
  cases.push({ path: "/", label: `guest-laura-${viewport.width}`, viewport, mode: "laura" });
  cases.push({ path: "/", label: `guest-dale-${viewport.width}`, viewport, mode: "dale" });
  cases.push({ path: "/style-guide.html", label: `guide-${viewport.width}`, viewport });
}
cases.push(
  { path: "/", label: "guest-no-js", viewport: { width: 390, height: 844 }, mode: "laura", javaScript: false },
  { path: "/style-guide.html", label: "guide-no-js", viewport: { width: 390, height: 844 }, javaScript: false },
  { path: "/", label: "guest-print", viewport: { width: 1280, height: 800 }, mode: "laura", print: true },
  { path: "/style-guide.html", label: "guide-print", viewport: { width: 1280, height: 800 }, print: true },
);

async function capture(runtime, visualCase) {
  const page = await browser.newPage({
    viewport: visualCase.viewport,
    reducedMotion: "reduce",
    javaScriptEnabled: visualCase.javaScript !== false,
    extraHTTPHeaders: visualCase.path === "/" ? { "test-flag": "on" } : {},
  });
  if (visualCase.print) await page.emulateMedia({ media: "print" });
  await page.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) => route.abort());
  if (visualCase.javaScript !== false) await page.clock.setFixedTime(fixedTime);
  if (visualCase.mode && visualCase.javaScript !== false) {
    await page.addInitScript((mode) => localStorage.setItem("wedding-mode", mode), visualCase.mode);
  }
  await page.goto(new URL(visualCase.path, await runtime.ready).href, { waitUntil: "load" });
  if (visualCase.javaScript !== false) {
    if (visualCase.path === "/") {
      const modeControl = visualCase.print
        ? page.locator(".mode-select")
        : page.getByRole("combobox", { name: "Site mode" });
      await modeControl.waitFor({ state: visualCase.print ? "attached" : "visible" });
    }
    else await page.locator(".color").first().waitFor();
  }
  if (visualCase.javaScript !== false) {
    await page.addStyleTag({
      content: ".countdown, .countdown-label { visibility: hidden !important; }",
    });
  }
  const screenshot = await page.screenshot({ fullPage: true, scale: "css" });
  await page.close();
  return screenshot;
}

async function changedPixelRatio(beforePng, afterPng) {
  const before = await sharp(beforePng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const after = await sharp(afterPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual(
    { width: after.info.width, height: after.info.height, channels: after.info.channels },
    { width: before.info.width, height: before.info.height, channels: before.info.channels },
    "screenshots must have matching dimensions",
  );
  let changed = 0;
  const pixels = before.info.width * before.info.height;
  for (let offset = 0; offset < before.data.length; offset += before.info.channels) {
    if (
      Math.abs(before.data[offset] - after.data[offset]) > 2 ||
      Math.abs(before.data[offset + 1] - after.data[offset + 1]) > 2 ||
      Math.abs(before.data[offset + 2] - after.data[offset + 2]) > 2 ||
      Math.abs(before.data[offset + 3] - after.data[offset + 3]) > 2
    ) {
      changed += 1;
    }
  }
  return changed / pixels;
}

try {
  for (const visualCase of cases) {
    const [before, after] = await Promise.all([
      capture(baseline, visualCase),
      capture(migrated, visualCase),
    ]);
    const ratio = await changedPixelRatio(before, after);
    console.log(`${visualCase.label}: ${(ratio * 100).toFixed(4)}% changed pixels`);
    assert.ok(ratio <= 0.005, `${visualCase.label} exceeds the 0.5% visual tolerance`);
  }
} finally {
  await browser.close();
  await Promise.all([baseline.dispose(), migrated.dispose()]);
  rmSync(baselineDirectory, { recursive: true });
}
