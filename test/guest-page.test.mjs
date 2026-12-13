import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { startWorker } from "./worker-runtime.mjs";

const runtime = startWorker();
let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL });
});
after(async () => {
  await browser?.close();
  await runtime.dispose();
});

async function openPage(t, options) {
  const page = await browser.newPage(options);
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  await page.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) => route.abort());
  await page.route("https://docs.google.com/**", (route) => route.abort());
  return page;
}

async function openCameoPage(t, options, random = 0) {
  const page = await openPage(t, options);
  const start = new Date("2026-11-28T12:00:00Z");
  await page.clock.install({ time: start });
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.addInitScript((random) => { Math.random = () => random; }, random);
  await page.goto((await runtime.ready).href, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Decorative motion" }).waitFor();
  return page;
}

function modeButton(page, mode) {
  return page
    .getByRole("group", { name: "Site mode" })
    .getByRole("button", { name: mode === "dale" ? "Dale mode" : "Laura mode", exact: true });
}

test("eligible cameo scenes follow the site mode", async (t) => {
  for (const { mode, random, expectedScene } of [
    { mode: "laura", random: 0, expectedScene: "cat" },
    { mode: "laura", random: 0.5, expectedScene: "dog" },
    { mode: "laura", random: 1 - Number.EPSILON, expectedScene: "donut-mongo" },
    { mode: "dale", random: 0, expectedScene: "cat" },
    { mode: "dale", random: 0.3, expectedScene: "dog" },
    { mode: "dale", random: 0.6, expectedScene: "donut-mongo" },
    { mode: "dale", random: 1 - Number.EPSILON, expectedScene: "racecar" },
  ]) {
    const page = await openCameoPage(t, { reducedMotion: "no-preference" }, random);
    await modeButton(page, mode).click();
    await page.clock.runFor(15_000);

    await page.locator(`.cameo--${expectedScene} img`).waitFor();
    assert.equal(await page.locator(".cameo--racecar").count(), expectedScene === "racecar" ? 1 : 0);
  }
});

test("donut-mongo cameo sprints right-to-left and persists across mode switches", async (t) => {
  const viewport = { width: 1280, height: 800 };
  const page = await openCameoPage(t, { viewport, reducedMotion: "no-preference" }, 1 - Number.EPSILON);
  await page.clock.runFor(15_000);
  const cameo = page.locator(".cameo--donut-mongo img");
  await cameo.waitFor();

  const details = await cameo.evaluate(async (img) => {
    const animation = img.getAnimations()[0];
    animation.pause();
    await img.decode();
    const duration = animation.effect.getComputedTiming().duration;
    const sample = (time) => {
      animation.currentTime = time;
      const { left, right, top, bottom } = img.getBoundingClientRect();
      const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
      return {
        left,
        right,
        top,
        bottom,
        scrollWidth: document.documentElement.scrollWidth,
        hitThrough: !!hit && !hit.closest(".cameo"),
      };
    };
    return {
      complete: img.complete,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      duration,
      start: sample(0),
      middle: sample(duration / 2),
      end: sample(duration - 1),
    };
  });
  assert.equal(details.complete, true);
  assert.ok(details.naturalWidth > 0 && details.naturalHeight > 0);
  assert.equal(details.duration, 6400);
  assert.ok(details.start.left >= viewport.width, "starts fully offscreen to the right");
  assert.ok(details.middle.left > 0 && details.middle.right < viewport.width, "crosses visibly through viewport");
  assert.ok(details.middle.top > 0 && details.middle.bottom < viewport.height);
  assert.equal(details.middle.hitThrough, true);
  assert.ok(details.end.right <= 0, "exits fully offscreen to the left");
  assert.equal(details.start.scrollWidth, viewport.width);
  assert.equal(details.middle.scrollWidth, viewport.width);
  assert.equal(details.end.scrollWidth, viewport.width);

  await modeButton(page, "dale").click();
  assert.equal(await cameo.count(), 1);
  await modeButton(page, "laura").click();
  assert.equal(await cameo.count(), 1);
});

test("a pending cameo uses the mode active when its wait ends", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" }, 1 - Number.EPSILON);
  await modeButton(page, "dale").click();
  await page.clock.runFor(8_000);
  await modeButton(page, "laura").click();
  await page.clock.runFor(7_000);

  await page.locator(".cameo--donut-mongo img").waitFor();
  assert.equal(await page.locator(".cameo--racecar").count(), 0);
});

test("switching to Laura mode cancels an active racecar and keeps animals eligible", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" }, 1 - Number.EPSILON);
  await modeButton(page, "dale").click();
  await page.clock.runFor(15_000);
  const racecar = page.locator(".cameo--racecar img");
  await racecar.waitFor();

  await modeButton(page, "laura").click();
  await racecar.waitFor({ state: "detached" });
  await page.clock.runFor(59_999);
  assert.equal(await page.locator(".cameo").count(), 0);
  await page.clock.runFor(1);
  await page.locator(".cameo--donut-mongo img").waitFor();
});

test("an active racecar is cancelled by motion controls and page hiding", async (t) => {
  for (const cancellation of ["motion", "reduced-motion", "visibility"]) {
    const page = await openCameoPage(t, { reducedMotion: "no-preference" }, 1 - Number.EPSILON);
    await modeButton(page, "dale").click();
    await page.clock.runFor(15_000);
    const racecar = page.locator(".cameo--racecar");
    await racecar.waitFor();

    if (cancellation === "motion") {
      await page.getByRole("button", { name: "Decorative motion" }).click();
    } else if (cancellation === "reduced-motion") {
      await page.emulateMedia({ reducedMotion: "reduce" });
    } else {
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
      });
    }
    await racecar.waitFor({ state: "detached" });
  }
});

test("first cameo waits 8 to 15 seconds, subsequent cameos wait 30 to 60 seconds, and scenes do not overlap", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" });
  const artwork = page.locator(".cameo img");

  await page.clock.runFor(7_999);
  assert.equal(await artwork.count(), 0);
  await page.clock.runFor(1);
  assert.match(await artwork.getAttribute("src"), /\/cat\.svg\?v=20261128-cute-cat$/);

  await artwork.evaluate((img) => {
    img.getAnimations()[0].pause();
    Math.random = () => 1 - Number.EPSILON;
  });
  await page.clock.runFor(60_000);
  assert.equal(await artwork.count(), 1);
  await artwork.evaluate((img) => img.getAnimations()[0].finish());
  await artwork.waitFor({ state: "detached" });

  await page.clock.runFor(59_999);
  assert.equal(await artwork.count(), 0);
  await page.clock.runFor(1);
  assert.match(await artwork.getAttribute("src"), /\/donut-mongo\.svg$/);
});

test("a cancelled cameo is removed and the next scene gets a fresh delay", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" });
  const artwork = page.locator(".cameo img");
  await page.clock.runFor(8_000);
  await artwork.evaluate((img) => img.getAnimations()[0].cancel());
  await page.locator(".cameo").waitFor({ state: "detached" });
  await page.clock.runFor(29_999);
  assert.equal(await artwork.count(), 0);
  await page.clock.runFor(1);
  await artwork.waitFor();
});

