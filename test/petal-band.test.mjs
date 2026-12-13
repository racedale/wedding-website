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
    const backgroundImage = style.backgroundImage;
    const petalImage = backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
    const isCheckerboard =
      backgroundImage.startsWith("conic-gradient(") &&
      backgroundImage.includes("rgb(0, 0, 0)") &&
      backgroundImage.includes("rgb(255, 255, 255)");
    return {
      height: style.height,
      opacity: style.opacity,
      backgroundImage: petalImage
        ? new URL(petalImage).pathname.split("/").at(-1)
        : isCheckerboard
          ? "checkerboard"
          : backgroundImage,
      backgroundSize: style.backgroundSize,
      backgroundRepeat: style.backgroundRepeat,
      maskImage: style.maskImage,
      animationName: style.animationName,
    };
  });
}

test("the Laura Section band remains a removable, decorative seam on desktop and mobile", async (t) => {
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

test("the Dale Section band is a crisp 24px checkerboard that restores cleanly to Laura", async (t) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    const guest = await openPage(viewport);
    t.after(() => guest.close());
    const mode = guest.getByRole("group", { name: "Site mode" });
    const band = guest.locator(".petal-band");
    const lauraBand = await readBand(guest);

    assert.equal(await band.getAttribute("aria-hidden"), "true");
    assert.equal(await band.locator("a, button, input, select, textarea, [tabindex]").count(), 0);
    assert.equal(await band.textContent(), "");

    for (const choice of ["dale", "laura", "dale"]) {
      await mode.getByRole("button", { name: choice === "dale" ? "Dale mode" : "Laura mode", exact: true }).click();
      const currentBand = await readBand(guest);
      if (choice === "laura") {
        assert.deepEqual(currentBand, lauraBand);
      } else {
        assert.deepEqual(currentBand, {
          height: "96px",
          opacity: "1",
          backgroundImage: "checkerboard",
          backgroundSize: "48px 48px",
          backgroundRepeat: "repeat",
          maskImage: "none",
          animationName: "none",
        });
      }
      assert.equal(await band.isVisible(), true);
    }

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

    await guest.emulateMedia({ reducedMotion: "reduce" });
    assert.deepEqual(await readBand(guest), {
      height: "96px",
      opacity: "1",
      backgroundImage: "checkerboard",
      backgroundSize: "48px 48px",
      backgroundRepeat: "repeat",
      maskImage: "none",
      animationName: "none",
    });
  }
});

test("the design guide renders a Dale alternate specimen with the documented font and Section band", async (t) => {
  const guide = await openPage({ width: 1280, height: 800 }, "/style-guide.html");
  t.after(() => guide.close());
  const alternate = guide.locator(".dale-alternate");
  const checkerboard = alternate.locator(".dale-checkerboard");

  await alternate.scrollIntoViewIfNeeded();
  assert.equal(await alternate.count(), 1);
  assert.match(await alternate.innerText(), /UnifrakturCook/);
  for (const color of ["#E8757F", "#942C3D", "#43212B"]) {
    assert.match(await alternate.innerText(), new RegExp(color, "i"));
  }
  assert.match(
    await alternate.locator(".dale-alternate__names span").evaluate((element) =>
      getComputedStyle(element).fontFamily),
    /UnifrakturCook/,
  );
  assert.equal(
    await alternate.locator(".dale-alternate__names span").evaluate((element) =>
      getComputedStyle(element).fontWeight),
    "700",
  );
  assert.equal(await checkerboard.getAttribute("aria-hidden"), "true");
  assert.equal(await checkerboard.getAttribute("role"), null);
  assert.deepEqual(
    await checkerboard.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        height: style.height,
        backgroundSize: style.backgroundSize,
        backgroundRepeat: style.backgroundRepeat,
        opacity: style.opacity,
        maskImage: style.maskImage,
        animationName: style.animationName,
      };
    }),
    {
      height: "96px",
      backgroundSize: "48px 48px",
      backgroundRepeat: "repeat",
      opacity: "1",
      maskImage: "none",
      animationName: "none",
    },
  );
});
