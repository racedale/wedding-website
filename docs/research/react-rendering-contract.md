# React rendering research: preserving the guest-page contract

- **Checked:** November 28, 2026.
- **Research:** [Research React rendering options that preserve the guest-page contract][research-ticket].
- **Map:** [Plan a behavior-preserving React migration][map].
- **Informs, but does not resolve:** [Choose React rendering and build architecture][architecture].
- **Source baseline:** [`266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1`][baseline].
- **Research branch:** `research/react-rendering-contract-21`.

This is documentation and local-source research, not an implementation, prototype, benchmark, runtime validation, deployment, or architecture decision. No application code, configuration, dependencies, or existing domain decisions were changed. React is fixed; JavaScript/JSX versus TypeScript/TSX remains open. No claim below requires adopting Next.js, an SPA, Server Components, a submission backend, or a new host.

## Finding in brief

Three small, materially different approaches have a credible path to preserving the contract:

1. **React-generated static documents, with retained progressive enhancement or deliberately isolated hydration roots.**
2. **Astro static documents using React components and explicit React client islands**, behind the existing custom Worker.
3. **Request-time React SSR in the Worker**, evaluating availability before rendering and sharing that same result with any client renderer.

These are feasibility envelopes, not tested recipes or a ranked selection. The first minimizes framework machinery but leaves build/root ownership to this project; the second supplies island machinery but introduces Astro page shells and generated envelopes; the third makes request-specific HTML/state agreement direct but adds rendering, error handling, and bundling to the request path. The hosting platform already supports both asset transformation and streamed responses. [D: React static, hydration and streaming APIs; Cloudflare Worker routing and Streams; Astro components][react-prerender] [D][react-hydrate] [D][react-stream] [D][cf-worker-routing] [D][cf-streams] [D][astro-components]

**Deleting HTML is not equivalent to changing a React render tree.** Hydrating an unchanged “RSVP enabled” tree over Worker-filtered HTML is not a viable gate. Neither warning suppression nor initially hiding UI makes later updates safe. A client-only SPA fails the meaningful-initial-HTML requirement even if it later obtains a flag. [D][react-hydrate] [D][react-create] [R]

### Evidence notation

- **D — documented:** supported by linked first-party documentation.
- **L — local:** observed in the pinned source or existing test definitions, not freshly executed.
- **R — reasoning:** a proposed consequence/design constraint derived from D/L, not a framework guarantee.
- **U — unresolved:** requires the human's choice or later built-output/runtime evidence.

All external sources linked below were checked on the date above. Public-document requests contained no private repository code. The applicable `frameworks-on-cloudflare` and `wrangler` guidance and Astro's [official AI guidance][astro-ai] were consulted; nothing was scaffolded or installed.

## The contract the renderer must fit

| Area | Pinned local evidence and implication |
| --- | --- |
| Guest document and gate | The [Worker][local-worker] evaluates `rsvp-enabled` with a false fallback, rejects error/disabled evaluations, catches failures, and removes **every** `[data-rsvp-only]` element when unavailable. The [guest source][local-index] marks six places: navigation link, hero link, reply-by note, FAQ item, entire RSVP section, and footer link. Preserving only the form is insufficient. **L** |
| Request boundary | `/` and decoded/repeated-slash aliases of `/index.html` are gated. The Worker maps them to the same asset without forwarding template conditional/range headers, sets `no-store`, and removes ETag, Last-Modified and Content-Length. The `www` redirect is 308, preserves path/query and forces the apex HTTPS URL; `/api/` is reserved with a plain-text, no-store 404. Other requests pass through. [Worker][local-worker], [HTTP tests][local-worker-tests]. **L** |
| Two independent surfaces | Root `index.html` and the unlinked `style-guide.html` are complete documents. The guide is intentionally not guest-gated; its component demonstrations remain available when the guest gate is off. The written `STYLE-GUIDE.md` also ships. [Guest source][local-index], [guide source][local-guide], [README][local-readme]. **L** |
| Hosting/artifacts | [Wrangler][local-wrangler] serves the repository root with `ASSETS`, `run_worker_first: true`, `html_handling: "none"` and `not_found_handling: "404-page"`. [.assetsignore][local-ignore] excludes source, tests, docs, local secrets and retired material. [ADR-0004][local-hosting-adr] calls this exclusion boundary load-bearing. There is no React or build step; [package.json][local-package] has only the Node test command and pinned development tooling. **L** |
| Presentation | The guest and guide use separate global stylesheets. [ADR-0003][local-style-adr] explicitly accepts container/reveal differences: 1180px and 24px/900ms on the site versus 1140px and 18px/700ms on the guide. Reuse must not normalize those differences. **L** |
| Initial HTML/browser state | The [guest head][local-index] applies saved `wedding-mode` before styles paint; its default is Laura mode. [Browser code][local-main] stores demo RSVP data under the existing `amelia-james-rsvp-2027` key and only initializes the form when it exists. Preserve these keys, data shape, storage-failure behavior, and existing Identity/calendar output; misleading legacy naming is not permission to repair it. **L** |
| No-JavaScript/accessibility/print | Guest mode/motion controls begin hidden, the demo submit button begins disabled, and an enabled form includes its `<noscript>` explanation. Guest reveal hiding is opt-in after JS. Guide reveal CSS instead hides `[data-reveal]` by default, except under reduced motion; its existing fallback is not the same as the guest's. Both stylesheets have distinct print rules. Preserve the actual per-surface baseline rather than promise a newly improved guide fallback. [Guest][local-index], [guide][local-guide], [site CSS][local-site-css], [guide CSS][local-guide-css]. **L** |