test("the cameo waits for its artwork, even when the first request is slow", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" });
  const cat = "**/cameos/cat.svg*";
  const { promise: held, resolve: release } = Promise.withResolvers();
  await page.route(cat, (route) => held.then(() => route.continue()));
  const requested = page.waitForRequest(cat);
  await page.clock.runFor(8_000);
  await requested;
  const artwork = page.locator(".cameo img");
  const animationStarted = await artwork.evaluateAll((images) =>
    images.some((img) => img.getAnimations().some((animation) => animation.playState === "running"))
  );
  release();
  assert.equal(animationStarted, false);
  await artwork.waitFor();
  assert.equal(await artwork.evaluate((img) => img.complete && img.naturalWidth > 0), true);
  assert.equal(await artwork.evaluate((img) => img.getAnimations()[0].playState), "running");
});

test("an unavailable scene is skipped until the next scheduled cameo", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" });
  await page.route("**/cameos/cat.svg*", (route) => route.abort());
  const warning = page.waitForEvent("console", (msg) => msg.type() === "warning" && msg.text().includes("cat"));
  await page.clock.runFor(8_000);
  await warning;
  await page.evaluate(() => { Math.random = () => 0.5; });
  await page.clock.runFor(29_999);
  assert.equal(await page.locator(".cameo").count(), 0);
  await page.clock.runFor(1);
  await page.locator('.cameo img[src$="/dog.svg"]').waitFor();
});

test("guests can disable decorative motion by keyboard but cannot override reduced motion", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "reduce" });
  const motion = page.getByRole("button", { name: "Decorative motion" });
  const particles = page.locator(".petal, .snowflake");
  const cameo = page.locator(".cameo");

  assert.equal(await motion.innerText(), "");
  assert.equal(await motion.locator(".motion-toggle__icon").count(), 1);
  assert.equal(await motion.getAttribute("aria-pressed"), "false");
  assert.equal(await motion.getAttribute("aria-disabled"), "true");
  await motion.focus();
  await page.keyboard.press("Space");
  await page.clock.runFor(60_000);
  assert.equal(await cameo.count(), 0);
  assert.equal(await particles.count(), 0);

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await particles.first().waitFor();
  assert.equal(await motion.getAttribute("aria-pressed"), "true");
  await page.clock.runFor(8_000);
  await cameo.waitFor();

  await modeButton(page, "dale").focus();
  await page.keyboard.press("Tab");
  assert.equal(await motion.evaluate((el) => el === document.activeElement), true);
  await page.keyboard.press("Space");
  assert.equal(await motion.getAttribute("aria-pressed"), "false");
  assert.equal(await cameo.count(), 0);
  assert.equal(await particles.count(), 0);
  await modeButton(page, "dale").click();
  assert.equal(await particles.count(), 0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Decorative motion", disabled: true }).waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Decorative motion", disabled: false }).waitFor();
  await page.clock.runFor(60_000);
  assert.equal(await cameo.count(), 0);
  assert.equal(await particles.count(), 0);

  await motion.focus();
  await page.keyboard.press("Enter");
  assert.equal(await motion.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".snowflake").count(), 14);
  await page.clock.runFor(10_000);
  await page.keyboard.press("Enter");
  await page.clock.runFor(20_000);
  assert.equal(await cameo.count(), 0);
  await page.keyboard.press("Enter");
  await page.clock.runFor(29_999);
  assert.equal(await cameo.count(), 0);
  await page.clock.runFor(1);
  await cameo.waitFor();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await cameo.waitFor({ state: "detached" });
  assert.equal(await particles.count(), 0);
  assert.equal(await motion.getAttribute("aria-pressed"), "false");
});

test("returning to a visible tab starts a fresh delay whether a cameo was pending or active", async (t) => {
  const page = await openCameoPage(t, { reducedMotion: "no-preference" }, 0.5);
  const cameo = page.locator(".cameo");
  const setHidden = (hidden) => page.evaluate((hidden) => {
    Object.defineProperties(document, {
      hidden: { configurable: true, value: hidden },
      visibilityState: { configurable: true, value: hidden ? "hidden" : "visible" },
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

  await page.clock.runFor(5_000);
  for (const [wasActive, expectedDelay] of [[false, 11_500], [true, 45_000]]) {
    assert.equal(await cameo.count(), Number(wasActive));
    await setHidden(true);
    assert.equal(await cameo.count(), 0);
    await page.clock.runFor(120_000);
    assert.equal(await cameo.count(), 0);
    await setHidden(false);
    await page.clock.runFor(expectedDelay - 1);
    assert.equal(await cameo.count(), 0);
    await page.clock.runFor(1);
    await cameo.waitFor();
  }
});

test("cameos are decorative and animate in light desktop and dark mobile viewports without interfering with the page", async (t) => {
  for (const { viewport, mode, scene, random } of [
    { viewport: { width: 1280, height: 800 }, mode: "laura", scene: "cat", random: 0 },
    { viewport: { width: 320, height: 640 }, mode: "dale", scene: "dog", random: 0.3 },
  ]) {
    const mobile = viewport.width === 320;
    const page = await openCameoPage(t, { viewport, isMobile: mobile, hasTouch: mobile }, random);
    const modeOption = modeButton(page, mode);
    if (mobile) {
      const menu = await page.getByRole("button", { name: "Open menu" }).boundingBox();
      assert.ok(menu.x + menu.width <= viewport.width, "the menu button remains fully tappable");
    }
    await modeOption.click();
    await modeOption.focus();
    const mainBox = await page.locator("main").boundingBox();
    await page.clock.runFor(mode === "laura" ? 8_000 : 15_000);

    const artwork = page.locator(`.cameo--${scene} img`);
    const stages = await artwork.evaluate(async (img) => {
      const animation = img.getAnimations()[0];
      animation.pause();
      await img.decode();
      const duration = animation.effect.getComputedTiming().duration;
      return [0, duration / 2, duration - 1].map((time) => {
        animation.currentTime = time;
        const { left, right, top, bottom } = img.getBoundingClientRect();
        const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return {
          left, right, top, bottom,
          scrollWidth: document.documentElement.scrollWidth,
          hitThrough: !!hit && !hit.closest(".cameo"),
          decorative: img.alt === "" && !!img.closest('[aria-hidden="true"]'),
        };
      });
    });
    const [start, middle, end] = stages;
    if (scene === "cat") {
      assert.ok(start.top >= viewport.height);
      assert.ok(end.top >= viewport.height);
    } else {
      assert.ok(start.right <= 0);
      assert.ok(end.left >= viewport.width);
    }
    assert.ok(middle.left > 0 && middle.right < viewport.width);
    assert.ok(middle.top > 0 && middle.bottom < viewport.height);
    if (scene === "cat") assert.ok(middle.right > viewport.width * 0.7);
    assert.ok(middle.hitThrough);
    assert.ok(middle.decorative);
    for (const stage of stages) assert.equal(stage.scrollWidth, viewport.width);
    assert.deepEqual(await page.locator("main").boundingBox(), mainBox);
    assert.equal(await modeOption.evaluate((el) => el === document.activeElement), true);
    await artwork.evaluate((img) => img.getAnimations()[0].finish());
    await page.locator(".cameo").waitFor({ state: "detached" });
  }
});

test("the racecar crosses faster and cleans up without moving desktop or mobile page content", async (t) => {
  for (const { viewport, mobile } of [
    { viewport: { width: 1280, height: 800 }, mobile: false },
    { viewport: { width: 390, height: 844 }, mobile: true },
  ]) {
    const page = await openCameoPage(
      t,
      { viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference" },
      1 - Number.EPSILON,
    );
    await modeButton(page, "dale").click();
    const mainBox = await page.locator("main").boundingBox();
    const initialLayout = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    await page.clock.runFor(15_000);

    const artwork = page.locator(".cameo--racecar img");
    const stages = await artwork.evaluate(async (img) => {
      await img.decode();
      const animation = img.getAnimations()[0];
      animation.pause();
      const duration = animation.effect.getComputedTiming().duration;
      return {
        duration,
        positions: [0, duration / 2, duration - 1].map((time) => {
          animation.currentTime = time;
          const { left, right, top, bottom } = img.getBoundingClientRect();
          return { left, right, top, bottom, scrollWidth: document.documentElement.scrollWidth };
        }),
      };
    });
    const [start, middle, end] = stages.positions;
    assert.equal(stages.duration, 2800, "the racecar crosses in 2.8 seconds");
    assert.ok(start.right <= 0);
    assert.ok(middle.left > 0 && middle.right < initialLayout.width);
    assert.ok(middle.top > 0 && middle.bottom < initialLayout.height);
    assert.ok(end.left >= initialLayout.width);
    for (const stage of stages.positions) assert.equal(stage.scrollWidth, initialLayout.scrollWidth);
    assert.deepEqual(await page.locator("main").boundingBox(), mainBox);
    assert.equal(await artwork.evaluate((img) => img.alt === "" && !!img.closest('[aria-hidden="true"]')), true);
    await artwork.evaluate((img) => img.getAnimations()[0].finish());
    await page.locator(".cameo").waitFor({ state: "detached" });
  }
});

test("guests get Laura mode by default and can tab to the toggle and remember Dale mode", async (t) => {
  const page = await openPage(t, { colorScheme: "dark", reducedMotion: "no-preference" });
  await page.goto((await runtime.ready).href, { waitUntil: "domcontentloaded" });
  const modeGroup = page.getByRole("group", { name: "Site mode" });
  const laura = modeButton(page, "laura");
  const dale = modeButton(page, "dale");
  await modeGroup.waitFor();
  assert.deepEqual(
    await modeGroup.locator(".mode-toggle__option").evaluateAll((buttons) =>
      buttons.map((button) => ({
        icon: button.querySelector(".mode-toggle__icon")?.textContent?.trim(),
        label: button.querySelector("span:last-child")?.textContent?.trim(),
      }))),
    [
      { icon: "☀️", label: "Laura" },
      { icon: "🌙", label: "Dale" },
    ],
    "the segmented toggle visually identifies each mode with an icon and name",
  );
  assert.equal(await laura.getAttribute("aria-pressed"), "true");
  assert.equal(await dale.getAttribute("aria-pressed"), "false");
  assert.equal(await page.locator(".petal").count(), 14);
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "FAQ" }).focus();
  await page.keyboard.press("Tab");
  assert.equal(await laura.evaluate((control) => control === control.ownerDocument.activeElement), true);
  await page.keyboard.press("Tab");
  assert.equal(await dale.evaluate((control) => control === control.ownerDocument.activeElement), true);

  await page.keyboard.press("Enter");
  assert.equal(await laura.getAttribute("aria-pressed"), "false");
  assert.equal(await dale.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".petal").count(), 0);
  assert.equal(await page.locator(".snowflake").count(), 14);

  // Clicking the already-active option keeps Dale mode selected
  await dale.click();
  assert.equal(await dale.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".snowflake").count(), 14);

  await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await laura.getAttribute("aria-pressed"), "false");
  assert.equal(await dale.getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".snowflake").count(), 14);
});

