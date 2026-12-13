import { rsvpClosedAt } from "./data/rsvp-deadline.js";

/**
 * Cloudflare Worker entry point.
 *
 * The Worker owns canonical-host redirects and the RSVP availability gate.
 * All other requests pass through to Workers static assets.
 */
const rsvpFlag = "rsvp-enabled";

/** @param {number} now */
export function rsvpIsOpenAt(now) {
  return Number.isFinite(now) && now < rsvpClosedAt;
}

/** @param {Env["FLAGS"]} flags */
async function rsvpIsEnabled(flags) {
  try {
    const result = await flags.getBooleanDetails(rsvpFlag, false);
    if (result.errorCode || result.reason === "ERROR") {
      console.error("RSVP flag evaluation failed", { code: result.errorCode ?? "GENERAL" });
      return false;
    }
    return result.reason !== "DISABLED" && result.value === true;
  } catch {
    console.error("RSVP flag evaluation threw", { flag: rsvpFlag });
    return false;
  }
}

/** @param {string} pathname */
function isGuestPage(pathname) {
  if (pathname === "/") return true;
  try {
    // Static assets also decode the path and collapse repeated slashes.
    return decodeURIComponent(pathname).replace(/\/+/g, "/") === "/index.html";
  } catch {
    return false;
  }
}

/** @satisfies {ExportedHandler<Env>} */
const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname === "www.daleandlaura.wedding") {
      url.hostname = "daleandlaura.wedding";
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }

    if (url.pathname.startsWith("/api/")) {
      return new Response("Not found", {
        status: 404,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    if (isGuestPage(url.pathname)) {
      url.pathname = "/index.html";
      // Conditional and range headers refer to the template, not this variant.
      const asset = await env.ASSETS.fetch(url, { method: request.method });
      if (!asset.ok) return asset;

      const enabled = await rsvpIsEnabled(env.FLAGS);
      const headers = new Headers(asset.headers);
      headers.set("Cache-Control", "no-store");
      headers.delete("ETag");
      headers.delete("Last-Modified");
      headers.delete("Content-Length");
      const page = new Response(asset.body, { status: asset.status, headers });
      if (!page.body) return page;
      if (enabled) {
        if (rsvpIsOpenAt(Date.now())) {
          return new HTMLRewriter().on("[data-rsvp-closed]", {
            element(element) {
              element.remove();
            },
          }).transform(page);
        }
        return new HTMLRewriter().on("[data-rsvp-open]", {
          element(element) {
            element.remove();
          },
        }).on("[data-rsvp-closed]", {
          element(element) {
            element.removeAttribute("hidden");
          },
        }).transform(page);
      }

      return new HTMLRewriter().on("[data-rsvp-only]", {
        element(element) {
          element.remove();
        },
      }).transform(page);
    }

    return env.ASSETS.fetch(request);
  },
};

export default worker;