## Rendering terms are separate choices

| Mechanism | What the documentation establishes | Consequence here |
| --- | --- | --- |
| Build-time static React | `prerender` is SSG, waits for data, emits HTML, and can omit client bootstrap scripts. `renderToStaticMarkup` produces HTML that **cannot be hydrated** and has limited Suspense support. [React prerender][react-prerender], [static markup][react-static]. **D** | React can supply reusable source components without running React in the browser or on guest requests. Existing browser enhancements would still need an owner. Do not later try to hydrate markup produced with the non-hydratable API. **R** |
| Hydration | `hydrateRoot` takes over an existing root and requires identical server/client output. Mismatches are bugs; recovery is not guaranteed to patch attributes correctly. Rendering before hydration completes can clear the root and switch to client rendering. [React hydration][react-hydrate]. **D** | Worker removal must either occur entirely outside retained React ownership or agree with the client's render/state. **R** |
| Islands | Astro renders framework components to HTML by default. `client:*` directives add hydration; all except `client:only` first render HTML. Islands are independently hydrated, but can still communicate/share state. [Framework components][astro-components], [islands][astro-islands]. **D** | Isolation helps only if no remaining root, shared store, portal or mounting routine can recreate removed RSVP content. “Island” is not itself a gate. **R** |
| Request-time SSR | `renderToReadableStream` returns a Web Stream; Workers can use a ReadableStream as a Response body. React exposes `allReady` for final rather than progressive HTML. [React streaming][react-stream], [Workers Streams][cf-streams]. **D** | The Worker can render the actual flag result before sending any RSVP HTML. Browser hydration is optional, not inherent in SSR. **R** |
| Client-only rendering | `createRoot().render()` clears existing contents on its first render; an empty root stays blank until JS loads. [React createRoot][react-create]. **D** | An ordinary SPA shell is a comparison, not a compliant candidate. Adding separately maintained fallback HTML and later replacing it merely reintroduces parity and gate problems. **R** |

Neither server rendering nor React components imply React Server Components. No requirement discovered here calls for a server-function transport, routing framework, database, or form action endpoint. **R**

## The gate invariant

For a given guest document, the Worker is the sole authority for availability. If its result is not positively enabled, **no served RSVP entry point and no subsequent application update may introduce RSVP UI**. Saved replies, a URL fragment, theme selection, error recovery or delayed hydration must not promote availability. This preserves a UI-availability contract, not a new claim that public JavaScript is confidential or that a backend is authorized by a DOM attribute. **R**, grounded in the [current Worker][local-worker].

| Evaluation at the request | Initial guest document | Hydration and later interactions |
| --- | --- | --- |
| Successful true, not disabled/error | All existing marked entry points present; initial demo/no-JS states intact | Enhance only the served UI; demo validation/save/edit remain local |
| False | No marked UI or equivalent replacement entry points | Stay absent after mode/motion changes, FAQ/menu operations, storage restoration, timers and root updates |
| Missing binding/flag, disabled, error result, or thrown evaluation | Same unavailable document | Same unavailable behavior; do not default to true while recovering |
| Guest document subsequently reloaded | Evaluate again, as today | A new request may produce a different result; this does not require live polling or revoking already-open enabled pages |

