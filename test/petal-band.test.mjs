import assert from "node:assert/strict";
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

async function openPage(viewport, path = "/") {
  const page = await browser.newPage({ viewport, reducedMotion: "no-preference" });
  await page.route(/https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) => route.abort());
  await page.goto(new URL(path, await runtime.ready).href);
  return page;
}

async function readBand(page) {
  return page.locator(".petal-band").evaluate((band) => {
    const style = getComputedStyle(band);
    const image = new URL(style.backgroundImage.slice(5, -2)).pathname;
    return {
      height: style.height,
      opacity: style.opacity,
      backgroundImage: image.split("/").at(-1),
      backgroundSize: style.backgroundSize,
      backgroundRepeat: style.backgroundRepeat,
      maskImage: style.maskImage,
      animationName: style.animationName,
    };
  });
}

test("the petal band remains a removable, decorative seam on desktop and mobile", async (t) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    const [guest, guide] = await Promise.all([
      openPage(viewport),
      openPage(viewport, "/style-guide.html"),
    ]);
    t.after(() => Promise.all([guest.close(), guide.close()]));

    const band = guest.locator(".petal-band");
    assert.equal(await band.count(), 1);
    assert.equal(await band.getAttribute("aria-hidden"), "true");
    assert.equal(await band.locator("a, button, input, select, textarea, [tabindex]").count(), 0);
    assert.equal(await band.textContent(), "");

    const placement = await band.evaluate((element) => {
      const previous = element.previousElementSibling;
      const next = element.nextElementSibling;
      const bandBox = element.getBoundingClientRect();
      return {
        previousId: previous?.id,
        nextId: next?.id,
        startsAfterStory: Math.abs(previous.getBoundingClientRect().bottom - bandBox.top) < 1,
        endsBeforeDay: Math.abs(bandBox.bottom - next.getBoundingClientRect().top) < 1,
      };
    });
    assert.deepEqual(placement, {
      previousId: "story",
      nextId: "day",
      startsAfterStory: true,
      endsBeforeDay: true,
    });

    const guestBand = await readBand(guest);
    assert.deepEqual(guestBand, await readBand(guide));
    assert.deepEqual(guestBand, {
      height: "96px",
      opacity: "0.75",
      backgroundImage: "petal-band.svg",
      backgroundSize: "240px 96px",
      backgroundRepeat: "repeat-x",
      maskImage: "linear-gradient(90deg, rgba(0, 0, 0, 0), rgb(0, 0, 0) 10%, rgb(0, 0, 0) 90%, rgba(0, 0, 0, 0))",
      animationName: "none",
    });

    assert.equal(await guest.locator(".petal").count(), 14);
    await guest.emulateMedia({ reducedMotion: "reduce" });
    await guest.waitForFunction(() => document.querySelectorAll(".petal, .snowflake").length === 0);
    assert.equal(await band.isVisible(), true);
    assert.equal(await band.evaluate((element) => getComputedStyle(element).animationName), "none");

    const removal = await band.evaluate((element) => {
      const story = document.querySelector("#story");
      const day = document.querySelector("#day");
      const storyBefore = story.getBoundingClientRect();
      const dayBefore = day.getBoundingClientRect();
      const pageHeightBefore = document.documentElement.scrollHeight;
      const storyCopy = story.textContent;
      const dayCopy = day.textContent;
      element.remove();
      const storyAfter = story.getBoundingClientRect();
      const dayAfter = day.getBoundingClientRect();
      return {
        gap: dayAfter.top - storyAfter.bottom,
        storyPositionUnchanged: storyAfter.top === storyBefore.top,
        storyWidthUnchanged: storyAfter.width === storyBefore.width,
        storyHeightUnchanged: storyAfter.height === storyBefore.height,
        dayWidthUnchanged: dayAfter.width === dayBefore.width,
        dayHeightUnchanged: dayAfter.height === dayBefore.height,
        dayShift: dayBefore.top - dayAfter.top,
        pageHeightChange: pageHeightBefore - document.documentElement.scrollHeight,
        storyPreserved: story.textContent === storyCopy,
        dayPreserved: day.textContent === dayCopy,
        remainingBands: document.querySelectorAll(".petal-band").length,
      };
    });
    assert.deepEqual(removal, {
      gap: 0,
      storyPositionUnchanged: true,
      storyWidthUnchanged: true,
      storyHeightUnchanged: true,
      dayWidthUnchanged: true,
      dayHeightUnchanged: true,
      dayShift: 96,
      pageHeightChange: 96,
      storyPreserved: true,
      dayPreserved: true,
      remainingBands: 0,
    });
  }
});
