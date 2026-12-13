import { useEffect, useRef, useState } from "react";
import { identity } from "../data/identity";
import { showToast } from "../scripts/toast";

const particleColors = ["#F6D98A", "#F5C6D0", "#F3D9B8", "#E9B7C2", "#FBEBC4"];

type Cameo = {
  layer: HTMLDivElement;
  artwork: HTMLImageElement;
  animation: Animation | null;
};

export default function HeaderControls() {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"laura" | "dale">("laura");
  const [motionOff, setMotionOff] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const controlsRef = useRef<HTMLDivElement>(null);
  const navToggleRef = useRef<HTMLButtonElement>(null);
  const returnFocusOnCloseRef = useRef(false);
  const cameoModeChangeRef = useRef<(() => void) | undefined>(undefined);
  const canAnimate = ready && !motionOff && !reducedMotion;

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const header = document.querySelector<HTMLElement>(".site-header");
    const nav = document.querySelector<HTMLElement>("#primary-nav");
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMode(root.dataset.mode === "dale" ? "dale" : "laura");
    setReducedMotion(preference.matches);
    setReady(true);

    const handleScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 24);
    const closeMenu = () => setMenuOpen(false);
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        returnFocusOnCloseRef.current = true;
        closeMenu();
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 900) closeMenu();
    };
    const handlePreference = () => setReducedMotion(preference.matches);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("keydown", handleKeydown);
    window.addEventListener("resize", handleResize);
    preference.addEventListener("change", handlePreference);

    const navLinks = Array.from(nav?.querySelectorAll<HTMLAnchorElement>("a[href^='#']") ?? []);
    navLinks.forEach((link) => link.addEventListener("click", closeMenu));
    const sections = navLinks
      .map((link) => document.querySelector<HTMLElement>(link.getAttribute("href") ?? ""))
      .filter((section): section is HTMLElement => Boolean(section));
    const spy = "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              navLinks.forEach((link) => {
                link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
              });
            });
          },
          { rootMargin: "-42% 0px -52% 0px", threshold: 0 },
        )
      : null;
    sections.forEach((section) => spy?.observe(section));

    return () => {
      body.classList.remove("nav-open");
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("keydown", handleKeydown);
      window.removeEventListener("resize", handleResize);
      preference.removeEventListener("change", handlePreference);
      navLinks.forEach((link) => link.removeEventListener("click", closeMenu));
      spy?.disconnect();
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("nav-open", menuOpen);
    const backgroundRegions = Array.from(
      document.querySelectorAll<HTMLElement>(".skip-link, main, footer"),
    );
    backgroundRegions.forEach((region) => {
      region.inert = menuOpen;
    });

    if (menuOpen) {
      const firstNavLink = document.querySelector<HTMLAnchorElement>("#primary-nav a[href]");
      firstNavLink?.focus();
    } else if (returnFocusOnCloseRef.current) {
      returnFocusOnCloseRef.current = false;
      navToggleRef.current?.focus();
    }

    return () => {
      backgroundRegions.forEach((region) => {
        region.inert = false;
      });
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.dataset.mode = mode;
    const field = document.querySelector<HTMLElement>(".petals");
    field?.replaceChildren();
    if (!field || !canAnimate) return;
    const snow = mode === "dale";
    for (let index = 0; index < 14; index += 1) {
      const particle = document.createElement("span");
      particle.className = snow ? "snowflake" : "petal";
      particle.style.setProperty("--x", `${Math.random() * 100}%`);
      particle.style.setProperty("--delay", `${-Math.random() * 22}s`);
      particle.style.setProperty("--dur", `${15 + Math.random() * 14}s`);
      particle.style.setProperty("--drift", `${Math.random() * 90 - 45}px`);
      const size = 7 + Math.random() * 5;
      particle.style.width = `${size}px`;
      particle.style.height = `${snow ? size : 10 + Math.random() * 6}px`;
      particle.style.opacity = `${(snow ? 0.55 : 0.35) + Math.random() * 0.35}`;
      if (!snow) particle.style.background = particleColors[index % particleColors.length];
      field.appendChild(particle);
    }
    return () => field.replaceChildren();
  }, [canAnimate, mode, ready]);

  useEffect(() => {
    const root = document.documentElement;
    root.toggleAttribute("data-motion-off", !canAnimate);
  }, [canAnimate]);

  useEffect(() => {
    if (!canAnimate) return;
    const root = document.documentElement;
    let cameoTimer: number | undefined;
    let activeCameo: Cameo | undefined;

    const removeCameo = () => {
      if (!activeCameo) return;
      const cameo = activeCameo;
      activeCameo = undefined;
      cameo.artwork.onload = null;
      cameo.artwork.onerror = null;
      if (cameo.animation) {
        cameo.animation.onfinish = null;
        cameo.animation.oncancel = null;
        cameo.animation.cancel();
      }
      cameo.layer.remove();
    };

    const syncCameos = () => {
      if (document.hidden || !canAnimate) {
        window.clearTimeout(cameoTimer);
        cameoTimer = undefined;
        removeCameo();
        return;
      }
      if (cameoTimer !== undefined || activeCameo) return;
      cameoTimer = window.setTimeout(startCameo, 30_000 + Math.floor(Math.random() * 30_001));
    };

    const startCameo = () => {
      cameoTimer = undefined;
      if (document.hidden || !canAnimate) return;
      const scenes = root.dataset.mode === "dale"
        ? ["cat", "dog", "donut-mongo", "racecar"] as const
        : ["cat", "dog", "donut-mongo"] as const;
      const scene = scenes[Math.floor(Math.random() * scenes.length)];
      const layer = document.createElement("div");
      layer.className = `cameo cameo--${scene}`;
      layer.setAttribute("aria-hidden", "true");
      const artwork = new Image();
      artwork.alt = "";
      layer.appendChild(artwork);
      const cameo: Cameo = { layer, artwork, animation: null };
      activeCameo = cameo;

      const finish = () => {
        removeCameo();
        syncCameos();
      };
      artwork.onload = () => {
        if (document.hidden || !canAnimate) {
          finish();
          return;
        }
        document.body.appendChild(layer);
        const keyframes: Keyframe[] = scene === "cat"
          ? [
              { transform: "translate3d(45%, 110%, 0) scale(.82)", opacity: 0, offset: 0 },
              { transform: "translate3d(0, 0, 0) scale(1.03)", opacity: 1, offset: 0.16 },
              { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1, offset: 0.22 },
              { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1, offset: 0.78 },
              { transform: "translate3d(45%, 110%, 0) scale(.86)", opacity: 0, offset: 1 },
            ]
          : scene === "donut-mongo"
            ? [
                { transform: "translateX(calc(100vw + 10%))" },
                { transform: "translateX(-110%)" },
              ]
            : [
                { transform: "translateX(-110%)" },
                { transform: "translateX(calc(100vw + 10%))" },
              ];
        const duration = scene === "racecar" ? 2800 : scene === "donut-mongo" ? 6400 : 7200;
        cameo.animation = artwork.animate(
          keyframes,
          { duration, fill: "both" },
        );
        cameo.animation.onfinish = finish;
        cameo.animation.oncancel = finish;
      };
      artwork.onerror = () => {
        console.warn(`Could not load the ${scene} cameo.`);
        finish();
      };
      const version = scene === "cat" ? "?v=20261128-cute-cat" : "";
      artwork.src = `assets/img/cameos/${scene}.svg${version}`;
    };

    cameoModeChangeRef.current = () => {
      if (root.dataset.mode !== "laura" || !activeCameo?.layer.classList.contains("cameo--racecar")) return;
      removeCameo();
      syncCameos();
    };
    document.addEventListener("visibilitychange", syncCameos);
    syncCameos();
    return () => {
      window.clearTimeout(cameoTimer);
      document.removeEventListener("visibilitychange", syncCameos);
      removeCameo();
      cameoModeChangeRef.current = undefined;
    };
  }, [canAnimate]);

  const selectMode = (next: "laura" | "dale") => {
    if (next === mode) return;
    setMode(next);
    document.documentElement.dataset.mode = next;
    cameoModeChangeRef.current?.();
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColor) themeColor.content = getComputedStyle(document.documentElement).getPropertyValue("--ivory").trim();
    try {
      window.localStorage.setItem("wedding-mode", next);
    } catch {
      showToast("Site mode changed, but this browser couldn't save your choice.");
    }
  };

  const toggleMotion = () => {
    if (reducedMotion) return;
    setMotionOff((current) => !current);
  };

  return (
    <div className="header-actions" ref={controlsRef}>
      <div className="mode-toggle" role="group" aria-label="Site mode" data-mode={mode} hidden={!ready}>
        <button
          className="mode-toggle__option"
          type="button"
          aria-label={`${identity.firstNames[0]} mode`}
          aria-pressed={mode === "laura"}
          onClick={() => selectMode("laura")}
        >
          <span className="mode-toggle__icon" aria-hidden="true">☀️</span>
          <span>{identity.firstNames[0]}</span>
        </button>
        <button
          className="mode-toggle__option"
          type="button"
          aria-label={`${identity.firstNames[1]} mode`}
          aria-pressed={mode === "dale"}
          onClick={() => selectMode("dale")}
        >
          <span className="mode-toggle__icon" aria-hidden="true">🌙</span>
          <span>{identity.firstNames[1]}</span>
        </button>
      </div>
      <button
        className="motion-toggle"
        type="button"
        aria-label="Decorative motion"
        aria-pressed={canAnimate}
        aria-disabled={reducedMotion || undefined}
        aria-describedby={reducedMotion ? "motion-system-note" : undefined}
        hidden={!ready}
        onClick={toggleMotion}
        title={
          reducedMotion
            ? "Decorative motion is off for reduced motion"
            : canAnimate
              ? "Turn decorative motion off"
              : "Turn decorative motion on"
        }
      >
        <svg className="motion-toggle__icon" viewBox="0 0 24 24" aria-hidden="true">
          {canAnimate ? (
            <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="14" y="3" width="5" height="18" rx="1" />
              <rect x="5" y="3" width="5" height="18" rx="1" />
            </g>
          ) : (
            <path
              d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </button>
      <span id="motion-system-note" className="visually-hidden" hidden={!reducedMotion}>
        Off because your device requests reduced motion.
      </span>
      <button
        ref={navToggleRef}
        className="nav-toggle"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="primary-nav"
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        onClick={() => {
          returnFocusOnCloseRef.current = menuOpen;
          setMenuOpen((current) => !current);
        }}
      >
        <span /><span /><span />
      </button>
    </div>
  );
}
