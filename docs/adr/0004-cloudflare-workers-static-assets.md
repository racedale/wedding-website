# Host the site on Cloudflare Workers static assets

The site is plain HTML, CSS and JavaScript with no build step, and it now has a real domain, `daleandlaura.wedding`. We chose Cloudflare Workers with static assets rather than Cloudflare Pages: both serve this site identically, but Workers leaves a Worker script at the routing seam, so a real RSVP endpoint can be added later without changing host or re-platforming.

**Considered options**: Cloudflare Pages (rejected — no seam for a future function without adding one anyway); Workers with static assets (chosen); a generic static host (rejected — the domain is already on Cloudflare).

**Consequences**: the repository root *is* the asset directory, so `.assetsignore` is load-bearing — it is the only thing keeping `archive/`, `.scratch/`, `docs/` and `src/` off the public internet. Adding a directory to the repo now means deciding, each time, whether it ships. `wrangler.jsonc` pins `compatibility_date` and the custom domain route, so the domain lives in versioned config rather than only in the dashboard. Deploying is `npx wrangler deploy`; it has not been run, and no account credentials are in this repository.