### Two valid ownership patterns, and one tempting failure

**Pattern A: absence removes ownership.** Put each gated subtree, including its hydration container and any serialized mounting payload, wholly within a Worker-removable envelope. Remaining hydrated roots must not be ancestors of these envelopes or have another render path that creates them. Initialization may enhance a surviving container, but must not manufacture a missing one. In the false document there is then no RSVP root to hydrate or update. In the true document the intact root can hydrate matching prerendered output. This also works when React is only a build-time templating tool and retained DOM enhancements simply skip absent nodes. **R**, based on [HTMLRewriter removal semantics][cf-rewriter], [React root ownership][react-hydrate] and [island isolation][astro-islands].

This is more than marking the inner `<form>`: an independently hydrated navigation or FAQ containing a removed descendant violates the pattern. Keep those marked items outside the retained root, split ownership appropriately, or use Pattern B. Wrappers must preserve the existing layout and accessibility tree; adding an arbitrary wrapper is not automatically presentation-neutral. **R/U**

**Pattern B: one authoritative render input.** Evaluate once on the server, derive both HTML and the initial client props from the same request-scoped boolean, and make every later render honor it. Missing/malformed client bootstrap data must fail closed, never infer enablement from saved form data or build-time defaults. Full-page hydration is feasible in principle with request-time SSR; it is not safe merely because the renderer is called “SSR.” Worker-global mutable flag state would mix concurrent guests and is not an acceptable transport. **R**

For static full-root hydration, rewriting a true template plus setting a false boolean is **not yet a proven implementation**: removed nodes and renderer markers/serialized children must still be exactly the output React expects for false. A pair of prerendered true/false documents could avoid that surgery, but introduces a selection mechanism and extra asset URLs that all need guarding. It is not a free alternative under the current single-template Worker. Those are architecture/prototype questions, not evidence for keeping the current rewrite and adding `hydrateRoot(document, <App />)`. **R/U**

**Failure pattern:** prerender true, remove the marked HTML, then hydrate the original true props/tree. React still owns the missing nodes and can recreate them during hydration recovery or subsequent rendering. `suppressHydrationWarning`, CSS hiding, waiting for an Effect, or switching to `createRoot` does not establish the invariant. [Hydration][react-hydrate], [createRoot][react-create]. **D/R**

## The deliberately small option set

### A. React static generation plus a small explicit build

**D:** React provides static and hydratable generation APIs. Vite documents multi-page HTML inputs, separate client/server builds, and prerendering known routes with the SSR rendering logic; it describes its SSR API as low-level and primarily for framework/library authors. It does not promise that a normal React `vite build` generates page content. [React static generation][react-prerender], [Vite production/MPA][vite-build], [Vite SSR/SSG][vite-ssr].

**R: possible boundary**

- JSX/TSX page components and the two page entry points → a build-time renderer → complete `index.html` and `style-guide.html`, plus browser assets.
- The existing Worker remains the request-time redirect/gate/asset boundary; it serves only an explicit output directory, not the React source tree.
- Use non-hydratable static output only for regions owned by native/retained DOM behavior. Use a hydratable renderer for deliberately separate interactive React roots. Pure static React plus retained enhancements is viable for component templating, but does not itself migrate interaction ownership to React.
- Both pages can reuse React components without sharing document-level behavior or CSS. The guide gets its own entry and enhancements; it must not import the guest bootstrap or acquire the guest flag.

**Trade-off:** least framework machinery and a straightforward preservation of the existing Worker seam; most custom responsibility for generation order, asset manifests, hydration IDs/root discovery, and keeping build/browser markup equal. A bundle followed by HTML generation must reference the final asset names rather than guessed source paths. **R**

**U:** the human must choose whether build-time React with retained interactions satisfies the maintainability goal, or how far interactions move into isolated roots. No local build has established exact React/Vite versions, generated markup, or bundle size.

### B. Astro static pages with React components/islands