test("Dale mode swaps script roles and UI pinks without changing script metrics or Laura", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);
  const readTheme = () => page.evaluate(() => {
    const accentRoles = [".brand-amp", ".names .amp", ".hand", ".signature", ".footer-mono span"];
    const rootStyle = getComputedStyle(document.documentElement);
    return {
      accentRoles: accentRoles.map((selector) => {
        const style = getComputedStyle(document.querySelector(selector));
        return {
          selector,
          fontFamily: style.fontFamily,
          fontWeight: style.fontWeight,
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
          letterSpacing: style.letterSpacing,
        };
      }),
      tokens: {
        roseInk: rootStyle.getPropertyValue("--rose-ink").trim(),
        blossom: rootStyle.getPropertyValue("--blossom").trim(),
        blossomStrong: rootStyle.getPropertyValue("--blossom-strong").trim(),
        blossomSoft: rootStyle.getPropertyValue("--blossom-soft").trim(),
        coral: rootStyle.getPropertyValue("--coral").trim(),
        errorLine: rootStyle.getPropertyValue("--error-line").trim(),
        errorInk: rootStyle.getPropertyValue("--error-ink").trim(),
      },
      eyebrow: getComputedStyle(document.querySelector(".eyebrow")).color,
      countdown: getComputedStyle(document.querySelector(".countdown-band")).backgroundColor,
      footerAccent: getComputedStyle(document.querySelector(".footer-mono span")).color,
      dayGrounds: Array.from(
        getComputedStyle(document.querySelector(".day")).backgroundImage.matchAll(/rgb\(\d+,\s*\d+,\s*\d+\)/g),
        ([color]) => color,
      ),
    };
  });

  const lauraTheme = await readTheme();
  assert.ok(lauraTheme.accentRoles.every(({ fontFamily, fontWeight }) =>
    fontFamily.includes("Pinyon Script") && fontWeight === "400"));
  assert.deepEqual(lauraTheme.tokens, {
    roseInk: "#9A4F57",
    blossom: "#F5C6D0",
    blossomStrong: "",
    blossomSoft: "#F8D3D9",
    coral: "#E98C7B",
    errorLine: "#B2535E",
    errorInk: "#A23F4A",
  });

  await modeButton(page, "dale").click();
  const daleTheme = await readTheme();
  assert.ok(daleTheme.accentRoles.every(({ fontFamily, fontWeight }) =>
    fontFamily.includes("UnifrakturCook") && fontWeight === "700"));
  assert.deepEqual(
    daleTheme.accentRoles.map(({ fontSize, lineHeight, letterSpacing }) => ({
      fontSize,
      lineHeight,
      letterSpacing,
    })),
    lauraTheme.accentRoles.map(({ fontSize, lineHeight, letterSpacing }) => ({
      fontSize,
      lineHeight,
      letterSpacing,
    })),
  );
  assert.deepEqual(daleTheme.tokens, {
    roseInk: "#E8757F",
    blossom: "#E8757F",
    blossomStrong: "#942C3D",
    blossomSoft: "#43212B",
    coral: "#E8757F",
    errorLine: "#F299A8",
    errorInk: "#FFAFBC",
  });
  assert.deepEqual(
    {
      eyebrow: daleTheme.eyebrow,
      countdown: daleTheme.countdown,
      footerAccent: daleTheme.footerAccent,
    },
    {
      eyebrow: "rgb(232, 117, 127)",
      countdown: "rgb(67, 33, 43)",
      footerAccent: "rgb(232, 117, 127)",
    },
  );
  const luminance = (color) => color.match(/\d+/g).slice(0, 3).map((channel) => {
    const value = Number(channel) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  for (const ground of daleTheme.dayGrounds) {
    const [low, high] = [luminance(daleTheme.eyebrow), luminance(ground)].sort((a, b) => a - b);
    assert.ok((high + 0.05) / (low + 0.05) >= 4.5, `Dale day eyebrow contrast on ${ground}`);
  }

  await modeButton(page, "laura").click();
  assert.deepEqual(await readTheme(), lauraTheme);
});

