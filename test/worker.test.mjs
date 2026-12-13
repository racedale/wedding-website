import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { after, test } from "node:test";
import { startWorker } from "./worker-runtime.mjs";
import { rsvpIsOpenAt } from "../src/worker.js";

const runtime = startWorker();
after(() => runtime.dispose());

const fetchPage = (path, flag, options = {}) => runtime.dispatchFetch(`https://daleandlaura.wedding${path}`, {
  ...options,
  headers: { "test-flag": flag, ...options.headers },
});

test("the enabled flag serves every RSVP entry point without caching the page", async () => {
  const response = await fetchPage("/", "on", { headers: { "If-None-Match": "*" } });
  assert.equal(response.status, 200, response.ok ? undefined : await response.text());
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("ETag"), null);
  assert.match(response.headers.get("Content-Security-Policy"), /default-src 'self'/);
  assert.match(response.headers.get("Content-Security-Policy"), /frame-src https:\/\/docs\.google\.com/);
  const html = await response.text();
  assert.match(html, /<iframe[^>]*class="rsvp-form-frame"/);
  assert.match(html, /docs\.google\.com\/forms\/d\/e\/[^"]+embedded=true/);
  assert.match(html, /Open the form in a new tab/);
  assert.doesNotMatch(html, /data-rsvp-closed/);
  assert.equal(html.match(/href="#rsvp"/g)?.length, 3);
  assert.match(html, /data-rsvp-only[^>]*>[\s\S]*rsvp-form-frame/);
});

test("the RSVP closes at the first instant after Mountain deadline day", () => {
  assert.equal(rsvpIsOpenAt(Date.parse("2027-02-13T06:59:59.999Z")), true);
  assert.equal(rsvpIsOpenAt(Date.parse("2027-02-13T07:00:00Z")), false);
});

test("the enabled RSVP renders an email fallback after the deadline", async () => {
  const response = await fetchPage("/", "on", {
    headers: { "test-now": "2027-02-13T07:00:00Z" },
  });
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /Replies are closed/);
  assert.match(html, /mailto:hello@daleandlaura\.wedding/);
  assert.doesNotMatch(html, /rsvp-form-frame|Open the form in a new tab/);
  assert.doesNotMatch(html, /data-rsvp-closed[^>]*hidden/);
});

test("disabled or failed evaluations omit RSVP from the HTML, even at direct asset URLs", async () => {
  for (const [path, flag] of [
    ["/#rsvp", "off"],
    ["/index.html?from=link#rsvp", "disabled"],
    ["/%69ndex.html", "missing"],
    ["//index.html", "mismatch"],
    ["/%2Findex.html", "throws"],
  ]) {
    const response = await fetchPage(path, flag);
    assert.equal(response.status, 200, `${path} (${flag})`);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    if (flag === "missing" || flag === "mismatch" || flag === "throws") {
      assert.equal(response.headers.get("x-test-flag-error-count"), "1", `${path} (${flag}) should log evaluation failure`);
    }
    const html = await response.text();
    assert.match(html, /id="hero-title"/);
    assert.doesNotMatch(html, /href="#rsvp"|id="rsvp"|rsvp-form-frame|When is the RSVP deadline|Kindly reply by/);
    assert.doesNotMatch(html, /RsvpSection|component-url="[^"]*rsvp[^"]*"/i);
  }
});

test("the gate does not change canonical redirects, the guide, or 404 handling", async () => {
  const redirect = await runtime.dispatchFetch("http://www.daleandlaura.wedding/index.html?q=test", {
    redirect: "manual",
  });
  assert.equal(redirect.status, 308);
  assert.equal(redirect.headers.get("Location"), "https://daleandlaura.wedding/index.html?q=test");
  assert.equal((await fetchPage("/style-guide.html", "off")).status, 200);
  const guideHtml = await (await fetchPage("/style-guide.html", "off")).text();
  assert.match(guideHtml, /<meta name="robots" content="noindex">/);
  const indexHtml = await (await fetchPage("/", "off")).text();
  assert.match(indexHtml, /<link rel="canonical" href="https:\/\/daleandlaura\.wedding\/">/);
  assert.match(indexHtml, /<meta name="twitter:card" content="summary_large_image">/);
  assert.doesNotMatch(indexHtml, /<meta name="description" content="[^"]*\n/);
  assert.equal((await fetchPage("/assets/css/styles.css", "off")).status, 200);
  const missing = await fetchPage("/missing-page", "off");
  assert.equal(missing.status, 404);
  const missingHtml = await missing.text();
  assert.match(missingHtml, /This page has wandered off/);
  assert.match(missingHtml, /Not all those who wander are lost/);
  assert.match(missingHtml, /Zuko is looking for it!/);
  assert.match(missingHtml, /\/assets\/img\/cameos\/dog\.svg/);
  assert.equal((await fetchPage("/test/worker.test.mjs", "off")).status, 404);
  const api = await fetchPage("/api/rsvp", "on");
  assert.equal(api.status, 404);
  assert.equal(api.headers.get("Cache-Control"), "no-store");
});

test("guest HEAD and range requests keep the ungated metadata contract", async () => {
  const head = await fetchPage("/index.html?from=link", "off", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("Cache-Control"), "no-store");
  assert.equal(head.headers.get("ETag"), null);
  assert.equal(head.headers.get("Last-Modified"), null);
  assert.equal(await head.text(), "");

  const range = await fetchPage("/", "off", { headers: { Range: "bytes=0-63" } });
  assert.equal(range.status, 200);
  assert.equal(range.headers.get("Cache-Control"), "no-store");
  assert.ok((await range.text()).length > 64);
});

test("the release artifact contains only the public Astro build", () => {
  const files = [];
  const visit = (directory) => {
    for (const name of readdirSync(directory)) {
      const path = `${directory}/${name}`;
      if (statSync(path).isDirectory()) visit(path);
      else files.push(path.slice("dist/".length));
    }
  };
  visit("dist");

  for (const required of [
    "index.html",
    "style-guide.html",
    "404.html",
    "_headers",
    "STYLE-GUIDE.md",
    "assets/img/favicon.svg",
    "assets/img/apple-touch-icon.png",
    "assets/css/styles.css",
    "assets/css/combined-guide.css",
  ]) {
    assert.ok(files.includes(required), `missing ${required}`);
  }
  assert.equal(files.includes("assets/css/hobbit-guide.css"), false);
  assert.equal(files.some((path) => /^(?:src|test|docs|archive)\//.test(path)), false);
  assert.equal(files.some((path) => /(?:package(?:-lock)?\.json|wrangler\.jsonc|astro\.config|tsconfig|\.assetsignore)$/.test(path)), false);
  assert.equal(files.some((path) => path.endsWith(".test.mjs") || path.endsWith(".tsx") || path.endsWith(".astro")), false);
  const headersFile = readFileSync("dist/_headers", "utf8");
  assert.match(headersFile, /Content-Security-Policy/);
  assert.match(headersFile, /\/_astro\/\*[\s\S]*Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headersFile, /\/STYLE-GUIDE\.md[\s\S]*X-Robots-Tag: noindex/);
});