**D:** Astro's React integration supports rendering and client hydration. Static Astro output can deploy to Workers Static Assets without the Cloudflare adapter; on-demand rendering requires an adapter. `build.format: "file"` emits named `.html` files instead of the default directory/index layout. [React integration][astro-react], [Cloudflare Astro guide][cf-astro], [Astro output format][astro-config].

**R: possible boundary**

- Thin Astro page shells for the guest and guide compose React components → Astro's static build → the two HTML documents and generated client assets.
- Keep the existing custom Worker and its `FLAGS` binding in front of that output. “Static Astro does not use runtime bindings” concerns build-rendered Astro components, **not** the independent Worker evaluating Flagship and rewriting assets.
- Noninteractive components remain static; `client:load` or other deliberate directives hydrate only interactive islands. The gate can use Pattern A by placing a complete island output/envelope inside the marked region, with no hydrating parent able to reconstruct it.
- Directives on an entire header, FAQ list or page require special care: deleting only the inner RSVP markup leaves a retained React tree that still expects it. Static `enabled: true` island props are not request state.
- Do not use `client:only` for content whose initial HTML/no-JS behavior must survive. `client:idle`/`client:visible` delay interactivity; they are not automatically equivalent to the current deferred/inline scripts, especially for navigation, keyboard use, and demo controls. [Directive behavior][astro-components]. **D/R**

**Trade-off:** documented island scheduling and component bundling instead of hand-maintained root machinery, with the extra Astro shell/integration concepts and output envelopes. React remains the reusable component language; whether Astro shells are desirable is the human's decision. This is not “rewrite it as Astro components instead of React.” **R**

**U:** inspect the chosen release's generated island wrapper, serialized props/slots, scripts, preload links and hydration markers. Verify that the outer removal eliminates the mounting target and any reconstructive payload, without adding layout-affecting wrappers. Documentation does not promise arbitrary HTMLRewriter edits inside an island are supported. Keep this a built-output test, not a dependency on undocumented envelope internals.

Astro also supports **on-demand** rendering with `@astrojs/cloudflare`, including per-route static exceptions. That can implement the same gate-aware SSR pattern as C, but its generated Worker/route seam and headers would need deliberate integration with today's custom Worker; its static deployment sample with no `main` is not a drop-in replacement here. [On-demand rendering][astro-ssr], [Cloudflare Astro guide][cf-astro]. **D/R**

### C. Request-time React SSR on Workers

**D:** React's Web Stream renderer and Workers' Stream Response API are compatible primitives. Vite documents a `webworker` SSR target, package-resolution considerations and bundling dependencies rather than assuming Node runtime imports. Cloudflare's Vite plugin runs Worker code in the Workers runtime and emits a generated deployment configuration pointing to build artifacts. [React streaming][react-stream], [Workers Streams][cf-streams], [Vite SSR target][vite-ssr], [Cloudflare React/Vite guide][cf-react].

**R: possible boundary**

- Shared React source → separate browser and Worker/server bundles; static CSS/images/guide/404 remain in the public output.
- The Worker first retains canonical redirects and reserved routes, resolves availability, then renders the guest document with that result. Preserve alias coverage, no-store/validator behavior and all marked content constraints. The guide may remain statically prerendered, or be independently rendered without guest gating.
- Hydrate the full guest root or explicit roots using the identical immutable request result. Render-time omission makes Pattern B more direct than post-render deletion. Retaining HTMLRewriter as a backstop is possible, but it cannot be the mechanism correcting contradictory React state.
- Availability errors must yield the ordinary unavailable guest document, not a client-only recovery shell. SSR introduces separate render failures whose fallback/status policy needs design without silently losing meaningful guest HTML.

**Trade-off:** direct request-state/markup agreement and fewer structural rewrite constraints for broad roots; more per-request rendering, server-bundle/runtime compatibility, header ownership and failure handling. No benchmark here establishes cost, CPU, latency or bundle size. Static alternatives already incur the existing Worker/flag evaluation; this option adds React rendering rather than replacing an otherwise Worker-free path. **R/U**

**Streaming caveat — material to the gate:** React documents Suspense streams that deliver later HTML plus inline scripts replacing fallbacks; server errors can retry rendering in the client. HTMLRewriter sees HTML, not the semantics of those scripts or serialized application state. Evaluate the gate before any gated branch renders and keep it authoritative through retries. Avoid deferring contract-critical content to client recovery; for this small document, complete initial output (no relevant suspension, or deliberately awaiting completion) is easier to reason about than fallback/replacement protocols. Aborted/partially prerendered output must not become a route around the gate. [Streaming and recovery][react-stream], [prerender][react-prerender]. **D/R**