async function assertNighttimeSvg(assetPath, viewBox, label) {
  const response = await fetch(new URL(assetPath, await runtime.ready));
  assert.equal(response.status, 200);
  const svg = await response.text();
  assert.match(svg, new RegExp(`<svg[^>]*viewBox="${viewBox}"`));
  assert.match(svg, /<title[^>]*>[^<]*(?:night|moon)/i);
  assert.doesNotMatch(svg, /<animate|<set\b|@keyframes/i, `${label} SVG must stay static`);
  assert.doesNotMatch(svg, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/i, "SVG must have no external URL references");
}

test("nighttime garden-arch SVG meets the static gothic moonlit asset contract", async () => {
  await assertNighttimeSvg("/assets/img/garden-arch-night.svg", "0 0 600 780", "nighttime arch");
});

test("nighttime bouquet SVG meets the static moonlit botanical asset contract", async () => {
  await assertNighttimeSvg("/assets/img/bouquet-night.svg", "0 0 480 560", "nighttime bouquet");
});

test("Dale mode swaps framed arch illustrations to nighttime versions without shifting layout or breaking Laura, no-JS, or print", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href, { waitUntil: "load" });
  const frames = [
    {
      container: ".hero-art",
      frame: ".hero-art .arch-frame",
      daySrc: "assets/img/garden-arch.svg",
      nightSrc: "assets/img/garden-arch-night.svg",
      dayBg: "rgb(253, 246, 231)",
    },
    {
      container: ".story-art",
      frame: ".story-art .arch-frame",
      daySrc: "assets/img/bouquet.svg",
      nightSrc: "assets/img/bouquet-night.svg",
      dayBg: "rgb(253, 244, 230)",
    },
  ];
  const readFrameState = (selector) => page.evaluate((sel) => {
    const frame = document.querySelector(sel);
    const imgs = Array.from(frame.querySelectorAll("img"));
    const visible = imgs.filter((img) => getComputedStyle(img).display !== "none");
    const rect = frame.getBoundingClientRect();
    return {
      frameWidth: Math.round(rect.width),
      frameHeight: Math.round(rect.height),
      visibleCount: visible.length,
      src: visible[0]?.getAttribute("src"),
      alt: visible[0]?.getAttribute("alt"),
      naturalWidth: visible[0]?.naturalWidth ?? 0,
      background: visible[0] ? getComputedStyle(visible[0]).backgroundColor : "",
    };
  }, selector);

  const baselines = new Map();
  for (const spec of frames) {
    const state = await readFrameState(spec.frame);
    assert.equal(state.visibleCount, 1);
    assert.equal(state.src, spec.daySrc);
    assert.ok(state.naturalWidth > 0);
    assert.equal(state.background, spec.dayBg);
    assert.equal(await page.locator(spec.container).getByRole("img").count(), 1);
    baselines.set(spec.frame, state);
  }

  for (const choice of ["dale", "laura", "dale"]) {
    await modeButton(page, choice).click();
    for (const spec of frames) {
      const state = await readFrameState(spec.frame);
      const baseline = baselines.get(spec.frame);
      assert.equal(state.visibleCount, 1);
      assert.equal(await page.locator(spec.container).getByRole("img").count(), 1);
      assert.equal(state.frameWidth, baseline.frameWidth);
      assert.equal(state.frameHeight, baseline.frameHeight);
      assert.ok(state.naturalWidth > 0);
      if (choice === "dale") {
        assert.equal(state.src, spec.nightSrc);
        assert.match(state.alt, /night|moonlit/i);
        assert.equal(state.background, "rgb(23, 29, 41)");
      } else {
        assert.equal(state.src, spec.daySrc);
        assert.equal(state.alt, baseline.alt);
        assert.equal(state.background, spec.dayBg);
      }
    }
  }

  // Persisted Dale reload keeps data-mode="dale" through hydration without flashing daytime art
  await page.addInitScript(() => {
    window.__observedModes = [];
    new MutationObserver(() => {
      window.__observedModes.push(document.documentElement.dataset.mode);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  });
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(
    () => document.querySelector('.mode-toggle__option[aria-label="Dale mode"]')?.getAttribute("aria-pressed") === "true",
  );
  const observedModes = await page.evaluate(() => window.__observedModes);
  assert.ok(!observedModes.includes("laura"), `persisted Dale reload transiently flashed Laura mode: ${observedModes}`);
  for (const spec of frames) {
    const reloaded = await readFrameState(spec.frame);
    assert.equal(reloaded.visibleCount, 1);
    assert.equal(reloaded.src, spec.nightSrc);
    assert.ok(reloaded.naturalWidth > 0);
    assert.equal(await page.locator(spec.container).getByRole("img").count(), 1);
  }

  // Print mode falls back to both light daytime illustrations even while Dale mode is active
  await page.emulateMedia({ media: "print" });
  for (const spec of frames) {
    const printState = await readFrameState(spec.frame);
    assert.equal(printState.visibleCount, 1);
    assert.equal(printState.src, spec.daySrc);
  }

  // No-JavaScript fallback renders both daytime illustrations
  const noJsPage = await openPage(t, { javaScriptEnabled: false });
  await noJsPage.goto((await runtime.ready).href, { waitUntil: "load" });
  for (const spec of frames) {
    const imgs = noJsPage.locator(spec.container).getByRole("img");
    assert.equal(await imgs.count(), 1);
    assert.equal(await imgs.first().getAttribute("src"), spec.daySrc);
  }
});

test("guests can return from the footer to the top of the guest-facing site", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);
  const backToTop = page.getByRole("link", { name: "Back to top" });

  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
  await backToTop.scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => window.scrollY > 0));
  await backToTop.focus();
  await page.keyboard.press("Enter");

  assert.equal(new URL(page.url()).hash, "#top");
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "top");
});

test("mobile guests can change mode when storage is blocked and reduced motion removes active decorations", async (t) => {
  const page = await openPage(t, { viewport: { width: 360, height: 640 }, reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() { throw new DOMException("Storage unavailable", "SecurityError"); },
    });
  });
  await page.goto((await runtime.ready).href);
  const particles = page.locator(".petal, .snowflake");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("link", { name: "Our Story" }).first().waitFor();
  for (const choice of ["dale", "laura", "dale"]) {
    await modeButton(page, choice).click();
    assert.equal(await particles.count(), 14);
  }
  assert.match(await page.getByRole("status").innerText(), /couldn't save your choice/);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => !document.querySelector(".petal, .snowflake"));
  await modeButton(page, "laura").click();
  assert.equal(await particles.count(), 0);
  await page.reload();
  assert.equal(await modeButton(page, "laura").getAttribute("aria-pressed"), "true");
  assert.equal(await modeButton(page, "dale").getAttribute("aria-pressed"), "false");
  assert.equal(await particles.count(), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await particles.first().waitFor();
  assert.equal(await page.locator(".petal").count(), 14);
});

test("direct links in the off state stay RSVP-free and readable without JavaScript", async (t) => {
  const page = await openPage(t, { javaScriptEnabled: false, colorScheme: "dark" });
  await page.goto(new URL("/index.html#rsvp", await runtime.ready).href);
  assert.equal(await page.locator("#rsvp, a[href='#rsvp']").count(), 0);
  assert.equal(await page.getByRole("group", { name: "Site mode" }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "Decorative motion" }).count(), 0);
  assert.equal(await page.locator("#story [data-reveal]").first().evaluate((el) => getComputedStyle(el).opacity), "1");
  assert.equal(await page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(251, 247, 239)");
});

