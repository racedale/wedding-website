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
              const now = request.headers.get("test-now");
              const originalNow = Date.now;
              if (now) Date.now = () => Date.parse(now);
              try {
                return await worker.fetch(request, {
                  ...env,
                  FLAGS: {
                    async getBooleanDetails(key, fallback) {
                      if (key !== "rsvp-enabled" || fallback !== false) throw new Error("Unexpected flag or fallback");
                      switch (request.headers.get("test-flag")) {
                        case "on": return { value: true, reason: "TARGETING_MATCH" };
                        case "off": return { value: false, reason: "STATIC" };
                        case "disabled": return { value: true, reason: "DISABLED" };
                        case "mismatch": return { value: false, reason: "ERROR", errorCode: "TYPE_MISMATCH" };
                        case "throws": throw new Error("Flagship unavailable");
                        default: return { value: false, reason: "ERROR", errorCode: "FLAG_NOT_FOUND" };
                      }
                    },
                  },
                });
              } finally {
                Date.now = originalNow;
              }
            },
          };
        `,
      },
      { type: "ESModule", path: "src/worker.js" },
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