### Why not a larger framework survey?

These three cover custom static generation, managed static islands, and per-request rendering—the differences that matter for the contract. The official Cloudflare React starter is explicitly an SPA/API example and sets SPA fallback routing; copying it would change both initial HTML and 404 behavior. [Cloudflare React guide][cf-react]. **D/R**

Next.js, React Router Framework mode and other full-stack routers are not declared incompatible; they are not needed to establish these delivery choices for two fixed documents with no backend. Selecting one would require its own pinned adapter/mode investigation, not treating “React on Cloudflare” as automatic endorsement. Astro server islands (`server:defer`) also are not the same as initial request-time page SSR: they introduce separately loaded dynamic content and a fallback. They offer no demonstrated need here. [Astro islands][astro-islands]. **D/R**

## Cross-cutting build and preservation implications

### Source → output → Worker

- **D:** Static Assets normally checks assets first. `run_worker_first: true` is the documented control for middleware and HTMLRewriter before every asset response. `html_handling: "none"` disables automatic extension/trailing-slash rewrites. [Routing][cf-worker-routing], [HTML handling][cf-html].
- **R:** Preserve that request boundary, not just a development server's successful `/` response. Do not introduce a SPA fallback, extensionless guide redirect, new public true-state template, framework data endpoint, or API catch-all. Keep `/style-guide.html`, guest aliases, anchors, static MIME types, the branded `404.html`, and excluded-path 404s. Any additional generated guest artifact must be inaccessible or subject to equivalent gating.
- **D:** Vite supports multiple HTML inputs. Imported assets can be hashed/inlined; `public/` files retain names and are copied as-is. Cloudflare's Vite plugin determines the client output directory and writes output `wrangler.json`; `_headers`/`_redirects` are supported at build/preview/deploy time via `public/`. [Vite build][vite-build], [assets][vite-assets], [Cloudflare plugin assets][cf-vite-assets].
- **R:** Keep existing public image/CSS URLs—including favicon, social image, CSS-relative SVGs and late-loaded cameo artwork—working. New JS chunks can be generated assets without renaming public page routes. Produce only deployable material in the asset output; retain explicit exclusions for server bundles, source maps where nonpublic, manifests not intended for clients, source, docs, tests and secrets. An exclusion file left at the old repository root does not define the contents of a new output directory. Preserve the published written guide as well as the rendered guide.
- **U:** No version set is selected. Local tooling is Wrangler `4.169.0`, Miniflare `5.20261127.0-beta`, Playwright `1.65.1`; no React/Vite/Astro is installed at this baseline. Current Vite and Cloudflare docs show evolving build-option vocabulary, so copy-pasting a version-independent config is not justified. Astro's current Cloudflare guide lists Node prerequisites by major. Pin and verify a compatible build/runtime set later rather than silently upgrading this repository. [Local package][local-package], [Vite build][vite-build], [Cloudflare plugin][cf-vite-assets], [Cloudflare Astro][cf-astro].

### CSP and response ownership

**D:** Cloudflare `_headers` rules apply to asset responses, not freshly Worker-generated responses. React can emit bootstrap and streaming scripts; request-time rendering has nonce support, whereas static `prerender` does not offer a reusable nonce. [Asset headers][cf-headers], [React streaming][react-stream], [React prerender][react-prerender].

**L/R:** The present Worker copies the asset response headers before rewriting; its existing HTTP test asserts CSP presence. A new SSR Response cannot assume that inheritance. Preserve the [existing CSP/security/cache rules][local-headers] on the responses that currently carry them, attaching them explicitly at the SSR boundary where required. The current policy permits same-origin scripts and existing inline scripts/styles; it does **not** grant arbitrary CDNs, evaluation, connections or script data URLs. Audit emitted bootstrap/module/streaming assets against that policy instead of broadening it to accommodate a starter. Preserve the existing Google Fonts and analytics allowances. No CSP tightening or unrelated header repair is part of this research.

### DOM, saved data and progressive enhancement