test("the travel section includes confirmed venue directions and visitor guidance", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);

  const travel = page.locator("#travel");
  assert.equal(await travel.locator(".venue-body address").innerText(), "2044 E. Evans Ave.\nDenver, Colorado 80208");
  assert.match(await travel.locator(".venue-facts").innerText(), /Community Commons Parking Lot/);
  assert.match(await travel.locator(".venue-facts").innerText(), /walk southeast \(out the back\)/);
  assert.match(await travel.locator(".venue-facts").innerText(), /main entrance is on the west side/);
  assert.match(await travel.getByRole("article").filter({ has: page.getByRole("heading", { name: "Flying in" }) }).innerText(), /A-Line light rail to Union Station/);

  const cards = travel.locator(".travel-card");
  assert.equal(await cards.nth(3).getByRole("heading").innerText(), "March weather");
  assert.equal(await cards.nth(4).getByRole("heading").innerText(), "High altitude");
  assert.match(await cards.nth(4).innerText(), /Mile High City/);
  assert.match(await cards.nth(4).innerText(), /extra water/);
});

test("the story leads with the bouquet and presents the chocolate-and-snow history as a checkout card", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
  await page.goto((await runtime.ready).href);

  const story = page.locator("#story");
  assert.equal(
    await story.getByRole("heading", { name: "It began with hot chocolate and snow" }).count(),
    1,
  );
  assert.equal(
    await story.getByText("Laura and Dale’s first date took place at Cultura Chocolate, over shared flights of drinking chocolate and atoles. A few minutes in, it began to snow big, fluffy snowflakes which Dale immediately labeled as “Hallmark Christmas movie snow.”").count(),
    1,
  );
  assert.equal(
    await story.getByText("Laura had recently said goodbye to her sweet, needy cat named Winston and apparently the universe had decided it was time for a sweet, even needier dog named Zuko to become part of her life. Luckily, it turned out she liked Zuko’s dad Dale a lot too.").count(),
    1,
  );
  assert.deepEqual(
    await story.locator(".checkout-card time").allTextContents(),
    [
      "April 20, 2024",
      "April 26, 2025",
      "August 31, 2026",
      "September 16, 2026",
      "December 1, 2026",
      "March 13, 2027",
    ],
  );
  assert.deepEqual(
    await story.locator(".checkout-card .checkout-event").allTextContents(),
    [
      "Hallmark movie magic-style first date",
      "Moved in together",
      "Dale proposed in a cozy pub in Dublin",
      "Laura proposed back, with Zuko supervising",
      "Closed on our new home",
      "Time to celebrate!",
    ],
  );
  assert.equal(await story.locator(".bookplate").count(), 0);

  const [art, copy] = await Promise.all([
    story.locator(".story-art").boundingBox(),
    story.locator(".story-copy").boundingBox(),
  ]);
  assert.ok(art.y <= copy.y + 1, `bouquet starts at ${art.y}px, story copy starts at ${copy.y}px`);
});

test("the story carousel sits to the left of the checkout card and navigates all eight photos", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
  await page.goto((await runtime.ready).href, { waitUntil: "networkidle" });

  const story = page.locator("#story");
  const carousel = story.getByRole("region", { name: "Photos of Laura and Dale" });
  const slides = carousel.locator(".story-carousel__slide");
  const count = carousel.locator(".story-carousel__count");
  const status = carousel.locator("[aria-live='polite']");

  // Carousel starts unhydrated below the fold (client:visible) and hydrates once scrolled into view
  assert.equal(await story.locator("astro-island[ssr]").count(), 1);
  await carousel.scrollIntoViewIfNeeded();
  await story.locator("astro-island:not([ssr])").waitFor();

  assert.equal(await slides.count(), 8);
  assert.equal(await count.textContent(), "1 / 8");
  assert.equal(await carousel.locator(".story-carousel__caption").textContent(), "Underground Music Showcase");
  assert.equal(await slides.nth(0).getAttribute("aria-hidden"), "false");
  assert.equal(await slides.nth(1).getAttribute("aria-hidden"), "true");
  assert.equal(await status.textContent(), "");

  // Carousel controls meet accessible touch target minimums (44px buttons, >=24px dots)
  const [prevBox, dotBox] = await Promise.all([
    carousel.getByRole("button", { name: "Previous photo" }).boundingBox(),
    carousel.getByRole("button", { name: "Photo 1 of 8" }).boundingBox(),
  ]);
  assert.ok(prevBox.width >= 44 && prevBox.height >= 44, `prev button ${prevBox.width}x${prevBox.height} < 44x44`);
  assert.ok(dotBox.width >= 24 && dotBox.height >= 24, `dot ${dotBox.width}x${dotBox.height} < 24x24`);

  const [carouselBox, checkoutBox] = await Promise.all([
    carousel.boundingBox(),
    story.locator(".checkout-card").boundingBox(),
  ]);
  assert.ok(
    carouselBox.x + carouselBox.width < checkoutBox.x,
    `carousel right (${carouselBox.x + carouselBox.width}px) should sit left of checkout card (${checkoutBox.x}px)`,
  );
  assert.ok(
    carouselBox.y < checkoutBox.y + checkoutBox.height && checkoutBox.y < carouselBox.y + carouselBox.height,
    "carousel and checkout card should share vertical alignment on desktop",
  );

  // Advance, jump via dots, wrap backward and forward, and use keyboard controls
  await carousel.getByRole("button", { name: "Next photo" }).click();
  assert.equal(await count.textContent(), "2 / 8");
  assert.equal(await slides.nth(1).getAttribute("aria-hidden"), "false");
  assert.equal(await carousel.getByRole("button", { name: "Photo 2 of 8" }).getAttribute("aria-current"), "true");
  assert.equal(await status.textContent(), "Photo 2 of 8");

  await carousel.getByRole("button", { name: "Photo 3 of 8" }).click();
  assert.equal(await count.textContent(), "3 / 8");
  assert.equal(
    await slides.nth(2).locator("img").evaluate((img) => getComputedStyle(img).objectFit),
    "contain",
  );

  await carousel.getByRole("button", { name: "Photo 1 of 8" }).click();
  await carousel.getByRole("button", { name: "Previous photo" }).click();
  assert.equal(await count.textContent(), "8 / 8");

  const nextButton = carousel.getByRole("button", { name: "Next photo" });
  await nextButton.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await count.textContent(), "1 / 8");
  await page.keyboard.press("End");
  assert.equal(await count.textContent(), "8 / 8");
  await page.keyboard.press("Home");
  assert.equal(await count.textContent(), "1 / 8");

  // Confirm every slide image loads with real dimensions and non-empty alt text
  for (let index = 0; index < 8; index += 1) {
    await carousel.getByRole("button", { name: `Photo ${index + 1} of 8` }).click();
    const img = slides.nth(index).locator("img");
    await img.evaluate((el) => el.decode());
    const { naturalWidth, alt } = await img.evaluate((el) => ({
      naturalWidth: el.naturalWidth,
      alt: el.alt,
    }));
    assert.ok(naturalWidth > 0, `photo ${index + 1} failed to load`);
    assert.ok(alt.trim().length > 10, `photo ${index + 1} needs descriptive alt text`);
  }

  // Mobile stacks carousel above the checkout card without horizontal overflow
  const mobile = await openPage(t, { reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  await mobile.goto((await runtime.ready).href, { waitUntil: "networkidle" });
  const [mobileCarousel, mobileCheckout, overflow] = await Promise.all([
    mobile.locator("#story .story-carousel").boundingBox(),
    mobile.locator("#story .checkout-card").boundingBox(),
    mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
  ]);
  assert.ok(mobileCarousel.y + mobileCarousel.height <= mobileCheckout.y + 1);
  assert.equal(overflow, false);

  // Without JavaScript, the first slide remains visible in the story
  const noJs = await openPage(t, { javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
  await noJs.goto((await runtime.ready).href);
  const leadPhoto = noJs.locator("#story .story-carousel__slide img").first();
  assert.equal(await leadPhoto.isVisible(), true);
  assert.ok(await leadPhoto.evaluate((el) => el.naturalWidth > 0));
});

test("unavailable RSVP cannot be restored by storage or hydrated interactions", async (t) => {
  for (const flag of ["off", "missing", "disabled", "mismatch", "throws"]) {
    const page = await openPage(t, {
      extraHTTPHeaders: { "test-flag": flag },
      reducedMotion: "no-preference",
      viewport: { width: 360, height: 640 },
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      localStorage.setItem("laura-dale-rsvp-2027", JSON.stringify({
        name: "Returning Guest",
        email: "guest@example.test",
        attending: "yes",
        guests: "2",
      }));
    });
    await page.goto(new URL("/index.html#rsvp", await runtime.ready).href);
    await modeButton(page, "dale").click();
    await page.getByRole("button", { name: "Decorative motion" }).click();
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "FAQ" }).first().click();
    await page.locator(".faq-list astro-island:not([ssr])").first().waitFor();
    await page.getByRole("button", { name: "Can I bring a plus one?" }).click();
    await page.waitForTimeout(750);
    await page.reload();
    assert.equal(await page.locator("#rsvp, a[href='#rsvp'], .rsvp-form-frame, #faq-a6").count(), 0, flag);
    assert.equal(
      await page.locator('astro-island[component-export="RsvpDeadlineFaq"]').count(),
      0,
      flag,
    );
    assert.deepEqual(errors, [], flag);
  }
});

