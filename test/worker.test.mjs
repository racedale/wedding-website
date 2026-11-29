import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { after, test } from "node:test";
import { startWorker } from "./worker-runtime.mjs";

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
  const html = await response.text();
  assert.match(html, /<form[^>]*id="rsvp-form"/);
  assert.equal(html.match(/href="#rsvp"/g)?.length, 3);
  assert.match(html, /data-rsvp-only[^>]*>[\s\S]*<astro-island/);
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
    const html = await response.text();
    assert.match(html, /id="hero-title"/);
    assert.doesNotMatch(html, /href="#rsvp"|id="rsvp(?:-form)?"|When is the RSVP deadline|Kindly reply by/);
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
  assert.equal((await fetchPage("/assets/css/styles.css", "off")).status, 200);
  const missing = await fetchPage("/missing-page", "off");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found|This page has wandered off/);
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
    "assets/css/styles.css",
    "assets/css/combined-guide.css",
  ]) {
    assert.ok(files.includes(required), `missing ${required}`);
  }
  assert.equal(files.some((path) => /^(?:src|test|docs|archive)\//.test(path)), false);
  assert.equal(files.some((path) => /(?:package(?:-lock)?\.json|wrangler\.jsonc|astro\.config|tsconfig|\.assetsignore)$/.test(path)), false);
  assert.equal(files.some((path) => path.endsWith(".test.mjs") || path.endsWith(".tsx") || path.endsWith(".astro")), false);
  assert.match(readFileSync("dist/_headers", "utf8"), /Content-Security-Policy/);
});