- **R:** Keep initial document metadata, text, semantic elements, class names, IDs, SVG references, native controls, hidden/disabled states, labels, live regions, keyboard/focus behavior and print output equivalent. Framework defaults do not prove this.
- **L/R:** The pre-paint mode script mutates `<html data-mode>` and theme metadata before hydration. A root owning those nodes must account for that mutation; leaving document-wide mode ownership outside smaller roots is another possibility. Storage/matchMedia/time/randomness in initial render can diverge from prerendered HTML. Hydrate matching defaults, then restore optional saved form state without erasing early input or changing availability. Exactly how to avoid a saved-mode flash while matching hydration belongs to the ownership decision. [Local guest/main][local-index] [L][local-main] [D: mismatch guidance][react-hydrate].
- **L/R:** The existing IIFE, guide inline script, effects, timers, observers and global event listeners cannot independently mutate a React-owned subtree indefinitely. Either retain clearly nonoverlapping DOM ownership or migrate a behavior with appropriate initialization/cleanup. Preserve motion timing, reduced-motion handling, visibility/cancellation behavior and guide-specific differences; avoid duplicate enhancements when roots mount again.
- **L/R:** No-JS means the current fallback, not an interactive replacement. The enabled RSVP form must remain demo-only with its existing disabled submit/explanation until enhancement; the off document must omit it completely. Do not adopt framework action/session examples that add submissions, cookies or server persistence. Guide swatch copy, toast, accordion, reveals and decorative demonstrations remain separate behaviors. Existing Identity/calendar inconsistencies are recorded as preservation constraints, not corrected.

## Validation implications for the later plan

**Nothing in this section was executed.** These are proposed acceptance checks for [Define parity validation and migration cutover][parity], not a test implementation or a resolved decision.

**Existing evidence to carry forward (L):** [Worker tests][local-worker-tests] cover flag-on/off/error states, representative aliases, headers, redirects, guide/asset responses and excluded/API/missing paths. [Browser tests][local-browser-tests] cover motion/cameos, saved mode, blocked storage, an off/no-JS guest document, a guide deckle sample, demo RSVP save/edit, focus and contrast. [The helper][local-runtime] imports `src/worker.js` and serves `directory: "."`; it does **not** currently exercise a future built application automatically.

**Required additions/adaptations to settle later (R/U):**

1. Run the Worker tests and browser suite against the **actual built assets and deployed-form Worker bundle**, with controlled Flagship results. Preserve current selectors where they express user behavior. JSX/source inspection or a Vite-only server does not test the request gate.
2. Expand the state/alias matrix to false, missing, disabled, malformed/error and thrown evaluations, with both direct guest URLs and encoded/repeated-slash aliases, query strings, GET/HEAD and conditional/range requests. Compare no-store and absent variant validators as well as status/body.
3. For every unavailable case, assert absence of all RSVP entry points in raw HTML and after hydration, delayed island activation, mode/motion/menu/FAQ actions, stored-reply restoration, countdown/cameo timers, and any supported remount/navigation/recovery. Check hydration warnings/recoverable errors, not just whether a form is visible.
4. Inspect generated hydration/streaming payloads and all publicly addressable artifacts for contradictory gate state or bypass documents. Exercise failed/slow JS and CSS, delayed hydration, and missing bootstrap data. Check simultaneous true/false SSR requests for state isolation if C is chosen.
5. Compare both surfaces at agreed mobile/desktop sizes, default/saved modes where applicable, no-JS, reduced motion, print and keyboard/assistive states. Preserve early user input, FAQ/scroll/nav behavior, guide swatch/toast/petal demonstrations, initial metadata and existing calendar bytes/semantics. The guide's different fallback is a baseline to measure, not permission for silent convergence.
6. Validate output routing/MIME/CSP/headers, existing public asset URLs, the written/rendered guide, missing/excluded routes and branded 404. Check cached older pages requesting newly split chunks across a build change; a static build's success does not establish deployment/version parity. [Vite load errors][vite-build], [Cloudflare routing/version behavior][cf-worker-routing].

The smallest eventual entry point remains the existing `npm test` runner once its helper is pointed at the chosen build, with narrower Node selectors during implementation. Build command, preview path, artifact inventory, release/rollback evidence and any isolated prototype are still to be agreed; no new tooling is prescribed here.

## Open questions: already covered by the frontier