test("the design guide keeps its no-JavaScript and interactive behavior distinct", async (t) => {
  const withoutJavaScript = await openPage(t, { javaScriptEnabled: false });
  await withoutJavaScript.goto(new URL("/style-guide.html", await runtime.ready).href);
  assert.equal(
    await withoutJavaScript.locator("#foundations [data-reveal]").first().evaluate((element) => getComputedStyle(element).opacity),
    "1",
  );

  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto(new URL("/style-guide.html", await runtime.ready).href);
  await page.getByRole("button", { name: /Ivory #FBF7EF/ }).click();
  await page.getByRole("status").waitFor();
  assert.match(await page.getByRole("status").innerText(), /Ivory.*#FBF7EF/);
  const plusOne = page.getByRole("button", { name: "Can I bring a plus-one?" });
  const parking = page.getByRole("button", { name: "Is there parking?" });
  assert.equal(await plusOne.getAttribute("aria-expanded"), "true");
  await parking.click();
  assert.equal(await plusOne.getAttribute("aria-expanded"), "false");
  assert.equal(await parking.getAttribute("aria-expanded"), "true");
  assert.equal(await page.locator(".petal").count(), 0);
});

test("the torn top of each deckled card joins both side borders", async (t) => {
  const page = await openPage(t, { viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  for (const [mode, direction, path, selectors] of [
    ["laura", -1, "/", [".travel-card.deckle", ".registry-card.deckle"]],
    ["dale", 1, "/", [".travel-card.deckle", ".registry-card.deckle"]],
    [null, -1, "/style-guide.html", [".paper-card.deckle"]],
  ]) {
    await page.goto(new URL(path, await runtime.ready).href);
    if (mode) await modeButton(page, mode).click();
    for (const selector of selectors) {
      const box = await page.locator(selector).first().evaluate((el) => {
        el.scrollIntoView({ block: "center", behavior: "instant" });
        const { left, right, top } = el.getBoundingClientRect();
        return { left, right, top };
      });
      const screenshot = await page.screenshot({ scale: "css" });
      const { gapRows, seam, hairline } = await page.evaluate(async ({ box, direction, png }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        const brightness = (x, y) => {
          const [red, green, blue] = context.getImageData(x, y, 1, 1).data;
          return (red + green + blue) / 3;
        };
        const top = Math.round(box.top);
        const gapRows = [];
        for (const [side, x, inward] of [["left", Math.round(box.left), 1], ["right", Math.round(box.right) - 1, -1]]) {
          for (let offset = -5; offset <= 12; offset += 1) {
            const y = top + offset;
            const edge = brightness(x, y);
            if ([x - inward * 3, x + inward * 3].some((neighbor) => direction * (edge - brightness(neighbor, y)) < 10)) {
              gapRows.push(`${side} ${offset}px`);
            }
          }
        }
        const center = Math.round((box.left + box.right) / 2);
        const wave = Math.round(box.left) + 16;
        return {
          gapRows,
          seam: Math.abs(brightness(center, top) - brightness(center, top + 5)),
          hairline: Math.max(...[-11, -10, -9].map((dy) => direction * (brightness(wave, top + dy) - brightness(wave, top + 5)))),
        };
      }, { box, direction, png: screenshot.toString("base64") });
      const card = `${mode ?? "guide"} ${selector}`;
      assert.deepEqual(gapRows, [], `${card} has a break where the torn top meets the card`);
      assert.ok(seam < 3, `${card} has a straight seam under the tear`);
      assert.ok(hairline >= 7, `${card} lacks a visible hairline along the tear`);
    }
  }
});

test("with RSVP enabled a guest can use the embedded Google Form or open it directly", async (t) => {
  const page = await openPage(t, { extraHTTPHeaders: { "test-flag": "on" }, reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);
  await modeButton(page, "dale").click();
  await page.getByRole("link", { name: "Kindly RSVP" }).click();
  const frame = page.getByTitle("Laura & Dale wedding RSVP");
  const fallback = page.getByRole("link", { name: "Open the form in a new tab" });
  assert.match(await frame.getAttribute("src"), /docs\.google\.com\/forms\/d\/e\/.+\?embedded=true$/);
  assert.match(await fallback.getAttribute("href"), /docs\.google\.com\/forms\/d\/e\/.+\/viewform$/);
  assert.equal(await fallback.getAttribute("target"), "_blank");
  assert.equal(await page.locator("#rsvp-form, #rsvp-success").count(), 0);
  assert.match(await page.locator(".rsvp-form-fallback").innerText(), /stored in our wedding-planning spreadsheet/);
});

test("calendar downloads preserve the existing event data and filename", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.clock.install({ time: new Date("2026-11-28T12:34:56Z") });
  await page.goto((await runtime.ready).href);
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add to calendar" }).first().click();
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), "laura-dale-wedding.ics");
  const calendar = readFileSync(await download.path(), "utf8");
  assert.match(calendar, /DTSTAMP:20261128T123456Z/);
  assert.match(calendar, /DTSTART:20270314T000000Z/);
  assert.match(calendar, /DTEND:20270314T070000Z/);
  assert.match(calendar, /SUMMARY:Laura & Dale — Wedding/);
  assert.match(calendar, /LOCATION:Joy Burns Center\\, 2044 E\. Evans Ave\.\\, Denver\\, CO 80208/);
  assert.match(calendar, /Ceremony at 5:00 PM\. Dressy casual to cocktail attire/);
});

test("the details section explains flexible attire and ceremony phone etiquette", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);
  const details = page.locator("#details");

  assert.equal(
    await details.getByRole("heading", { name: "Whether dressy casual, semi-formal, or cocktail attire…" }).count(),
    1
  );
  assert.equal(
    await details.getByText("Or anything that makes you feel comfortable and celebratory.", { exact: true }).count(),
    1
  );
  assert.match(
    await details.locator(".section-head").innerText(),
    /We care about being with you, not about what you’re wearing!/
  );
  assert.equal(
    await details
      .getByText(
        "Please turn off or silence phones and keep them stowed away during the ceremony. We promise to share photos afterwards!",
        { exact: true }
      )
      .count(),
    1
  );
  assert.equal(
    await details.getByRole("heading", { name: "During the ceremony", exact: true }).count(),
    1
  );
  assert.equal(
    await details.getByRole("heading", { name: "Shoes for dancing", exact: true }).count(),
    1
  );
  assert.equal(await details.getByRole("heading", { name: "March in Denver" }).count(), 0);
  const albumLink = details.getByRole("link", { name: "Open the shared photo album" });
  assert.equal(await albumLink.count(), 1);
  assert.equal(await albumLink.getAttribute("href"), "https://photos.app.goo.gl/6q124ia6ZZjRSUPTA");
  const [qrFigureBox, qrImgBox] = await Promise.all([
    details.locator(".qr-photo").boundingBox(),
    details.locator(".qr-photo img").boundingBox(),
  ]);
  const figureCenter = qrFigureBox.x + qrFigureBox.width / 2;
  const imgCenter = qrImgBox.x + qrImgBox.width / 2;
  assert.ok(Math.abs(figureCenter - imgCenter) <= 2, `QR image center ${imgCenter} should match figure center ${figureCenter}`);
});

test("the day lists the confirmed wedding schedule", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);
  const schedule = await page.locator(".schedule-card").evaluateAll((cards) =>
    cards.map((card) => ({
      time: card.querySelector("time")?.textContent?.replace(/\s+/g, " ").trim(),
      datetime: card.querySelector("time")?.getAttribute("datetime"),
      event: card.querySelector("h3")?.textContent,
      details: card.querySelector("p")?.textContent,
    }))
  );
  assert.deepEqual(schedule, [
    { time: "5:00 PM", datetime: "17:00", event: "Ceremony", details: "The Tuscan Ballroom" },
    { time: "5:30 PM", datetime: "17:30", event: "Cocktail hour", details: "The Hamill Atrium · drinks & nibbles" },
    { time: "6:30 PM", datetime: "18:30", event: "Dinner", details: "The Tuscan Ballroom · gather to eat and be merry" },
    {
      time: "7:30 PM",
      datetime: "19:30",
      event: "Dancing",
      details: "The Tuscan Ballroom · dancing, ice cream, and catching up with old friends",
    },
  ]);
});

