import { convertV4MiniflareOptions, Miniflare } from "miniflare";

export function startWorker({ assetsDirectory = "dist" } = {}) {
  return new Miniflare(convertV4MiniflareOptions({
    name: "wedding-test",
    compatibilityDate: "2026-11-28",
    modulesRoot: process.cwd(),
    modules: [
      {
        type: "ESModule",
        path: "test/worker-entry.js",
        contents: `
          import worker from "../src/worker.js";
          export default {
            async fetch(request, env) {
              const flag = request.headers.get("test-flag");
              const expectsFlagError = flag === "missing" || flag === "mismatch" || flag === "throws";
              const now = request.headers.get("test-now");
              const originalNow = Date.now;
              const originalError = console.error;
              const flagErrorLogs = [];
              if (now) Date.now = () => Date.parse(now);
              if (expectsFlagError) {
                console.error = (...args) => {
                  if (typeof args[0] === "string" && args[0].startsWith("RSVP flag evaluation ")) {
                    flagErrorLogs.push(args);
                    return;
                  }
                  originalError(...args);
                };
              }
              try {
                const response = await worker.fetch(request, {
                  ...env,
                  FLAGS: {
                    async getBooleanDetails(key, fallback) {
                      if (key !== "rsvp-enabled" || fallback !== false) throw new Error("Unexpected flag or fallback");
                      switch (flag) {
                        case "on": return { value: true, reason: "TARGETING_MATCH" };
                        case "disabled": return { value: true, reason: "DISABLED" };
                        case "missing": return { value: false, reason: "ERROR", errorCode: "FLAG_NOT_FOUND" };
                        case "mismatch": return { value: false, reason: "ERROR", errorCode: "TYPE_MISMATCH" };
                        case "throws": throw new Error("Flagship unavailable");
                        case "off":
                        default: return { value: false, reason: "STATIC" };
                      }
                    },
                  },
                });
                if (!expectsFlagError) return response;
                const headers = new Headers(response.headers);
                headers.set("x-test-flag-error-count", String(flagErrorLogs.length));
                return new Response(response.body, { status: response.status, headers });
              } finally {
                Date.now = originalNow;
                console.error = originalError;
              }
            },
          };
        `,
      },
      { type: "ESModule", path: "src/worker.js" },
      { type: "ESModule", path: "src/data/rsvp-deadline.js" },
    ],
    assets: {
      directory: assetsDirectory,
      binding: "ASSETS",
      run_worker_first: true,
      routerConfig: { has_user_worker: true },
      assetConfig: { html_handling: "none", not_found_handling: "404-page" },
    },
  }));
}