| Question still requiring a human or later evidence | Existing owner |
| --- | --- |
| Which of A/B/C best meets maintainability goals? Does React own interactions or just shared templates? Are Astro shells acceptable? Which hydration/gate pattern, package versions, build output and Worker entry boundary? | [Choose React rendering and build architecture][architecture] |
| JSX or TSX; what checking policy extends to Worker/test files? | [Choose JavaScript or TypeScript for React source][language] |
| Who owns mode pre-paint state, shared versus guide-specific components/CSS, gated navigation/FAQ boundaries and retained DOM effects? | [Define shared component, styling, and Identity boundaries][ownership] |
| How to prove wrapper/state/streaming behavior, no-JS/visual/print parity, emitted CSP compatibility, built-artifact testing, cutover and rollback? | [Define parity validation and migration cutover][parity] |

**No genuinely distinct new decision ticket is needed from these findings.** The remaining uncertainties specialize the existing architecture, ownership and parity questions. In particular, an unverified island envelope or SSR bundling recipe is not a reason to claim success at runtime, nor to choose an architecture on the human's behalf.

## Research procedure and command record

The isolated worktree was created from the pinned baseline on the named disposable branch. The primary worktree's user edits were not copied, modified or committed. There was no previous research-report directory in the tracked tree; this single report uses `docs/research/`, separate from adopted ADRs.

Read-only commands relevant to the findings:

- `gh issue view 21 --repo racedale/wedding-website --json title,body,labels,assignees,state,url`
- `gh issue view 20 --repo racedale/wedding-website --json title,body,labels,state,url`
- `gh api repos/racedale/wedding-website/issues/20/sub_issues --jq '.[] | {title,number,body,state}'`
- `gh repo view --json nameWithOwner`
- `git status --short`, `git worktree list`, `git log -5 --oneline`, `git ls-tree -r --name-only HEAD`
- `wc -l src/worker.js assets/js/main.js index.html style-guide.html test/*.mjs assets/css/*.css`
- `cat` for `package.json`, `wrangler.jsonc`, `.assetsignore`, `_headers`, `GLOSSARY.md`, the styling/hosting ADRs and README; targeted `sed -n` ranges for initialization, the form and print/reduced-motion rules.
- `rg -n` over the two HTML files, browser script and two active stylesheets for `data-rsvp-only`, scripts/styles, local storage, no-JS/form/ARIA markers, reveal/FAQ rules and print/reduced-motion selectors; a heading/deploy/test/build/guide search in README.
- `curl -fsSL` of the official Astro configuration-reference source, extracting the `build.format` section in memory with Python; `curl -fsSL` of Astro's server hydration entry source, which was an internal re-export rather than a stable envelope contract. No code was executed from these responses.
- Direct first-party documentation fetches for the named sources below; direct local file/range reads for the pinned evidence.

`git diff --check`, `git diff --cached --check`, report-only diff/status review, and an in-memory Python check of all 46 Markdown reference definitions are documentation checks, not application tests. Commit/push/remote verification and ticket/map persistence are publication operations recorded with the ticket resolution. **No `npm test`, build, install, scaffold, dev/preview server, runtime prototype, Wrangler command, deployment, PR or merge was run.**

## Sources

### Primary documentation, checked November 28, 2026