test("Konami code runs a mini cameo parade gated by decorative motion and site mode", async (t) => {
  const konami = [
    "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
    "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
    "b", "a",
  ];
  const pressKonami = async (page) => {
    for (const key of konami) await page.keyboard.press(key);
  };

  // Reduced motion blocks the Konami parade
  const reducedPage = await openCameoPage(t, { reducedMotion: "reduce" });
  await pressKonami(reducedPage);
  await reducedPage.clock.runFor(3_000);
  assert.equal(await reducedPage.locator(".cameo").count(), 0);

  // Laura mode parade shows dog, donut-mongo, and cat (no racecar) and respects the Motion switch
  const page = await openCameoPage(t, { reducedMotion: "no-preference" });
  await pressKonami(page);
  await page.locator(".cameo--dog img").waitFor();
  assert.match(await page.getByRole("status").innerText(), /Cameo parade!/);
  await page.clock.runFor(650);
  await page.locator(".cameo--donut-mongo img").waitFor();
  await page.clock.runFor(650);
  await page.locator(".cameo--cat img").waitFor();
  await page.clock.runFor(650);
  assert.equal(await page.locator(".cameo--racecar").count(), 0);

  // Turning decorative motion off cancels the active parade and prevents re-triggering
  await page.getByRole("button", { name: "Decorative motion" }).click();
  assert.equal(await page.locator(".cameo").count(), 0);
  await pressKonami(page);
  await page.clock.runFor(3_000);
  assert.equal(await page.locator(".cameo").count(), 0);

  // Dale mode parade includes the racecar, and switching to Laura cancels it
  const dalePage = await openCameoPage(t, { reducedMotion: "no-preference" });
  await modeButton(dalePage, "dale").click();
  await pressKonami(dalePage);
  await dalePage.locator(".cameo--dog img").waitFor();
  await dalePage.clock.runFor(1_950);
  await dalePage.locator(".cameo--racecar img").waitFor();
  await modeButton(dalePage, "laura").click();
  await dalePage.locator(".cameo--racecar").waitFor({ state: "detached" });
  assert.ok((await dalePage.locator(".cameo").count()) >= 1, "animal parade cameos stay active");
});

test("countdown label follows site mode and clicking any countdown number toggles LotR marathons", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce" });
  // Exactly 45.6 hours before 2027-03-13T17:00:00-07:00 (2027-03-14T00:00:00Z) = 4.0 LotR marathons
  const now = new Date(Date.parse("2027-03-14T00:00:00Z") - 4 * 11.4 * 3_600_000);
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now);
  await page.goto((await runtime.ready).href);
  await page.locator("[data-days]", { hasText: "001" }).waitFor();

  const label = page.locator(".countdown-label");
  assert.equal(await label.textContent(), "Counting down to forever");
  assert.equal(await page.locator("[data-days]").textContent(), "001");
  assert.equal(await page.locator("[data-hours]").textContent(), "21");
  assert.equal(await page.locator("[data-minutes]").textContent(), "36");
  assert.equal(await page.locator("[data-seconds]").textContent(), "00");
  assert.equal(await page.locator(".countdown-unit-toggle").count(), 0);

  // Countdown looks like plain centered text rather than a visible button
  const countdownAppearance = await page.locator("#countdown").evaluate((el) => {
    const cs = getComputedStyle(el);
    const parentBox = el.parentElement.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    return {
      backgroundColor: cs.backgroundColor,
      borderWidth: cs.borderTopWidth,
      cursor: cs.cursor,
      centerOffset: Math.abs((box.left + box.width / 2) - (parentBox.left + parentBox.width / 2)),
    };
  });
  assert.equal(countdownAppearance.backgroundColor, "rgba(0, 0, 0, 0)");
  assert.equal(countdownAppearance.borderWidth, "0px");
  assert.notEqual(countdownAppearance.cursor, "pointer");
  assert.ok(countdownAppearance.centerOffset < 2, `expected centered countdown, got offset ${countdownAppearance.centerOffset}`);

  await modeButton(page, "dale").click();
  assert.equal(await label.textContent(), "Lights out and away we go");

  // Clicking any countdown number toggles to LotR marathons
  await page.locator("[data-hours]").click();
  assert.equal(await page.locator("[data-lotr-marathons]").textContent(), "4.0");
  assert.match(await page.locator("#countdown").innerText(), /Extended-edition Lord of the Rings marathons/i);
  assert.equal(await page.locator("[data-days]").count(), 0);

  // Clicking the LotR marathon count toggles back to standard units
  await page.locator("[data-lotr-marathons]").click();
  assert.equal(await page.locator("[data-days]").textContent(), "001");

  // Clicking a different countdown number also toggles
  await page.locator("[data-seconds]").click();
  assert.equal(await page.locator("[data-lotr-marathons]").textContent(), "4.0");
  await page.locator("[data-lotr-marathons]").click();

  await modeButton(page, "laura").click();
  assert.equal(await label.textContent(), "Counting down to forever");

  // Past the ceremony instant, both modes display "Today is the day"
  const weddingDayPage = await openPage(t, { reducedMotion: "reduce" });
  const past = new Date("2027-03-14T01:00:00Z");
  await weddingDayPage.clock.install({ time: past });
  await weddingDayPage.clock.pauseAt(past);
  await weddingDayPage.goto((await runtime.ready).href);
  await weddingDayPage.locator(".countdown-label", { hasText: "Today is the day" }).waitFor();
  assert.equal(await weddingDayPage.locator(".countdown-label").textContent(), "Today is the day");
  await modeButton(weddingDayPage, "dale").click();
  assert.equal(await weddingDayPage.locator(".countdown-label").textContent(), "Today is the day");
});

