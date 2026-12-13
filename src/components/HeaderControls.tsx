import { useEffect, useRef, useState } from "react";
import { identity } from "../data/identity";
import { showToast } from "../scripts/toast";

const particleColors = ["#F6D98A", "#F5C6D0", "#F3D9B8", "#E9B7C2", "#FBEBC4"];
const FIRST_CAMEO_MIN_MS = 8_000;
const FIRST_CAMEO_RANGE_MS = 7_001;
const NEXT_CAMEO_MIN_MS = 30_000;
const NEXT_CAMEO_RANGE_MS = 30_001;
const PARADE_STAGGER_MS = 650;
const KONAMI_SEQUENCE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const;

type CameoScene = "cat" | "dog" | "donut-mongo" | "racecar";

type Cameo = {
  scene: CameoScene;
  layer: HTMLDivElement;
  artwork: HTMLImageElement;
  animation: Animation | null;
};

type QueuedParadeItem = {
  scene: CameoScene;
  timerId: number;
};

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(target.closest("input, textarea, select, [contenteditable]")) || target.isContentEditable;
}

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
  const hasShownCameoRef = useRef(false);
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
    let paradeActive = false;
    const activeCameos = new Set<Cameo>();
    const paradeQueue = new Set<QueuedParadeItem>();
    const keyBuffer: string[] = [];

    const clearParadeQueue = () => {
      paradeQueue.forEach((item) => window.clearTimeout(item.timerId));
      paradeQueue.clear();
    };

    const removeCameo = (cameo: Cameo) => {
      if (!activeCameos.delete(cameo)) return;
      cameo.artwork.onload = null;
      cameo.artwork.onerror = null;
      if (cameo.animation) {
        cameo.animation.onfinish = null;
        cameo.animation.oncancel = null;
        cameo.animation.cancel();
      }
      cameo.layer.remove();
    };

    const removeAllCameos = () => {
      Array.from(activeCameos).forEach(removeCameo);
    };

    const syncCameos = () => {
      if (document.hidden || !canAnimate) {
        window.clearTimeout(cameoTimer);
        cameoTimer = undefined;
        clearParadeQueue();
        paradeActive = false;
        removeAllCameos();
        return;
      }
      if (cameoTimer !== undefined || activeCameos.size > 0 || paradeActive) return;
      const delay = hasShownCameoRef.current
        ? NEXT_CAMEO_MIN_MS + Math.floor(Math.random() * NEXT_CAMEO_RANGE_MS)
        : FIRST_CAMEO_MIN_MS + Math.floor(Math.random() * FIRST_CAMEO_RANGE_MS);
      cameoTimer = window.setTimeout(startCameo, delay);
    };

    const settleCameos = () => {
      if (paradeActive) {
        if (paradeQueue.size === 0 && activeCameos.size === 0) {
          paradeActive = false;
          syncCameos();
        }
        return;
      }
      if (activeCameos.size === 0) syncCameos();
    };

    const launchCameo = (scene: CameoScene) => {
      if (document.hidden || !canAnimate) return;
      const layer = document.createElement("div");
      layer.className = `cameo cameo--${scene}`;
      layer.setAttribute("aria-hidden", "true");
      const artwork = new Image();
      artwork.alt = "";
      layer.appendChild(artwork);
      const cameo: Cameo = { scene, layer, artwork, animation: null };
      activeCameos.add(cameo);

      const finish = () => {
        removeCameo(cameo);
        settleCameos();
      };
      artwork.onload = () => {
        if (document.hidden || !canAnimate || !activeCameos.has(cameo)) {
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

    const startCameo = () => {
      cameoTimer = undefined;
      if (document.hidden || !canAnimate) return;
      hasShownCameoRef.current = true;
      const scenes: readonly CameoScene[] = root.dataset.mode === "dale"
        ? ["cat", "dog", "donut-mongo", "racecar"]
        : ["cat", "dog", "donut-mongo"];
      const scene = scenes[Math.floor(Math.random() * scenes.length)];
      launchCameo(scene);
    };

    const startParade = () => {
      if (document.hidden || !canAnimate || paradeActive) return;
      window.clearTimeout(cameoTimer);
      cameoTimer = undefined;
      clearParadeQueue();
      removeAllCameos();
      hasShownCameoRef.current = true;
      paradeActive = true;
      showToast("Cameo parade!");
      const scenes: readonly CameoScene[] = root.dataset.mode === "dale"
        ? ["dog", "donut-mongo", "cat", "racecar"]
        : ["dog", "donut-mongo", "cat"];
      scenes.slice(1).forEach((scene, index) => {
        const item: QueuedParadeItem = {
          scene,
          timerId: window.setTimeout(() => {
            paradeQueue.delete(item);
            launchCameo(scene);
          }, (index + 1) * PARADE_STAGGER_MS),
        };
        paradeQueue.add(item);
      });
      launchCameo(scenes[0]);
    };

    const handleKonamiKeydown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isEditableTarget(event.target)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      keyBuffer.push(key);
      if (keyBuffer.length > KONAMI_SEQUENCE.length) keyBuffer.shift();
      if (
        keyBuffer.length === KONAMI_SEQUENCE.length &&
        KONAMI_SEQUENCE.every((expected, index) => keyBuffer[index] === expected)
      ) {
        keyBuffer.length = 0;
        startParade();
      }
    };

    cameoModeChangeRef.current = () => {
      if (root.dataset.mode !== "laura") return;
      let removedRacecar = false;
      Array.from(paradeQueue).forEach((item) => {
        if (item.scene !== "racecar") return;
        window.clearTimeout(item.timerId);
        paradeQueue.delete(item);
        removedRacecar = true;
      });
      Array.from(activeCameos).forEach((cameo) => {
        if (cameo.scene !== "racecar") return;
        removeCameo(cameo);
        removedRacecar = true;
      });
      if (removedRacecar) settleCameos();
    };
    document.addEventListener("visibilitychange", syncCameos);
    document.addEventListener("keydown", handleKonamiKeydown);
    syncCameos();
    return () => {
      window.clearTimeout(cameoTimer);
      clearParadeQueue();
      document.removeEventListener("visibilitychange", syncCameos);
      document.removeEventListener("keydown", handleKonamiKeydown);
      removeAllCameos();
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