- [React: prerender][react-prerender] — static generation, hydratable output, bootstrap, assets and nonce limitations.
- [React: renderToStaticMarkup][react-static] — non-hydratable HTML.
- [React: hydrateRoot][react-hydrate] — output identity, root ownership, mismatch and update caveats.
- [React: createRoot][react-create] — client rendering and clearing existing root content.
- [React: renderToReadableStream][react-stream] — Web Streams, completion, bootstrap, Suspense replacement and recovery.
- [Cloudflare: Worker script routing][cf-worker-routing] — Worker-first transformation and asset/version routing.
- [Cloudflare: HTML handling][cf-html] — extension/trailing-slash behavior and disabling it.
- [Cloudflare: HTMLRewriter][cf-rewriter] — removal includes contents; streaming HTML transformations.
- [Cloudflare: Streams][cf-streams] — streamed Response bodies.
- [Cloudflare: Static Assets headers][cf-headers] — asset versus Worker-generated response headers.
- [Cloudflare: React + Vite][cf-react] — SPA starter scope, Workers development and generated configuration.
- [Cloudflare: Vite plugin Static Assets][cf-vite-assets] — output directory/config, assets and headers.
- [Cloudflare: Astro on Workers][cf-astro] — static/SSR distinction, adapter, output and prerequisites.
- [Astro: React integration][astro-react] — React rendering/hydration and serialized component boundaries.
- [Astro: framework components][astro-components] — static rendering, directives and props.
- [Astro: islands][astro-islands] — independent client islands versus deferred server islands.
- [Astro: on-demand rendering][astro-ssr] — per-request pages, static exceptions and response ownership.
- [Astro: configuration, build.format][astro-config] — `.html` output; also checked against the [official documentation source][astro-config-source].
- [Astro: AI guidance][astro-ai] — first-party documentation discovery guidance.
- [Vite: SSR][vite-ssr] — low-level setup, client/server outputs, SSG and Web Worker target.
- [Vite: production build][vite-build] — multiple HTML entries, asset paths and stale-chunk considerations.
- [Vite: assets][vite-assets] — hashing/inlining, `public/` preservation and SSR URL caveats.

[research-ticket]: https://github.com/racedale/wedding-website/issues/21
[map]: https://github.com/racedale/wedding-website/issues/20
[architecture]: https://github.com/racedale/wedding-website/issues/25
[language]: https://github.com/racedale/wedding-website/issues/24
[ownership]: https://github.com/racedale/wedding-website/issues/22
[parity]: https://github.com/racedale/wedding-website/issues/23
[baseline]: https://github.com/racedale/wedding-website/commit/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1
[local-worker]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/src/worker.js
[local-index]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/index.html
[local-guide]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/style-guide.html
[local-main]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/assets/js/main.js
[local-wrangler]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/wrangler.jsonc
[local-ignore]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/.assetsignore
[local-headers]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/_headers
[local-package]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/package.json
[local-readme]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/README.md
[local-site-css]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/assets/css/styles.css
[local-guide-css]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/assets/css/combined-guide.css
[local-style-adr]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/docs/adr/0003-duplicate-paper-gestures-into-the-site-stylesheet.md
[local-hosting-adr]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/docs/adr/0004-cloudflare-workers-static-assets.md
[local-worker-tests]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/test/worker.test.mjs
[local-browser-tests]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/test/guest-page.test.mjs
[local-runtime]: https://github.com/racedale/wedding-website/blob/266c4a94a54f5bae2e242a2d3edd3ef5a7e14df1/test/worker-runtime.mjs
[react-prerender]: https://react.dev/reference/react-dom/static/prerender
[react-static]: https://react.dev/reference/react-dom/server/renderToStaticMarkup
[react-hydrate]: https://react.dev/reference/react-dom/client/hydrateRoot
[react-create]: https://react.dev/reference/react-dom/client/createRoot
[react-stream]: https://react.dev/reference/react-dom/server/renderToReadableStream
[cf-worker-routing]: https://developers.cloudflare.com/workers/static-assets/routing/worker-script/
[cf-html]: https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/
[cf-rewriter]: https://developers.cloudflare.com/workers/runtime-apis/html-rewriter/
[cf-streams]: https://developers.cloudflare.com/workers/runtime-apis/streams/
[cf-headers]: https://developers.cloudflare.com/workers/static-assets/headers/
[cf-react]: https://developers.cloudflare.com/workers/framework-guides/web-apps/react/
[cf-vite-assets]: https://developers.cloudflare.com/workers/vite-plugin/reference/static-assets/
[cf-astro]: https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/
[astro-react]: https://docs.astro.build/en/guides/integrations-guide/react/
[astro-components]: https://docs.astro.build/en/guides/framework-components/
[astro-islands]: https://docs.astro.build/en/concepts/islands/
[astro-ssr]: https://docs.astro.build/en/guides/on-demand-rendering/
[astro-config]: https://docs.astro.build/en/reference/configuration-reference/#buildformat
[astro-config-source]: https://github.com/withastro/docs/blob/main/src/content/docs/en/reference/configuration-reference.mdx
[astro-ai]: https://docs.astro.build/en/guides/build-with-ai/
[vite-ssr]: https://vite.dev/guide/ssr
[vite-build]: https://vite.dev/guide/build
[vite-assets]: https://vite.dev/guide/assets