test("the mixed FAQ keeps one answer open without owning the gated deadline item", async (t) => {
  const page = await openPage(t, { extraHTTPHeaders: { "test-flag": "on" }, reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href, { waitUntil: "networkidle" });
  const faqList = page.locator(".faq-list");
  assert.ok(await faqList.locator("> astro-island").count() >= 2);
  // FAQ islands defer hydration until scrolled near the viewport
  assert.equal(await faqList.locator("astro-island[ssr]").count(), 3);
  await faqList.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelectorAll(".faq-list astro-island[ssr]").length === 0);

  const vaccine = page.getByRole("button", { name: "Why do I need to have a COVID and flu vaccine and/or test to attend?" });
  assert.equal(await faqList.locator(".faq-question").first().textContent(), "Why do I need to have a COVID and flu vaccine and/or test to attend?");
  await vaccine.click();
  assert.equal(
    await page.getByRole("region", { name: "Why do I need to have a COVID and flu vaccine and/or test to attend?" }).textContent(),
    "We have multiple loved ones who are immunocompromised and it’s very important to us that they are safe at our wedding. Please be sure to have received both the COVID and flu vaccines within three months and/or take a combo COVID and flu at-home test shortly before the wedding (tests are readily available at drug stores). If the test is positive or if you feel sick on the day, please do not attend (we will understand! Just let us know).",
  );

  const plusOne = page.getByRole("button", { name: "Can I bring a plus one?" });
  const deadline = page.getByRole("button", { name: "When is the RSVP deadline?" });
  await plusOne.click();
  assert.equal(await plusOne.getAttribute("aria-expanded"), "true");
  assert.equal(await deadline.getAttribute("aria-expanded"), "false");
  await deadline.click();
  assert.equal(await plusOne.getAttribute("aria-expanded"), "false");
  assert.equal(await deadline.getAttribute("aria-expanded"), "true");
});

test("essential RSVP text and controls meet contrast minimums in both modes", async (t) => {
  const page = await openPage(t, { extraHTTPHeaders: { "test-flag": "on" }, reducedMotion: "reduce" });
  await page.goto((await runtime.ready).href);
  const luminance = (rgb) => rgb.match(/\d+/g).slice(0, 3).map((value) => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

  for (const choice of ["laura", "dale"]) {
    await modeButton(page, choice).click();
    const samples = await page.evaluate(() => {
      const read = (selector, property) => getComputedStyle(document.querySelector(selector))[property];
      return [
        ["FAQ body", read(".faq-intro .lede", "color"), read(".faq", "backgroundColor"), 4.5],
        ["FAQ link", read(".faq-intro a", "color"), read(".faq", "backgroundColor"), 4.5],
        [
          "active mode toggle option",
          read('.mode-toggle__option[aria-pressed="true"]', "color"),
          read('.mode-toggle__option[aria-pressed="true"]', "backgroundColor"),
          4.5,
        ],
        [
          "inactive mode toggle option",
          read('.mode-toggle__option[aria-pressed="false"]', "color"),
          read(".mode-toggle", "backgroundColor"),
          4.5,
        ],
        ["RSVP button", read(".rsvp-form-fallback .btn", "color"), read(".rsvp-form-fallback .btn", "backgroundColor"), 4.5],
        ["RSVP privacy", read(".rsvp-form-fallback p", "color"), read(".rsvp-card", "backgroundColor"), 4.5],
        ["Story date", read(".checkout-card time", "color"), read(".checkout-card", "backgroundColor"), 4.5],
        ["Story event", read(".checkout-event", "color"), read(".checkout-card", "backgroundColor"), 4.5],
        ["Story carousel caption", read(".story-carousel__caption", "color"), read(".story-carousel", "backgroundColor"), 4.5],
        ["Story carousel count", read(".story-carousel__count", "color"), read(".story-carousel", "backgroundColor"), 4.5],
        ["Story carousel button", read(".story-carousel__btn", "color"), read(".story-carousel__btn", "backgroundColor"), 4.5],
        ["Story carousel button border", read(".story-carousel__btn", "borderTopColor"), read(".story-carousel", "backgroundColor"), 3],
      ];
    });

    for (const [label, ink, ground, minimum] of samples) {
      const values = [luminance(ink), luminance(ground)];
      const ratio = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
      assert.ok(ratio >= minimum, `${choice} ${label} contrast: ${ratio.toFixed(2)} (expected ${minimum})`);
    }
  }
});

test("mobile reduced-motion keeps the menu button on-screen and manages drawer focus and inert state", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce", viewport: { width: 390, height: 844 } });
  await page.goto((await runtime.ready).href, { waitUntil: "networkidle" });

  const toggle = page.getByRole("button", { name: "Open menu" });
  const toggleBox = await toggle.boundingBox();
  assert.ok(toggleBox && toggleBox.x >= 0 && toggleBox.x + toggleBox.width <= 390, `menu button off-screen: ${JSON.stringify(toggleBox)}`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);

  await toggle.click();
  const openedState = await page.evaluate(() => ({
    activeInNav: Boolean(document.activeElement?.closest("#primary-nav")),
    mainInert: document.querySelector("main")?.inert,
    footerInert: document.querySelector("footer")?.inert,
  }));
  assert.deepEqual(openedState, { activeInNav: true, mainInert: true, footerInert: true });

  await page.keyboard.press("Escape");
  const closedState = await page.evaluate(() => ({
    activeIsToggle: document.activeElement?.classList.contains("nav-toggle"),
    mainInert: document.querySelector("main")?.inert,
    footerInert: document.querySelector("footer")?.inert,
  }));
  assert.deepEqual(closedState, { activeIsToggle: true, mainInert: false, footerInert: false });
});

test("branded 404 card renders with styles.css and tablet travel grid uses two columns with readable links", async (t) => {
  const page = await openPage(t, { reducedMotion: "reduce", viewport: { width: 820, height: 900 } });
  await page.goto((await runtime.ready).href, { waitUntil: "networkidle" });

  const coopLink = page.locator("#travel").getByRole("link", { name: "Colorado Drivers Cooperative" });
  assert.equal(await coopLink.count(), 1);
  assert.equal(await coopLink.getAttribute("href"), "https://www.coloradodrivers.coop/");

  const travelCols = await page.locator(".travel-cards").evaluate((el) =>
    getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length,
  );
  assert.equal(travelCols, 2);

  await page.evaluate(() => localStorage.setItem("wedding-mode", "dale"));
  const response = await page.goto(new URL("/missing-page", await runtime.ready).href);
  assert.equal(response.status(), 404);
  const cardStyles = await page.locator(".not-found-card").evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      mode: document.documentElement.dataset.mode,
      bg: cs.backgroundColor,
      radius: cs.borderRadius,
      shadow: cs.boxShadow,
    };
  });
  assert.equal(cardStyles.mode, "dale");
  assert.notEqual(cardStyles.bg, "rgba(0, 0, 0, 0)");
  assert.notEqual(cardStyles.radius, "0px");
  assert.notEqual(cardStyles.shadow, "none");
});
