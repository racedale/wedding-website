# Host the site on Cloudflare Workers static assets

The site is generated as static Astro output and has a real domain, `daleandlaura.wedding`. We chose Cloudflare Workers with static assets rather than Cloudflare Pages: both serve this site identically, but Workers leaves a Worker script at the routing seam, so a real RSVP endpoint can be added later without changing host or re-platforming.

**Considered options**: Cloudflare Pages (rejected — no seam for a future function without adding one anyway); Workers with static assets (chosen); a generic static host (rejected — the domain is already on Cloudflare).

**Consequences**: Astro builds an explicit deployable asset set in `dist/`; repository source, tests, retired Specimens, documentation and local configuration are not copied there. Public assets come from `public/`, while the guest-facing site and design guide are generated from typed Astro/React source. `wrangler.jsonc` pins `compatibility_date` and the custom domain route, so the domain lives in versioned config rather than only in the dashboard. Deploying is `npm run build && npx wrangler deploy`; no account credentials are in this repository.
