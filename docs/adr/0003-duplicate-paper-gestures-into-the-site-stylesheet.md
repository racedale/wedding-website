# The site stylesheet owns the paper gestures; the guide stylesheet stays standalone

The rendered design guide loads its own self-contained stylesheet that redefines the reset, every token, and the button, field, FAQ and petal components from scratch. Linking it from the guest-facing site would have avoided duplication, but would have silently overridden the site's reveal timing, button metrics and FAQ markup with a file whose stated purpose is documentation. We decided to copy the gestures into the site stylesheet as the single source of truth and accept the duplication, leaving the guide stylesheet a dev reference loaded by the guide page alone.

**Considered options**: share one stylesheet (rejected — documentation coupling to production); link both and let the guide win (rejected — silent override of working components); duplicate (chosen).

**Consequences**: the two stylesheets will drift. The known drifts we chose to accept rather than reconcile are container width (1180px site-side, 1140px guide-side) and scroll-reveal spec (24px rise over 900ms site-side, 18px over 700ms guide-side); the inset gold hairline was reconciled to the guide's values. A future reader should treat the differences as deliberate, not as a bug to "fix".
